/**
 * Blocks made by indentation (Python, YAML, CoffeeScript): the lines indented under a line form a block.
 * Lines inside brackets or multi-line strings, blank lines and comment-only lines do not decide nesting,
 * as in Python itself; a block ends at its last line of code, so trailing comments stay outside it.
 */
import { trimRegion } from './regions';
import { LineInfo } from './scanner';
import { Region } from './types';

function indentWidth(text: string): number {
  let width = 0;
  for (const c of text) {
    if (c === ' ') {
      width++;
    } else if (c === '\t') {
      width += 4;
    } else {
      break;
    }
  }
  return width;
}

export function indentationRegions(lines: string[], info: LineInfo[]): Region[] {
  const regions: Region[] = [];
  const isContent = (line: number) => lines[line].trim() !== '' && !info[line].commentOnly;
  const decidesNesting = (line: number) => info[line].topLevel && isContent(line);

  const open: { indent: number; start: number; header: number }[] = [];
  let previousIndent = -1;
  let previousLine = -1;
  let lastContent = -1;
  const close = () => {
    const block = open.pop()!;
    if (lastContent >= block.start) {
      const region = trimRegion(lines, { line: block.start, ch: 0 }, { line: lastContent, ch: lines[lastContent].length });
      if (region) {
        const header = lines[block.header];
        regions.push({ ...region, opener: { line: block.header, ch: header.length - header.trimStart().length } });
      }
    }
  };

  for (let line = 0; line < lines.length; line++) {
    if (decidesNesting(line)) {
      const indent = indentWidth(lines[line]);
      while (open.length && open[open.length - 1].indent >= indent) {
        close();
      }
      if (previousIndent >= 0 && indent > previousIndent) {
        open.push({ indent: previousIndent, start: line, header: previousLine });
      }
      previousIndent = indent;
      previousLine = line;
    }
    if (isContent(line)) {
      lastContent = line;
    }
  }
  while (open.length) {
    close();
  }
  return regions;
}
