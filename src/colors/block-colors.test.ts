import { test } from 'node:test';
import * as assert from 'node:assert/strict';
import * as fs from 'fs';
import * as path from 'path';
import { DarkColors, LightColors, MidnightColors, Palette } from '.';
import { mix } from './block-colors';

const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, '../../package.json'), 'utf8'));
const settings = manifest.contributes.configuration.find((s: { title: string }) => s.title === 'Block Highlighting').properties;
const themeColors = new Map<string, { dark: string; light: string }>(
  manifest.contributes.colors.map((c: { id: string; defaults: { dark: string; light: string } }) => [c.id, c.defaults]),
);

/** A palette's block colors under the keys of the codeo.blocks.colors.* settings. */
function settingColors(palette: Palette): Record<string, string | null> {
  const colors: Record<string, string | null> = {};
  for (let n = 0; n <= 10; n++) {
    colors[`depth${n}`] = palette[`blockDepth${n}Background` as keyof Palette];
  }
  colors.border = palette.blockBorder;
  colors.focusBorder = palette.blockFocusBorder;
  colors.focusBackground = palette.blockFocusBackground;
  return colors;
}

test('mix blends two colors', () => {
  assert.equal(mix('#000000', '#ffffff', 0.5), '#808080');
  assert.equal(mix('#102030', '#102030', 0.7), '#102030');
});

test('each variant color setting defaults to that variant’s theme colors', () => {
  assert.deepEqual(settings['codeo.blocks.colors.codeo'].default, settingColors(DarkColors));
  assert.deepEqual(settings['codeo.blocks.colors.midnight'].default, settingColors(MidnightColors));
  assert.deepEqual(settings['codeo.blocks.colors.light'].default, settingColors(LightColors));
});

test('the contributed theme colors default to Codeo and Codeo Light', () => {
  const dark = settingColors(DarkColors);
  const light = settingColors(LightColors);
  for (const [key, id] of Object.entries({ ...Object.fromEntries(Array.from({ length: 11 }, (_, n) => [`depth${n}`, `depth${n}Background`])), border: 'border', focusBorder: 'focusBorder', focusBackground: 'focusBackground' })) {
    assert.equal(themeColors.get(`codeo.blocks.${id}`)?.dark, dark[key], id);
    assert.equal(themeColors.get(`codeo.blocks.${id}`)?.light, light[key], id);
  }
});
