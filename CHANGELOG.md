# Changelog

All notable changes to this project will be documented in this file.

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