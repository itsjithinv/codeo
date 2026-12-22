/**
 * The CSS of one drawn piece. Each piece is an empty element placed behind the text at column 0 of its
 * line and sized in multiples of the editor's character width. Colors are the theme's codeo.blocks.*
 * colors as CSS variables, so switching between Codeo variants recolors without a redraw; a color the
 * user set in codeo.blocks.colors.* is used as is instead.
 */
import { Piece } from '../layout/layout';
import { BlockSettings, ColorKey, DEPTH_COLORS } from '../settings';
import { CodeoVariant } from '../theme';

export interface PieceStyle {
  letterSpacing: number;
  settings: BlockSettings;
  variant: CodeoVariant;
}

const THEME_COLOR: Record<ColorKey, string> = {
  depth0: 'depth0Background',
  depth1: 'depth1Background',
  depth2: 'depth2Background',
  depth3: 'depth3Background',
  depth4: 'depth4Background',
  depth5: 'depth5Background',
  depth6: 'depth6Background',
  depth7: 'depth7Background',
  depth8: 'depth8Background',
  depth9: 'depth9Background',
  depth10: 'depth10Background',
  border: 'border',
  focusBorder: 'focusBorder',
  focusBackground: 'focusBackground',
};

function color(style: PieceStyle, key: ColorKey): string {
  return style.settings.customColors[style.variant][key] ?? `var(--vscode-codeo-blocks-${THEME_COLOR[key]})`;
}

const depthKey = (depth: number) => `depth${depth === 0 ? 0 : ((depth - 1) % DEPTH_COLORS) + 1}` as ColorKey;

/** Above every box (depth is at most 50), still behind the text. */
const OUTLINE_Z_INDEX = -800;

/**
 * The CSS of a piece. Equal pieces share one decoration type, so this string is also its key.
 *
 * A block's pieces stack in three layers, all behind the text: its box, the step edges of its box, then
 * the focus tint when it is the focused block. The boxes of deeper blocks sit above all three, so the
 * blocks inside the focused one stay drawn as they are. The focus outline sits above every box.
 */
export function pieceCss(piece: Piece, style: PieceStyle): string {
  const { settings } = style;
  const unit = style.letterSpacing ? `(1ch + ${style.letterSpacing}px)` : '1ch';
  const left = `calc(${piece.left} * ${unit} + ${piece.leftPx}px)`;
  const width = `calc(${piece.right - piece.left} * ${unit} + ${piece.rightPx - piece.leftPx}px)`;
  const borderWidth = piece.focused ? settings.focusBorderWidth : settings.borderWidth;
  const border = color(style, piece.focused ? 'focusBorder' : 'border');
  const zIndex = piece.outline ? OUTLINE_Z_INDEX : -1000 + piece.depth * 3 + (piece.focused ? 2 : piece.kind === 'box' ? 0 : 1);
  const common = `position: absolute; z-index: ${zIndex}; pointer-events: none; box-sizing: border-box; left: ${left}; width: ${width};`;

  if (piece.kind !== 'box') {
    const top = piece.kind === 'topEdge' ? '0' : `calc(100% - ${borderWidth}px)`;
    return `${common} top: ${top}; height: ${borderWidth}px; background: ${border};`;
  }
  const depthColor = color(style, depthKey(piece.depth));
  let background: string;
  if (piece.outline || !settings.backgrounds) {
    background = 'transparent';
  } else if (!piece.focused) {
    background = depthColor;
  } else {
    // The tint goes over the block's own box. The focus style draws no box under it, so it brings its own.
    const tint = color(style, 'focusBackground');
    background = settings.style === 'focus' ? `linear-gradient(${tint}, ${tint}), ${depthColor}` : tint;
  }
  // The tint has no border of its own: the outline draws it.
  const sideWidth = piece.focused && !piece.outline ? 0 : borderWidth;
  const top = piece.top ? sideWidth : 0;
  const bottom = piece.bottom ? sideWidth : 0;
  const topRadius = piece.top ? settings.borderRadius : 0;
  const bottomRadius = piece.bottom ? settings.borderRadius : 0;
  return (
    `${common} top: ${piece.top ? 1 : 0}px; height: calc(100% - ${(piece.top ? 1 : 0) + (piece.bottom ? 1 : 0)}px);` +
    ` background: ${background}; border: 0 solid ${border};` +
    ` border-width: ${top}px ${sideWidth}px ${bottom}px ${sideWidth}px;` +
    ` border-radius: ${topRadius}px ${topRadius}px ${bottomRadius}px ${bottomRadius}px;`
  );
}
