import { AbstractBaseConfig } from './abstract-base.config';

export class EditorConfig extends AbstractBaseConfig {
  generateConfig(): object {
    return {
      'editor.background': this.theme.editorBackground,
      'editor.foreground': this.theme.editorForeground,
      'editorLineNumber.foreground': this.theme.editorLineNumberForeground,
      'editorLineNumber.activeForeground':
        this.theme.editorLineNumberActiveForeground,
      'editorCursor.foreground': this.theme.editorCursorForeground,
      'editor.selectionBackground': this.theme.editorSelectionBackground,
      'editor.selectionHighlightBackground':
        this.theme.editorSelectionHighlightBackground,
      'editor.inactiveSelectionBackground':
        this.theme.editorInactiveSelectionBackground,
      'editor.wordHighlightBackground':
        this.theme.editorWordHighlightBackground,
      'editor.wordHighlightStrongBackground':
        this.theme.editorWordHighlightStrongBackground,
      'editor.findMatchBackground': this.theme.editorFindMatchBackground,
      'editor.findMatchHighlightBackground':
        this.theme.editorFindMatchHighlightBackground,
      'editor.findRangeHighlightBackground':
        this.theme.editorFindRangeHighlightBackground,
      'editor.hoverHighlightBackground':
        this.theme.editorHoverHighlightBackground,
      'editor.lineHighlightBackground':
        this.theme.editorLineHighlightBackground,
      'editor.lineHighlightBorder': this.theme.editorLineHighlightBorder,
      'editorLink.activeForeground': this.theme.editorLinkActiveForeground,
      'editor.rangeHighlightBackground':
        this.theme.editorRangeHighlightBackground,
      'editorWhitespace.foreground': this.theme.editorWhitespaceForeground,
      'editorRuler.foreground': this.theme.editorRulerForeground,
      'editorCodeLens.foreground': this.theme.editorCodeLensForeground,
      'editorIndentGuide.background': this.theme.editorIndentGuideBackground,
      'editorOverviewRuler.errorForeground':
        this.theme.editorOverviewRulerErrorForeground,
      'editorOverviewRuler.warningForeground':
        this.theme.editorOverviewRulerWarningForeground,
      'editorOverviewRuler.currentContentForeground':
        this.theme.editorOverviewRulerCurrentContentForeground,
      'editorOverviewRuler.incomingContentForeground':
        this.theme.editorOverviewRulerIncomingContentForeground,
      'editorOverviewRuler.commonContentForeground':
        this.theme.editorOverviewRulerCommonContentForeground,
      'editorError.foreground': this.theme.editorErrorForeground,
      'editorError.border': this.theme.editorErrorBorder,
      'editorWarning.foreground': this.theme.editorWarningForeground,
      'editorWarning.border': this.theme.editorWarningBorder,
      'editorGutter.background': this.theme.editorGutterBackground,
      'editorGutter.modifiedBackground':
        this.theme.editorGutterModifiedBackground,
      'editorGutter.addedBackground': this.theme.editorGutterAddedBackground,
      'editorGutter.deletedBackground':
        this.theme.editorGutterDeletedBackground,
      'editorInlayHint.background': this.theme.editorInlayHintBackground,
      'editorInlayHint.foreground': this.theme.editorInlayHintForeground,
      'diffEditor.insertedTextBackground':
        this.theme.diffEditorInsertedTextBackground,
      'diffEditor.insertedTextBorder': this.theme.diffEditorInsertedTextBorder,
      'diffEditor.removedTextBackground':
        this.theme.diffEditorRemovedTextBackground,
      'diffEditor.removedTextBorder': this.theme.diffEditorRemovedTextBorder,
      'editorWidget.background': this.theme.editorWidgetBackground,
      'editorWidget.border': this.theme.editorWidgetBorder,
      'editorSuggestWidget.background':
        this.theme.editorSuggestWidgetBackground,
      'editorSuggestWidget.border': this.theme.editorSuggestWidgetBorder,
      'editorSuggestWidget.foreground':
        this.theme.editorSuggestWidgetForeground,
      'editorSuggestWidget.highlightForeground':
        this.theme.editorSuggestWidgetHighlightForeground,
      'editorSuggestWidget.selectedBackground':
        this.theme.editorSuggestWidgetSelectedBackground,
      'editorHoverWidget.background': this.theme.editorHoverWidgetBackground,
      'editorHoverWidget.border': this.theme.editorHoverWidgetBorder,
      'editorGroup.emptyBackground': this.theme.editorGroupEmptyBackground,
      'editorGroup.border': this.theme.editorGroupBorder,
      'editorGroup.dropBackground': this.theme.editorGroupDropBackground,
      'editorGroupHeader.noTabsBackground':
        this.theme.editorGroupHeaderNoTabsBackground,
      'editorGroupHeader.tabsBackground':
        this.theme.editorGroupHeaderTabsBackground,
      'editorGroupHeader.tabsBorder': this.theme.editorGroupHeaderTabsBorder,
      'editorMarkerNavigation.background': this.theme.editorMarkerNavigationBackground,
      'editorMarkerNavigationError.background': this.theme.editorMarkerNavigationErrorBackground,
      'editorMarkerNavigationWarning.background': this.theme.editorMarkerNavigationWarningBackground,

      // Bracket pair colorization and matching brackets
      'editorBracketHighlight.foreground1':
        this.theme.editorBracketHighlightForeground1,
      'editorBracketHighlight.foreground2':
        this.theme.editorBracketHighlightForeground2,
      'editorBracketHighlight.foreground3':
        this.theme.editorBracketHighlightForeground3,
      'editorBracketHighlight.unexpectedBracket.foreground':
        this.theme.editorBracketHighlightUnexpectedBracketForeground,
      'editorBracketMatch.background': this.theme.editorBracketMatchBackground,
      'editorBracketMatch.border': this.theme.editorBracketMatchBorder,

      // Indent guides
      'editorIndentGuide.background1': this.theme.editorIndentGuideBackground1,
      'editorIndentGuide.activeBackground1':
        this.theme.editorIndentGuideActiveBackground1,

      // Sticky scroll
      'editorStickyScroll.background': this.theme.editorStickyScrollBackground,
      'editorStickyScrollHover.background':
        this.theme.editorStickyScrollHoverBackground,
      'editorStickyScroll.shadow': this.theme.editorStickyScrollShadow,

      // Inline suggestions, hints and markers
      'editorGhostText.foreground': this.theme.editorGhostTextForeground,
      'editorInfo.foreground': this.theme.editorInfoForeground,
      'editorHint.foreground': this.theme.editorHintForeground,
      'editorLightBulb.foreground': this.theme.editorLightBulbForeground,
      'editorLightBulbAutoFix.foreground':
        this.theme.editorLightBulbAutoFixForeground,
      'editorUnicodeHighlight.border': this.theme.editorUnicodeHighlightBorder,

      // Minimap
      'minimap.findMatchHighlight': this.theme.minimapFindMatchHighlight,
      'minimap.selectionHighlight': this.theme.minimapSelectionHighlight,
      'minimapGutter.addedBackground': this.theme.minimapGutterAddedBackground,
      'minimapGutter.modifiedBackground':
        this.theme.minimapGutterModifiedBackground,
      'minimapGutter.deletedBackground':
        this.theme.minimapGutterDeletedBackground,

      // Whole changed lines in the diff editor
      'diffEditor.insertedLineBackground':
        this.theme.diffEditorInsertedLineBackground,
      'diffEditor.removedLineBackground':
        this.theme.diffEditorRemovedLineBackground,
    };
  }
}
