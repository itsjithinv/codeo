/** Shapes shared by the block finder, the layout and the highlighter. */

export interface Position {
  line: number;
  /** Character index in the line (not the visual column). */
  ch: number;
}

/** A block's content trimmed of whitespace: from its first visible character to just after its last one. */
export interface Region {
  start: Position;
  end: Position;
  /** Where the opening bracket or tag starts; for indentation blocks, the start of the line they are under. */
  opener?: Position;
  /** Just after the closing bracket or end tag. Indentation blocks have none. */
  closerEnd?: Position;
}

export interface Block extends Region {
  /** 0 is the whole file; 1 is a block at the top level of the file, and so on. */
  depth: number;
  children: Block[];
}

/** Which constructs make blocks. */
export interface FinderOptions {
  curlyBrackets: boolean;
  roundBrackets: boolean;
  squareBrackets: boolean;
  tags: boolean;
  indentation: boolean;
}

export const ALL_KINDS: FinderOptions = {
  curlyBrackets: true,
  roundBrackets: true,
  squareBrackets: true,
  tags: true,
  indentation: true,
};

export const comparePositions = (a: Position, b: Position): number => a.line - b.line || a.ch - b.ch;

export const sameRegion = (a: Region | undefined, b: Region | undefined): boolean =>
  a === b || (!!a && !!b && comparePositions(a.start, b.start) === 0 && comparePositions(a.end, b.end) === 0);
