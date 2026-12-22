/**
 * The blocks of a tree-sitter syntax tree, as the same regions the scanner finds: the trimmed content
 * between a block's opening and closing bracket, tag or keyword. Pure code with no VS Code imports.
 *
 * Kept fast for large files: node types are compared by number, classified once per grammar and set of
 * options, and positions are read only for the few nodes a rule uses.
 */
import type { Language, Point, TreeCursor } from '@vscode/tree-sitter-wasm';
import { trimRegion } from '../finder/regions';
import { FinderOptions, Position, Region } from '../finder/types';
import { TreeRules } from './grammars';

/** What a node type means for blocks. Each closing bracket is its opening bracket's kind + 1. */
const enum Kind {
  None,
  OpenCurly,
  CloseCurly,
  OpenRound,
  CloseRound,
  OpenSquare,
  CloseSquare,
  ClosingKeyword,
  Element,
  OpeningTag,
  ClosingTag,
  Body,
}

const BRACKETS: Record<string, Kind> = {
  '{': Kind.OpenCurly,
  '}': Kind.CloseCurly,
  '(': Kind.OpenRound,
  ')': Kind.CloseRound,
  '[': Kind.OpenSquare,
  ']': Kind.CloseSquare,
};

const isOpener = (kind: Kind) => kind === Kind.OpenCurly || kind === Kind.OpenRound || kind === Kind.OpenSquare;

/** Kinds by node type ID, per grammar and options. */
const tables = new WeakMap<Language, Map<string, Uint8Array>>();

function kindTable(language: Language, rules: TreeRules, options: FinderOptions): Uint8Array {
  const key = `${options.curlyBrackets}${options.roundBrackets}${options.squareBrackets}${options.tags}${options.indentation}`;
  let byOptions = tables.get(language);
  if (!byOptions) {
    byOptions = new Map();
    tables.set(language, byOptions);
  }
  let table = byOptions.get(key);
  if (table) {
    return table;
  }
  const allowed = new Set<Kind>([Kind.ClosingKeyword]);
  if (options.curlyBrackets) {
    allowed.add(Kind.OpenCurly).add(Kind.CloseCurly);
  }
  if (options.roundBrackets) {
    allowed.add(Kind.OpenRound).add(Kind.CloseRound);
  }
  if (options.squareBrackets) {
    allowed.add(Kind.OpenSquare).add(Kind.CloseSquare);
  }
  if (options.tags) {
    allowed.add(Kind.Element).add(Kind.OpeningTag).add(Kind.ClosingTag);
  }
  if (options.indentation) {
    allowed.add(Kind.Body);
  }
  const elements = new Set(rules.elementNodes);
  const bodies = new Set(rules.bodyNodes);
  const keywords = new Set(rules.closingKeywords);

  table = new Uint8Array(language.nodeTypeCount);
  for (let id = 0; id < table.length; id++) {
    const type = language.nodeTypeForId(id) ?? '';
    let kind = Kind.None;
    if (!language.nodeTypeIsNamed(id)) {
      kind = BRACKETS[type] ?? (keywords.has(type) ? Kind.ClosingKeyword : Kind.None);
    } else if (elements.has(type)) {
      kind = Kind.Element;
    } else if (elements.size > 0 && type.endsWith('opening_element')) {
      kind = Kind.OpeningTag;
    } else if (elements.size > 0 && type.endsWith('closing_element')) {
      kind = Kind.ClosingTag;
    } else if (bodies.has(type)) {
      kind = Kind.Body;
    }
    table[id] = allowed.has(kind) ? kind : Kind.None;
  }
  byOptions.set(key, table);
  return table;
}

/** A child a rule may use: its kind and, when it has one, where it is. */
interface Child {
  kind: Kind;
  isMissing: boolean;
  start?: Point;
  end?: Point;
}

const NONE: Child = { kind: Kind.None, isMissing: false };

const position = (point: Point): Position => ({ line: point.row, ch: point.column });

export function treeRegions(
  cursor: TreeCursor,
  lines: string[],
  language: Language,
  rules: TreeRules,
  options: FinderOptions,
): Region[] {
  const table = kindTable(language, rules, options);
  const regions: Region[] = [];
  const hasBodies = table.includes(Kind.Body);

  const add = (from: Position, to: Position, opener: Position, closerEnd?: Position) => {
    const region = trimRegion(lines, from, to);
    if (region) {
      regions.push({ ...region, opener, ...(closerEnd ? { closerEnd } : {}) });
    }
  };

  const child = (): Child => {
    const kind = table[cursor.nodeTypeId] as Kind;
    return kind === Kind.None
      ? NONE
      : { kind, isMissing: cursor.nodeIsMissing, start: cursor.startPosition, end: cursor.endPosition };
  };

  /**
   * Visits the subtree under the cursor, children first, and leaves the cursor where it was. parentStart
   * is read only for grammars with body nodes, whose header is their parent's first line.
   */
  const visit = (parentStart: Point | undefined): void => {
    const kind = table[cursor.nodeTypeId] as Kind;
    const start = hasBodies ? cursor.startPosition : undefined;
    if (!cursor.gotoFirstChild()) {
      return;
    }
    const first = child();
    let last = first;
    let count = 1;
    visit(start);
    while (cursor.gotoNextSibling()) {
      last = child();
      count++;
      visit(start);
    }
    cursor.gotoParent();
    if (count < 2 && kind !== Kind.Body) {
      return;
    }

    if (isOpener(first.kind) && last.kind === first.kind + 1 && !last.isMissing) {
      add(position(first.end!), position(last.start!), position(first.start!), position(last.end!));
    } else if (kind === Kind.Element && first.kind === Kind.OpeningTag && last.kind === Kind.ClosingTag && !last.isMissing) {
      add(position(first.end!), position(last.start!), position(first.start!), position(last.end!));
    } else if (kind === Kind.Body) {
      const own = cursor.startPosition;
      add(position(own), position(cursor.endPosition), position(parentStart ?? own));
    } else if (last.kind === Kind.ClosingKeyword && !last.isMissing) {
      const own = cursor.startPosition;
      add({ line: own.row, ch: lines[own.row]?.length ?? 0 }, position(last.start!), position(own), position(last.end!));
    }
  };

  visit(undefined);
  return regions;
}
