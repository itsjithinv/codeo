<p align="center">
  <img src="https://raw.githubusercontent.com/itsjithinv/codeo/main/codeo-dark.png" width="96" alt="Codeo theme logo" />
</p>

<h1 align="center">Codeo: VS Code Theme That Hides Secrets and Highlights Code Blocks</h1>

<p align="center">
  A dark, light and true black OLED theme for Visual Studio Code and Cursor. It hides passwords, API keys and <code>.env</code> values while you share your screen, draws a box around every nested code block, and makes TODO, FIXME and NOTE comments stand out.
</p>

<p align="center">
  <a href="https://marketplace.visualstudio.com/items?itemName=JithinVijayan.codeo"><img src="https://img.shields.io/visual-studio-marketplace/v/JithinVijayan.codeo?label=VS%20Code%20Marketplace" alt="Codeo on the Visual Studio Marketplace" /></a>
  <a href="https://marketplace.visualstudio.com/items?itemName=JithinVijayan.codeo"><img src="https://img.shields.io/visual-studio-marketplace/i/JithinVijayan.codeo" alt="Codeo installs" /></a>
  <a href="https://open-vsx.org/extension/JithinVijayan/codeo"><img src="https://img.shields.io/open-vsx/v/JithinVijayan/codeo?label=Open%20VSX" alt="Codeo on Open VSX" /></a>
  <a href="https://vscode.dev/theme/JithinVijayan.codeo"><img src="https://img.shields.io/badge/preview%20in-vscode.dev-blue" alt="Preview Codeo in vscode.dev" /></a>
  <a href="https://jithin.dev/codeo-vscode-theme"><img src="https://img.shields.io/badge/website-jithin.dev-7c5cfc" alt="Codeo website" /></a>
</p>

# Why Codeo

