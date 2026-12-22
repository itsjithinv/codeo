/**
 * Tree-sitter syntax trees of open documents, for the languages in GRAMMARS.
 *
 * Kept light: the runtime and each grammar load only when a document in that language is first drawn
 * (until then the scanner's blocks are shown), edits are passed to the old tree so each reparse only
 * redoes the changed part, and a document's tree is freed when it closes. Files are read through
 * vscode.workspace.fs, so the same code works in desktop VS Code and in the browser.
 */
import * as vscode from 'vscode';
import type { Language, Parser, Tree } from '@vscode/tree-sitter-wasm';
import { FinderOptions, Region } from '../finder';
import { GRAMMARS, Grammar, RUNTIME_WASM } from './grammars';
import { treeRegions } from './tree-regions';

type TreeSitter = typeof import('@vscode/tree-sitter-wasm');

interface DocumentTree {
  /** The document version the tree matches, edits included. */
  version: number;
  tree: Tree;
  /** Edits were passed to the tree since it was parsed, so it must be reparsed before use. */
  edited: boolean;
}

export class SyntaxTrees implements vscode.Disposable {
  private runtime: Promise<TreeSitter> | undefined;
  private parser: Parser | undefined;
  /** Loaded grammars by file name; a failed one stays undefined so it is not retried. */
  private readonly languages = new Map<string, Language | undefined>();
  private readonly loading = new Map<string, Promise<void>>();
  private readonly trees = new Map<string, DocumentTree>();
  private readonly loaded = new vscode.EventEmitter<void>();
  /** Fires when a grammar finishes loading, so documents in its language can be redrawn from their trees. */
  readonly onDidLoadLanguage = this.loaded.event;
  private readonly disposables: vscode.Disposable[] = [this.loaded];

  constructor(private readonly extensionUri: vscode.Uri) {
    this.disposables.push(
      vscode.workspace.onDidChangeTextDocument(e => this.onEdit(e)),
      vscode.workspace.onDidCloseTextDocument(document => this.forget(document)),
    );
  }

  /**
   * The block regions of the document from its syntax tree, or undefined when there is none yet: the
   * language has no grammar, its grammar is still loading (loading starts here), or parsing failed.
   */
  regions(document: vscode.TextDocument, text: string, lines: string[], options: FinderOptions): Region[] | undefined {
    const grammar = GRAMMARS[document.languageId];
    const language = grammar && this.languages.get(grammar.wasm);
    if (!grammar || !language || !this.parser) {
      if (grammar) {
        void this.load(grammar);
      }
      return undefined;
    }
    try {
      const tree = this.treeOf(document, text, language);
      const cursor = tree.walk();
      try {
        return treeRegions(cursor, lines, language, grammar.rules, options);
      } finally {
        cursor.delete();
      }
    } catch {
      // Very deep nesting can overflow the walk; the scanner handles such a file instead.
      this.forget(document);
      return undefined;
    }
  }

  private treeOf(document: vscode.TextDocument, text: string, language: Language): Tree {
    const key = document.uri.toString();
    const entry = this.trees.get(key);
    if (entry && entry.version === document.version && !entry.edited) {
      return entry.tree;
    }
    const parser = this.parser!;
    parser.setLanguage(language);
    const old = entry && entry.version === document.version && entry.tree.language === language ? entry.tree : undefined;
    const tree = parser.parse(text, old);
    entry?.tree.delete();
    if (!tree) {
      this.trees.delete(key);
      throw new Error('parse failed');
    }
    this.trees.set(key, { version: document.version, tree, edited: false });
    return tree;
  }

  /**
   * Passes an edit to the document's tree so the next parse reuses everything outside it. Edits with
   * several changes (multiple cursors) drop the tree instead: a full reparse is simpler than ordering them.
   */
  private onEdit(e: vscode.TextDocumentChangeEvent): void {
    const key = e.document.uri.toString();
    const entry = this.trees.get(key);
    if (!entry || e.contentChanges.length === 0) {
      return;
    }
    if (e.contentChanges.length > 1 || entry.version !== e.document.version - 1) {
      this.forget(e.document);
      return;
    }
    const change = e.contentChanges[0];
    const inserted = change.text.split('\n');
    const lastLine = inserted[inserted.length - 1];
    const { start, end } = change.range;
    entry.tree.edit({
      startIndex: change.rangeOffset,
      oldEndIndex: change.rangeOffset + change.rangeLength,
      newEndIndex: change.rangeOffset + change.text.length,
      startPosition: { row: start.line, column: start.character },
      oldEndPosition: { row: end.line, column: end.character },
      newEndPosition:
        inserted.length === 1
          ? { row: start.line, column: start.character + lastLine.length }
          : { row: start.line + inserted.length - 1, column: lastLine.length },
    });
    entry.version = e.document.version;
    entry.edited = true;
  }

  private forget(document: vscode.TextDocument): void {
    const key = document.uri.toString();
    this.trees.get(key)?.tree.delete();
    this.trees.delete(key);
  }

  /** Loads the runtime (once) and a grammar, then fires onDidLoadLanguage. */
  private load(grammar: Grammar): Promise<void> {
    let loading = this.loading.get(grammar.wasm);
    if (!loading) {
      loading = (async () => {
        try {
          const treeSitter = await this.loadRuntime();
          const language = await treeSitter.Language.load(await this.read(grammar.wasm));
          this.languages.set(grammar.wasm, language);
          this.loaded.fire();
        } catch (error) {
          // Without the grammar the scanner keeps drawing this language's blocks.
          console.warn(`Codeo: could not load ${grammar.wasm}; block highlighting uses its scanner instead.`, error);
          this.languages.set(grammar.wasm, undefined);
        }
      })();
      this.loading.set(grammar.wasm, loading);
    }
    return loading;
  }

  private loadRuntime(): Promise<TreeSitter> {
    this.runtime ??= (async () => {
      // Imported here, not at the top, so the runtime's code runs only once a grammar is needed.
      const treeSitter = await import('@vscode/tree-sitter-wasm');
      await treeSitter.Parser.init({ wasmBinary: await this.read(RUNTIME_WASM) } as never);
      this.parser = new treeSitter.Parser();
      return treeSitter;
    })();
    return this.runtime;
  }

  private read(file: string): Thenable<Uint8Array> {
    return vscode.workspace.fs.readFile(vscode.Uri.joinPath(this.extensionUri, 'dist', 'wasm', file));
  }

  dispose(): void {
    for (const entry of this.trees.values()) {
      entry.tree.delete();
    }
    this.trees.clear();
    this.parser?.delete();
    this.disposables.forEach(d => d.dispose());
  }
}
