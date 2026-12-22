/**
 * One pass over a document that finds bracket and tag pairs, skipping strings and comments. It tracks a
 * stack of open brackets, tags and template strings; the top of the stack says how the next character is
 * read (as code, as markup text, inside a start tag, or inside a template string).
 */
import { BlockSyntax, embeddedSyntax, syntaxFor } from './syntax';
import { trimRegion } from './regions';
import { FinderOptions, Position, Region } from './types';

type Frame =
  | { kind: 'bracket'; char: string; line: number; ch: number; isBlock: boolean }
  | { kind: 'template' }
  | { kind: 'startTag'; name: string; opener: Position }
  | { kind: 'element'; name: string; line: number; ch: number; opener: Position };

type Pending = { end: string; isComment: boolean } | undefined;

const OPENERS: Record<string, string> = { '}': '{', ')': '(', ']': '[' };
const VOID_ELEMENTS = new Set([
  'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr',
]);
/** After these characters a / starts a regular expression and a < starts a JSX tag. */
const EXPRESSION_START = new Set(['', '(', ',', '=', ':', '[', '!', '&', '|', '?', '{', '}', ';', '>', '+', '-', '*', '%', '~', '^']);
const EXPRESSION_KEYWORDS = new Set(['return', 'typeof', 'case', 'do', 'else', 'yield', 'await', 'default', 'in', 'of', 'void']);
const TAG_NAME = /^[A-Za-z][\w:.-]*/;
const WORD = /^[A-Za-z_$][\w$]*/;

/** Per line: whether it starts in plain code at bracket depth 0, and whether it is only a comment. */
export interface LineInfo {
  topLevel: boolean;
  commentOnly: boolean;
}

class Scanner {
  private readonly stack: Frame[] = [];
  private pending: Pending;
  private codeSyntax: BlockSyntax;
  /** The last character of code before the current one, and the last word, for regex and JSX detection. */
  private prevChar = '';
  private prevWord = '';
  readonly regions: Region[] = [];
  readonly lineInfo: LineInfo[] = [];

  constructor(
    private readonly lines: string[],
    private readonly syntax: BlockSyntax,
    private readonly options: FinderOptions,
  ) {
    this.codeSyntax = syntax;
  }

  scan(): void {
    for (let line = 0; line < this.lines.length; line++) {
      this.scanLine(line);
    }
  }

  private mode(): 'code' | 'text' | 'tag' | 'template' {
    const top = this.stack[this.stack.length - 1];
    if (!top) {
      return this.syntax.tags === 'markup' ? 'text' : 'code';
    }
    switch (top.kind) {
      case 'template':
        return 'template';
      case 'startTag':
        return 'tag';
      case 'element':
        return this.syntax.tags === 'markup' && embeddedSyntax(top.name.toLowerCase()) ? 'code' : 'text';
      default:
        return 'code';
    }
  }

  /** In markup, code is the script or style it sits in, else an attribute expression (JavaScript). */
  private updateCodeSyntax(): void {
    if (this.syntax.tags !== 'markup') {
      return;
    }
    for (let i = this.stack.length - 1; i >= 0; i--) {
      const frame = this.stack[i];
      if (frame.kind === 'element') {
        this.codeSyntax = embeddedSyntax(frame.name.toLowerCase()) ?? syntaxFor('javascript');
        return;
      }
    }
    this.codeSyntax = syntaxFor('javascript');
  }

  private push(frame: Frame): void {
    this.stack.push(frame);
    this.updateCodeSyntax();
  }

  private popTo(length: number): void {
    this.stack.length = length;
    this.updateCodeSyntax();
  }

  private scanLine(line: number): void {
    const text = this.lines[line];
    const mode = this.mode();
    const firstVisible = text.search(/\S/);
    const startsInCode = !this.pending && mode === 'code';
    this.lineInfo.push({
      topLevel: startsInCode && !this.stack.some(frame => frame.kind === 'bracket'),
      commentOnly:
        startsInCode && firstVisible >= 0 && this.codeSyntax.lineComments.some(token => text.startsWith(token, firstVisible)),
    });

    let i = 0;
    while (i < text.length) {
      if (this.pending) {
        const end = text.indexOf(this.pending.end, i);
        if (end < 0) {
          return;
        }
        i = end + this.pending.end.length;
        this.pending = undefined;
        continue;
      }
      switch (this.mode()) {
        case 'code':
          i = this.scanCode(text, line, i);
          break;
        case 'text':
          i = this.scanText(text, line, i);
          break;
        case 'tag':
          i = this.scanTag(text, line, i);
          break;
        case 'template':
          i = this.scanTemplate(text, i);
          break;
      }
    }
  }

