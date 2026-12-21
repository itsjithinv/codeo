/**
 * Codeo's extension code: .env value masking with presentation mode, and the codeo.* theme settings.
 * The color themes themselves need no code; this only adds behaviour on top. Uses only the VS Code API,
 * so the same code runs in desktop VS Code and in the browser (vscode.dev, github.dev).
 */
import * as vscode from 'vscode';
import { EnvMask } from './env-mask';
import { ThemeCustomizations } from './theme-customizations';

/** Settings that change the theme overrides; the .env settings are handled by EnvMask. */
const THEME_SETTINGS = ['codeo.italics', 'codeo.commentTags', 'codeo.booleans', 'codeo.darkColors', 'codeo.lightColors'];

export function activate(context: vscode.ExtensionContext): void {
  const customizations = new ThemeCustomizations(context);

  context.subscriptions.push(
    new EnvMask(),
    vscode.commands.registerCommand('codeo.openSettings', () =>
      vscode.commands.executeCommand('workbench.action.openSettings', `@ext:${context.extension.id}`),
    ),
    vscode.workspace.onDidChangeConfiguration(e => {
      if (THEME_SETTINGS.some(section => e.affectsConfiguration(section))) {
        void customizations.apply();
      }
    }),
  );

  // Brings the overrides in line with the settings, in case they were edited while Codeo was not running.
  void customizations.apply();
}

export function deactivate(): void {
  // Everything is disposed through context.subscriptions.
}
