/** The codeo.blocks.* settings, read into one object. */
import * as vscode from 'vscode';
import { FinderOptions } from './finder';
import { CodeoVariant } from './theme';

export const SECTION = 'codeo.blocks';

/** The colors each variant's codeo.blocks.colors.<variant> setting holds. */
export const COLOR_KEYS = [
  'depth0', 'depth1', 'depth2', 'depth3', 'depth4', 'depth5', 'depth6', 'depth7', 'depth8', 'depth9', 'depth10',
  'border', 'focusBorder', 'focusBackground',
] as const;
export type ColorKey = (typeof COLOR_KEYS)[number];

/** Depths past this reuse the colors from depth 1 on. */
export const DEPTH_COLORS = 10;

/** nested: every block gets a box; focus: only the block holding the cursor does. */
export type BlockStyle = 'nested' | 'focus';

/** treeSitter: syntax trees where Codeo has a grammar, the scanner elsewhere; scanner: the scanner everywhere. */
export type BlockParser = 'treeSitter' | 'scanner';

export interface BlockSettings {
  style: BlockStyle;
  parser: BlockParser;
  maxDepth: number;
  fileBlock: boolean;
  /** Files larger than this many KB are not scanned. */
  maxFileSize: number;
  highlightFocused: boolean;
  singleLineBlocks: boolean;
  backgrounds: boolean;
  borderWidth: number;
  focusBorderWidth: number;
  borderRadius: number;
  excludedLanguages: string[];
  finder: FinderOptions;
  /** Per variant, only the colors the user changed from the theme's own; the rest come from the theme. */
  customColors: Record<CodeoVariant, Partial<Record<ColorKey, string>>>;
}

/** Any CSS color or gradient; anything that could break out of the style rule is refused. */
const SAFE_COLOR = /^[#\w\s(),.%-]+$/;

function customColors(config: vscode.WorkspaceConfiguration, variant: CodeoVariant): Partial<Record<ColorKey, string>> {
  const setting = `colors.${variant}`;
  const values = config.get<Record<string, unknown>>(setting) ?? {};
  const defaults = (config.inspect<Record<string, string>>(setting)?.defaultValue ?? {}) as Record<string, string>;
  const custom: Partial<Record<ColorKey, string>> = {};
  for (const key of COLOR_KEYS) {
    const value = values[key];
    if (typeof value === 'string' && SAFE_COLOR.test(value.trim()) && value.trim().toLowerCase() !== defaults[key]?.toLowerCase()) {
      custom[key] = value.trim();
    }
  }
  return custom;
}

export function readBlockSettings(): BlockSettings {
  const config = vscode.workspace.getConfiguration(SECTION);
  const number = (key: string, fallback: number, min: number, max: number) =>
    Math.min(max, Math.max(min, config.get<number>(key, fallback)));
  return {
    style: config.get<string>('style') === 'focus' ? 'focus' : 'nested',
    parser: config.get<string>('parser') === 'scanner' ? 'scanner' : 'treeSitter',
    maxDepth: number('maxDepth', 10, -1, 50),
    fileBlock: config.get<boolean>('fileBlock', false),
    maxFileSize: number('maxFileSize', 1024, 0, 20480),
    highlightFocused: config.get<boolean>('highlightFocused', true),
    singleLineBlocks: config.get<boolean>('singleLineBlocks', false),
    backgrounds: config.get<boolean>('backgrounds', true),
    borderWidth: number('borderWidth', 1, 0, 4),
    focusBorderWidth: number('focusBorderWidth', 2, 0, 4),
    borderRadius: number('borderRadius', 4, 0, 12),
    excludedLanguages: config.get<string[]>('excludedLanguages', []),
    finder: {
      curlyBrackets: config.get<boolean>('curlyBrackets', true),
      roundBrackets: config.get<boolean>('roundBrackets', true),
      squareBrackets: config.get<boolean>('squareBrackets', true),
      tags: config.get<boolean>('tags', true),
      indentation: config.get<boolean>('indentation', true),
    },
    customColors: {
      codeo: customColors(config, 'codeo'),
      midnight: customColors(config, 'midnight'),
      light: customColors(config, 'light'),
    },
  };
}

export const isEnabled = () => vscode.workspace.getConfiguration(SECTION).get<boolean>('enabled', true);
