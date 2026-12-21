/**
 * Sets up the editor for screen sharing while presentation mode is on: zooms the editor font, hides
 * the minimap, the side bar and the activity bar, as chosen in the codeo.presentation.* settings, and
 * puts everything back when it stops.
 *
 * Font zoom and the side bar belong to each window, so every window applies them itself. The minimap
 * and activity bar are user settings shared by all windows: their earlier values are saved once in
 * global state and restored from there, also after a restart while presentation mode was on.
 */
import * as vscode from 'vscode';

const SAVED_KEY = 'codeo.presentation.savedSettings';

/** A user setting Codeo changes while presenting, and the value it sets. */
interface LayoutSetting {
  option: 'hideMinimap' | 'hideActivityBar';
  section: string;
  key: string;
  value: unknown;
}

const LAYOUT_SETTINGS: LayoutSetting[] = [
  { option: 'hideMinimap', section: 'editor', key: 'minimap.enabled', value: false },
  { option: 'hideActivityBar', section: 'workbench', key: 'activityBar.location', value: 'hidden' },
];

/** The user's own value for each changed setting; `{}` means it was unset. */
type SavedSettings = Record<string, { value?: unknown }>;

function options() {
  const config = vscode.workspace.getConfiguration('codeo');
  return {
    on: config.get<boolean>('presentationMode', false),
    fontZoom: Math.max(0, Math.min(10, Math.round(config.get<number>('presentation.fontZoom', 2)))),
    hideMinimap: config.get<boolean>('presentation.hideMinimap', true),
    hideSideBar: config.get<boolean>('presentation.hideSideBar', true),
    hideActivityBar: config.get<boolean>('presentation.hideActivityBar', false),
  };
}

export class PresentationLayout implements vscode.Disposable {
  private readonly disposables: vscode.Disposable[] = [];
  private active = false;
  /** Whether this window zoomed the font or closed the side bar, so stopping undoes only that. */
  private zoomed = false;
  private closedSideBar = false;
  private queue: Promise<void> = Promise.resolve();

  constructor(private readonly context: vscode.ExtensionContext) {
    this.disposables.push(
      vscode.workspace.onDidChangeConfiguration(e => {
        if (e.affectsConfiguration('codeo.presentationMode')) {
          this.run(() => this.sync());
        } else if (e.affectsConfiguration('codeo.presentation') && this.active) {
          // An option changed while presenting: apply it from a clean state.
          this.run(async () => {
            await this.stop();
            await this.start();
          });
        }
      }),
    );
    this.run(() => this.sync());
  }

  /** Runs one change at a time, so quick toggles cannot interleave. */
  private run(task: () => Promise<void>): void {
    this.queue = this.queue.then(task).catch(error => {
      void vscode.window.showErrorMessage(
        `Codeo could not change the layout for presentation mode: ${error instanceof Error ? error.message : error}`,
      );
    });
  }

  private async sync(): Promise<void> {
    const on = options().on;
    if (on && !this.active) {
      await this.start();
    } else if (!on && (this.active || this.context.globalState.get<SavedSettings>(SAVED_KEY))) {
      await this.stop();
    }
  }

  private async start(): Promise<void> {
    const opts = options();
    this.active = true;

    // Shared user settings: save the user's values once, then change them.
    const saved = this.context.globalState.get<SavedSettings>(SAVED_KEY) ?? {};
    let changed = false;
    for (const setting of LAYOUT_SETTINGS) {
      const id = `${setting.section}.${setting.key}`;
      if (!opts[setting.option] || id in saved) {
        continue;
      }
      const config = vscode.workspace.getConfiguration(setting.section);
      const globalValue = config.inspect(setting.key)?.globalValue;
      saved[id] = globalValue === undefined ? {} : { value: globalValue };
      changed = true;
    }
    if (changed) {
      await this.context.globalState.update(SAVED_KEY, saved);
    }
    for (const setting of LAYOUT_SETTINGS) {
      if (opts[setting.option]) {
        await vscode.workspace.getConfiguration(setting.section).update(setting.key, setting.value, vscode.ConfigurationTarget.Global);
      }
    }

    // This window: font zoom and side bar.
    if (opts.fontZoom > 0) {
      await vscode.commands.executeCommand('editor.action.fontZoomReset');
      for (let i = 0; i < opts.fontZoom; i++) {
        await vscode.commands.executeCommand('editor.action.fontZoomIn');
      }
      this.zoomed = true;
    }
    if (opts.hideSideBar) {
      await vscode.commands.executeCommand('workbench.action.closeSidebar');
      this.closedSideBar = true;
    }
  }

  private async stop(): Promise<void> {
    this.active = false;
    if (this.zoomed) {
      await vscode.commands.executeCommand('editor.action.fontZoomReset');
      this.zoomed = false;
    }
    if (this.closedSideBar) {
      await vscode.commands.executeCommand('workbench.action.focusSideBar');
      await vscode.commands.executeCommand('workbench.action.focusActiveEditorGroup');
      this.closedSideBar = false;
    }

    const saved = this.context.globalState.get<SavedSettings>(SAVED_KEY);
    if (!saved) {
      return;
    }
    await this.context.globalState.update(SAVED_KEY, undefined);
    for (const setting of LAYOUT_SETTINGS) {
      const id = `${setting.section}.${setting.key}`;
      if (id in saved) {
        // Writing undefined removes the setting, which is how it was before.
        await vscode.workspace
          .getConfiguration(setting.section)
          .update(setting.key, saved[id].value, vscode.ConfigurationTarget.Global);
      }
    }
  }

  dispose(): void {
    this.disposables.forEach(d => d.dispose());
  }
}
