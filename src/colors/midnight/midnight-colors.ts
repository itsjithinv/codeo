import { blockColors } from '../block-colors';
import { DarkColors } from '../dark/dark-colors';
import type { Color, Palette } from '../palette';

// Codeo Midnight: Codeo on true black, for OLED screens. Syntax colors are Codeo's own;
// only the navy backgrounds and borders change, so the editor, side bar and panels are
// pure black (pixels off), and widgets that float above them use near-black surfaces.

/** Codeo's navy UI colors → their Midnight versions. Matched by value, so new keys follow along. */
const SURFACES: Record<string, string> = {
  // The main background: editor, side bar, activity bar, panel, status bar.
  '#011627': '#000000',
  // Slightly darker navy: inactive tabs and title bar, shadows.
  '#010b14': '#000000',
  '#010e1a': '#000000',
  '#01111d': '#05080b',
  '#001122': '#05080b',
  // Floating widgets: hover, suggest, Quick Input, inline chat.
  '#021320': '#070b10',
  '#2c3043': '#070b10',
  // Raised surfaces: inputs, menus, the active tab, the command center.
  '#0b253a': '#0b1219',
  '#0b2942': '#0b1219',
  // List focus and inactive selection.
  '#010d18': '#0e1823',
  '#0e293f': '#0e1823',
  // Status bar item hover and the debugging status bar.
  '#202431': '#11171e',
  '#1f2330': '#11171e',
  // Borders.
  '#122d42': '#15212c',
  '#262a39': '#161c24',
  '#272b3b': '#161c24',
  '#25293a': '#161c24',
  '#2b2f40': '#1a2530',
};

/** Keys whose Codeo value does not work on black. */
const OVERRIDES: Partial<Palette> = {
  // Codeo darkens the current line; on black that is invisible, so lighten it a little. Translucent, so
  // block highlighting boxes show through it; on black it is #0a1016.
  editorLineHighlightBackground: '#64a0dc1a',
  // Codeo's list hover matches the side bar; give it a faint surface so hovering shows.
  listHoverBackground: '#0a1016',
  // Block highlighting on black: the same slate and accent, in slightly larger steps so they show on black.
  ...blockColors({
    background: '#000000',
    hue: '#8696a7',
    step: 0.075,
    cap: 0.17,
    border: 0.3,
    accent: '#82AAFF',
    focusTint: 0.12,
  }),
};

function toMidnight(color: Color): Color {
  return color === null ? null : SURFACES[color.toLowerCase()] ?? color;
}

export const MidnightColors: Palette = {
  ...(Object.fromEntries(
    Object.entries(DarkColors).map(([key, color]) => [key, toMidnight(color)])
  ) as Palette),
  ...OVERRIDES,
};
