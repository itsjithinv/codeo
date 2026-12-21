import type { DarkColors } from './dark/dark-colors';

/** A theme color as a hex string, or null to leave it unset so VS Code uses its default. */
export type Color = string | null;

/**
 * Every color a theme variant must provide. The dark palette is the reference:
 * adding a key there makes the compiler require it in every other variant.
 */
export type Palette = Record<keyof typeof DarkColors, Color>;
