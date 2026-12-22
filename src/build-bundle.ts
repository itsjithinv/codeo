/**
 * Bundles the extension code twice: dist/extension.js for desktop VS Code (Node) and dist/web/extension.js
 * for VS Code in the browser (a web worker).
 *
 * The tree-sitter runtime works out its own script URL as it loads, from __filename or document. A web
 * worker has neither, so it would throw there. Codeo passes the runtime its WASM as bytes and never needs
 * that URL, so the bundle gives it a placeholder instead. The build fails if the runtime's code changes
 * so that this no longer applies.
 */
import * as esbuild from 'esbuild';
import * as fs from 'fs';

const SCRIPT_URL_THROW = "throw new Error('Unable to determine script URL');";
const SCRIPT_URL_PLACEHOLDER = "return 'file:///codeo/tree-sitter.js';";

const treeSitterInWorkers: esbuild.Plugin = {
  name: 'tree-sitter-in-workers',
  setup(build) {
    build.onLoad({ filter: /tree-sitter-wasm[\\/]wasm[\\/]tree-sitter\.js$/ }, args => {
      const source = fs.readFileSync(args.path, 'utf8');
      if (!source.includes(SCRIPT_URL_THROW)) {
        throw new Error(`${args.path} no longer throws when it cannot find its script URL; check src/build-bundle.ts.`);
      }
      return { contents: source.replace(SCRIPT_URL_THROW, SCRIPT_URL_PLACEHOLDER), loader: 'js' };
    });
  },
};

const common: esbuild.BuildOptions = {
  entryPoints: ['src/extension/extension.ts'],
  bundle: true,
  format: 'cjs',
  target: 'es2020',
  minify: true,
  logLevel: 'info',
  plugins: [treeSitterInWorkers],
};

async function main(): Promise<void> {
  await esbuild.build({ ...common, platform: 'node', external: ['vscode'], outfile: 'dist/extension.js' });
  // Node modules the runtime only touches when it runs in Node, which a web worker never reaches.
  await esbuild.build({
    ...common,
    platform: 'browser',
    external: ['vscode', 'fs', 'path', 'url', 'module'],
    outfile: 'dist/web/extension.js',
  });
}

main().catch(error => {
  console.error(error);
  process.exit(1);
});
