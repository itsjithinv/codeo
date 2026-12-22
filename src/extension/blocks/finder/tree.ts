/** Nesting found regions into the block tree, and finding the block at a position. */
import { fileRegion } from './regions';
import { Block, Position, Region, comparePositions, sameRegion } from './types';

/** Nests regions under the whole-file block. Duplicates and regions that cross others are dropped. */
export function buildTree(lines: string[], regions: Region[]): Block | undefined {
  const file = fileRegion(lines);
  if (!file) {
    return undefined;
  }
  const root: Block = { ...file, depth: 0, children: [] };
  const sorted = [...regions].sort((a, b) => comparePositions(a.start, b.start) || comparePositions(b.end, a.end));
  const stack: Block[] = [root];
  let previous: Region | undefined;
  for (const region of sorted) {
    if (sameRegion(previous, region)) {
      continue;
    }
    while (stack.length > 1 && comparePositions(stack[stack.length - 1].end, region.start) <= 0) {
      stack.pop();
    }
    const parent = stack[stack.length - 1];
    if (comparePositions(region.end, parent.end) > 0) {
      // Starts inside the parent but ends after it: the two cross, which nesting cannot show.
      continue;
    }
    const block: Block = { ...region, depth: parent.depth + 1, children: [] };
    parent.children.push(block);
    stack.push(block);
    previous = region;
  }
  return root;
}

/**
 * Whether the position lies in the block: on one of its lines, where on its first and last line only the
 * part from its content on counts when other code shares the line.
 */
export function blockContains(lines: string[], block: Region, position: Position): boolean {
  const { start, end } = block;
  if (position.line < start.line || position.line > end.line) {
    return false;
  }
  if (position.line === start.line && position.ch < start.ch && lines[start.line].slice(0, start.ch).trim() !== '') {
    return false;
  }
  if (position.line === end.line && position.ch > end.ch && lines[end.line].slice(end.ch).trim() !== '') {
    return false;
  }
  return true;
}

/**
 * Whether the position is on the block's header: from the line of its opening bracket, tag or header line
 * to its content, and from its content to its closing bracket; a block on one line holds only its own
 * brackets. On the opening line, code after a block from
 * earlier lines that closes there, as in "} else {", belongs to the new block.
 */
function headerContains(previous: Block | undefined, block: Block, position: Position): boolean {
  const opener = block.opener ?? block.start;
  const last = block.closerEnd ?? block.end;
  if (position.line < opener.line || position.line > last.line) {
    return false;
  }
  // A block that opens and closes on one line, as in "push(payment);", holds only its own brackets.
  if (opener.line === last.line && (position.ch < opener.ch || position.ch > last.ch)) {
    return false;
  }
  if (position.line === opener.line && previous) {
    const previousEnd = previous.closerEnd ?? previous.end;
    const previousStart = previous.opener ?? previous.start;
    if (previousStart.line < opener.line && previousEnd.line === opener.line && position.ch < previousEnd.ch) {
      return false;
    }
  }
  return true;
}

/**
 * The deepest block holding the position, or undefined if only the whole file does. A position inside a
 * block's content wins; otherwise one on a block's header line or closing line selects that block, so
 * clicking "for (…) {" focuses the loop.
 */
export function focusedBlock(lines: string[], root: Block, position: Position): Block | undefined {
  let found: Block | undefined;
  let level = root.children;
  for (;;) {
    let next = level.find(child => blockContains(lines, child, position));
    if (!next) {
      for (let i = level.length - 1; i >= 0 && !next; i--) {
        if (headerContains(level[i - 1], level[i], position)) {
          next = level[i];
        }
      }
    }
    if (!next) {
      return found;
    }
    found = next;
    level = next.children;
  }
}
