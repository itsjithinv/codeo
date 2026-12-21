import { AbstractTokenColorsConfig } from '../abstract-token-colors';

export class RustTokenColorConfig extends AbstractTokenColorsConfig {
  generateConfig(): object[] {
    return [
      {
        // #[derive(...)] and other attributes, colored like decorators.
        name: 'Rust Attributes',
        scope: ['meta.attribute.rust', 'punctuation.definition.attribute.rust', 'punctuation.brackets.attribute.rust'],
        settings: {
          foreground: this.theme.rustAttribute,
        },
      },
      {
        name: 'Rust Lifetimes',
        scope: ['entity.name.type.lifetime.rust', 'punctuation.definition.lifetime.rust'],
        settings: {
          foreground: this.theme.rustLifetime,
          fontStyle: this.fontStyle,
        },
      },
    ];
  }
}
