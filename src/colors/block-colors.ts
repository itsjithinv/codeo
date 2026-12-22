/**
 * Colors of block highlighting (the codeo.blocks.* theme colors). Boxes are the editor background moved a
 * step toward a neutral slate per depth, up to a cap so deep code stays calm, with one quiet border. The
 * theme's accent is kept for focus: the block the cursor is in gets an accent border and a faint accent
 * tint, drawn over its own box and under the boxes inside it, so where you are stands out from the nesting.
 */

export interface BlockColorRecipe {
  background: string;
  /** The neutral shade every box moves toward. */
  hue: string;
  /** How far each depth moves toward the hue, 0 to 1. */
  step: number;
  /** The furthest any depth moves. */
  cap: number;
  /** How far the shared border moves toward the hue. */
  border: number;
  /** The focus color: the focused block's border. */
  accent: string;
  /** The opacity of the accent tint laid over the focused block's own box, 0 to 1. */
  focusTint: number;
}

function channels(hex: string): number[] {
  const value = hex.replace('#', '');
  return [0, 2, 4].map(i => parseInt(value.slice(i, i + 2), 16));
}

/** a mixed with b: 0 gives a, 1 gives b. Both six-digit hex colors. */
export function mix(a: string, b: string, amount: number): string {
  const ca = channels(a);
  const cb = channels(b);
  return `#${ca
    .map((v, i) => Math.round(v + (cb[i] - v) * amount).toString(16).padStart(2, '0'))
    .join('')}`;
}

export function blockColors(recipe: BlockColorRecipe) {
  const toward = (amount: number) => mix(recipe.background, recipe.hue, amount);
  // The whole-file box (drawn only when asked) gets half a step, so it barely shows.
  const depth = (n: number) => toward(n === 0 ? recipe.step / 2 : Math.min(recipe.cap, recipe.step * n));
  return {
    blockDepth0Background: depth(0),
    blockDepth1Background: depth(1),
    blockDepth2Background: depth(2),
    blockDepth3Background: depth(3),
    blockDepth4Background: depth(4),
    blockDepth5Background: depth(5),
    blockDepth6Background: depth(6),
    blockDepth7Background: depth(7),
    blockDepth8Background: depth(8),
    blockDepth9Background: depth(9),
    blockDepth10Background: depth(10),
    blockBorder: toward(recipe.border),
    blockFocusBorder: recipe.accent,
    blockFocusBackground: `${recipe.accent}${Math.round(recipe.focusTint * 255).toString(16).padStart(2, '0')}`.toLowerCase(),
  };
}
