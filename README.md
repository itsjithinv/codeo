<p align="left">
    <img src="https://raw.githubusercontent.com/itsjithinv/codeo/main/codeo-dark.png" width="80" />
    <h1 align="left">Codeo</h1>
</p>

![VS Code Marketplace Installs](https://img.shields.io/visual-studio-marketplace/i/JithinVijayan.codeo)
![Visual Studio Marketplace Version](https://img.shields.io/visual-studio-marketplace/v/JithinVijayan.codeo)
[![Preview in vscode.dev](https://img.shields.io/badge/preview%20in-vscode.dev-blue)](https://vscode.dev/theme/JithinVijayan.codeo)

Codeo is a Visual Studio Code theme for long, late-night coding sessions. Its dark navy palette keeps contrast for the code you read and keeps the rest of the editor quiet, with a true black version for OLED screens and a matching light theme for daytime.

Codeo also hides secrets on screen, so you can share your screen or present without leaking them: every value in `.env` files, passwords, tokens and keys in config files, and any line of code you mark with `// @secret`.

![Preview](preview.png)

# Contents

- [Installation](#installation)
- [Themes](#themes)
  - [Codeo Midnight](#codeo-midnight)
  - [Agents window](#agents-window)
- [Features](#features)
  - [Comment tags](#comment-tags)
  - [Hide .env values](#hide-env-values)
  - [Hide secrets in config files](#hide-secrets-in-config-files)
  - [Mark secrets in code](#mark-secrets-in-code)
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
| **Codeo Midnight** | Codeo on true black, for OLED screens, with italic keywords and comments |
| **Codeo Midnight (No Italics)** | Codeo Midnight without italics |

## Codeo Midnight

Codeo Midnight has the same syntax colors as Codeo, on a pure black background. On an OLED screen, black pixels are switched off, so the editor, side bar and panels use less power and look deeper. Menus, Quick Open and other floating widgets use near-black surfaces, so they still stand out.

![Codeo Midnight: the Explorer and a TypeScript file on a pure black background](resouces/codeo-midnight.png)

The `codeo.darkColors.*` settings apply to Codeo Midnight too.

To drop italics without switching themes, turn off **Codeo: Italics** in [Settings](#settings).

## Agents window

Every Codeo theme also applies to VS Code's Agents window, where you start and follow agent sessions. Files you open there get the same syntax colors, and `.env` values, config secrets and `@secret` lines stay masked.

![The VS Code Agents window in Codeo: the Sessions list, the new session prompt, and payments.ts with its @secret values masked](resouces/agents-window.png)

The Agents window only loads extensions that say they support it. Before 1.5.0, Codeo did not, so the window used VS Code's default gray theme. If you see that gray, update Codeo.

# Features

## Comment tags

Tags inside comments are colored and bold, so they stand out when you scan a file:

| Tag | Dark | Light |
| --- | --- | --- |
| `FIXME`, `BUG`, `XXX` | red `#ff5874` | red `#ca322e` |
| `TODO`, `HACK` | amber `#FFEB95` | amber `#9a5e00` |
| `NOTE` | blue `#82b1ff` | blue `#3467d2` |

Only the tag word is colored, and only inside comments, in about 70 languages. This uses VS Code's own syntax highlighting, so no extension code runs while you type. You can change the colors or turn off the bold in [Settings](#settings).

## Hide .env values

Values in `.env` files are shown as `••••••••`. Keys and comments stay visible, and the file itself is never changed. Every value gets the same mask, so its length isn't revealed either.

![A .env file in Codeo with every value masked except DB_PASSWORD, which was revealed with its Show link](resouces/env-masking.png)

- **One value:** click **Show** above it. It changes to **Hide**; click again to mask the value. You can also hover the value and click the link.
- **All values:** click **Show all** above the first line (it changes to **Hide all**), or use the eye button in the editor title bar.
- **Reset:** every value is masked again after you reload VS Code.

Files named `.env`, `.env.*` (such as `.env.local` and `.env.example`) and `*.env` are masked by default. Codeo also turns off the minimap for `.env` files, because the minimap draws the real characters.

> **Note:** masking only changes what the editor draws. Values can still appear in Search results, in the terminal, in diffs, and when copied. Avoid those while sharing your screen.

## Hide secrets in config files

In config files, Codeo masks the values of keys that look like secrets, and leaves the rest of the file readable. Here `password` has been revealed with its **Show** link, and `max_tokens` is never masked because it isn't a secret:

![A YAML config in Codeo with api_key and webhook_secret masked, password revealed, and the other values visible](resouces/secret-config.png)

- **Files:** YAML, JSON, TOML, INI, `.properties`, Terraform `.tfvars` and `.hcl`, `.npmrc`, `.pypirc`, `.yarnrc` and `credentials`. Change the list with `codeo.secretMask.filePatterns`.
- **Keys:** names containing `password`, `passwd`, `passphrase`, `secret`, `apikey`, `privatekey`, `accesskey`, `credential` or `connectionstring`, names ending in `token`, and `auth`. Case and the separators `_`, `-` and `.` are ignored, so `API_KEY`, `apiKey` and `api-key` all match. Change the list with `codeo.secretMask.keyPatterns`.
- **Formats:** `key: value`, `"key": "value"`, `key = value`, docker-compose `- KEY=value` lists, `.npmrc` lines such as `//registry.npmjs.org/:_authToken=…`, and YAML block values (`private_key: |`), whose indented lines are all masked.

Each masked value has the same **Show**/**Hide** link and hover as in `.env` files.

## Mark secrets in code

Hard-coded secrets in code can be masked too. Start a comment with `@secret`:

![TypeScript in Codeo where three values marked with @secret are masked, and WEBHOOK_SECRET is revealed with its Hide link above it](resouces/secret-marker.png)

- **On a line of its own, or in a doc comment,** `@secret` masks the next line of code.
- **After code on the same line,** it masks that line.
- Strings on the line are masked, including multi-line strings. A line without strings has the value after `=` or `:` masked.
- The marker has to start the comment, so a comment that only mentions it, like the first line above, doesn't mask anything.

It works in any language with `//`, `#`, `--`, `;`, `%`, `/* */` or `<!-- -->` comments. Change the marker with `codeo.secretMask.marker`.

> **Note:** outside `.env` files the minimap still draws the real characters. Presentation mode hides the minimap, or you can turn it off with `editor.minimap.enabled`.

## Presentation mode

Start presentation mode before you share your screen. Every secret stays hidden, in `.env` files, config files and marked code, including ones you revealed earlier, and the Show links are turned off.

![VS Code in presentation mode: a larger font, no side bar or minimap, every marked value masked, and Presenting in the status bar](resouces/presentation-mode.png)

It also sets up the editor for sharing, and puts everything back when you stop:

- **Bigger text:** zooms the editor font in 2 steps (`codeo.presentation.fontZoom`).
- **Less clutter:** hides the minimap and closes the side bar (`codeo.presentation.hideMinimap`, `codeo.presentation.hideSideBar`). Hiding the activity bar is available too, off by default (`codeo.presentation.hideActivityBar`).

To start and stop it:

- **Start:** click **Start presentation mode** above the first line of a `.env` file, or run **Codeo: Start Presentation Mode**.
- **Stop:** click the link above the first line, the lock in the editor title bar, or **Presenting** in the status bar. You can also run **Codeo: Stop Presentation Mode**.

Presentation mode is saved as a setting, so it stays on after you restart VS Code until you stop it. Stopping resets the editor font zoom, including any zoom you set yourself while presenting.

# Settings

Run **Codeo: Open Settings** from the Command Palette, or click the gear next to Codeo in the color theme picker.

| Setting | Default | Description |
| --- | --- | --- |
| `codeo.italics` | `true` | Italic keywords and comments in Codeo, Codeo Light and Codeo Midnight |
| `codeo.commentTags.bold` | `true` | Bold comment tags |
| `codeo.booleans.bold` | `true` | Bold `true` and `false` |
| `codeo.darkColors.*` | theme colors | Colors in Codeo, Codeo Midnight and their No Italics versions |
| `codeo.lightColors.*` | theme colors | Colors in Codeo Light and Codeo Light (No Italics) |
| `codeo.envMask.enabled` | `true` | Mask values in `.env` files |
| `codeo.envMask.filePatterns` | `.env`, `.env.*`, `*.env` | File names to mask |
| `codeo.envMask.maskText` | `••••••••` | Text drawn in place of each value |
| `codeo.envMask.showToggleButtons` | `true` | Show the Show/Hide links above masked values, in any file |
| `codeo.secretMask.enabled` | `true` | Mask secrets in config files and `@secret`-marked code |
| `codeo.secretMask.marker` | `@secret` | Comment marker for secrets in code |
| `codeo.secretMask.filePatterns` | YAML, JSON, TOML and other config files | Config files whose secret keys are masked |
| `codeo.secretMask.keyPatterns` | `*password*`, `*secret*`, `*token`, `*apikey*` and others | Key names whose values are masked |
| `codeo.presentationMode` | `false` | Keep every secret hidden and set up the editor for sharing |
| `codeo.presentation.fontZoom` | `2` | Editor font zoom steps while presenting; `0` keeps the size |
| `codeo.presentation.hideMinimap` | `true` | Hide the minimap while presenting |
| `codeo.presentation.hideSideBar` | `true` | Close the side bar while presenting |
| `codeo.presentation.hideActivityBar` | `false` | Hide the activity bar while presenting |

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

## Semantic highlighting

Codeo leaves semantic highlighting off, so code is colored the same way in every language. To let language servers refine the colors (for example, coloring a parameter the same everywhere it is used), add this to your `settings.json`:

```json
"editor.semanticHighlighting.enabled": true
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
- **Extension code (secret masking, presentation mode and settings):** `src/extension/`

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
