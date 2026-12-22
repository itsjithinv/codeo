/**
 * Block highlighting: draws a rounded box behind each nested block of code, shaded by depth in the colors
 * of the Codeo theme in use, and outlines the block the cursor is in.
 *
 * Kept light on purpose: documents are rescanned only after typing pauses, only the visible lines (plus a
 * margin) are laid out, and only changed decorations are sent to VS Code. The focus is a layer of its own
 * over the boxes, so a cursor move that changes the focused block re-lays out and resends only that layer;
 * the boxes stay as they are. Nothing is drawn while a non-Codeo theme is in use.
 */
import * as vscode from 'vscode';
import { Block, focusedBlock, sameRegion } from './finder';
import { PreparedLayout, Piece, focusPieces, layoutWindow } from './layout/layout';
import { MaskSource, maskLensLines, maskReplacements } from './masked-text';
import { DocumentBlocks } from './document-blocks';
import { offerRecommendedSettings } from './recommended-settings';
import { DecorationPool } from './render/decoration-pool';
import { PieceStyle, pieceCss } from './render/piece-style';
import { BlockSettings, SECTION, readBlockSettings } from './settings';
import { SyntaxTrees } from './syntax-tree/syntax-trees';
import { CodeoVariant, activeCodeoVariant } from './theme';

/** Lines laid out above and below the visible ones, so short scrolls need no redraw. */
const LINE_MARGIN = 100;
/**
 * After an edit, boxes are redrawn once typing pauses for a time in proportion to how long the file takes
 * to scan: small files redraw almost at once, large ones wait so typing stays smooth.
 */
const EDIT_DELAY_MIN_MS = 25;
const EDIT_DELAY_MAX_MS = 300;
const EDIT_DELAY_PER_SCAN_MS = 8;
const MOVE_DELAY_MS = 30;

interface EditorView {
  fromLine: number;
  toLine: number;
  focused: Block | undefined;
  /** The layout and style the boxes were drawn from, and their ranges: reused while both stay the same. */
  layout: PreparedLayout;
  styleKey: string;
  boxes: Map<string, vscode.Range[]>;
}

export class BlockHighlighter implements vscode.Disposable {
  private settings: BlockSettings = readBlockSettings();
  private variant: CodeoVariant | undefined;
  private readonly trees: SyntaxTrees;
  private readonly documents: DocumentBlocks;
  private readonly pool = new DecorationPool();
  private readonly views = new Map<vscode.TextEditor, EditorView>();
  private readonly disposables: vscode.Disposable[] = [];
  private editTimer: ReturnType<typeof setTimeout> | undefined;
  private moveTimer: ReturnType<typeof setTimeout> | undefined;
  private readonly movedEditors = new Set<vscode.TextEditor>();

  constructor(
    private readonly context: vscode.ExtensionContext,
    private readonly masks?: MaskSource,
  ) {
    this.trees = new SyntaxTrees(context.extensionUri);
    this.documents = new DocumentBlocks(this.settings, this.trees);
    this.disposables.push(
      this.trees,
      // Until a grammar loads, its language shows the scanner's blocks; redraw them from syntax trees.
      this.trees.onDidLoadLanguage(() => {
        this.documents.reset();
        this.redraw(undefined, true);
      }),
      // The theme is checked again here too: a theme set in workspace settings can load after this starts,
      // without an event when it is of the same kind (light or dark) as the one before.
      vscode.window.onDidChangeVisibleTextEditors(() => {
        this.updateVariant();
        this.redraw();
      }),
      vscode.window.onDidChangeActiveColorTheme(() => this.updateVariant()),
      vscode.window.onDidChangeTextEditorSelection(e => this.onMove(e.textEditor)),
      vscode.window.onDidChangeTextEditorVisibleRanges(e => this.onMove(e.textEditor)),
      vscode.window.onDidChangeTextEditorOptions(e => this.redraw([e.textEditor], true)),
      vscode.workspace.onDidChangeTextDocument(e => this.onEdit(e)),
      vscode.workspace.onDidCloseTextDocument(document => this.documents.forget(document)),
      vscode.workspace.onDidChangeConfiguration(e => this.onConfiguration(e)),
    );
    if (masks) {
      // Only boxes on lines whose masks changed move, so this sends little.
      this.disposables.push(masks.onDidChangeMasks(() => this.redraw()));
    }
    this.updateVariant();
  }

  private get active(): boolean {
    return this.variant !== undefined;
  }

  /** Draws only while a Codeo theme is in use. */
  private updateVariant(): void {
    const variant = activeCodeoVariant();
    if (variant === this.variant) {
      return;
    }
    this.variant = variant;
    if (!variant) {
      this.pool.clear();
      this.views.clear();
      return;
    }
    this.redraw(undefined, true);
    void offerRecommendedSettings(this.context);
  }

  private onConfiguration(e: vscode.ConfigurationChangeEvent): void {
    if (e.affectsConfiguration(SECTION)) {
      this.settings = readBlockSettings();
      this.documents.setSettings(this.settings);
      this.redraw(undefined, true);
    } else if (e.affectsConfiguration('workbench.colorTheme') || e.affectsConfiguration('workbench.preferredDarkColorTheme') ||
      e.affectsConfiguration('workbench.preferredLightColorTheme') || e.affectsConfiguration('workbench.autoDetectColorScheme')) {
      this.updateVariant();
    } else if (e.affectsConfiguration('editor.letterSpacing') || e.affectsConfiguration('editor.codeLens')) {
      this.redraw(undefined, true);
    }
  }

