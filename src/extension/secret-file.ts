/**
 * Finds secrets outside .env files: values of secret-looking keys in config files (YAML, JSON, TOML,
 * INI, .npmrc and similar), and code marked with a comment such as `// @secret`. Pure functions with
 * no VS Code dependency, so they are easy to test.
 */
import type { EnvValueSegment } from './env-file';

/** Key names masked by default. Case and the separators `_`, `-`, `.` and spaces are ignored. */
export const DEFAULT_KEY_PATTERNS = [
  '*password*',
  '*passwd*',
  '*passphrase*',
  '*secret*',
  '*token',
  '*apikey*',
  '*privatekey*',
  '*accesskey*',
  '*credential*',
  '*connectionstring*',
  'auth',
];

/** Lowercase, without the separators people put between words in key names. */
function normalizeKey(name: string): string {
  return name.toLowerCase().replace(/[\s_.-]/g, '');
}

function keyPatternToRegExp(pattern: string): RegExp {
  const source = normalizeKey(pattern)
    .split('')
    .map(ch => (ch === '*' ? '.*' : ch === '?' ? '.' : ch.replace(/[\\^$.|+()[\]{}]/g, '\\$&')))
    .join('');
  return new RegExp(`^${source}$`);
}

/** Whether a key name looks like it holds a secret, such as `DB_PASSWORD`, `apiKey` or `_authToken`. */
export function isSecretKey(name: string, patterns: string[]): boolean {
  const key = normalizeKey(name);
  return key.length > 0 && patterns.some(pattern => keyPatternToRegExp(pattern).test(key));
}

/** Index of the closing quote, skipping backslash escapes except in single-quoted text. */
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
 * Masks a quoted value that starts at `start` on `line`, continuing onto later lines when the closing
 * quote is not on the same line. Returns the index of the last line used.
 */
function pushQuoted(
  lines: string[], line: number, start: number, quote: string, key: string, out: EnvValueSegment[], limit = lines[line].length,
): number {
  const text = lines[line];
  const close = closingQuote(text.slice(0, limit), quote, start + quote.length);
  if (close !== -1 && quote.length === 1) {
    out.push({ key, valueLine: line, line, start, end: close + 1 });
    return line;
  }
  if (quote.length === 3) {
    const end = text.indexOf(quote, start + 3);
    if (end !== -1 && end < limit) {
      out.push({ key, valueLine: line, line, start, end: end + 3 });
      return line;
    }
  }
  // The value continues on the following lines.
  out.push({ key, valueLine: line, line, start, end: text.length });
  for (let next = line + 1; next < lines.length && next <= line + 200; next++) {
    const nextClose = quote.length === 3 ? lines[next].indexOf(quote) : closingQuote(lines[next], quote, 0);
    const end = nextClose === -1 ? lines[next].length : nextClose + quote.length;
    if (end > 0) {
      out.push({ key, valueLine: line, line: next, start: 0, end });
    }
    if (nextClose !== -1) {
      return next;
    }
  }
  return lines.length - 1;
}

const indentOf = (text: string) => text.length - text.trimStart().length;

/** `key:` or `key =` at the start of a line, with the key quoted or bare, optionally after a YAML `- `. */
const KEY_LINE = /^(\s*(?:-\s+)?)(?:"([^"]+)"|'([^']+)'|([A-Za-z_$@][\w.$@-]*))(\s*(?::(?=\s|$)|=)\s*)/;

/**
 * Values of secret-looking keys, in any of the usual config formats:
 * `password: x` (YAML), `"apiKey": "x"` (JSON), `token = "x"` (TOML, INI, HCL),
 * `- DB_PASSWORD=x` (a docker-compose environment list) and `//registry/:_authToken=x` (.npmrc).
 * A YAML block value (`key: |`) masks the indented lines below it.
 */
