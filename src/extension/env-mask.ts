/**
 * Masks secrets on screen: every value in .env files, values of secret-looking keys in config files, and
 * code marked with a comment such as `// @secret`. The file itself is never changed: each value's text is
 * hidden and a fixed mask is drawn in its place, so the value's length is not revealed either.
 */
import * as vscode from 'vscode';
import { EnvValueSegment, findEnvValues, matchesFileName } from './env-file';
import { DEFAULT_KEY_PATTERNS, findKeySecrets, findMarkedSecrets } from './secret-file';

const DEFAULT_SECRET_FILES = [
  '*.yaml', '*.yml', '*.json', '*.jsonc', '*.toml', '*.ini', '*.cfg', '*.conf', '*.properties',
  '*.tfvars', '*.hcl', '.npmrc', '.pypirc', '.yarnrc', '.yarnrc.yml', 'credentials',
];

const SECTION = 'codeo';

interface MaskSettings {
  enabled: boolean;
  filePatterns: string[];
  maskText: string;
  showToggleButtons: boolean;
  presentationMode: boolean;
  secretsEnabled: boolean;
  secretFilePatterns: string[];
  secretKeyPatterns: string[];
  secretMarker: string;
}

function readSettings(): MaskSettings {
  const config = vscode.workspace.getConfiguration(SECTION);
  return {
    enabled: config.get<boolean>('envMask.enabled', true),
    filePatterns: config.get<string[]>('envMask.filePatterns', ['.env', '.env.*', '*.env']),
    maskText: config.get<string>('envMask.maskText', '••••••••') || '••••••••',
    showToggleButtons: config.get<boolean>('envMask.showToggleButtons', true),
    presentationMode: config.get<boolean>('presentationMode', false),
    secretsEnabled: config.get<boolean>('secretMask.enabled', true),
    secretFilePatterns: config.get<string[]>('secretMask.filePatterns', DEFAULT_SECRET_FILES),
    secretKeyPatterns: config.get<string[]>('secretMask.keyPatterns', DEFAULT_KEY_PATTERNS),
    secretMarker: config.get<string>('secretMask.marker', '@secret').trim(),
  };
}

