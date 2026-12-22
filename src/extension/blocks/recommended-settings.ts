/**
 * Indent guides, bracket pair guides, inlay hints and word wrap all get in the way of the boxes: guides
 * draw over them, and inlay hints and wrapped lines move text away from the columns the boxes are sized
 * by. Offered once, and only changed if the user agrees.
 */
import * as vscode from 'vscode';

const OFFERED_KEY = 'codeo.blocks.recommendedSettingsOffered';

export async function offerRecommendedSettings(context: vscode.ExtensionContext): Promise<void> {
  if (context.globalState.get<boolean>(OFFERED_KEY)) {
    return;
  }
  await context.globalState.update(OFFERED_KEY, true);
  const choice = await vscode.window.showInformationMessage(
    'Codeo block highlighting lines up best with indent guides and bracket pair guides hidden, inlay hints shown only while you hold Ctrl+Alt, and word wrap off. Change these settings?',
    'Change Settings',
    'Not Now',
  );
  if (choice !== 'Change Settings') {
    return;
  }
  const editor = vscode.workspace.getConfiguration('editor');
  const global = vscode.ConfigurationTarget.Global;
  await editor.update('guides.indentation', false, global);
  await editor.update('guides.bracketPairs', false, global);
  await editor.update('inlayHints.enabled', 'offUnlessPressed', global);
  await editor.update('wordWrap', 'off', global);
}
