import { test } from 'node:test';
import * as assert from 'node:assert/strict';
import { findBlocks, focusedBlock } from '../finder';
import { shownColumn, visualColumn } from './columns';
import { LayoutSettings, Piece, focusPieces, layoutWindow, prepareLayout } from './layout';

const SETTINGS: LayoutSettings = { maxDepth: 10, singleLineBlocks: false, fileBlock: true, focusOnly: false, tabSize: 4 };

function layout(lines: string[], settings: Partial<LayoutSettings> = {}, cursor?: { line: number; ch: number }, window = [0, 1000]): Piece[] {
  const root = findBlocks(lines, 'javascript')!;
  const focused = cursor ? focusedBlock(lines, root, cursor) : undefined;
  const prepared = prepareLayout(lines, root, { ...SETTINGS, ...settings });
  return [...layoutWindow(prepared, window[0], window[1]), ...focusPieces(prepared, focused, window[0], window[1])];
}

/** Pieces as "line depth kind left-right" with their borders, file block left out, sorted. */
function pieces(...args: Parameters<typeof layout>): string[] {
  return layout(...args)
    .filter(p => p.depth > 0)
    .map(p => `${p.line} d${p.depth} ${p.kind} ${p.left}-${p.right}${p.top ? ' top' : ''}${p.bottom ? ' bottom' : ''}${p.focused ? (p.outline ? ' outline' : ' tint') : ''}`)
    .sort();
}

test('tabs count to the next tab stop', () => {
  assert.equal(visualColumn('\tx', 1, 4), 4);
  assert.equal(visualColumn('ab\tx', 3, 4), 4);
  assert.equal(visualColumn('ab\tx', 3, 2), 4);
});

test('a block draws one piece per line, from its leftmost to its rightmost content', () => {
  const lines = ['if (x) {', '  a();', '', '  longer();', '}'];
  assert.deepEqual(pieces(lines), ['1 d1 box 2-11 top', '2 d1 box 2-11', '3 d1 box 2-11 bottom']);
});

test('single-line blocks are drawn only when asked; the focus layer draws a focused one', () => {
  const lines = ['f(a, b);'];
  assert.deepEqual(pieces(lines), []);
  assert.deepEqual(pieces(lines, { singleLineBlocks: true }), ['0 d1 box 2-6 top bottom']);
  assert.deepEqual(pieces(lines, {}, { line: 0, ch: 3 }), ['0 d1 box 2-6 top bottom outline', '0 d1 box 2-6 top bottom tint']);
});

test('content starting after the opener and ending before the closer makes steps', () => {
  const lines = ['call(first,', '  second)'];
  assert.deepEqual(pieces(lines), ['0 d1 bottomEdge 8-11', '0 d1 box 5-11 top', '1 d1 box 2-8 bottom', '1 d1 topEdge 2-5']);
});

test('outer boxes reach further right than the boxes they hold', () => {
  const lines = ['a {', '  b {', '    c;', '    d;', '  }', '}'];
  const rightPx = new Map(layout(lines).map(p => [p.depth, p.rightPx]));
  assert.ok(rightPx.get(1)! > rightPx.get(2)!);
});

test('moving the cursor changes only the focus layer', () => {
  const lines = ['a {', '  f(x);', '  b {', '    c;', '    d;', '  }', '}'];
  const boxes = (cursor?: { line: number; ch: number }) => layout(lines, {}, cursor).filter(p => !p.focused);
  assert.deepEqual(boxes({ line: 1, ch: 4 }), boxes());
  assert.deepEqual(boxes({ line: 3, ch: 4 }), boxes());
});