  private scanCode(text: string, line: number, i: number): number {
    const syntax = this.codeSyntax;
    const c = text[i];
    if (c === ' ' || c === '\t') {
      return i + 1;
    }
    for (const [start, end] of syntax.blockComments) {
      if (text.startsWith(start, i)) {
        this.pending = { end, isComment: true };
        return i + start.length;
      }
    }
    if (syntax.lineComments.some(token => text.startsWith(token, i))) {
      return text.length;
    }
    for (const quote of syntax.multilineQuotes) {
      if (text.startsWith(quote, i)) {
        this.pending = { end: quote, isComment: false };
        this.prevChar = quote;
        return this.skipPendingString(text, i + quote.length);
      }
    }
    if (syntax.templates && c === '`') {
      this.push({ kind: 'template' });
      return i + 1;
    }
    if (syntax.rustChars && c === "'") {
      return this.skipRustQuote(text, i);
    }
    if (syntax.quotes.includes(c)) {
      this.prevChar = c;
      return this.skipString(text, i + 1, c);
    }
    if (syntax.regex && c === '/' && this.expressionCanStart()) {
      const end = this.regexEnd(text, i);
      if (end > 0) {
        this.prevChar = '/';
        return end;
      }
    }
    if (c === '{' || c === '(' || c === '[') {
      this.push({ kind: 'bracket', char: c, line, ch: i + 1, isBlock: this.isBlockBracket(c) });
      this.prevChar = c;
      this.prevWord = '';
      return i + 1;
    }
    if (c === '}' || c === ')' || c === ']') {
      this.closeBracket(c, line, i);
      this.prevChar = c;
      this.prevWord = '';
      return i + 1;
    }
    if (c === '<') {
      const end = this.tryTag(text, line, i);
      if (end > 0) {
        return end;
      }
    }
    const word = WORD.exec(text.slice(i, i + 64));
    if (word) {
      this.prevWord = word[0];
      this.prevChar = 'a';
      return i + word[0].length;
    }
    this.prevChar = c;
    this.prevWord = '';
    return i + 1;
  }

  /** A < in code: the end tag of the <script> or <style> it sits in, or a JSX tag. Returns 0 if neither. */
  private tryTag(text: string, line: number, i: number): number {
    const top = this.stack[this.stack.length - 1];
    if (this.syntax.tags === 'markup' && top?.kind === 'element' && text[i + 1] === '/') {
      const name = TAG_NAME.exec(text.slice(i + 2));
      if (name && name[0].toLowerCase() === top.name.toLowerCase()) {
        return this.closeTag(text, line, i);
      }
      return 0;
    }
    if (this.syntax.tags !== 'jsx' || !this.expressionCanStart()) {
      return 0;
    }
    if (text[i + 1] === '>') {
      return this.openTag(text, line, i);
    }
    // A type parameter list such as <T,> or <T extends U> is a generic arrow function in TSX, not a tag.
    const name = TAG_NAME.exec(text.slice(i + 1));
    if (name && !/^\s*(,|extends\b)/.test(text.slice(i + 1 + name[0].length))) {
      return this.openTag(text, line, i);
    }
    return 0;
  }

  private expressionCanStart(): boolean {
    return EXPRESSION_START.has(this.prevChar) || (this.prevChar === 'a' && EXPRESSION_KEYWORDS.has(this.prevWord));
  }

  private isBlockBracket(c: string): boolean {
    return c === '{' ? this.options.curlyBrackets : c === '(' ? this.options.roundBrackets : this.options.squareBrackets;
  }

  /** Skips a quoted string that ends at its closing quote or at the end of the line. */
  private skipString(text: string, i: number, quote: string): number {
    while (i < text.length) {
      if (text[i] === '\\') {
        i += 2;
      } else if (text[i] === quote) {
        return i + 1;
      } else {
        i++;
      }
    }
    return text.length;
  }

  /** Skips the rest of a string that may span lines; leaves it pending if it does not end on this line. */
  private skipPendingString(text: string, i: number): number {
    const quote = this.pending!.end;
    while (i < text.length) {
      if (text[i] === '\\') {
        i += 2;
      } else if (text.startsWith(quote, i)) {
        this.pending = undefined;
        return i + quote.length;
      } else {
        i++;
      }
    }
    return text.length;
  }

  /** Rust: 'a' and '\n' are chars; 'a in <'a> is a lifetime. */
  private skipRustQuote(text: string, i: number): number {
    if (text[i + 1] === '\\') {
      const end = text.indexOf("'", i + 3);
      return end < 0 ? text.length : end + 1;
    }
    if (text[i + 2] === "'") {
      return i + 3;
    }
    return i + 1;
  }

  /** The end of a regular expression literal starting at i, or 0 if the line holds none. */
  private regexEnd(text: string, i: number): number {
    if (text[i + 1] === '/' || text[i + 1] === '*') {
      return 0;
    }
    let inClass = false;
    for (let j = i + 1; j < text.length; j++) {
      const c = text[j];
      if (c === '\\') {
        j++;
      } else if (c === '[') {
        inClass = true;
      } else if (c === ']') {
        inClass = false;
      } else if (c === '/' && !inClass) {
        const flags = /^[a-z]*/.exec(text.slice(j + 1))![0];
        return j + 1 + flags.length;
      }
    }
    return 0;
  }

