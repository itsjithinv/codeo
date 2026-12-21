/**
 * Masks values in .env files on screen. The file itself is never changed: each value's text is hidden
 * and a fixed mask is drawn in its place, so the value's length is not revealed either.
 */
import * as vscode from 'vscode';
import { EnvValueSegment, findEnvValues, matchesFileName } from './env-file';

const SECTION = 'codeo';

interface MaskSettings {
  enabled: boolean;
  filePatterns: string[];
  maskText: string;
  showToggleButtons: boolean;
  presentationMode: boolean;
}

function readSettings(): MaskSettings {
  const config = vscode.workspace.getConfiguration(SECTION);
  return {
    enabled: config.get<boolean>('envMask.enabled', true),
    filePatterns: config.get<string[]>('envMask.filePatterns', ['.env', '.env.*', '*.env']),
    maskText: config.get<string>('envMask.maskText', '••••••••') || '••••••••',
    showToggleButtons: config.get<boolean>('envMask.showToggleButtons', true),
    presentationMode: config.get<boolean>('presentationMode', false),
  };
}

export class EnvMask implements vscode.CodeLensProvider, vscode.HoverProvider, vscode.Disposable {
  private settings = readSettings();
  private decoration = this.createDecoration();
  /** Revealed variable names, per document URI. Everything else is masked. */
  private readonly revealed = new Map<string, Set<string>>();
  private readonly lensesChanged = new vscode.EventEmitter<void>();
  readonly onDidChangeCodeLenses = this.lensesChanged.event;
  private readonly statusItem = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 1000);
  private readonly disposables: vscode.Disposable[] = [];
  private refreshTimer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    this.statusItem.text = '$(lock) Presenting';
    this.statusItem.tooltip = 'Codeo presentation mode is on: .env values stay hidden. Click to turn it off.';
    this.statusItem.command = 'codeo.presentationMode.off';

    this.disposables.push(
      this.lensesChanged,
      this.statusItem,
      vscode.languages.registerCodeLensProvider({ pattern: '**/*' }, this),
      vscode.languages.registerHoverProvider({ pattern: '**/*' }, this),
      vscode.commands.registerCommand('codeo.envMask.toggleValue', (uri: string, key: string) => this.toggleValue(uri, key)),
      vscode.commands.registerCommand('codeo.envMask.setValue', (uri: string, key: string, reveal: boolean) =>
        this.setValue(uri, key, reveal),
      ),
      vscode.commands.registerCommand('codeo.envMask.showAll', (uri?: string) => this.setAll(true, uri)),
      vscode.commands.registerCommand('codeo.envMask.hideAll', (uri?: string) => this.setAll(false, uri)),
      vscode.commands.registerCommand('codeo.presentationMode.on', () => this.setPresentationMode(true)),
      vscode.commands.registerCommand('codeo.presentationMode.off', () => this.setPresentationMode(false)),
      vscode.commands.registerCommand('codeo.presentationMode.toggle', () => this.setPresentationMode(!this.settings.presentationMode)),
      vscode.window.onDidChangeVisibleTextEditors(() => this.refresh()),
      vscode.window.onDidChangeActiveTextEditor(() => this.updateContext()),
      vscode.workspace.onDidChangeTextDocument(e => {
        if (this.isEnvDocument(e.document)) {
          this.scheduleRefresh();
        }
      }),
      vscode.workspace.onDidCloseTextDocument(doc => this.revealed.delete(doc.uri.toString())),
      vscode.workspace.onDidChangeConfiguration(e => {
        if (e.affectsConfiguration(`${SECTION}.envMask`) || e.affectsConfiguration(`${SECTION}.presentationMode`)) {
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
    this.refresh();
    this.lensesChanged.fire();
  }

  isEnvDocument(document: vscode.TextDocument): boolean {
    return this.settings.enabled && matchesFileName(document.uri.path, this.settings.filePatterns);
  }

  private values(document: vscode.TextDocument): EnvValueSegment[] {
    const lines: string[] = [];
    for (let i = 0; i < document.lineCount; i++) {
      lines.push(document.lineAt(i).text);
    }
    return findEnvValues(lines);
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
      if (!this.isEnvDocument(editor.document)) {
        editor.setDecorations(this.decoration, []);
        continue;
      }
      const revealed = this.revealedKeys(editor.document);
      const ranges = this.values(editor.document)
        .filter(segment => !revealed.has(segment.key))
        .map(segment => new vscode.Range(segment.line, segment.start, segment.line, segment.end));
      editor.setDecorations(this.decoration, ranges);
    }
    this.statusItem[this.settings.presentationMode ? 'show' : 'hide']();
    this.updateContext();
  }

  private updateContext(): void {
    const editor = vscode.window.activeTextEditor;
    const isEnv = !!editor && this.isEnvDocument(editor.document);
    let allRevealed = false;
    if (editor && isEnv) {
      const revealed = this.revealedKeys(editor.document);
      const keys = new Set(this.values(editor.document).map(segment => segment.key));
      allRevealed = keys.size > 0 && [...keys].every(key => revealed.has(key));
    }
    void vscode.commands.executeCommand('setContext', 'codeo.envMask.isEnvFile', isEnv);
    void vscode.commands.executeCommand('setContext', 'codeo.envMask.allRevealed', allRevealed);
    void vscode.commands.executeCommand('setContext', 'codeo.presentationMode', this.settings.presentationMode);
  }

  /**
   * Clickable links above the lines, like "Run | Debug" on tests: one per value to show or hide it, and
   * file-wide actions on the first line. Unlike inlay hints, CodeLens links work with a plain click.
   */
  provideCodeLenses(document: vscode.TextDocument): vscode.CodeLens[] {
    if (!this.isEnvDocument(document) || !this.settings.showToggleButtons) {
      return [];
    }
    const uri = document.uri.toString();
    const top = new vscode.Range(0, 0, 0, 0);
    if (this.settings.presentationMode) {
      return [
        new vscode.CodeLens(top, {
          title: 'Presentation mode: values stay hidden',
          tooltip: 'Click to stop presentation mode',
          command: 'codeo.presentationMode.off',
        }),
      ];
    }

    // The links never depend on what is revealed, so a click only changes the mask and the links are
    // never re-requested: VS Code redraws CodeLens after a fixed delay (at least half a second).
    const values = this.values(document);
    const lenses: vscode.CodeLens[] = [];
    if (values.length > 0) {
      lenses.push(
        new vscode.CodeLens(top, { title: 'Show all', tooltip: 'Show every value in this file', command: 'codeo.envMask.showAll', arguments: [uri] }),
        new vscode.CodeLens(top, { title: 'Hide all', tooltip: 'Hide every value in this file', command: 'codeo.envMask.hideAll', arguments: [uri] }),
      );
    }
    lenses.push(
      new vscode.CodeLens(top, {
        title: 'Start presentation mode',
        tooltip: 'Hide every .env value and turn off the show buttons until you stop it',
        command: 'codeo.presentationMode.on',
      }),
    );

    // Show | Hide above the line where each value starts.
    const seen = new Set<number>();
    for (const segment of values) {
      if (seen.has(segment.valueLine)) {
        continue;
      }
      seen.add(segment.valueLine);
      const range = new vscode.Range(segment.valueLine, 0, segment.valueLine, 0);
      lenses.push(
        new vscode.CodeLens(range, {
          title: 'Show',
          tooltip: `Show ${segment.key}`,
          command: 'codeo.envMask.setValue',
          arguments: [uri, segment.key, true],
        }),
        new vscode.CodeLens(range, {
          title: 'Hide',
          tooltip: `Hide ${segment.key}`,
          command: 'codeo.envMask.setValue',
          arguments: [uri, segment.key, false],
        }),
      );
    }
    return lenses;
  }

  /** A hover on a value with a link to show or hide it, for when CodeLens is turned off. */
  provideHover(document: vscode.TextDocument, position: vscode.Position): vscode.Hover | undefined {
    if (!this.isEnvDocument(document) || !this.settings.showToggleButtons || this.settings.presentationMode) {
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
    this.setValue(uri, key, !this.revealed.get(uri)?.has(key));
  }

  private setValue(uri: string, key: string, reveal: boolean): void {
    if (reveal && this.settings.presentationMode) {
      return;
    }
    const keys = this.revealed.get(uri) ?? new Set<string>();
    if (keys.has(key) === reveal) {
      return;
    }
    if (reveal) {
      keys.add(key);
    } else {
      keys.delete(key);
    }
    this.revealed.set(uri, keys);
    this.refresh();
  }

  private setAll(reveal: boolean, uri?: string): void {
    const document = uri
      ? vscode.workspace.textDocuments.find(doc => doc.uri.toString() === uri)
      : vscode.window.activeTextEditor?.document;
    if (!document || !this.isEnvDocument(document)) {
      return;
    }
    if (reveal && this.settings.presentationMode) {
      void vscode.window.showInformationMessage('Codeo presentation mode is on, so .env values stay hidden.');
      return;
    }
    const key = document.uri.toString();
    if (reveal) {
      this.revealed.set(key, new Set(this.values(document).map(segment => segment.key)));
    } else {
      this.revealed.delete(key);
    }
    this.refresh();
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
