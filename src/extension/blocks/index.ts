/**
 * Entry point of block highlighting. The highlighter is loaded only while codeo.blocks.enabled is on:
 * when it is off, none of its code runs and it listens to no editor events.
 */
import * as vscode from 'vscode';
import type { BlockHighlighter } from './highlighter';
import type { MaskSource } from './masked-text';
import { SECTION, isEnabled } from './settings';
import { activeCodeoVariant } from './theme';

export class BlockHighlighting implements vscode.Disposable {
  private highlighter: BlockHighlighter | undefined;
  private loading: Promise<void> | undefined;
  private readonly disposables: vscode.Disposable[] = [];

  constructor(
    private readonly context: vscode.ExtensionContext,
    private readonly masks?: MaskSource,
  ) {
    this.disposables.push(
      vscode.commands.registerCommand('codeo.blocks.toggle', () => this.toggle()),
      vscode.workspace.onDidChangeConfiguration(e => {
        if (e.affectsConfiguration(`${SECTION}.enabled`)) {
          void this.sync();
        }
      }),
    );
    void this.sync();
  }

  /** Loads or unloads the highlighter to match the setting. */
  private async sync(): Promise<void> {
    await this.loading;
    if (isEnabled() && !this.highlighter) {
      this.loading = import('./highlighter').then(({ BlockHighlighter }) => {
        this.highlighter = new BlockHighlighter(this.context, this.masks);
      });
      await this.loading;
    } else if (!isEnabled() && this.highlighter) {
      this.highlighter.dispose();
      this.highlighter = undefined;
    }
  }

  /** Flips the setting where it takes effect: a workspace value would hide a change to the user value. */
  private async toggle(): Promise<void> {
    const enable = !isEnabled();
    const config = vscode.workspace.getConfiguration(SECTION);
    const values = config.inspect<boolean>('enabled');
    const target =
      values?.workspaceFolderValue !== undefined
        ? vscode.ConfigurationTarget.WorkspaceFolder
        : values?.workspaceValue !== undefined
          ? vscode.ConfigurationTarget.Workspace
          : vscode.ConfigurationTarget.Global;
    await config.update('enabled', enable, target);
    if (enable && !activeCodeoVariant()) {
      void vscode.window.showInformationMessage('Block highlighting is on. It shows with the Codeo themes.');
    }
  }

  dispose(): void {
    this.highlighter?.dispose();
    this.disposables.forEach(d => d.dispose());
  }
}
