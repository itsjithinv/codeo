/** Which Codeo variant is in use, if any. Block highlighting shows only with a Codeo theme. */
import * as vscode from 'vscode';

export type CodeoVariant = 'codeo' | 'midnight' | 'light';

/** The name of the color theme in use, following the OS light or dark preference when that is on. */
function activeThemeName(): string {
  const workbench = vscode.workspace.getConfiguration('workbench');
  if (workbench.get<boolean>('autoDetectColorScheme')) {
    switch (vscode.window.activeColorTheme.kind) {
      case vscode.ColorThemeKind.Light:
        return workbench.get<string>('preferredLightColorTheme') ?? '';
      case vscode.ColorThemeKind.Dark:
        return workbench.get<string>('preferredDarkColorTheme') ?? '';
    }
  }
  return workbench.get<string>('colorTheme') ?? '';
}

export function activeCodeoVariant(): CodeoVariant | undefined {
  const name = activeThemeName();
  if (name.startsWith('Codeo Light')) {
    return 'light';
  }
  if (name.startsWith('Codeo Midnight')) {
    return 'midnight';
  }
  return name.startsWith('Codeo') ? 'codeo' : undefined;
}
