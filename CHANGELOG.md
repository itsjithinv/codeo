# Changelog

All notable changes to this project will be documented in this file.

## [1.6.0] - 2026-12-22
### Added
- Block highlighting: a rounded box behind each nested block of code, shaded by depth in a neutral slate. The block the cursor is in gets an outline and a faint tint in the theme's accent, drawn as a layer of its own so moving the cursor redraws only that outline. The first or closing line of a block selects that block. It shows with Codeo, Codeo Light and Codeo Midnight, is on by default, and can be turned off with **Codeo: Toggle Block Highlighting** or `codeo.blocks.enabled`. While it's off, none of its code runs
- Blocks come from `{ }`, `( )` and `[ ]`, HTML, XML and JSX tags, Ruby and shell keyword blocks, and indentation in Python, YAML and CoffeeScript. Brackets in strings, comments and regular expressions are skipped
- Blocks are found with tree-sitter, the parser VS Code itself ships, in JavaScript, TypeScript, Python, Go, Java, Rust, C++, C#, PHP, Ruby, shell scripts, CSS and PowerShell, and with a light scanner in other languages. Each parser loads the first time a file in its language opens
- New `codeo.blocks.*` settings: the parser (`treeSitter` or `scanner`), the style (`nested`, or `focus` for only the block the cursor is in), the deepest depth drawn, a box around the whole file, the largest file that gets boxes, one-line blocks, borders only, border width and corner radius, the focus outline, which brackets and tags count, excluded languages, and the colors of each variant (`codeo.blocks.colors.codeo`, `.midnight` and `.light`)
- New theme colors for block highlighting (`codeo.blocks.depth0Background` to `codeo.blocks.depth10Background`, `codeo.blocks.border`, `codeo.blocks.focusBorder` and `codeo.blocks.focusBackground`), which `workbench.colorCustomizations` can also change

### Changed
- Codeo now starts with VS Code instead of after other extensions, so boxes and masks appear as soon as a file opens
- The current line highlight in Codeo Midnight and Codeo Light is now translucent, so block highlighting shows through it. It looks the same as before on the plain editor background. The default of `codeo.lightColors.lineHighlight` changed with it

## [1.5.1] - 2026-12-22
### Fixed
- Text and icons in every Codeo theme now meet the accessibility contrast guidelines (4.5:1 for text, 3:1 for icons), apart from parts that are meant to be faint, such as line numbers, rulers, whitespace and disabled items:
  - Activity bar: inactive icons had only 1.6:1 to 2:1 contrast in every theme, and the active icon now stands out in the dark themes
  - Codeo and Codeo Midnight: comments, status bar text, side bar titles, inactive tabs and panel titles, the selected file in an unfocused side bar, deleted and git-ignored files, input placeholders, inline suggestions, Peek results, badges, buttons on hover and CodeLens links
  - Codeo Light: comments, buttons, badges, links, the cursor, warnings, errors, git file colors, input placeholders and inline suggestions
- Code marked `invalid.broken` was nearly invisible in the dark themes
- TypeScript and JavaScript decorators are now one color, including those without parentheses such as `@handler` and dotted names such as `@ns.handler`. Before, the name could look like a plain variable
- Kotlin annotations such as `@Test` and `@get:Rule` are now colored like Java's instead of plain text

### Changed
- Codeo Light's syntax colors are slightly darker versions of the same hues, so they also stay readable on the current line. The defaults of the matching `codeo.lightColors.*` settings changed with them

## [1.5.0] - 2026-12-22
### Added
- **Codeo Midnight** and **Codeo Midnight (No Italics)**: Codeo's syntax colors on true black, for OLED screens. The editor, side bar, panels and status bar are pure black, and menus, Quick Open and other floating widgets use near-black surfaces. The `codeo.darkColors.*` and `codeo.italics` settings apply to them too.

### Fixed
- Codeo themes now apply in VS Code's Agents window. Since 1.3.0 added extension code, VS Code skipped Codeo there and showed its default gray theme, because the Agents window only loads extensions with code that say they support it.

