/**
 * The block tree and measured layout of each open document, kept until the document changes, so cursor
 * moves and scrolling never rescan the text.
 */
import * as vscode from 'vscode';
import { Block, buildTree, findBlocks } from './finder';
import { Replacements } from './layout/columns';
import { PreparedLayout, prepareLayout } from './layout/layout';
import { replacementsKey } from './masked-text';
import { BlockSettings } from './settings';
import { SyntaxTrees } from './syntax-tree/syntax-trees';

const SKIPPED_SCHEMES = new Set(['output', 'debug', 'vscode-scm', 'comment', 'vscode-terminal', 'walkThroughSnippet']);

export interface DocumentEntry {
  version: number;
  /** How long finding the blocks took, so the next rescan after an edit can wait in proportion. */
  scanMs: number;
  lines: string[];
  root: Block | undefined;
  layout?: PreparedLayout;
  /** The masked spans the layout was measured with. */
  layoutKey?: string;
}

export class DocumentBlocks {
  private readonly entries = new Map<string, DocumentEntry>();

  constructor(
    private settings: BlockSettings,
    private readonly trees?: SyntaxTrees,
  ) {}

  /** New settings change what counts as a block, so everything is rescanned. */
  setSettings(settings: BlockSettings): void {
    this.settings = settings;
    this.entries.clear();
  }

  /** Forgets every document's blocks, such as when a grammar loads and can replace the scanner's. */
  reset(): void {
    this.entries.clear();
  }

  /** The document's blocks, or undefined when it is skipped (excluded language, too large, an output panel). */
  get(document: vscode.TextDocument): DocumentEntry | undefined {
    if (SKIPPED_SCHEMES.has(document.uri.scheme) || this.settings.excludedLanguages.includes(document.languageId)) {
      return undefined;
    }
    const key = document.uri.toString();
    const cached = this.entries.get(key);
    if (cached && cached.version === document.version) {
      return cached;
    }
    const text = document.getText();
    if (text.length > this.settings.maxFileSize * 1024) {
      return undefined;
    }
    const started = performance.now();
    const lines = text.split(/\r?\n/);
    const { finder, parser } = this.settings;
    const regions = parser === 'treeSitter' ? this.trees?.regions(document, text, lines, finder) : undefined;
    const root = regions ? buildTree(lines, regions) : findBlocks(lines, document.languageId, finder);
    const entry: DocumentEntry = { version: document.version, scanMs: performance.now() - started, lines, root };
    this.entries.set(key, entry);
    return entry;
  }

  /** The measured layout of an entry, made once per document version, tab size and set of masked spans. */
  layoutOf(entry: DocumentEntry, tabSize: number, replacements: Replacements): PreparedLayout | undefined {
    if (!entry.root) {
      return undefined;
    }
    const key = replacementsKey(replacements);
    if (!entry.layout || entry.layout.settings.tabSize !== tabSize || entry.layoutKey !== key) {
      entry.layoutKey = key;
      const { maxDepth, singleLineBlocks, fileBlock, style } = this.settings;
      entry.layout = prepareLayout(entry.lines, entry.root, {
        maxDepth,
        singleLineBlocks,
        fileBlock,
        focusOnly: style === 'focus',
        tabSize,
      }, replacements);
    }
    return entry.layout;
  }

  /** How long the document's last scan took, or 0 if it has none. */
  lastScanMs(document: vscode.TextDocument): number {
    return this.entries.get(document.uri.toString())?.scanMs ?? 0;
  }

  forget(document: vscode.TextDocument): void {
    this.entries.delete(document.uri.toString());
  }
}
