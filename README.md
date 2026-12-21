<p align="left">
    <img src="https://raw.githubusercontent.com/itsjithinv/codeo/main/codeo-dark.png" width="80" />
    <h1 align="left">Codeo</h1>
</p>

![VS Code Marketplace Installs](https://img.shields.io/visual-studio-marketplace/i/JithinVijayan.codeo)
![Visual Studio Marketplace Version](https://img.shields.io/visual-studio-marketplace/v/JithinVijayan.codeo)
[![Preview in vscode.dev](https://img.shields.io/badge/preview%20in-vscode.dev-blue)](https://vscode.dev/theme/JithinVijayan.codeo)

Fuel your late-night coding sessions with **Codeo**, a meticulously crafted Visual Studio Code theme designed to boost productivity and reduce eye strain. Perfect for developers who value accessibility, Codeo’s vibrant yet balanced color palette ensures readability for everyone.

Key features:

- ✨ Optimized for low-light environments to keep you coding comfortably through the night.
- ✨ Thoughtfully designed contrasts for enhanced focus and reading comprehension.
- ✨ A touch of style with colors that dazzle without overwhelming.

Let **Codeo** light up your editor with a theme that’s as functional as it is beautiful. 🌙💻

# Codeo

![Preview](preview.png)

# Installation

1.  Install [Visual Studio Code](https://code.visualstudio.com/)
2.  Launch Visual Studio Code
3.  Choose **Extensions** from menu
4.  Search for `codeo`
5.  Click **Install** to install it
6.  Click **Reload** to reload the Code
7.  From the menu bar click: Code > Preferences > Color Theme > **Codeo**

## Disable Italics

Turn off **Codeo: Italics** in Settings, or pick **Codeo (No Italics)** or **Codeo Light (No Italics)** as your color theme.

# Features

## Comment tags

`FIXME`, `BUG` and `XXX` are red, `TODO` and `HACK` amber, and `NOTE` blue, all in bold. Only the tag word is colored, and only inside comments, in about 70 languages. This uses VS Code's own syntax highlighting, so no extra code runs while you type.

## Hide .env values while presenting

Values in `.env` files (`.env`, `.env.*`, `*.env`) are shown as `••••••••`. The file itself is never changed.

- **Reveal one value:** click **Show** above it; it changes to **Hide**. You can also hover the value and click the link.
- **Reveal or hide all:** **Show all** above the first line (it changes to **Hide all**), or the eye button in the editor title bar.
- **Presentation mode:** click **Start presentation mode** above the first line, or run **Codeo: Start Presentation Mode**. Every value stays hidden and the reveal buttons are turned off until you stop it from the link above the first line, the lock in the title bar, or **Presenting** in the status bar.

Masking changes only what the editor draws. Values can still appear in Search results, the terminal, or when copied, so avoid those while sharing your screen.

## Settings

Run **Codeo: Open Settings** to customise Codeo:

- `.env` masking: on or off, mask text, file patterns, eye buttons, presentation mode
- Italics on or off, bold comment tags, bold `true`/`false`
- Dark and light colors for comment tags, `true`/`false`, cursor, selection and current-line highlight

Color settings are applied as overrides scoped to the Codeo themes in your user settings (`editor.tokenColorCustomizations` and `workbench.colorCustomizations`). Codeo only changes the entries it adds, and resetting a setting removes its override.

## Separate the Editor from the Sidebar

This theme use contrast sparingly, which makes its application more effective. This method reduces visual noise while improving your ability to skim content efficiently. However, some design choices may not be to everyone's liking.

The separation of the editor and the sidebar, as well as the level of contrast, are frequently criticized. You can make this divide more visually distinct by customizing it. Simply copy and paste the following values into your user preferences. Feel free to customize the colors according on your needs. ☺️.

```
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
},
```

## Preferences shown in the preview

The font in the preview image is Jetbrains Mono, [available here](https://www.jetbrains.com/lp/mono/). Editor settings to activate font ligatures:

```
"editor.fontFamily": "Jetbrains Mono",
"editor.fontLigatures": true,
```

# What's New

- The theme's codebase now uses TypeScript configuration files for each language and framework, making it much easier to maintain and update individual language styles.

# Development

To build the theme files from source (after making changes to the TypeScript configuration):

```bash
npm install
npm run build
```

This generates the theme JSON files in `themes/`, the grammar injections in `syntaxes/`, and the bundled extension code in `dist/`.

To try the extension in VS Code for the Web with your changes loaded:

```bash
npm run web
```

# Publishing

To publish the theme to the Visual Studio Code Marketplace:

1. Make sure you have the [VSCE](https://code.visualstudio.com/api/working-with-extensions/publishing-extension) tool installed:
   ```bash
   npm install -g vsce
   ```
2. Build the theme:
   ```bash
   npm run build
   ```
3. Publish:
   ```bash
   vsce publish
   ```
   Or use the npm script:
   ```bash
   npm run release
   ```

Make sure you are logged in with your publisher account before publishing.
