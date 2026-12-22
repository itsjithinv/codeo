/**
 * Finds the nested blocks of a document: the content between matching brackets, between an HTML or JSX
 * start tag and its end tag, and (in Python and YAML) the lines indented under a line. Brackets inside
 * strings and comments are skipped. Pure code with no VS Code imports, so it is unit tested directly.
 *
 * VS Code does not share its syntax tokens with extensions, so this is a light scanner of its own rather
 * than a full parser: one pass over the text, with no work per keystroke beyond a debounced rescan.
 */
import { indentationRegions } from './indentation';
import { scan } from './scanner';
import { syntaxFor } from './syntax';
import { buildTree } from './tree';
import { ALL_KINDS, Block, FinderOptions } from './types';

export { blockContains, buildTree, focusedBlock } from './tree';
export * from './types';

/** The block tree of a document, rooted at the whole-file block; undefined for an empty document. */
export function findBlocks(lines: string[], languageId: string, options: FinderOptions = ALL_KINDS): Block | undefined {
  const syntax = syntaxFor(languageId);
  const { regions, lineInfo } = scan(lines, syntax, options);
  if (syntax.indentation && options.indentation) {
    regions.push(...indentationRegions(lines, lineInfo));
  }
  return buildTree(lines, regions);
}