test('the focus layer traces the focused block’s own box, and only it', () => {
  const lines = ['a {', '  b {', '    c {', '      x;', '      y;', '    }', '  }', '  d {', '    z;', '    w;', '  }', '}'];
  const all = layout(lines, {}, { line: 1, ch: 3 });
  const strip = (list: Piece[]) => list.map(({ focused, outline, ...rest }) => rest);
  const ownBox = all.filter(p => !p.focused && p.depth === 2 && p.line <= 6);
  assert.deepEqual(strip(all.filter(p => p.outline)), strip(ownBox));
  // The tint covers the same lines, without the step edges.
  assert.deepEqual(strip(all.filter(p => p.focused && !p.outline)), strip(ownBox.filter(p => p.kind === 'box')));
  // The boxes inside the focused block stay drawn.
  assert.ok(all.some(p => !p.focused && p.depth === 3));
  // The whole-file block is never the focus.
  const prepared = prepareLayout(lines, findBlocks(lines, 'javascript')!, SETTINGS);
  assert.deepEqual(focusPieces(prepared, prepared.root, 0, 100), []);
});

test('maxDepth limits the drawn depth, and only the requested lines are laid out', () => {
  const lines = ['a {', '  b {', '    c;', '    d;', '  }', '}'];
  assert.ok(pieces(lines, { maxDepth: 1 }).every(p => p.includes(' d1 ')));
  assert.deepEqual(pieces(lines, {}, undefined, [2, 2]), ['2 d1 box 2-6', '2 d2 box 4-6 top']);
  assert.deepEqual(layout(lines, { maxDepth: -1 }), []);
});

test('the whole-file box is drawn only when asked', () => {
  const lines = ['if (x) {', '  a();', '}'];
  assert.ok(layout(lines).some(p => p.depth === 0));
  assert.ok(!layout(lines, { fileBlock: false }).some(p => p.depth === 0));
});

test('the focus style draws only the focused block, with no room kept for inner boxes', () => {
  const lines = ['function f() {', '  for (const u of us) {', '    if (u) {', '      log(u);', '      log(u);', '    }', '  }', '}'];
  assert.deepEqual(layout(lines, { focusOnly: true }), []);
  const focused = layout(lines, { focusOnly: true }, { line: 1, ch: 2 });
  assert.ok(focused.length > 0 && focused.every(p => p.focused && p.depth === 2));
  const nested = layout(lines, {}, { line: 1, ch: 2 }).filter(p => p.focused && p.kind === 'box');
  assert.ok(focused.filter(p => p.kind === 'box').every((p, i) => p.rightPx < nested[i].rightPx));
});

test('masked spans count at the length of the mask shown in their place', () => {
  const lines = ['{', '  "password": "a-very-long-secret",', '  "x": 1', '}'];
  const masked = new Map([[1, [{ start: 14, end: 34, length: 8 }]]]);
  assert.equal(shownColumn(lines, masked, 1, 35, 4), 23, 'after the value');
  assert.equal(shownColumn(lines, masked, 1, 20, 4), 22, 'inside the value');
  assert.equal(shownColumn(lines, masked, 1, 2, 4), 2, 'before the value');
  const root = findBlocks(lines, 'json')!;
  const box = (replacements = new Map()) =>
    layoutWindow(prepareLayout(lines, root, SETTINGS, replacements), 0, 10).find(p => p.depth === 1)!;
  assert.equal(box().right, 35);
  assert.equal(box(masked).right, 23);
});

test('an inner box sharing the focused block’s left edge cannot hide its outline', () => {
  // The object's closing brace is at the indent of the if body, so the call's box starts at the same column.
  const lines = ['if (x) {', '  a = f(b, {', '    c,', '  });', '}'];
  const all = layout(lines, {}, { line: 0, ch: 3 });
  const outline = all.filter(p => p.outline && p.kind === 'box');
  const inner = all.filter(p => !p.focused && p.depth === 2);
  assert.ok(inner.some(p => p.left === outline[0].left), 'the inner box shares the left edge');
  assert.ok(outline.every(p => p.depth === 1));
});

test('a block whose brackets are on different lines is drawn even when its content fits on one line', () => {
  assert.deepEqual(pieces(['call(', '    a, b);']), ['1 d1 box 4-8 top bottom']);
  assert.deepEqual(pieces(['if (x) {', '  a();', '}']), ['1 d1 box 2-6 top bottom']);
  // Opening and closing on the same line still needs singleLineBlocks.
  assert.deepEqual(pieces(['f(a, b);']), []);
});
