import { test } from 'node:test';
import * as assert from 'node:assert/strict';
import { Block, findBlocks, focusedBlock } from '.';

/** Each block below the file as "depth line:ch-line:ch", in document order. */
function describe(source: string, languageId: string): string[] {
  const root = findBlocks(source.split('\n'), languageId);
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

test('nested brackets give nested blocks of their trimmed content', () => {
  const source = [
    'if (x) {',        // 0
    '  for (;;) {',    // 1
    '    a = [',       // 2
    '      1,',        // 3
    '    ];',          // 4
    '  }',             // 5
    '}',               // 6
  ].join('\n');
  assert.deepEqual(describe(source, 'javascript'), [
    '1 0:4-0:5',       // x
    '1 1:2-5:3',       // content of the if
    '2 1:7-1:9',       // ;;
    '2 2:4-4:6',       // content of the for
    '3 3:6-3:8',       // 1,
  ]);
});

test('empty brackets are not blocks', () => {
  assert.deepEqual(describe('f() {\n}\n[ ]', 'javascript'), []);
});

test('brackets in strings, comments, regular expressions and templates are skipped', () => {
  const source = [
    'const a = "{(";',
    "const b = '[';",
    '// } )',
    '/* { */',
    'const r = /[(]/g;',
    'const t = `{ ${ x } (`;',
    'f(1)',
  ].join('\n');
  // Only the template expression's content would be a block, and template expressions are not shown.
  assert.deepEqual(describe(source, 'typescript'), ['1 6:2-6:3']);
});

test('a division is not taken for a regular expression', () => {
  const source = 'const x = (a / b) / (c / d);\n{\n  y\n}';
  assert.deepEqual(describe(source, 'javascript'), ['1 0:11-0:16', '1 0:21-0:26', '1 2:2-2:3']);
});

test('multi-line template strings hide their braces', () => {
  const source = ['const s = `', '  { not a block', '`;', '{', '  y', '}'].join('\n');
  assert.deepEqual(describe(source, 'javascript'), ['1 4:2-4:3']);
});

test('Python blocks come from indentation, and a bracket block with the same content counts once', () => {
  const source = [
    'def f(a):',          // 0
    '    x = foo(',       // 1
    '        a,',         // 2
    '    )',              // 3
    '    # trailing',     // 4
    '',                   // 5
    'class C:',           // 6
    '    pass',           // 7
  ].join('\n');
  assert.deepEqual(describe(source, 'python'), [
    '1 0:6-0:7',          // a
    '1 1:4-3:5',          // body of f, up to the closing ), without the trailing comment
    '2 2:8-2:10',         // a,
    '1 7:4-7:8',          // body of C
  ]);
});

test('Python triple-quoted strings do not make blocks', () => {
  const source = ['x = """', '  (', '      deep', '"""', 'y = 1'].join('\n');
  assert.deepEqual(describe(source, 'python'), []);
});

test('YAML blocks come from indentation', () => {
  const source = ['a:', '  b: 1', '  c:', '    - d', 'e: [1, 2]'].join('\n');
  assert.deepEqual(describe(source, 'yaml'), ['1 1:2-3:7', '2 3:4-3:7', '1 4:4-4:8']);
});

test('HTML elements are blocks; void elements and comments are not', () => {
  const source = [
    '<div>',            // 0
    '  <br>',           // 1
    '  <!-- <p> -->',   // 2
    "  <p>Don't (</p>", // 3
    '</div>',           // 4
  ].join('\n');
  assert.deepEqual(describe(source, 'html'), ['1 1:2-3:16', '2 3:5-3:12']);
});

test('HTML script content is scanned as code', () => {
  const source = ['<script>', '  if (a < b) {', '    go();', '  }', '</script>'].join('\n');
  assert.deepEqual(describe(source, 'html'), ['1 1:2-3:3', '2 1:6-1:11', '2 2:4-2:9']);
});

test('JSX tags are blocks, and a generic arrow is not taken for a tag', () => {
  const source = [
    'const id = <T,>(x: T) => x;',  // 0
    'const C = () => (',            // 1
    '  <div className="a">',        // 2
    "    <p>Don't {x}</p>",         // 3
    '  </div>',                     // 4
    ');',                           // 5
  ].join('\n');
  assert.deepEqual(describe(source, 'typescriptreact'), [
    '1 0:16-0:20',   // x: T
    '1 2:2-4:8',     // content of the ( on line 1
    '2 3:4-3:20',    // content of the div
    '3 3:7-3:16',    // content of the p
    '4 3:14-3:15',   // x
  ]);
});

test('Rust lifetimes do not start strings', () => {
  const source = ["fn f<'a>(s: &'a str) -> char {", "  '{'", '}'].join('\n');
  assert.deepEqual(describe(source, 'rust'), ['1 0:9-0:19', '1 1:2-1:5']);
});

test('the focused block is the deepest one holding the cursor', () => {
  const lines = ['if (x) {', '  if (y) {', '    z', '  }', '}'];
  const root = findBlocks(lines, 'javascript')!;
  assert.deepEqual(focusedBlock(lines, root, { line: 2, ch: 0 })?.start, { line: 2, ch: 4 });
  assert.equal(focusedBlock(lines, root, { line: 6, ch: 0 }), undefined);
});

test('a header or closing line selects the block it opens or closes', () => {
  const lines = ['function f() {', '  for (const u of us) {', '    log(u);', '  }', '  return 1;', '}'];
  const root = findBlocks(lines, 'javascript')!;
  const at = (line: number, ch: number) => focusedBlock(lines, root, { line, ch })?.start;
  assert.deepEqual(at(1, 2), { line: 2, ch: 4 }, 'on "for"');
  assert.deepEqual(at(1, 22), { line: 2, ch: 4 }, 'after "{"');
  assert.deepEqual(at(3, 3), { line: 2, ch: 4 }, 'after the closing "}"');
  assert.deepEqual(at(4, 2), { line: 1, ch: 2 }, 'a plain line of the function');
  assert.deepEqual(at(0, 0), { line: 1, ch: 2 }, 'on "function"');
});

test('code after a closing bracket on the same line belongs to the next block', () => {
  const lines = ['if (a) {', '  x();', '} else {', '  y();', '}'];
  const root = findBlocks(lines, 'javascript')!;
  const at = (ch: number) => focusedBlock(lines, root, { line: 2, ch })?.start;
  assert.deepEqual(at(0), { line: 1, ch: 2 });
  assert.deepEqual(at(4), { line: 3, ch: 2 });
});

test('an indentation header selects its block', () => {
  const lines = ['def f():', '    for x in y:', '        print(x)', '    return 1'];
  const root = findBlocks(lines, 'python')!;
  assert.deepEqual(focusedBlock(lines, root, { line: 1, ch: 6 })?.start, { line: 2, ch: 8 });
});

test('a block on one line takes the focus only inside its brackets', () => {
  const lines = ['try {', '  const x = 1;', '  payments.push(payment);', '}'];
  const root = findBlocks(lines, 'javascript')!;
  const at = (line: number, ch: number) => focusedBlock(lines, root, { line, ch })?.start;
  // After the semicolon, the try body holds the cursor, not the call's parentheses.
  assert.deepEqual(at(2, 25), { line: 1, ch: 2 });
  assert.deepEqual(at(2, 18), { line: 2, ch: 16 });
});
