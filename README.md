<p align="left">
    <img src="https://raw.githubusercontent.com/itsjithinv/codeo/main/codeo-dark.png" width="80" />
    <h1 align="left">Codeo</h1>
</p>

![VS Code Marketplace Installs](https://img.shields.io/visual-studio-marketplace/i/JithinVijayan.codeo)
![Visual Studio Marketplace Version](https://img.shields.io/visual-studio-marketplace/v/JithinVijayan.codeo)
[![Preview in vscode.dev](https://img.shields.io/badge/preview%20in-vscode.dev-blue)](https://vscode.dev/theme/JithinVijayan.codeo)

Codeo is a Visual Studio Code theme for long, late-night coding sessions. Its dark navy palette keeps contrast for the code you read and keeps the rest of the editor quiet, with a matching light theme for daytime.

Codeo also hides the values in your `.env` files on screen, so you can share your screen or present without leaking secrets.

![Preview](preview.png)

# Contents

- [Installation](#installation)
- [Themes](#themes)
- [Features](#features)
  - [Comment tags](#comment-tags)
  - [Hide .env values](#hide-env-values)
  - [Presentation mode](#presentation-mode)
- [Settings](#settings)
- [Customisation tips](#customisation-tips)
- [Development](#development)
- [Changelog](#changelog)

# Installation

1. Open the **Extensions** view in VS Code (`Cmd+Shift+X` on macOS, `Ctrl+Shift+X` on Windows and Linux).
2. Search for `Codeo` and click **Install**.
3. Run **Preferences: Color Theme** from the Command Palette (`Cmd+Shift+P` / `Ctrl+Shift+P`) and pick **Codeo**.

Or install it from a terminal:

```bash
code --install-extension JithinVijayan.codeo
```

Codeo needs VS Code 1.80 or later, and also works in VS Code for the Web.

# Themes

| Theme | Description |
| --- | --- |
| **Codeo** | Dark theme with italic keywords and comments |
| **Codeo (No Italics)** | Dark theme without italics |
| **Codeo Light** | Light theme with italic keywords and comments |
| **Codeo Light (No Italics)** | Light theme without italics |

To drop italics without switching themes, turn off **Codeo: Italics** in [Settings](#settings).

# Features

## Comment tags

Tags inside comments are colored and bold, so they stand out when you scan a file:

| Tag | Dark | Light |
| --- | --- | --- |
| `FIXME`, `BUG`, `XXX` | red `#ff5874` | red `#d3423e` |
| `TODO`, `HACK` | amber `#FFEB95` | amber `#a06200` |
| `NOTE` | blue `#82b1ff` | blue `#4876d6` |

Only the tag word is colored, and only inside comments, in about 70 languages. This uses VS Code's own syntax highlighting, so no extension code runs while you type. You can change the colors or turn off the bold in [Settings](#settings).

## Hide .env values

Values in `.env` files are shown as `••••••••`. Keys and comments stay visible, and the file itself is never changed. Every value gets the same mask, so its length isn't revealed either.

![A .env file in Codeo with every value masked except DB_PASSWORD, which was revealed with its Show link](resouces/env-masking.png)

- **One value:** click **Show** above it. It changes to **Hide**; click again to mask the value. You can also hover the value and click the link.
- **All values:** click **Show all** above the first line (it changes to **Hide all**), or use the eye button in the editor title bar.
- **Reset:** every value is masked again after you reload VS Code.

Files named `.env`, `.env.*` (such as `.env.local` and `.env.example`) and `*.env` are masked by default. Codeo also turns off the minimap for `.env` files, because the minimap draws the real characters.

> **Note:** masking only changes what the editor draws. Values can still appear in Search results, in the terminal, in diffs, and when copied. Avoid those while sharing your screen.

## Presentation mode

Start presentation mode before you share your screen. Every `.env` value stays hidden, including ones you revealed earlier, and the Show links are turned off.

- **Start:** click **Start presentation mode** above the first line of a `.env` file, or run **Codeo: Start Presentation Mode**.
- **Stop:** click the link above the first line, the lock in the editor title bar, or **Presenting** in the status bar. You can also run **Codeo: Stop Presentation Mode**.

Presentation mode is saved as a setting, so it stays on after you restart VS Code until you stop it.

# Settings

Run **Codeo: Open Settings** from the Command Palette, or click the gear next to Codeo in the color theme picker.

| Setting | Default | Description |
| --- | --- | --- |
| `codeo.italics` | `true` | Italic keywords and comments in Codeo and Codeo Light |
| `codeo.commentTags.bold` | `true` | Bold comment tags |
| `codeo.booleans.bold` | `true` | Bold `true` and `false` |
| `codeo.darkColors.*` | theme colors | Colors in Codeo and Codeo (No Italics) |
| `codeo.lightColors.*` | theme colors | Colors in Codeo Light and Codeo Light (No Italics) |
| `codeo.envMask.enabled` | `true` | Mask values in `.env` files |
| `codeo.envMask.filePatterns` | `.env`, `.env.*`, `*.env` | File names to mask |
| `codeo.envMask.maskText` | `••••••••` | Text drawn in place of each value |
| `codeo.envMask.showToggleButtons` | `true` | Show the Show/Hide links above values |
| `codeo.presentationMode` | `false` | Keep every value hidden |

Each of `codeo.darkColors` and `codeo.lightColors` has `fixmeTag`, `todoTag`, `noteTag`, `true`, `false`, `cursor`, `selection` and `lineHighlight`.

Codeo applies color and italics settings as overrides in your user settings, under `editor.tokenColorCustomizations` and `workbench.colorCustomizations`. They apply only to the Codeo themes. Codeo changes only the entries it adds, and resetting a setting removes its override. If you uninstall Codeo, reset those settings first, or remove the `codeo:` entries from your `settings.json` afterwards.

The Show/Hide links are CodeLens links, so they also need `editor.codeLens` to be on (it is by default).

# Customisation tips

## Separate the editor from the sidebar

Codeo uses contrast sparingly to reduce visual noise, so the sidebar and editor share a background. To make the split more visible, add this to your `settings.json` and adjust the colors to taste:

```json
"workbench.colorCustomizations": {
  "[Codeo]": {
    "activityBar.background": "#000C1D",
    "activityBar.border": "#102a44",
    "editorGroup.border": "#102a44",
    "sideBar.background": "#001122",
    "sideBar.border": "#102a44",
    "sideBar.foreground": "#8BADC1"
  },
  "[Codeo (No Italics)]": {
    "activityBar.background": "#000C1D",
    "activityBar.border": "#102a44",
    "editorGroup.border": "#102a44",
    "sideBar.background": "#001122",
    "sideBar.border": "#102a44",
    "sideBar.foreground": "#8BADC1"
  }
}
```

## Font in the preview

The preview uses [JetBrains Mono](https://www.jetbrains.com/lp/mono/) with ligatures:

```json
"editor.fontFamily": "JetBrains Mono",
"editor.fontLigatures": true
```

# Development

The themes are generated from TypeScript in `src/`:

- **Palettes:** `src/colors/`
- **Token colors per language:** `src/configs/token-colors/`
- **Comment tag and Kotlin grammar injections:** `src/build-grammars.ts`
- **Extension code (.env masking and settings):** `src/extension/`

```bash
npm install
```

```bash
npm run build
```

`npm run build` writes the theme JSON files to `themes/`, the grammar injections to `syntaxes/`, and the bundled extension code to `dist/`.

To try your changes in VS Code for the Web:

```bash
npm run web
```

To build a `.vsix` and install it in VS Code:

```bash
npm run package
```

```bash
code --install-extension codeo-1.3.0.vsix --force
```

To publish to the Visual Studio Marketplace, sign in with your publisher account (`npx vsce login JithinVijayan`), then run:

```bash
npm run release
```

# Changelog

See [CHANGELOG.md](CHANGELOG.md).

# License

[MIT](LICENSE)