- **Hide passwords, API keys and `.env` secrets on screen.** Every value in `.env` files, secret keys in YAML, JSON, TOML and other config files, and any line you mark with `// @secret` is masked while you share your screen, stream or record. Your files never change. [More](#hide-env-values)
- **See every code block at a glance.** Codeo draws a rounded box behind each nested function, loop, object and tag, found with tree-sitter, and outlines the block your cursor is in. [More](#block-highlighting)
- **TODO, FIXME and NOTE stand out.** Comment tags are colored and bold in about 70 languages, so the notes you left yourself are easy to find. [More](#comment-tags)
- **Presentation mode for screen sharing.** One command hides every secret, makes the font bigger, and closes the side bar and minimap. Stop it and your layout comes back. [More](#presentation-mode)
- **Dark, light and true black OLED themes.** Codeo, Codeo Light and Codeo Midnight, each with a No Italics version, made for long, late-night coding sessions. [More](#themes)
- **Light on VS Code.** Block highlighting only draws the lines on screen, each language's parser loads the first time you open a file in it, and comment tags use VS Code's own syntax highlighting. Turn block highlighting off and none of its code runs.

## Screenshots

| Codeo | Codeo Light | Codeo Midnight |
| :---: | :---: | :---: |
| ![Codeo dark theme in VS Code with block highlighting, a masked @secret API key, and TODO, FIXME and NOTE comment tags](resouces/theme-codeo.png) | ![Codeo Light theme in VS Code with block highlighting, a masked @secret API key, and TODO, FIXME and NOTE comment tags](resouces/theme-codeo-light.png) | ![Codeo Midnight true black OLED theme in VS Code with block highlighting, a masked @secret API key, and TODO, FIXME and NOTE comment tags](resouces/theme-codeo-midnight.png) |

## See it in action

![Codeo in VS Code: moving the cursor outlines the code block it is in, then Show reveals a masked API key and Hide masks it again](resouces/codeo-demo.gif)

As the cursor moves, the block it's in gets an outline. **Show** reveals the masked API key on line 7 and **Hide** masks it again.

# Contents

- [Why Codeo](#why-codeo)
- [Installation](#installation)
- [Themes](#themes)
  - [Codeo Midnight](#codeo-midnight)
  - [Agents window](#agents-window)
- [Features](#features)
  - [Block highlighting](#block-highlighting)
  - [Comment tags](#comment-tags)
  - [Hide .env values](#hide-env-values)
  - [Hide secrets in config files](#hide-secrets-in-config-files)
  - [Mark secrets in code](#mark-secrets-in-code)
  - [Presentation mode](#presentation-mode)
- [FAQ](#faq)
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

## Block highlighting

Codeo draws a rounded box behind each nested block of code, so you can see at a glance where a function, loop, object or element starts and ends. Each depth is a step deeper in a neutral slate (grey in Codeo Light) with one quiet border. The theme's accent (blue in Codeo) is kept for focus: the block the cursor is in gets a 2 px accent outline and a faint accent tint, so you can see where you are inside the nesting. Blocks inside the focused one keep their own boxes. Putting the cursor on a block's first line, such as `for (…) {`, or on its closing line selects that block.

It shows only with Codeo, Codeo Light and Codeo Midnight, and it's on by default. Turn it off or on with **Codeo: Toggle Block Highlighting**, or with `codeo.blocks.enabled`. While it's off, none of its code runs.

A block is the content between `{ }`, `( )` or `[ ]`, between an HTML, XML or JSX tag and its end tag, between a Ruby or shell header and its closing `end`, `done`, `fi` or `esac`, or, in Python, YAML and CoffeeScript, the lines indented under a line. Brackets inside strings, comments and regular expressions don't count.

Blocks come from a full parser, [tree-sitter](https://tree-sitter.github.io/), in JavaScript, TypeScript (and JSX/TSX), Python, Go, Java, Rust, C++, C#, PHP, Ruby, shell scripts, CSS and PowerShell. Codeo uses the same parser builds VS Code itself ships. Each language's parser loads the first time you open a file in it; until then, and in every other language, a light scanner of Codeo's own finds the blocks. Set `codeo.blocks.parser` to `scanner` to use the scanner everywhere.

You can change:

- **Parser:** `codeo.blocks.parser` is `treeSitter` (the default) or `scanner`.
- **Style:** `codeo.blocks.style` is `nested` (every block gets a box) or `focus` (only the block the cursor is in does).
- **Which blocks get boxes:** the deepest depth drawn (`codeo.blocks.maxDepth`), one-line blocks (`codeo.blocks.singleLineBlocks`), which brackets and tags count, a box around the whole file (`codeo.blocks.fileBlock`), languages to leave alone (`codeo.blocks.excludedLanguages`), and the largest file that gets boxes (`codeo.blocks.maxFileSize`).
- **How they look:** borders only (`codeo.blocks.backgrounds`), border width and corner radius, and the focus outline (`codeo.blocks.highlightFocused`).
- **Colors:** each variant has its own colors setting, `codeo.blocks.colors.codeo`, `codeo.blocks.colors.midnight` or `codeo.blocks.colors.light`. It holds a background for each depth (`depth0` is the box around the whole file, when `codeo.blocks.fileBlock` is on), plus `border`, `focusBorder` and `focusBackground` (the tint over the focused block; keep it translucent so its own depth color shows). Any CSS color works, including `linear-gradient(...)`. Colors left at their default follow the theme.

The first time it shows, Codeo offers to hide indent guides and bracket pair guides, show inlay hints only while you hold Ctrl+Alt, and turn off word wrap. Those settings get in the way of the boxes, and Codeo changes them only if you agree.

**Limits:**

- Boxes are measured in characters, so they go out of line with word wrap, inlay hints, double-width characters (such as Chinese or Korean) and proportional fonts.
- Boxes stretch over Codeo's own **Show** and **Hide** links between lines. CodeLens links from other extensions, such as reference counts or git blame, still leave a small gap, because an extension can't tell where another extension's links are.
- Masked secrets are measured at the length of the mask, so boxes fit what you see whether a value is shown or hidden.
- In languages without a tree-sitter parser, blocks are found by a light scanner, since VS Code doesn't share its syntax tokens with extensions. Unusual code can confuse it, such as a regular expression that holds brackets and comes right after a `)`.
- The parsers make Codeo a larger download (about 2 MB, 24 MB once installed). They load only when a file in their language is opened.
- In very large files, finding blocks takes longer with tree-sitter than with the scanner: about 0.2 s the first time for a 1.4 MB file, and about 80 ms after each pause in typing, against 40 ms for the scanner. Files of ordinary size take a few milliseconds either way.
- Files over 1 MB don't get boxes, to keep typing fast. Change this with `codeo.blocks.maxFileSize`.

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

# FAQ

**How do I hide `.env` values in VS Code while sharing my screen?**
Install Codeo and pick one of its themes. Values in `.env`, `.env.*` and `*.env` files are masked right away, and **Codeo: Start Presentation Mode** keeps every secret hidden while you present. See [Hide .env values](#hide-env-values).

**How do I hide API keys and passwords in code?**
Put a `// @secret` comment above the line, or after the code on the same line. In config files such as YAML, JSON and TOML, keys like `password`, `api_key` and `token` are masked without a marker. See [Mark secrets in code](#mark-secrets-in-code).

**How do I highlight code blocks or scopes in VS Code?**
Codeo's block highlighting is on by default in Codeo, Codeo Light and Codeo Midnight. It boxes every nested block and outlines the one your cursor is in. See [Block highlighting](#block-highlighting).

**How do I highlight TODO and FIXME comments?**
Codeo colors `TODO`, `HACK`, `FIXME`, `BUG`, `XXX` and `NOTE` inside comments in about 70 languages, with no setup. See [Comment tags](#comment-tags).

**Does Codeo work in Cursor, VSCodium and VS Code for the Web?**
Yes. Install it from the [Visual Studio Marketplace](https://marketplace.visualstudio.com/items?itemName=JithinVijayan.codeo) or [Open VSX](https://open-vsx.org/extension/JithinVijayan/codeo). It also works on [vscode.dev](https://vscode.dev/theme/JithinVijayan.codeo).

**Does block highlighting slow VS Code down?**
It only draws the lines on screen, reuses the parse of a file until you edit it, and moving the cursor only redraws the outline. Files over 1 MB are skipped. To turn it off, run **Codeo: Toggle Block Highlighting**.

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
| `codeo.blocks.enabled` | `true` | Draw boxes behind nested blocks in the Codeo themes |
| `codeo.blocks.parser` | `treeSitter` | `treeSitter` uses a full parser where Codeo has one; `scanner` uses the light scanner everywhere |
| `codeo.blocks.style` | `nested` | `nested` boxes every block; `focus` only the block the cursor is in |
| `codeo.blocks.maxDepth` | `10` | Deepest block with a box; `0` draws only the whole-file box, `-1` none |
| `codeo.blocks.fileBlock` | `false` | Also draw a box around the whole file |
| `codeo.blocks.highlightFocused` | `true` | Outline and tint the block the cursor is in (`nested` style) |
| `codeo.blocks.singleLineBlocks` | `false` | Also draw blocks that open and close on the same line |
| `codeo.blocks.backgrounds` | `true` | Fill the boxes; off draws borders only |
| `codeo.blocks.borderWidth` | `1` | Border width in pixels |
| `codeo.blocks.focusBorderWidth` | `2` | Border width of the focused block in pixels |
| `codeo.blocks.borderRadius` | `4` | Corner radius in pixels |
| `codeo.blocks.curlyBrackets`, `roundBrackets`, `squareBrackets`, `tags`, `indentation` | `true` | Which constructs make blocks |
| `codeo.blocks.excludedLanguages` | `plaintext`, `markdown` and other text formats | Languages that never get boxes |
| `codeo.blocks.maxFileSize` | `1024` | Largest file, in KB, that gets boxes |
| `codeo.blocks.colors.codeo`, `.midnight`, `.light` | theme colors | Block colors per variant |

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
- **Block highlighting:** `src/extension/blocks/`: the scanner (`finder/`), tree-sitter parsing (`syntax-tree/`), box layout (`layout/`) and drawing (`render/`). `src/build-parsers.ts` copies the tree-sitter files to `dist/wasm`, and `src/build-bundle.ts` bundles the code for desktop and the web

```bash
npm install
```

```bash
npm run build
```

`npm run build` writes the theme JSON files to `themes/`, the grammar injections to `syntaxes/`, and the bundled extension code to `dist/`.

To run the unit tests:

```bash
npm test
```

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
