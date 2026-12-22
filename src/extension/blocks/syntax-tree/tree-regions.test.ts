import { before, test } from 'node:test';
import * as assert from 'node:assert/strict';
import * as fs from 'fs';
import * as path from 'path';
import { Language, Parser } from '@vscode/tree-sitter-wasm';
import { ALL_KINDS, Block, FinderOptions, buildTree, findBlocks, focusedBlock } from '../finder';
import { GRAMMARS, RUNTIME_WASM } from './grammars';
import { treeRegions } from './tree-regions';

const WASM = path.dirname(require.resolve('@vscode/tree-sitter-wasm'));
const parsers = new Map<string, Parser>();

before(async () => {
  await Parser.init({ wasmBinary: fs.readFileSync(path.join(WASM, RUNTIME_WASM)) } as never);
  for (const [languageId, grammar] of Object.entries(GRAMMARS)) {
    const parser = new Parser();
    parser.setLanguage(await Language.load(fs.readFileSync(path.join(WASM, grammar.wasm))));
    parsers.set(languageId, parser);
  }
});

function treeBlocks(lines: string[], languageId: string, options: FinderOptions = ALL_KINDS): Block | undefined {
  const tree = parsers.get(languageId)!.parse(lines.join('\n'))!;
  const regions = treeRegions(tree.walk(), lines, tree.language, GRAMMARS[languageId].rules, options);
  tree.delete();
  return buildTree(lines, regions);
}

/** Each block below the file as "depth line:ch-line:ch", in document order. */
function describe(root: Block | undefined): string[] {
  const out: string[] = [];
  const walk = (block: Block) => {
    for (const child of block.children) {
      out.push(`${child.depth} ${child.start.line}:${child.start.ch}-${child.end.line}:${child.end.ch}`);
      walk(child);
    }
  };
  if (root) {
    walk(root);
  }
  return out;
}

const viaTree = (source: string, languageId: string, options?: FinderOptions) => describe(treeBlocks(source.split('\n'), languageId, options));
const viaScanner = (source: string, languageId: string) => describe(findBlocks(source.split('\n'), languageId));

test('every listed grammar loads and parses', () => {
  for (const languageId of Object.keys(GRAMMARS)) {
    assert.ok(parsers.get(languageId)!.parse('x')!.rootNode, languageId);
  }
});

test('on ordinary code, tree-sitter finds what the scanner finds', () => {
  const samples: [string, string][] = [
    ['typescript', 'function f(a: number) {\n  const o = {\n    k: [1, 2],\n  };\n  if (a) {\n    g(`${a}`, "}");\n  }\n}'],
    ['typescriptreact', 'const C = () => (\n  <div className="x">\n    <p>{name}</p>\n  </div>\n);'],
    ['javascript', 'export default {\n  data() {\n    return { a: 1 };\n  },\n};'],
    ['go', 'func main() {\n\tfor i := 0; i < 3; i++ {\n\t\tfmt.Println(i)\n\t}\n}'],
    ['rust', "fn f<'a>(s: &'a str) -> char {\n    match s {\n        _ => '{',\n    }\n}"],
    ['java', 'class A {\n  void m() {\n    int[] x = {1, 2};\n  }\n}'],
    ['css', 'a {\n  color: red;\n}\n@media (x) {\n  b { c: d; }\n}'],
  ];
  for (const [languageId, source] of samples) {
    assert.deepEqual(viaTree(source, languageId), viaScanner(source, languageId), languageId);
  }
});

test('a regular expression with brackets after ")" no longer confuses the blocks', () => {
  const source = 'if (ok) /[(]/.test(s);\nfunction f() {\n  return 1;\n}';
  assert.deepEqual(viaTree(source, 'javascript'), ['1 0:4-0:6', '1 0:19-0:20', '1 2:2-2:11']);
  assert.notDeepEqual(viaScanner(source, 'javascript'), viaTree(source, 'javascript'), 'the scanner gets this wrong');
});

test('Python blocks come from the syntax tree, headed by their statement', () => {
  const lines = ['def f(x):', '    for y in x:', '        print(y)', '    else:', '        pass'];
  assert.deepEqual(viaTree(lines.join('\n'), 'python'), ['1 0:6-0:7', '1 1:4-4:12', '2 2:8-2:16', '3 2:14-2:15', '2 4:8-4:12']);
  const root = treeBlocks(lines, 'python')!;
  assert.deepEqual(focusedBlock(lines, root, { line: 1, ch: 4 })?.start, { line: 2, ch: 8 }, 'the for line selects its body');
  assert.deepEqual(focusedBlock(lines, root, { line: 3, ch: 4 })?.start, { line: 4, ch: 8 }, 'the else line selects its body');
});

test('Ruby and shell blocks closed by keywords', () => {
  assert.deepEqual(viaTree('def foo(a)\n  [1].each do |x|\n    puts x\n  end\nend', 'ruby'), [
    '1 0:8-0:9', '1 1:2-3:5', '2 1:3-1:4', '2 2:4-2:10',
  ]);
  assert.deepEqual(viaTree('for x in a; do\n  echo $x\ndone\nif [ 1 ]; then\n  echo\nfi', 'shellscript'), [
    '1 1:2-1:9', '1 3:5-3:6', '1 4:2-4:6',
  ]);
});

test('the finder options still choose which brackets count', () => {
  const source = 'f(a, [\n  1,\n]);';
  assert.deepEqual(viaTree(source, 'javascript', { ...ALL_KINDS, squareBrackets: false }), ['1 0:2-2:1']);
});

test('a missing closing bracket makes no block', () => {
  assert.deepEqual(viaTree('function f() {\n  return 1;', 'javascript'), []);
});
