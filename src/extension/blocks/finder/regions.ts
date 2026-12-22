import { Position, Region } from './types';

const isBlank = (c: string | undefined) => c === ' ' || c === '\t';

/** The part of [from, to) between its first and last visible character, or undefined if all whitespace. */
export function trimRegion(lines: string[], from: Position, to: Position): Region | undefined {
  let start: Position | undefined;
  for (let line = from.line; line <= to.line && !start; line++) {
    const text = lines[line];
    const stop = line === to.line ? to.ch : text.length;
    for (let ch = line === from.line ? from.ch : 0; ch < stop; ch++) {
      if (!isBlank(text[ch])) {
        start = { line, ch };
        break;
      }
    }
  }
  if (!start) {
    return undefined;
  }
  for (let line = to.line; line >= start.line; line--) {
    const text = lines[line];
    const begin = line === start.line ? start.ch : 0;
    for (let ch = (line === to.line ? to.ch : text.length) - 1; ch >= begin; ch--) {
      if (!isBlank(text[ch])) {
        return { start, end: { line, ch: ch + 1 } };
      }
    }
  }
  return undefined;
}

/** The whole document trimmed: the region of the depth-0 block. */
export function fileRegion(lines: string[]): Region | undefined {
  const last = lines.length - 1;
  return last < 0 ? undefined : trimRegion(lines, { line: 0, ch: 0 }, { line: last, ch: lines[last].length });
}