  private scanText(text: string, line: number, i: number): number {
    const c = text[i];
    if (c === '<') {
      if (text.startsWith('<!--', i)) {
        this.pending = { end: '-->', isComment: true };
        return i + 4;
      }
      if (text[i + 1] === '/') {
        return this.closeTag(text, line, i);
      }
      if (TAG_NAME.test(text.slice(i + 1, i + 2)) || (this.syntax.tags === 'jsx' && text[i + 1] === '>')) {
        return this.openTag(text, line, i);
      }
    }
    if (c === '{' && this.syntax.tags === 'jsx') {
      this.push({ kind: 'bracket', char: c, line, ch: i + 1, isBlock: this.options.curlyBrackets });
      this.prevChar = c;
      return i + 1;
    }
    return i + 1;
  }

  private scanTag(text: string, line: number, i: number): number {
    const c = text[i];
    if (c === '"' || c === "'") {
      // Attribute values may span lines.
      this.pending = { end: c, isComment: false };
      return this.skipPendingString(text, i + 1);
    }
    if (c === '{') {
      this.push({ kind: 'bracket', char: c, line, ch: i + 1, isBlock: this.options.curlyBrackets });
      this.prevChar = c;
      return i + 1;
    }
    const top = this.stack[this.stack.length - 1] as { kind: 'startTag'; name: string; opener: Position };
    if (c === '/' && text[i + 1] === '>') {
      this.popTo(this.stack.length - 1);
      this.prevChar = '>';
      return i + 2;
    }
    if (c === '>') {
      this.popTo(this.stack.length - 1);
      const isVoid = this.syntax.tags === 'markup' && VOID_ELEMENTS.has(top.name.toLowerCase());
      if (!isVoid) {
        this.push({ kind: 'element', name: top.name, line, ch: i + 1, opener: top.opener });
      }
      this.prevChar = '>';
      return i + 1;
    }
    return i + 1;
  }

  private scanTemplate(text: string, i: number): number {
    const c = text[i];
    if (c === '\\') {
      return i + 2;
    }
    if (c === '`') {
      this.popTo(this.stack.length - 1);
      this.prevChar = '`';
      return i + 1;
    }
    if (c === '$' && text[i + 1] === '{') {
      this.push({ kind: 'bracket', char: '{', line: 0, ch: 0, isBlock: false });
      this.prevChar = '{';
      return i + 2;
    }
    return i + 1;
  }

  /** A start tag <name ...> or a JSX fragment <>. */
  private openTag(text: string, line: number, i: number): number {
    if (text[i + 1] === '>') {
      this.push({ kind: 'element', name: '', line, ch: i + 2, opener: { line, ch: i } });
      this.prevChar = '>';
      return i + 2;
    }
    const name = TAG_NAME.exec(text.slice(i + 1))![0];
    this.push({ kind: 'startTag', name, opener: { line, ch: i } });
    return i + 1 + name.length;
  }

  /** An end tag </name> or </>: closes the element it matches, if there is one inside the current brackets. */
  private closeTag(text: string, line: number, i: number): number {
    const name = TAG_NAME.exec(text.slice(i + 2))?.[0] ?? '';
    const close = text.indexOf('>', i);
    const after = close < 0 ? i + 2 + name.length : close + 1;
    for (let k = this.stack.length - 1; k >= 0; k--) {
      const frame = this.stack[k];
      if (frame.kind === 'element' && frame.name.toLowerCase() === name.toLowerCase()) {
        if (this.options.tags) {
          this.addRegion(frame.line, frame.ch, line, i, frame.opener, { line, ch: after });
        }
        this.popTo(k);
        this.prevChar = '>';
        return after;
      }
      if (frame.kind !== 'element') {
        break;
      }
    }
    return after;
  }

  /**
   * Closes the bracket that c matches, if there is one outside any template string. Brackets and tags left
   * open inside it are dropped: a tag here was a false match, such as the generic in <T,>(x: T) => x.
   */
  private closeBracket(c: string, line: number, i: number): void {
    const opener = OPENERS[c];
    for (let k = this.stack.length - 1; k >= 0; k--) {
      const frame = this.stack[k];
      if (frame.kind === 'template') {
        return;
      }
      if (frame.kind === 'bracket' && frame.char === opener) {
        if (frame.isBlock) {
          this.addRegion(frame.line, frame.ch, line, i, { line: frame.line, ch: frame.ch - 1 }, { line, ch: i + 1 });
        }
        this.popTo(k);
        return;
      }
    }
  }

  /**
   * Adds the trimmed content between (line, ch) and (endLine, endCh), if it has any visible character,
   * with where its opening bracket or tag starts and its closing one ends.
   */
  private addRegion(line: number, ch: number, endLine: number, endCh: number, opener: Position, closerEnd: Position): void {
    const region = trimRegion(this.lines, { line, ch }, { line: endLine, ch: endCh });
    if (region) {
      this.regions.push({ ...region, opener, closerEnd });
    }
  }
}

export interface ScanResult {
  /** The trimmed content of every bracket or tag pair that makes a block. */
  regions: Region[];
  lineInfo: LineInfo[];
}

export function scan(lines: string[], syntax: BlockSyntax, options: FinderOptions): ScanResult {
  const scanner = new Scanner(lines, syntax, options);
  scanner.scan();
  return { regions: scanner.regions, lineInfo: scanner.lineInfo };
}
