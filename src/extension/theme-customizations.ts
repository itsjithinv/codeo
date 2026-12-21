/**
 * Applies the codeo.* theme settings by writing overrides scoped to the Codeo themes into the user's
 * editor.tokenColorCustomizations and workbench.colorCustomizations. Only entries Codeo wrote are
 * changed: token rules are marked with a "codeo:" name, and color keys Codeo set are remembered.
 */
import * as vscode from 'vscode';

type TextMateRule = { name?: string; scope?: string | string[]; settings: Record<string, string> };
type ThemeScoped = Record<string, Record<string, unknown>>;

const RULE_MARK = 'codeo:';
const OWNED_COLORS_KEY = 'codeo.ownedColorKeys';

/**
 * The themes each codeo.<variant>Colors group applies to. A theme with a themeFile has italics,
 * which the codeo.italics setting can switch off using that file's rules.
 */
const VARIANTS: Record<'dark' | 'light', { name: string; themeFile?: string }[]> = {
  dark: [
    { name: 'Codeo', themeFile: 'themes/codeo-color-theme.json' },
    { name: 'Codeo (No Italics)' },
    { name: 'Codeo Midnight', themeFile: 'themes/codeo-midnight-color-theme.json' },
    { name: 'Codeo Midnight (No Italics)' },
  ],
  light: [
    { name: 'Codeo Light', themeFile: 'themes/codeo-light-color-theme.json' },
    { name: 'Codeo Light (No Italics)' },
  ],
};

/** Token color settings: setting name under codeo.<variant>Colors → scope it colors. */
const TOKEN_COLORS: { setting: string; scope: string; boldSetting: string }[] = [
  { setting: 'fixmeTag', scope: 'keyword.codetag.fix.codeo', boldSetting: 'commentTags.bold' },
  { setting: 'todoTag', scope: 'keyword.codetag.todo.codeo', boldSetting: 'commentTags.bold' },
  { setting: 'noteTag', scope: 'keyword.codetag.note.codeo', boldSetting: 'commentTags.bold' },
  { setting: 'true', scope: 'constant.language.boolean.true', boldSetting: 'booleans.bold' },
  { setting: 'false', scope: 'constant.language.boolean.false', boldSetting: 'booleans.bold' },
];

/** Workbench color settings: setting name under codeo.<variant>Colors → workbench color key. */
const WORKBENCH_COLORS: Record<string, string> = {
  cursor: 'editorCursor.foreground',
  selection: 'editor.selectionBackground',
  lineHighlight: 'editor.lineHighlightBackground',
};

/** A color setting's value, or '' when it is unset or equal to the theme's own color (its default). */
function customColor(config: vscode.WorkspaceConfiguration, key: string): string {
  const value = (config.get<string>(key) ?? '').trim();
  const theme = (config.inspect<string>(key)?.defaultValue ?? '').trim();
  return value.toLowerCase() === theme.toLowerCase() ? '' : value;
}

const clone = <T extends object>(value: T | undefined): T => JSON.parse(JSON.stringify(value ?? {}));
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

export class ThemeCustomizations {
  private italicRules = new Map<string, TextMateRule[]>();
  private applying: Promise<void> = Promise.resolve();

  private readonly context: vscode.ExtensionContext;

  constructor(context: vscode.ExtensionContext) {
    this.context = context;
  }

  /** Runs one apply at a time, so quick setting changes cannot interleave their writes. */
  apply(): Promise<void> {
    this.applying = this.applying.then(() => this.applyNow()).catch(error => {
      void vscode.window.showErrorMessage(`Codeo could not apply its theme settings: ${error instanceof Error ? error.message : error}`);
    });
    return this.applying;
  }

  /** The italic rules of a theme, with italic removed: these switch italics off when added as overrides. */
  private async noItalicRules(themeFile: string): Promise<TextMateRule[]> {
    let rules = this.italicRules.get(themeFile);
    if (!rules) {
      const bytes = await vscode.workspace.fs.readFile(vscode.Uri.joinPath(this.context.extensionUri, themeFile));
      const theme = JSON.parse(new TextDecoder().decode(bytes)) as { tokenColors: TextMateRule[] };
      rules = theme.tokenColors
        .filter(rule => /\bitalic\b/.test(rule.settings.fontStyle ?? ''))
        .map(rule => ({
          name: `${RULE_MARK} no italics`,
          scope: rule.scope,
          settings: { fontStyle: rule.settings.fontStyle.replace(/\bitalic\b/, '').trim() },
        }));
      this.italicRules.set(themeFile, rules);
    }
    return rules;
  }