  private onEdit(e: vscode.TextDocumentChangeEvent): void {
    if (!this.active || e.contentChanges.length === 0) {
      return;
    }
    if (!vscode.window.visibleTextEditors.some(editor => editor.document === e.document)) {
      return;
    }
    const scanMs = this.documents.lastScanMs(e.document);
    const delay = Math.min(EDIT_DELAY_MAX_MS, Math.max(EDIT_DELAY_MIN_MS, scanMs * EDIT_DELAY_PER_SCAN_MS));
    clearTimeout(this.editTimer);
    this.editTimer = setTimeout(() => this.redraw(undefined, true), delay);
  }

  private onMove(editor: vscode.TextEditor): void {
    if (!this.active) {
      return;
    }
    this.movedEditors.add(editor);
    clearTimeout(this.moveTimer);
    this.moveTimer = setTimeout(() => {
      const moved = [...this.movedEditors].filter(e => this.needsRedraw(e));
      this.movedEditors.clear();
      if (moved.length > 0) {
        this.redraw(moved);
      }
    }, MOVE_DELAY_MS);
  }

  /** After a cursor move or scroll: whether the focused block changed or the view left the laid-out lines. */
  private needsRedraw(editor: vscode.TextEditor): boolean {
    const view = this.views.get(editor);
    const entry = this.documents.get(editor.document);
    if (!view || !entry?.root) {
      return !!entry?.root;
    }
    const { first, last } = visibleLines(editor);
    if (first < view.fromLine || last > view.toLine) {
      return true;
    }
    return !sameRegion(this.focusedIn(editor, entry.lines, entry.root), view.focused);
  }

  private focusedIn(editor: vscode.TextEditor, lines: string[], root: Block): Block | undefined {
    if (!this.settings.highlightFocused && this.settings.style !== 'focus') {
      return undefined;
    }
    const cursor = editor.selection.active;
    return focusedBlock(lines, root, { line: cursor.line, ch: cursor.character });
  }

  /**
   * Redraws the given editors (all visible ones by default). With resend, every decoration is sent again,
   * which edits and setting changes need.
   */
  private redraw(editors: readonly vscode.TextEditor[] = vscode.window.visibleTextEditors, resend = false): void {
    if (!this.active) {
      return;
    }
    const visible = new Set(vscode.window.visibleTextEditors);
    for (const editor of editors) {
      if (visible.has(editor)) {
        if (resend) {
          // Edits and setting changes redraw the boxes too, not just the focus.
          this.views.delete(editor);
        }
        this.pool.apply(editor, this.wanted(editor), resend);
      }
    }
    for (const editor of this.views.keys()) {
      if (!visible.has(editor)) {
        this.views.delete(editor);
      }
    }
    this.pool.prune(visible);
  }

  /** The ranges an editor should show, per decoration key. */
  private wanted(editor: vscode.TextEditor): Map<string, vscode.Range[]> {
    const wanted = new Map<string, vscode.Range[]>();
    const entry = this.documents.get(editor.document);
    const tabSize = typeof editor.options.tabSize === 'number' ? editor.options.tabSize : 4;
    const layout = entry && this.documents.layoutOf(entry, tabSize, maskReplacements(this.masks, editor.document));
    if (!entry?.root || !layout) {
      this.views.delete(editor);
      return wanted;
    }
    const { first, last } = visibleLines(editor);
    const focused = this.focusedIn(editor, entry.lines, entry.root);
    const style: PieceStyle = {
      letterSpacing: vscode.workspace.getConfiguration('editor', editor.document).get<number>('letterSpacing', 0),
      settings: this.settings,
      variant: this.variant!,
    };
    const lensLines = maskLensLines(this.masks, editor.document);
    const styleKey = `${style.variant} ${style.letterSpacing} ${[...lensLines].join(',')}`;

    // A cursor move inside the laid-out lines keeps the boxes; only the focus layer is laid out again.
    let view = this.views.get(editor);
    if (!view || view.layout !== layout || view.styleKey !== styleKey || first < view.fromLine || last > view.toLine) {
      const fromLine = Math.max(0, first - LINE_MARGIN);
      const toLine = last + LINE_MARGIN;
      view = { fromLine, toLine, focused, layout, styleKey, boxes: rangesByCss(layoutWindow(layout, fromLine, toLine), style, lensLines) };
    }
    view.focused = focused;
    this.views.set(editor, view);

    for (const [key, ranges] of view.boxes) {
      wanted.set(key, ranges);
    }
    for (const [key, ranges] of rangesByCss(focusPieces(layout, focused, view.fromLine, view.toLine), style, lensLines)) {
      wanted.set(key, [...(wanted.get(key) ?? []), ...ranges]);
    }
    return wanted;
  }

  dispose(): void {
    clearTimeout(this.editTimer);
    clearTimeout(this.moveTimer);
    this.pool.dispose();
    this.disposables.forEach(d => d.dispose());
  }
}

/** Pieces grouped by their CSS, each as a range at the start of its line. Lines in lensLines have links above. */
function rangesByCss(pieces: Piece[], style: PieceStyle, lensLines: ReadonlySet<number>): Map<string, vscode.Range[]> {
  const byCss = new Map<string, vscode.Range[]>();
  for (const piece of pieces) {
    const key = pieceCss(piece, style, lensLines.has(piece.line));
    const ranges = byCss.get(key) ?? [];
    ranges.push(new vscode.Range(piece.line, 0, piece.line, 0));
    byCss.set(key, ranges);
  }
  return byCss;
}

function visibleLines(editor: vscode.TextEditor): { first: number; last: number } {
  const ranges = editor.visibleRanges;
  if (ranges.length === 0) {
    return { first: 0, last: 0 };
  }
  return { first: ranges[0].start.line, last: ranges[ranges.length - 1].end.line };
}
