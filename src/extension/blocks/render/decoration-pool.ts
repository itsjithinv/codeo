/**
 * Owns the decoration types that draw the pieces. Equal pieces share one type (its key is the piece's
 * CSS), so a block's middle lines cost one type however long the block is. Only what changed is sent to
 * VS Code.
 *
 * Creating or disposing a type adds or removes a CSS rule in the editor, which restyles it, so types no
 * editor uses any more are kept for a while: moving the cursor back and forth between blocks reuses them.
 */
import * as vscode from 'vscode';

/** Unused types kept for reuse; past this, the least recently used are disposed. */
const SPARE_TYPES = 200;

export class DecorationPool implements vscode.Disposable {
  private readonly types = new Map<string, vscode.TextEditorDecorationType>();
  /** Keys of types no editor uses, least recently used first. */
  private readonly spare = new Set<string>();
  /** Per editor: the lines applied per key, joined into a string to compare cheaply. */
  private readonly applied = new Map<vscode.TextEditor, Map<string, string>>();

  /**
   * Makes the editor show exactly these ranges per key. With resend, every key is sent again: needed after
   * an edit, because VS Code has already moved the old ranges with the text.
   */
  apply(editor: vscode.TextEditor, wanted: Map<string, vscode.Range[]>, resend: boolean): void {
    const previous = this.applied.get(editor) ?? new Map<string, string>();
    const next = new Map<string, string>();
    for (const [key, ranges] of wanted) {
      const lines = ranges.map(range => range.start.line).join(',');
      next.set(key, lines);
      if (resend || previous.get(key) !== lines) {
        editor.setDecorations(this.typeFor(key), ranges);
      }
    }
    for (const key of previous.keys()) {
      const type = this.types.get(key);
      if (type && !next.has(key)) {
        editor.setDecorations(type, []);
      }
    }
    this.applied.set(editor, next);
  }

  /** Forgets editors no longer visible, then keeps the types none of the rest use as spares. */
  prune(visible: ReadonlySet<vscode.TextEditor>): void {
    for (const editor of this.applied.keys()) {
      if (!visible.has(editor)) {
        this.applied.delete(editor);
      }
    }
    const used = new Set<string>();
    this.applied.forEach(keys => keys.forEach((_, key) => used.add(key)));
    for (const key of this.types.keys()) {
      if (!used.has(key) && !this.spare.has(key)) {
        this.spare.add(key);
      }
    }
    for (const key of this.spare) {
      if (this.spare.size <= SPARE_TYPES) {
        break;
      }
      this.types.get(key)?.dispose();
      this.types.delete(key);
      this.spare.delete(key);
    }
  }

  private typeFor(key: string): vscode.TextEditorDecorationType {
    this.spare.delete(key);
    let type = this.types.get(key);
    if (!type) {
      type = vscode.window.createTextEditorDecorationType({
        rangeBehavior: vscode.DecorationRangeBehavior.ClosedClosed,
        // The empty text is the element; the text decoration carries its CSS.
        before: { contentText: '', textDecoration: `none; ${key}` },
      });
      this.types.set(key, type);
    }
    return type;
  }

  /** Removes every piece from every editor. */
  clear(): void {
    this.types.forEach(type => type.dispose());
    this.types.clear();
    this.spare.clear();
    this.applied.clear();
  }

  dispose(): void {
    this.clear();
  }
}
