/**
 * Turns the block tree into boxes drawn line by line. A block's box spans from its first to its last
 * line; each line gets one piece of it, and the pieces join into one rounded box. Pure code with no
 * VS Code imports, so it is unit tested directly.
 *
 * The work is split so scrolling and cursor moves stay cheap: prepareLayout() measures the document once
 * per edit, layoutWindow() lays out only the blocks that reach the visible lines, and focusPieces() lays
 * out the focused block alone, as a layer of its own, so a cursor move never redraws the other boxes.
 */
import { Block } from '../finder';
import { LineMetrics, NO_REPLACEMENTS, Replacements, lineMetrics, shownColumn } from './columns';

/** One line's piece of a box, or a step edge where a box is narrower on its first or last line. */
export interface Piece {
  line: number;
  depth: number;
  /**
   * A piece of the focus layer. The focused block gets a tint, over its own box and under the boxes inside
   * it, and an outline over every box, so an inner box sharing an edge with it cannot hide that edge.
   */
  focused: boolean;
  /** For focus pieces: the outline (true) or the tint (false). */
  outline: boolean;
  kind: 'box' | 'topEdge' | 'bottomEdge';
  /** Left and right edge as a visual column plus a pixel offset. */
  left: number;
  leftPx: number;
  right: number;
  rightPx: number;
  /** For boxes: whether the piece draws the box's top or bottom border (its first or last line). */
  top: boolean;
  bottom: boolean;
}

export interface LayoutSettings {
  /** Deepest block drawn: 0 draws only the whole-file block, -1 draws none. */
  maxDepth: number;
  /** Draw blocks that open and close on the same line. The focus layer draws the focused one either way. */
  singleLineBlocks: boolean;
  /** Draw a box around the whole file (depth 0). */
  fileBlock: boolean;
  /** Draw only the focused block. */
  focusOnly: boolean;
  tabSize: number;
}

/** Space between a box and its content, and the extra room each nesting level adds on the right. */
const INSET_PX = 6;
const RIGHT_PADDING_PX = 3;
const NESTING_GAP_PX = 6;

interface BoxGeometry {
  startColumn: number;
  endColumn: number;
  left: number;
  right: number;
  /** Code follows the content on its last line, as in `  b)`, so that line ends at the content. */
  endsInsideLine: boolean;
}

export interface PreparedLayout {
  lines: string[];
  root: Block;
  settings: LayoutSettings;
  metrics: LineMetrics;
  /** Spans shown as other text, such as masked secrets. */
  replacements: Replacements;
  /** Levels of drawn boxes inside each block, so outer boxes reach further right. */
  nestedLevels: Map<Block, number>;
  /** Filled in as blocks are first drawn. */
  geometry: Map<Block, BoxGeometry>;
}

/** The block's content takes more than one line. */
const isMultiLine = (block: Block) => block.start.line !== block.end.line;

/**
 * The block opens and closes on different lines, as in `call(` / `  a, b);` or an `if` body of one
 * statement: such a block gets a box even when its content fits on one line. Indentation blocks open at
 * the line they are under.
 */
const spansLines = (block: Block) => (block.opener ?? block.start).line !== (block.closerEnd ?? block.end).line;

export function prepareLayout(
  lines: string[],
  root: Block,
  settings: LayoutSettings,
  replacements: Replacements = NO_REPLACEMENTS,
): PreparedLayout {
  const nestedLevels = new Map<Block, number>();
  // The focused block is left out here so moving the cursor never shifts other boxes.
  const isCounted = (block: Block) => block.depth <= settings.maxDepth && (spansLines(block) || settings.singleLineBlocks);
  const count = (block: Block): number => {
    let levels = 0;
    if (block.depth < settings.maxDepth) {
      for (const child of block.children) {
        const inner = count(child);
        if (isCounted(child)) {
          levels = Math.max(levels, inner + 1);
        }
      }
    }
    nestedLevels.set(block, levels);
    return levels;
  };
  count(root);
  const metrics = lineMetrics(lines, settings.tabSize, replacements);
  return { lines, root, settings, metrics, replacements, nestedLevels, geometry: new Map() };
}

function geometryOf(layout: PreparedLayout, block: Block): BoxGeometry {
  let geometry = layout.geometry.get(block);
  if (geometry) {
    return geometry;
  }
  const { lines, metrics, settings, replacements } = layout;
  const { start, end } = block;
  const startColumn = shownColumn(lines, replacements, start.line, start.ch, settings.tabSize);
  const endColumn = shownColumn(lines, replacements, end.line, end.ch, settings.tabSize);
  let left = startColumn;
  let right = endColumn;
  for (let line = start.line + 1; line <= end.line; line++) {
    if (metrics.first[line] >= 0) {
      left = Math.min(left, metrics.first[line]);
    }
  }
  for (let line = start.line; line < end.line; line++) {
    right = Math.max(right, metrics.end[line]);
  }
  const endsInsideLine = isMultiLine(block) && lines[end.line].slice(end.ch).trim() !== '';
  geometry = { startColumn, endColumn, left, right, endsInsideLine };
  layout.geometry.set(block, geometry);
  return geometry;
}

