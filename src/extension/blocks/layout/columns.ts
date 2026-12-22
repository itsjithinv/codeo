/**
 * Visual columns: character positions as the editor draws them, with tabs expanded and with spans other
 * features replace on screen (such as masked secrets) counted at their shown length.
 */

/** A span of a line that the editor shows as other text of the given length. */
export interface ReplacedSpan {
  start: number;
  end: number;
  length: number;
}

/** Replaced spans per line, each line's sorted by start. */
export type Replacements = ReadonlyMap<number, readonly ReplacedSpan[]>;

export const NO_REPLACEMENTS: Replacements = new Map();

/** The line as shown: each replaced span becomes that many visible characters. */
function shownText(text: string, spans: readonly ReplacedSpan[] | undefined): string {
  if (!spans) {
    return text;
  }
  let shown = '';
  let from = 0;
  for (const span of spans) {
    shown += text.slice(from, span.start) + '*'.repeat(span.length);
    from = span.end;
  }
  return shown + text.slice(from);
}

/** Where a character of the line lands in the shown line; inside a replaced span, just after it. */
function shownCh(ch: number, spans: readonly ReplacedSpan[] | undefined): number {
  let shift = 0;
  for (const span of spans ?? []) {
    if (span.start >= ch) {
      break;
    }
    if (span.end > ch) {
      return span.start + shift + span.length;
    }
    shift += span.length - (span.end - span.start);
  }
  return ch + shift;
}

export function visualColumn(text: string, ch: number, tabSize: number): number {
  let column = 0;
  for (let i = 0; i < ch && i < text.length; i++) {
    column = text[i] === '\t' ? column + tabSize - (column % tabSize) : column + 1;
  }
  return column;
}

/** The visual column of a character of a line, with replaced spans at their shown length. */
export function shownColumn(lines: string[], replacements: Replacements, line: number, ch: number, tabSize: number): number {
  const spans = replacements.get(line);
  return spans ? visualColumn(shownText(lines[line], spans), shownCh(ch, spans), tabSize) : visualColumn(lines[line], ch, tabSize);
}

/** Per line, the visual column of the first visible character (-1 if blank) and just after the last. */
export interface LineMetrics {
  first: number[];
  end: number[];
}

export function lineMetrics(lines: string[], tabSize: number, replacements: Replacements = NO_REPLACEMENTS): LineMetrics {
  const first: number[] = new Array(lines.length);
  const end: number[] = new Array(lines.length);
  for (let line = 0; line < lines.length; line++) {
    const text = shownText(lines[line], replacements.get(line));
    const start = text.search(/\S/);
    first[line] = start < 0 ? -1 : visualColumn(text, start, tabSize);
    end[line] = start < 0 ? 0 : visualColumn(text, text.trimEnd().length, tabSize);
  }
  return { first, end };
}
