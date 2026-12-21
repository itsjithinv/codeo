import { Palette } from '../colors';

export abstract class AbstractBaseConfig {
  theme: Palette;
  constructor(theme: Palette) {
    this.theme = theme;
  }

  abstract generateConfig(): object;
}
