import { AbstractTokenColorsConfig } from '../abstract-token-colors';

export class JavaTokenColorConfig extends AbstractTokenColorsConfig {
  generateConfig(): object[] {
    return [
      {
        // Annotations match TypeScript decorators instead of looking like keywords.
        name: 'Java Annotations',
        scope: ['storage.type.annotation.java', 'punctuation.definition.annotation.java'],
        settings: {
          foreground: this.theme.javaAnnotation,
        },
      },
      {
        // Package and import paths read as plain names, like module paths in TypeScript.
        name: 'Java Package and Import Paths',
        scope: [
          'storage.modifier.package.java',
          'storage.modifier.import.java',
          'storage.modifier.package.java punctuation.separator.java',
          'storage.modifier.import.java punctuation.separator.java',
        ],
        settings: {
          foreground: this.theme.javaPackagePath,
          fontStyle: '',
        },
      },
    ];
  }
}