## [1.4.0] - 2026-12-21
### Added
- Secrets in config files are masked: values of keys such as `password`, `api_key`, `client_secret` and `authToken` in YAML, JSON, TOML, INI, `.properties`, `.tfvars`, `.npmrc` and similar files, including docker-compose `- KEY=value` lists and YAML block values
- Comments that start with `@secret` mask hard-coded secrets in code, in any language: on its own line or in a doc comment the marker masks the next line, after code it masks that line
- New settings: `codeo.secretMask.enabled`, `codeo.secretMask.marker`, `codeo.secretMask.filePatterns` and `codeo.secretMask.keyPatterns`
- Presentation mode also zooms the editor font, hides the minimap and closes the side bar, and can hide the activity bar; everything is restored when it stops (`codeo.presentation.*` settings)
- Java annotations, Rust attributes and lifetimes, and Dockerfile instructions get their own colors
- Codeo and Codeo Light color more of VS Code instead of falling back to its defaults:
  - Bracket pair colors, matching brackets and unexpected brackets
  - Indent guides, sticky scroll, inline suggestions (ghost text), info and hint squiggles, the lightbulb and Unicode highlights
  - Minimap search and selection highlights and change markers, and whole changed lines in the diff editor
  - Menus, the Command Palette, the command center, links, quotes and code in hovers, keybinding labels, checkboxes, toolbars and sashes
  - Testing and breakpoint icons, notebook cells, and Chat and inline chat
  - Files added in git (Explorer and Source Control)

### Fixed
- Codeo Light: JSON string values, regular expressions, Markdown links, JSDoc parameter names, diff headers, SCSS `&` references and string interpolation were drawn in pale dark-theme colors that were hard to read on a white background; they now use readable light-theme colors
- Java package and import paths are no longer shown as magenta italic keywords
- Codeo Light now sets the colors it was missing compared with Codeo, so they match the theme instead of VS Code's defaults: git file colors in the Explorer and Source Control, changed text in diffs, merge conflict headers, breadcrumbs, the scrollbar, sidebar section headers, panel titles, unfocused tabs, status bar hover, the title bar, and button hover

### Changed
- `.env` masking settings now appear under **Secret Masking**, and presentation mode under its own **Presentation Mode** section; setting names are unchanged
- The Show/Hide links, the hover and the eye button work in any file with masked secrets, not only `.env` files

## [1.3.0] - 2026-12-21
### Added
- `.env` masking: values in `.env`, `.env.*` and `*.env` files are shown as `••••••••` without changing the file
  - A **Show**/**Hide** toggle above each value and a **Show all**/**Hide all** toggle above the first line
  - A show/hide link when hovering a value, and an eye button in the editor title bar
  - The minimap is turned off for `.env` files, since it draws the real characters
- Presentation mode: keeps every `.env` value hidden and turns off the reveal links until you stop it; shown as **Presenting** in the status bar
- Codeo settings (**Codeo: Open Settings**):
  - Italics on or off, without switching to a No Italics theme
  - Bold comment tags and bold `true`/`false`
  - Dark and light colors for comment tags, `true`, `false`, cursor, selection and current-line highlight
  - `.env` masking options: on or off, mask text, file patterns and reveal links
- Comment tags: `FIXME`, `BUG` and `XXX` in red, `TODO` and `HACK` in amber, and `NOTE` in blue, inside comments in about 70 languages
- Kotlin `true` and `false` get their own colors, like other languages
- Type names are colored in languages without type-specific rules, such as Kotlin

### Changed
- Codeo Light shows `true` in green instead of the same red as `false`
- Requires VS Code 1.80 or later
- The extension now includes a small bundled script (about 12 KB) for desktop and VS Code for the Web; it starts when VS Code has finished loading or a `.env` file is opened

## [1.2.1] - 2026-12-21
### Fixed
- Codeo Light now loads the light theme instead of the dark one
- Restored the light theme's syntax colors and the UI colors lost in the TypeScript migration
- JavaScript variables no longer pick up the CSS attribute color
- The No Italics variants no longer turn unscoped text pink
- Removed invalid null colors from the dark themes

### Changed
- Light and dark palettes share one type, so a missing color fails the build
- Packaging ships only the themes and required files (about 37 KB)
- Themes are rebuilt automatically before packaging and publishing

## [1.2.0] - 2024-12-27
### Changed
- Refactored codebase for improved maintainability
- Updated README
- Removed unnecessary package from the repo
- Updated package display name and publisher ID

### Added
- Created TypeScript configuration files for each language and framework, making the theme easier to maintain and update.
- Increased boolean value font weight in theme
- Added configuration for dark and dark-noitalics themes

## [1.0.0] - 2024-12-24
### Added
- Initial release of Codeo theme for VS Code 