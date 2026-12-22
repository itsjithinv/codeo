/**
 * Copies the tree-sitter runtime and the grammars block highlighting uses into dist/wasm, where the
 * extension reads them at run time. Only the grammars listed in GRAMMARS ship.
 */
import * as fs from 'fs';
import * as path from 'path';
import { GRAMMARS, RUNTIME_WASM } from './extension/blocks/syntax-tree/grammars';

const source = path.dirname(require.resolve('@vscode/tree-sitter-wasm'));
const target = path.join(__dirname, '..', 'dist', 'wasm');

fs.rmSync(target, { recursive: true, force: true });
fs.mkdirSync(target, { recursive: true });
const files = new Set([RUNTIME_WASM, ...Object.values(GRAMMARS).map(grammar => grammar.wasm)]);
for (const file of files) {
  fs.copyFileSync(path.join(source, file), path.join(target, file));
}
console.log(`Copied ${files.size} tree-sitter files to dist/wasm`);
