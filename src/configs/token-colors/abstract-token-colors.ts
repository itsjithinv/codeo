import { Palette } from '../../colors';

export abstract class AbstractTokenColorsConfig {
  theme: Palette;
  fontStyle: string;
  constructor(theme: Palette, fontStyle: string) {
    this.theme = theme;
    this.fontStyle = fontStyle;
  }

  abstract generateConfig(): object;
}
