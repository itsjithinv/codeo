/**
 * What the block finder needs to know about a language: how comments and strings look (so brackets inside
 * them are skipped), whether it has tags (HTML, JSX) and whether its blocks are made by indentation.
 */

export interface BlockSyntax {
  /** Tokens that start a comment running to the end of the line. */
  lineComments: string[];
  /** Start and end tokens of comments that can span lines. */
  blockComments: [string, string][];
  /** Quotes of strings that end at their closing quote or at the end of the line. */
  quotes: string[];
  /** Quotes of strings that can span lines, such as Python's triple quotes. */
  multilineQuotes: string[];
  /** Backtick template strings with ${...} expressions (JavaScript family). */
  templates: boolean;
  /** Regular expression literals such as /[(]/ (JavaScript family). */
  regex: boolean;
  /** Rust: ' starts a char literal ('a', '\n') or a lifetime ('a), never a string. */
  rustChars: boolean;
  /** markup: the file is HTML-like text with tags. jsx: code that may hold tags. none: no tags. */
  tags: 'none' | 'markup' | 'jsx';
  /** Blocks are also made by indentation (Python, YAML). */
  indentation: boolean;
}

const C_LIKE: BlockSyntax = {
  lineComments: ['//'],
  blockComments: [['/*', '*/']],
  quotes: ['"', "'"],
  multilineQuotes: [],
  templates: false,
  regex: false,
  rustChars: false,
  tags: 'none',
  indentation: false,
};

const HASH: BlockSyntax = { ...C_LIKE, lineComments: ['#'], blockComments: [] };

const JS: BlockSyntax = { ...C_LIKE, quotes: ['"', "'"], templates: true, regex: true };

const MARKUP: BlockSyntax = { ...C_LIKE, lineComments: [], blockComments: [['<!--', '-->']], tags: 'markup' };

const SYNTAX: Record<string, BlockSyntax> = {
  javascript: { ...JS, tags: 'jsx' },
  javascriptreact: { ...JS, tags: 'jsx' },
  typescript: JS,
  typescriptreact: { ...JS, tags: 'jsx' },
  json: { ...C_LIKE, quotes: ['"'] },
  jsonc: { ...C_LIKE, quotes: ['"'] },
  json5: C_LIKE,
  css: { ...C_LIKE, lineComments: [] },
  scss: C_LIKE,
  less: C_LIKE,
  go: { ...C_LIKE, quotes: ['"', "'"], multilineQuotes: ['`'] },
  rust: { ...C_LIKE, quotes: ['"'], rustChars: true },
  kotlin: { ...C_LIKE, multilineQuotes: ['"""'] },
  swift: { ...C_LIKE, multilineQuotes: ['"""'] },
  scala: { ...C_LIKE, multilineQuotes: ['"""'] },
  java: { ...C_LIKE, multilineQuotes: ['"""'] },
  csharp: C_LIKE,
  dart: { ...C_LIKE, multilineQuotes: ['"""', "'''"] },
  php: { ...C_LIKE, lineComments: ['//', '#'] },
  python: { ...HASH, multilineQuotes: ['"""', "'''"], indentation: true },
  yaml: { ...HASH, indentation: true },
  ruby: { ...HASH, blockComments: [['=begin', '=end']] },
  shellscript: HASH,
  perl: HASH,
  r: HASH,
  toml: { ...HASH, multilineQuotes: ['"""', "'''"] },
  dockerfile: HASH,
  makefile: HASH,
  elixir: { ...HASH, multilineQuotes: ['"""'] },
  coffeescript: { ...HASH, blockComments: [['###', '###']], indentation: true },
  powershell: { ...HASH, blockComments: [['<#', '#>']] },
  sql: { ...C_LIKE, lineComments: ['--'] },
  lua: { ...C_LIKE, lineComments: ['--'], blockComments: [['--[[', ']]']] },
  haskell: { ...C_LIKE, lineComments: ['--'], blockComments: [['{-', '-}']], quotes: ['"'] },
  clojure: { ...C_LIKE, lineComments: [';'], blockComments: [], quotes: ['"'] },
  html: MARKUP,
  xml: MARKUP,
  xsl: MARKUP,
  svg: MARKUP,
  vue: MARKUP,
  'vue-html': MARKUP,
  svelte: MARKUP,
  astro: MARKUP,
  handlebars: MARKUP,
  razor: MARKUP,
};

/** The syntax of a VS Code language id; C-like for languages not listed. */
export function syntaxFor(languageId: string): BlockSyntax {
  return SYNTAX[languageId] ?? C_LIKE;
}

/** The syntax of the code inside <script> and <style> elements of a markup file. */
export function embeddedSyntax(tagName: string): BlockSyntax | undefined {
  if (tagName === 'script') {
    // Tags are off here: a <script> ends at </script>, and its code holds no markup.
    return SYNTAX.typescript;
  }
  if (tagName === 'style') {
    return SYNTAX.css;
  }
  return undefined;
}