export class EnvMask implements vscode.CodeLensProvider, vscode.HoverProvider, vscode.Disposable {
  private settings = readSettings();
  private decoration = this.createDecoration();
  /** Revealed variable names, per document URI. Everything else is masked. */
  private readonly revealed = new Map<string, Set<string>>();
  private readonly lensesChanged = new vscode.EventEmitter<void>();
  readonly onDidChangeCodeLenses = this.lensesChanged.event;
  private readonly masksChanged = new vscode.EventEmitter<void>();
  /** Fires after the masks are redrawn, so block highlighting can measure lines as shown. */
  readonly onDidChangeMasks = this.masksChanged.event;
  private readonly statusItem = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 1000);
  private readonly disposables: vscode.Disposable[] = [];
  private refreshTimer: ReturnType<typeof setTimeout> | undefined;
  /** Segments per document URI, recomputed only when the document's version changes. */
  private readonly cache = new Map<string, { version: number; segments: EnvValueSegment[] }>();

  constructor() {
    this.statusItem.text = '$(lock) Presenting';
    this.statusItem.tooltip = 'Codeo presentation mode is on: secrets stay hidden. Click to turn it off.';
    this.statusItem.command = 'codeo.presentationMode.off';

    this.disposables.push(
      this.lensesChanged,
      this.masksChanged,
      this.statusItem,
      vscode.languages.registerCodeLensProvider({ pattern: '**/*' }, this),
      vscode.languages.registerHoverProvider({ pattern: '**/*' }, this),
      vscode.commands.registerCommand('codeo.envMask.toggleValue', (uri: string, key: string) => this.toggleValue(uri, key)),
      vscode.commands.registerCommand('codeo.envMask.showAll', (uri?: string) => this.setAll(true, uri)),
      vscode.commands.registerCommand('codeo.envMask.hideAll', (uri?: string) => this.setAll(false, uri)),
      vscode.commands.registerCommand('codeo.presentationMode.on', () => this.setPresentationMode(true)),
      vscode.commands.registerCommand('codeo.presentationMode.off', () => this.setPresentationMode(false)),
      vscode.commands.registerCommand('codeo.presentationMode.toggle', () => this.setPresentationMode(!this.settings.presentationMode)),
      vscode.window.onDidChangeVisibleTextEditors(() => this.refresh()),
      vscode.window.onDidChangeActiveTextEditor(() => this.updateContext()),
      vscode.workspace.onDidChangeTextDocument(e => {
        if (this.isEnvDocument(e.document) || this.settings.secretsEnabled) {
          this.scheduleRefresh();
        }
      }),
      vscode.workspace.onDidCloseTextDocument(doc => {
        this.revealed.delete(doc.uri.toString());
        this.cache.delete(doc.uri.toString());
      }),
      vscode.workspace.onDidChangeConfiguration(e => {
        if (
          e.affectsConfiguration(`${SECTION}.envMask`) ||
          e.affectsConfiguration(`${SECTION}.secretMask`) ||
          e.affectsConfiguration(`${SECTION}.presentationMode`)
        ) {
          this.onSettingsChanged();
        }
      }),
    );
    this.refresh();
  }

  private createDecoration(): vscode.TextEditorDecorationType {
    return vscode.window.createTextEditorDecorationType({
      // Hides the value's text entirely; the mask is drawn as separate injected text.
      textDecoration: 'none; display: none;',
      before: { contentText: this.settings.maskText },
      rangeBehavior: vscode.DecorationRangeBehavior.ClosedClosed,
    });
  }

  private onSettingsChanged(): void {
    const previous = this.settings;
    this.settings = readSettings();
    if (this.settings.maskText !== previous.maskText) {
      this.decoration.dispose();
      this.decoration = this.createDecoration();
    }
    if (this.settings.presentationMode && !previous.presentationMode) {
      // Entering presentation mode hides everything that was revealed.
      this.revealed.clear();
    }
    this.cache.clear();
    this.refresh();
    this.lensesChanged.fire();
  }

  isEnvDocument(document: vscode.TextDocument): boolean {
    return this.settings.enabled && matchesFileName(document.uri.path, this.settings.filePatterns);
  }

  /** Every masked span in a document: all .env values, or secret keys and `@secret`-marked code. */
  private values(document: vscode.TextDocument): EnvValueSegment[] {
    const uri = document.uri.toString();
    const cached = this.cache.get(uri);
    if (cached && cached.version === document.version) {
      return cached.segments;
    }
    const segments = this.findValues(document);
    this.cache.set(uri, { version: document.version, segments });
    return segments;
  }

  private findValues(document: vscode.TextDocument): EnvValueSegment[] {
    const isEnv = this.isEnvDocument(document);
    const { secretsEnabled, secretFilePatterns, secretKeyPatterns, secretMarker } = this.settings;
    if (!isEnv && !secretsEnabled) {
      return [];
    }
    const text = document.getText();
    // Very large files (generated JSON, logs) are skipped to keep typing fast; .env files never are.
    if (!isEnv && text.length > 2_000_000) {
      return [];
    }
    const isConfig = secretsEnabled && matchesFileName(document.uri.path, secretFilePatterns);
    const hasMarker = secretsEnabled && secretMarker.length > 0 && text.includes(secretMarker);
    if (!isEnv && !isConfig && !hasMarker) {
      return [];
    }
    const lines = text.split(/\r?\n/);
    if (isEnv) {
      return findEnvValues(lines);
    }
    const segments = [
      ...(isConfig ? findKeySecrets(lines, secretKeyPatterns) : []),
      ...(hasMarker ? findMarkedSecrets(lines, secretMarker) : []),
    ];
    // A marked line that is also a secret key is masked once.
    const seen = new Set<string>();
    return segments
      .filter(s => {
        const id = `${s.line}:${s.start}`;
        return seen.has(id) ? false : (seen.add(id), true);
      })
      .sort((a, b) => a.line - b.line || a.start - b.start);
  }

  /** The text drawn in place of each masked value. */
  get maskText(): string {
    return this.settings.maskText;
  }

  /** The spans of the document masked right now: every secret except those revealed. */
  maskedSpans(document: vscode.TextDocument): EnvValueSegment[] {
    if (!this.hasSecrets(document)) {
      return [];
    }
    const revealed = this.revealedKeys(document);
    return this.values(document).filter(segment => !revealed.has(segment.key));
  }

  /** Whether the document has anything Codeo masks. */
  hasSecrets(document: vscode.TextDocument): boolean {
    return this.isEnvDocument(document) || this.values(document).length > 0;
  }

  private revealedKeys(document: vscode.TextDocument): Set<string> {
    if (this.settings.presentationMode) {
      return new Set();
    }
    return this.revealed.get(document.uri.toString()) ?? new Set();
  }

  private scheduleRefresh(): void {
    if (this.refreshTimer) {
      clearTimeout(this.refreshTimer);
    }
    this.refreshTimer = setTimeout(() => this.refresh(), 50);
  }

  private refresh(): void {
    for (const editor of vscode.window.visibleTextEditors) {
      if (!this.hasSecrets(editor.document)) {
        editor.setDecorations(this.decoration, []);
        continue;
      }
      const ranges = this.maskedSpans(editor.document).map(
        segment => new vscode.Range(segment.line, segment.start, segment.line, segment.end),
      );
      editor.setDecorations(this.decoration, ranges);
    }
    this.masksChanged.fire();
    this.statusItem[this.settings.presentationMode ? 'show' : 'hide']();
    this.updateContext();
  }

  private updateContext(): void {
    const editor = vscode.window.activeTextEditor;
    const isEnv = !!editor && this.isEnvDocument(editor.document);
    const hasSecrets = !!editor && this.hasSecrets(editor.document);
    let allRevealed = false;
    if (editor && hasSecrets) {
      const revealed = this.revealedKeys(editor.document);
      const keys = new Set(this.values(editor.document).map(segment => segment.key));
      allRevealed = keys.size > 0 && [...keys].every(key => revealed.has(key));
    }
    void vscode.commands.executeCommand('setContext', 'codeo.envMask.isEnvFile', isEnv);
    void vscode.commands.executeCommand('setContext', 'codeo.secretMask.hasSecrets', hasSecrets);
    void vscode.commands.executeCommand('setContext', 'codeo.envMask.allRevealed', allRevealed);
    void vscode.commands.executeCommand('setContext', 'codeo.presentationMode', this.settings.presentationMode);
  }

  /**
   * Clickable links above the lines, like "Run | Debug" on tests: one per value to show or hide it, and
   * file-wide actions on the first line. Unlike inlay hints, CodeLens links work with a plain click.
   */
  provideCodeLenses(document: vscode.TextDocument): vscode.CodeLens[] {
    if (!this.settings.showToggleButtons || !this.hasSecrets(document)) {
      return [];
    }
    const uri = document.uri.toString();
    const top = new vscode.Range(0, 0, 0, 0);
    const isEnv = this.isEnvDocument(document);
    if (this.settings.presentationMode) {
      if (!isEnv) {
        return [];
      }
      return [
        new vscode.CodeLens(top, {
          title: 'Presentation mode: values stay hidden',
          tooltip: 'Click to stop presentation mode',
          command: 'codeo.presentationMode.off',
        }),
      ];
    }

    const values = this.values(document);
    const revealed = this.revealedKeys(document);
    const keys = new Set(values.map(segment => segment.key));
    const allRevealed = keys.size > 0 && [...keys].every(key => revealed.has(key));
    const lenses: vscode.CodeLens[] = [];
    if (isEnv && keys.size > 0) {
      lenses.push(
        new vscode.CodeLens(top, allRevealed
          ? { title: 'Hide all', tooltip: 'Hide every value in this file', command: 'codeo.envMask.hideAll', arguments: [uri] }
          : { title: 'Show all', tooltip: 'Show every value in this file', command: 'codeo.envMask.showAll', arguments: [uri] }),
      );
    }
    if (isEnv) {
      lenses.push(
        new vscode.CodeLens(top, {
          title: 'Start presentation mode',
          tooltip: 'Hide every secret and turn off the show buttons until you stop it',
          command: 'codeo.presentationMode.on',
        }),
      );
    }

    // One Show/Hide toggle above the line where each value starts.
    const seen = new Set<number>();
    for (const segment of values) {
      if (seen.has(segment.valueLine)) {
        continue;
      }
      seen.add(segment.valueLine);
      const isRevealed = revealed.has(segment.key);
      lenses.push(
        new vscode.CodeLens(new vscode.Range(segment.valueLine, 0, segment.valueLine, 0), {
          title: isRevealed ? 'Hide' : 'Show',
          tooltip: `${isRevealed ? 'Hide' : 'Show'} ${segment.key}`,
          command: 'codeo.envMask.toggleValue',
          arguments: [uri, segment.key],
        }),
      );
    }
    return lenses;
  }

  /**
   * The lines with a Show, Hide or file-wide link above them. VS Code makes room for the links between
   * lines, and block highlighting stretches its boxes over that room.
   */
  lensLines(document: vscode.TextDocument): number[] {
    return [...new Set(this.provideCodeLenses(document).map(lens => lens.range.start.line))];
  }

  /** A hover on a value with a link to show or hide it, for when CodeLens is turned off. */
  provideHover(document: vscode.TextDocument, position: vscode.Position): vscode.Hover | undefined {
    if (!this.settings.showToggleButtons || this.settings.presentationMode || !this.hasSecrets(document)) {
      return undefined;
    }
    const segment = this.values(document).find(
      s => s.line === position.line && position.character >= s.start && position.character <= s.end,
    );
    if (!segment) {
      return undefined;
    }
    const isRevealed = this.revealedKeys(document).has(segment.key);
    const args = encodeURIComponent(JSON.stringify([document.uri.toString(), segment.key]));
    const label = isRevealed ? `Hide ${segment.key}` : `Show ${segment.key}`;
    const markdown = new vscode.MarkdownString(`[${label}](command:codeo.envMask.toggleValue?${args})`);
    markdown.isTrusted = { enabledCommands: ['codeo.envMask.toggleValue'] };
    return new vscode.Hover(markdown, new vscode.Range(segment.line, segment.start, segment.line, segment.end));
  }

  private toggleValue(uri: string, key: string): void {
    if (this.settings.presentationMode) {
      return;
    }
    const keys = this.revealed.get(uri) ?? new Set<string>();
    if (keys.has(key)) {
      keys.delete(key);
    } else {
      keys.add(key);
    }
    this.revealed.set(uri, keys);
    this.refresh();
    // The mask changes at once; VS Code redraws the link labels after its own short delay.
    this.lensesChanged.fire();
  }

  private setAll(reveal: boolean, uri?: string): void {
    const document = uri
      ? vscode.workspace.textDocuments.find(doc => doc.uri.toString() === uri)
      : vscode.window.activeTextEditor?.document;
    if (!document || !this.hasSecrets(document)) {
      return;
    }
    if (reveal && this.settings.presentationMode) {
      void vscode.window.showInformationMessage('Codeo presentation mode is on, so secrets stay hidden.');
      return;
    }
    const key = document.uri.toString();
    if (reveal) {
      this.revealed.set(key, new Set(this.values(document).map(segment => segment.key)));
    } else {
      this.revealed.delete(key);
    }
    this.refresh();
    this.lensesChanged.fire();
  }

  private async setPresentationMode(on: boolean): Promise<void> {
    await vscode.workspace.getConfiguration(SECTION).update('presentationMode', on, vscode.ConfigurationTarget.Global);
  }

  dispose(): void {
    if (this.refreshTimer) {
      clearTimeout(this.refreshTimer);
    }
    this.decoration.dispose();
    this.disposables.forEach(d => d.dispose());
  }
}