  private async applyNow(): Promise<void> {
    const config = vscode.workspace.getConfiguration('codeo');
    const italics = config.get<boolean>('italics', true);
    const rulesByTheme = new Map<string, TextMateRule[]>();
    const colorsByTheme = new Map<string, Record<string, string>>();

    for (const [variant, themes] of Object.entries(VARIANTS)) {
      const colorRules: TextMateRule[] = [];
      for (const { setting, scope, boldSetting } of TOKEN_COLORS) {
        const color = customColor(config, `${variant}Colors.${setting}`);
        const bold = config.get<boolean>(boldSetting, true);
        if (color || !bold) {
          colorRules.push({
            name: `${RULE_MARK} ${setting}`,
            scope,
            settings: { ...(color ? { foreground: color } : {}), ...(bold ? {} : { fontStyle: '' }) },
          });
        }
      }
      const workbench: Record<string, string> = {};
      for (const [setting, key] of Object.entries(WORKBENCH_COLORS)) {
        const color = customColor(config, `${variant}Colors.${setting}`);
        if (color) {
          workbench[key] = color;
        }
      }
      for (const { name, themeFile } of themes) {
        const noItalics = !italics && themeFile ? await this.noItalicRules(themeFile) : [];
        // Italic resets first, so the tag and boolean rules (more specific) still apply on top.
        rulesByTheme.set(name, [...noItalics, ...colorRules]);
        colorsByTheme.set(name, workbench);
      }
    }

    await this.writeTokenRules(rulesByTheme);
    await this.writeWorkbenchColors(colorsByTheme);
  }

  private async writeTokenRules(rulesByTheme: Map<string, TextMateRule[]>): Promise<void> {
    const editor = vscode.workspace.getConfiguration('editor');
    const current = editor.inspect<ThemeScoped>('tokenColorCustomizations')?.globalValue;
    const next = clone(current);
    for (const [theme, rules] of rulesByTheme) {
      const key = `[${theme}]`;
      const entry = clone(next[key]);
      const userRules = ((entry.textMateRules as TextMateRule[] | undefined) ?? []).filter(
        rule => !(rule.name ?? '').startsWith(RULE_MARK),
      );
      // Codeo's rules go first, so the user's own rules for the same scopes still win.
      const merged = [...rules, ...userRules];
      if (merged.length) {
        entry.textMateRules = merged;
      } else {
        delete entry.textMateRules;
      }
      if (Object.keys(entry).length) {
        next[key] = entry;
      } else {
        delete next[key];
      }
    }
    if (!same(current ?? {}, next)) {
      await editor.update('tokenColorCustomizations', Object.keys(next).length ? next : undefined, vscode.ConfigurationTarget.Global);
    }
  }

  private async writeWorkbenchColors(colorsByTheme: Map<string, Record<string, string>>): Promise<void> {
    const workbench = vscode.workspace.getConfiguration('workbench');
    const current = workbench.inspect<ThemeScoped>('colorCustomizations')?.globalValue;
    const next = clone(current);
    const owned = this.context.globalState.get<Record<string, string[]>>(OWNED_COLORS_KEY, {});
    const nowOwned: Record<string, string[]> = {};
    for (const [theme, colors] of colorsByTheme) {
      const key = `[${theme}]`;
      const entry = clone(next[key]);
      for (const colorKey of owned[key] ?? []) {
        delete entry[colorKey];
      }
      Object.assign(entry, colors);
      nowOwned[key] = Object.keys(colors);
      if (Object.keys(entry).length) {
        next[key] = entry;
      } else {
        delete next[key];
      }
    }
    if (!same(current ?? {}, next)) {
      await workbench.update('colorCustomizations', Object.keys(next).length ? next : undefined, vscode.ConfigurationTarget.Global);
    }
    await this.context.globalState.update(OWNED_COLORS_KEY, nowOwned);
  }
}
