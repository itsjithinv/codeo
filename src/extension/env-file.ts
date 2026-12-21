/**
 * Finds the values in a .env file. Pure functions with no VS Code dependency, so they are easy to test.
 */

/** One masked span: a value, or one line of a value that spans several lines. */
export interface EnvValueSegment {
  /** The variable name, used to remember which values the user revealed. */
  key: string;
  /** The line where the value starts; the same for every line of a multi-line value. */
  valueLine: number;
  line: number;
  start: number;
  end: number;
}

const ASSIGNMENT = /^(\s*(?:export\s+)?)([A-Za-z_][\w.-]*)(\s*=\s*)/;

/** Index of the closing quote, skipping backslash escapes except in single-quoted values. */
function closingQuote(text: string, quote: string, from: number): number {
  for (let i = from; i < text.length; i++) {
    if (text[i] === '\\' && quote !== '\'') {
      i++;
    } else if (text[i] === quote) {
      return i;
    }
  }
  return -1;
}

/**
 * Returns the spans to mask. Quotes are masked with the value; a trailing `# comment` after an
 * unquoted value stays visible. A quoted value with no closing quote on its line continues onto
 * the following lines, as dotenv allows for multi-line values such as private keys.
 */
export function findEnvValues(lines: string[]): EnvValueSegment[] {
  const segments: EnvValueSegment[] = [];
  for (let line = 0; line < lines.length; line++) {
    const text = lines[line];
    const match = ASSIGNMENT.exec(text);
    if (!match) {
      continue;
    }
    const key = match[2];
    const start = match[0].length;
    const rest = text.slice(start);
    if (rest.trim() === '') {
      continue;
    }

    const quote = rest[0];
    if (quote === '"' || quote === '\'' || quote === '`') {
      const close = closingQuote(rest, quote, 1);
      if (close !== -1) {
        segments.push({ key, valueLine: line, line, start, end: start + close + 1 });
        continue;
      }
      // Multi-line value: mask until the line with the closing quote.
      segments.push({ key, valueLine: line, line, start, end: text.length });
      let next = line + 1;
      for (; next < lines.length; next++) {
        const nextClose = closingQuote(lines[next], quote, 0);
        const end = nextClose === -1 ? lines[next].length : nextClose + 1;
        if (end > 0) {
          segments.push({ key, valueLine: line, line: next, start: 0, end });
        }
        if (nextClose !== -1) {
          break;
        }
      }
      line = next;
      continue;
    }

    // `KEY=   # comment` has an empty value (the whitespace was consumed with the `=`).
    // `KEY=#abc`, with no space, is the value `#abc`.
    if (rest.startsWith('#') && /\s$/.test(match[3])) {
      continue;
    }

    // Unquoted: the value ends at an inline comment (whitespace then #) or at trailing whitespace.
    const comment = /\s+#/.exec(rest);
    const value = comment ? rest.slice(0, comment.index) : rest.trimEnd();
    if (value.length > 0) {
      segments.push({ key, valueLine: line, line, start, end: start + value.length });
    }
  }
  return segments;
}

/** Converts a file-name glob (`*` and `?` only) to a case-insensitive regular expression. */
function globToRegExp(glob: string): RegExp {
  const source = glob
    .split('')
    .map(ch => (ch === '*' ? '.*' : ch === '?' ? '.' : ch.replace(/[\\^$.|+()[\]{}]/g, '\\$&')))
    .join('');
  return new RegExp(`^${source}$`, 'i');
}

/** Whether a path's file name matches any of the patterns, such as `.env` or `.env.*`. */
export function matchesFileName(path: string, patterns: string[]): boolean {
  const name = path.slice(path.lastIndexOf('/') + 1);
  return patterns.some(pattern => globToRegExp(pattern).test(name));
}
