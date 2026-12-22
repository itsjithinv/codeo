/**
 * The languages whose blocks come from a tree-sitter syntax tree, with the grammar each one parses with.
 * Other languages use the scanner in ../finder. The grammars are the WASM builds VS Code itself ships
 * (@vscode/tree-sitter-wasm), copied to dist/wasm by src/build-parsers.ts.
 */

/** How a grammar's nodes make blocks, beyond the bracket pairs every grammar marks with their own tokens. */
export interface TreeRules {
  /** Nodes whose whole range is a block, such as Python's indented `block`; their parent's line is the header. */
  bodyNodes?: readonly string[];
  /** Keywords that close a block, such as Ruby's `end`: the block runs from the end of the node's first line to it. */
  closingKeywords?: readonly string[];
  /** Elements whose content, between the opening and the closing tag, is a block. */
  elementNodes?: readonly string[];
}

export interface Grammar {
  /** The grammar's file name in dist/wasm. */
  wasm: string;
  rules: TreeRules;
}

const JSX: TreeRules = { elementNodes: ['jsx_element'] };

const grammar = (name: string, rules: TreeRules = {}): Grammar => ({ wasm: `tree-sitter-${name}.wasm`, rules });

/** Grammars by VS Code language ID. */
export const GRAMMARS: Readonly<Record<string, Grammar>> = {
  javascript: grammar('javascript', JSX),
  javascriptreact: grammar('javascript', JSX),
  typescript: grammar('typescript'),
  typescriptreact: grammar('tsx', JSX),
  python: grammar('python', { bodyNodes: ['block'] }),
  go: grammar('go'),
  java: grammar('java'),
  rust: grammar('rust'),
  cpp: grammar('cpp'),
  csharp: grammar('c-sharp'),
  php: grammar('php'),
  ruby: grammar('ruby', { closingKeywords: ['end'] }),
  shellscript: grammar('bash', { closingKeywords: ['done', 'fi', 'esac'] }),
  css: grammar('css'),
  powershell: grammar('powershell'),
};

/** The tree-sitter runtime, which every grammar needs. */
export const RUNTIME_WASM = 'tree-sitter.wasm';
