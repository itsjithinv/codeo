import { AbstractBaseConfig } from './abstract-base.config';

/** Workbench UI outside the editor: menus, Command Palette, links, testing, notebooks and chat. */
export class WorkbenchConfig extends AbstractBaseConfig {
  generateConfig(): object {
    return {
      // Menus
      'menu.background': this.theme.menuBackground,
      'menu.foreground': this.theme.menuForeground,
      'menu.selectionBackground': this.theme.menuSelectionBackground,
      'menu.selectionForeground': this.theme.menuSelectionForeground,
      'menu.separatorBackground': this.theme.menuSeparatorBackground,
      'menu.border': this.theme.menuBorder,

      // Command Palette and command center
      'quickInput.background': this.theme.quickInputBackground,
      'quickInput.foreground': this.theme.quickInputForeground,
      'quickInputList.focusBackground': this.theme.quickInputListFocusBackground,
      'commandCenter.background': this.theme.commandCenterBackground,
      'commandCenter.foreground': this.theme.commandCenterForeground,
      'commandCenter.border': this.theme.commandCenterBorder,
      'commandCenter.activeBackground': this.theme.commandCenterActiveBackground,
      'commandCenter.activeForeground': this.theme.commandCenterActiveForeground,

      // Text in hovers, docs and settings
      'textLink.foreground': this.theme.textLinkForeground,
      'textLink.activeForeground': this.theme.textLinkActiveForeground,
      'textBlockQuote.background': this.theme.textBlockQuoteBackground,
      'textBlockQuote.border': this.theme.textBlockQuoteBorder,
      'textPreformat.foreground': this.theme.textPreformatForeground,

      // Keybinding labels, checkboxes, toolbars and sashes
      'keybindingLabel.background': this.theme.keybindingLabelBackground,
      'keybindingLabel.foreground': this.theme.keybindingLabelForeground,
      'keybindingLabel.border': this.theme.keybindingLabelBorder,
      'keybindingLabel.bottomBorder': this.theme.keybindingLabelBottomBorder,
      'checkbox.background': this.theme.checkboxBackground,
      'checkbox.border': this.theme.checkboxBorder,
      'checkbox.foreground': this.theme.checkboxForeground,
      'toolbar.hoverBackground': this.theme.toolbarHoverBackground,
      'sash.hoverBorder': this.theme.sashHoverBorder,

      // Testing and debugging
      'testing.iconPassed': this.theme.testingIconPassed,
      'testing.iconFailed': this.theme.testingIconFailed,
      'testing.iconSkipped': this.theme.testingIconSkipped,
      debugIconBreakpointForeground: this.theme.debugIconBreakpointForeground,

      // Notebooks
      'notebook.cellBorderColor': this.theme.notebookCellBorderColor,
      'notebook.focusedCellBorder': this.theme.notebookFocusedCellBorder,
      'notebook.cellEditorBackground': this.theme.notebookCellEditorBackground,

      // Chat
      'chat.requestBackground': this.theme.chatRequestBackground,
      'chat.requestBorder': this.theme.chatRequestBorder,
      'inlineChat.background': this.theme.inlineChatBackground,
      'inlineChat.border': this.theme.inlineChatBorder,
    };
  }
}
