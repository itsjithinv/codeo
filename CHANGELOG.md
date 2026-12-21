# Changelog

All notable changes to this project will be documented in this file.

## [Unreleased]
### Added
- Codeo and Codeo Light color more of VS Code instead of falling back to its defaults:
  - Bracket pair colors, matching brackets and unexpected brackets
  - Indent guides, sticky scroll, inline suggestions (ghost text), info and hint squiggles, the lightbulb and Unicode highlights
  - Minimap search and selection highlights and change markers, and whole changed lines in the diff editor
  - Menus, the Command Palette, the command center, links, quotes and code in hovers, keybinding labels, checkboxes, toolbars and sashes
  - Testing and breakpoint icons, notebook cells, and Chat and inline chat
  - Files added in git (Explorer and Source Control)

### Fixed
- Codeo Light now sets the colors it was missing compared with Codeo, so they match the theme instead of VS Code's defaults: git file colors in the Explorer and Source Control, changed text in diffs, merge conflict headers, breadcrumbs, the scrollbar, sidebar section headers, panel titles, unfocused tabs, status bar hover, the title bar, and button hover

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