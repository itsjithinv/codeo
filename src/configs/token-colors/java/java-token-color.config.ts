import { AbstractTokenColorsConfig } from '../abstract-token-colors';

export class JavaTokenColorConfig extends AbstractTokenColorsConfig {
  generateConfig(): object[] {
    return [
      {
        // Annotations match TypeScript decorators instead of looking like keywords.
        // The Kotlin scopes come from kotlin-annotations.injection.json. Its grammar also tags the @ of labels
        // (return@forEach) as an annotation, so only the injection's own .codeo scope is colored here.
        name: 'Java and Kotlin Annotations',
        scope: [
          'storage.type.annotation.java',
          'punctuation.definition.annotation.java',
          'entity.name.function.annotation.kotlin',
          'punctuation.definition.annotation.kotlin.codeo',
        ],
        settings: {
          foreground: this.theme.javaAnnotation,
          fontStyle: '',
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
