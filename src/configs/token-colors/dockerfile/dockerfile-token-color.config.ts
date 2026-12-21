import { AbstractTokenColorsConfig } from '../abstract-token-colors';

export class DockerfileTokenColorConfig extends AbstractTokenColorsConfig {
  generateConfig(): object[] {
    return [
      {
        // FROM, RUN, COPY and the other instructions use the keyword color, like SQL keywords.
        name: 'Dockerfile Instructions',
        scope: 'keyword.other.special-method.dockerfile',
        settings: {
          foreground: this.theme.dockerfileInstruction,
        },
      },
    ];
  }
}