export function findKeySecrets(lines: string[], patterns: string[]): EnvValueSegment[] {
  const segments: EnvValueSegment[] = [];
  for (let line = 0; line < lines.length; line++) {
    const text = lines[line];
    let name: string | undefined;
    let start: number;

    const match = KEY_LINE.exec(text);
    if (match) {
      name = match[2] ?? match[3] ?? match[4];
      start = match[0].length;
      // `- KEY=value` inside a YAML list is a key of its own.
      const listItem = /^([A-Za-z_][\w.-]*)=/.exec(text.slice(match[1].length));
      if (match[1].includes('-') && listItem) {
        name = listItem[1];
        start = match[1].length + listItem[0].length;
      }
    } else {
      // .npmrc and similar: everything before the first `=` is the key; its last part is the name.
      const eq = text.indexOf('=');
      if (eq <= 0 || /^\s*[#;]/.test(text)) {
        continue;
      }
      name = text.slice(0, eq).trim().split(/[:/]/).pop();
      start = eq + 1;
      while (text[start] === ' ' || text[start] === '\t') {
        start++;
      }
    }
    if (!name || !isSecretKey(name, patterns)) {
      continue;
    }

    const key = `${name} (line ${line + 1})`;
    const rest = text.slice(start);
    const trimmed = rest.trim();

    // YAML block value: mask the more-indented lines that follow.
    if (/^[|>][-+0-9]*\s*(#.*)?$/.test(trimmed)) {
      const indent = indentOf(text);
      let next = line + 1;
      for (; next < lines.length; next++) {
        const body = lines[next];
        if (body.trim() === '') {
          continue;
        }
        if (indentOf(body) <= indent) {
          break;
        }
        segments.push({ key, valueLine: line, line: next, start: indentOf(body), end: body.length });
      }
      line = next - 1;
      continue;
    }
    // Empty values, comments and nested objects or lists have nothing to mask on this line.
    if (trimmed === '' || /^(#|\/\/|;|\{|\[)/.test(trimmed)) {
      continue;
    }

    const quote = rest[0];
    if (quote === '"' || quote === '\'' || quote === '`') {
      line = pushQuoted(lines, line, start, quote, key, segments);
      continue;
    }

    // Unquoted: up to an inline comment, then without a trailing JSON comma.
    const comment = /\s+(#|;|\/\/)/.exec(rest);
    const value = (comment ? rest.slice(0, comment.index) : rest).trimEnd().replace(/,$/, '').trimEnd();
    if (value.length > 0) {
      segments.push({ key, valueLine: line, line, start, end: start + value.length });
    }
  }
  return segments;
}

/** Where a comment starts on a line, for the comment styles of most languages. */
const COMMENT_START = /\/\/|\/\*|#|--|<!--|;|%|^\s*\*/g;
/** What may sit between a comment's start and the marker: more comment punctuation, as in `/** @secret`. */
const MARKER_LEAD = /^[\s*!/#;%-]*$/;
/** A line that only holds (part of) a comment. */
const COMMENT_ONLY = /^\s*(\/\/|\/\*|\*|#|--|<!--|-->|;|%|$)/;

/**
 * The value to mask on a line: its string literals, or else what follows the first `=` or `:`,
 * or else the whole line. `limit` excludes a trailing comment. Returns the last line used.
 */
function pushLineValue(lines: string[], line: number, limit: number, key: string, out: EnvValueSegment[]): number {
  const text = lines[line];
  let found = false;
  for (let i = 0; i < limit; i++) {
    const ch = text[i];
    if (ch !== '"' && ch !== '\'' && ch !== '`') {
      continue;
    }
    // An apostrophe inside a word, as in `don't`, does not start a string (`f'...'` still does).
    if (ch === '\'' && /[a-z]{2}$/i.test(text.slice(0, i)) && /[a-z]/i.test(text[i + 1] ?? '')) {
      continue;
    }
    const triple = text.startsWith(ch.repeat(3), i) ? ch.repeat(3) : ch;
    const last = pushQuoted(lines, line, i, triple, key, out, limit);
    found = true;
    if (last !== line) {
      return last;
    }
    i = out[out.length - 1].end - 1;
  }
  if (found) {
    return line;
  }

  const code = text.slice(0, limit);
  const assign = /(?<![=!<>:])(=|:)(?![=>])\s*/.exec(code);
  if (assign) {
    const start = assign.index + assign[0].length;
    const value = code.slice(start).trimEnd().replace(/[;,]$/, '').trimEnd();
    if (value.length > 0) {
      out.push({ key, valueLine: line, line, start, end: start + value.length });
      return line;
    }
  }
  const start = indentOf(code);
  const end = code.trimEnd().length;
  if (end > start) {
    out.push({ key, valueLine: line, line, start, end });
  }
  return line;
}

/**
 * Code marked as secret with a comment that starts with the marker (such as `@secret`):
 * - after code on the same line, it masks that line: `const key = "abc"; // @secret`
 * - on a line of its own, or in a doc comment, it masks the next line of code.
 * Strings on the masked line are hidden; without strings, the value after `=` or `:` is.
 */
export function findMarkedSecrets(lines: string[], marker: string): EnvValueSegment[] {
  const segments: EnvValueSegment[] = [];
  if (!marker.trim()) {
    return segments;
  }
  const escaped = marker.trim().replace(/[\\^$.|+?*()[\]{}]/g, '\\$&');
  const markerRegExp = new RegExp(`(^|[^\\w@-])${escaped}(?![\\w-])`);
  let lastMasked = -1;

  for (let line = 0; line < lines.length; line++) {
    const text = lines[line];
    const found = markerRegExp.exec(text);
    if (!found) {
      continue;
    }
    const markerAt = found.index + found[1].length;
    // The comment the marker is in starts at the last comment opener before it.
    const commentMatch = [...text.slice(0, markerAt).matchAll(COMMENT_START)].pop();
    if (!commentMatch) {
      continue; // The marker is not inside a comment.
    }
    const commentAt = commentMatch.index;
    if (!MARKER_LEAD.test(text.slice(commentAt + commentMatch[0].length, markerAt))) {
      continue; // The marker must start the comment; one mentioned in prose does not count.
    }
    const codeBefore = text.slice(0, commentAt).trim();

    if (codeBefore.length > 0) {
      if (line > lastMasked) {
        lastMasked = pushLineValue(lines, line, commentAt, `line ${line + 1}`, segments);
      }
      continue;
    }

    // Find the next line of code, skipping the rest of the comment.
    let target = line + 1;
    while (target < lines.length && target <= line + 20 && COMMENT_ONLY.test(lines[target])) {
      target++;
    }
    if (target >= lines.length || target > line + 20 || target <= lastMasked) {
      continue;
    }
    const targetText = lines[target];
    const trailing = /\s(\/\/|#|--)\s/.exec(targetText);
    const limit = trailing ? trailing.index : targetText.length;
    lastMasked = pushLineValue(lines, target, limit, `line ${target + 1}`, segments);
  }
  return segments;
}