type PieceSink = (block: Block, piece: Omit<Piece, 'depth' | 'focused' | 'outline'>) => void;

/** Adds the pieces of one block's box on lines fromLine to toLine. */
function addBox(layout: PreparedLayout, block: Block, fromLine: number, toLine: number, add: PieceSink): void {
  const { startColumn, endColumn, left, right, endsInsideLine } = geometryOf(layout, block);
  const { start, end } = block;
  const leafRightPx = INSET_PX + RIGHT_PADDING_PX;
  // With only the focused box drawn, no inner box needs room on its right.
  const nested = layout.settings.focusOnly ? 0 : layout.nestedLevels.get(block) ?? 0;
  const rightPx = leafRightPx + nested * NESTING_GAP_PX;

  if (!isMultiLine(block)) {
    add(block, { line: start.line, kind: 'box', left: startColumn, leftPx: -INSET_PX, right: endColumn, rightPx, top: true, bottom: true });
    return;
  }
  const lastRight = endsInsideLine ? endColumn : right;
  const lastRightPx = endsInsideLine ? leafRightPx : rightPx;

  add(block, { line: start.line, kind: 'box', left: startColumn, leftPx: -INSET_PX, right, rightPx, top: true, bottom: false });
  for (let line = Math.max(start.line + 1, fromLine); line < end.line && line <= toLine; line++) {
    add(block, { line, kind: 'box', left, leftPx: -INSET_PX, right, rightPx, top: false, bottom: false });
  }
  add(block, { line: end.line, kind: 'box', left, leftPx: -INSET_PX, right: lastRight, rightPx: lastRightPx, top: false, bottom: true });

  // Steps: the first line starts right of the box's left edge, or the last line ends left of its right edge.
  if (startColumn > left) {
    add(block, { line: start.line + 1, kind: 'topEdge', left, leftPx: -INSET_PX, right: startColumn, rightPx: -INSET_PX, top: false, bottom: false });
  }
  if (endsInsideLine && (endColumn < right || lastRightPx < rightPx)) {
    add(block, { line: end.line - 1, kind: 'bottomEdge', left: endColumn, leftPx: lastRightPx, right, rightPx, top: false, bottom: false });
  }
}

const sink = (pieces: Piece[], focused: boolean, fromLine: number, toLine: number): PieceSink => (block, piece) => {
  if (piece.line < fromLine || piece.line > toLine) {
    return;
  }
  if (!focused) {
    pieces.push({ ...piece, depth: block.depth, focused, outline: false });
    return;
  }
  // Step edges are part of the outline; boxes get both a tint and an outline.
  if (piece.kind === 'box') {
    pieces.push({ ...piece, depth: block.depth, focused, outline: false });
  }
  pieces.push({ ...piece, depth: block.depth, focused, outline: true });
};

/**
 * The boxes on lines fromLine to toLine, without focus: they do not change as the cursor moves. Blocks
 * outside those lines are skipped without being measured. The focus style draws none.
 */
export function layoutWindow(layout: PreparedLayout, fromLine: number, toLine: number): Piece[] {
  const { settings } = layout;
  const pieces: Piece[] = [];
  if (settings.maxDepth < 0 || settings.focusOnly) {
    return pieces;
  }
  const add = sink(pieces, false, fromLine, toLine);
  const isDrawn = (block: Block) =>
    (block.depth > 0 || settings.fileBlock) &&
    block.depth <= settings.maxDepth &&
    (spansLines(block) || settings.singleLineBlocks);

  const visit = (block: Block) => {
    if (isDrawn(block)) {
      addBox(layout, block, fromLine, toLine, add);
    }
    if (block.depth >= settings.maxDepth) {
      return;
    }
    for (const child of block.children) {
      if (child.start.line > toLine) {
        break;
      }
      if (child.end.line >= fromLine) {
        visit(child);
      }
    }
  };
  visit(layout.root);
  return pieces;
}

/** The focus layer on lines fromLine to toLine: the focused block's tint and outline. */
export function focusPieces(layout: PreparedLayout, focused: Block | undefined, fromLine: number, toLine: number): Piece[] {
  const pieces: Piece[] = [];
  if (focused && focused.depth > 0 && focused.depth <= layout.settings.maxDepth) {
    addBox(layout, focused, fromLine, toLine, sink(pieces, true, fromLine, toLine));
  }
  return pieces;
}
