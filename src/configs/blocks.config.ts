import { AbstractBaseConfig } from './abstract-base.config';

/** Block highlighting colors, read by the extension's codeo.blocks.* decorations. */
export class BlocksConfig extends AbstractBaseConfig {
  generateConfig(): object {
    return {
      'codeo.blocks.depth0Background': this.theme.blockDepth0Background,
      'codeo.blocks.depth1Background': this.theme.blockDepth1Background,
      'codeo.blocks.depth2Background': this.theme.blockDepth2Background,
      'codeo.blocks.depth3Background': this.theme.blockDepth3Background,
      'codeo.blocks.depth4Background': this.theme.blockDepth4Background,
      'codeo.blocks.depth5Background': this.theme.blockDepth5Background,
      'codeo.blocks.depth6Background': this.theme.blockDepth6Background,
      'codeo.blocks.depth7Background': this.theme.blockDepth7Background,
      'codeo.blocks.depth8Background': this.theme.blockDepth8Background,
      'codeo.blocks.depth9Background': this.theme.blockDepth9Background,
      'codeo.blocks.depth10Background': this.theme.blockDepth10Background,
      'codeo.blocks.border': this.theme.blockBorder,
      'codeo.blocks.focusBorder': this.theme.blockFocusBorder,
      'codeo.blocks.focusBackground': this.theme.blockFocusBackground,
    };
  }
}
