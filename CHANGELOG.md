# Changelog

All notable changes to this project are documented here. The project follows [Semantic Versioning](https://semver.org/).

## [1.0.0] - 2026-12-26

First release of Hadal, the successor of [Abyss](https://github.com/AumGupta/abyss-jellyfin) 1.2.3.

### Added

- A stylesheet written from scratch for Jellyfin 10.11 and 12, covering the classic and the modern interface.
- Separate layouts for desktop, tablet, phone in both orientations, and television, with a visible focus everywhere.
- One accent colour and 17 further variables.
- Static fallbacks for browsers without custom properties.
- Support for right-to-left languages, reduced motion and translated button labels.
- Unit tests, and end-to-end tests against real Jellyfin servers.

### Changed from Abyss

- No blur, no large shadows, no external fonts, and half the size.
- The backdrop fades in faster, and at once on televisions.
- The colour scheme no longer depends on the selected base theme, and the theme selector stays usable.

### Removed from Abyss

- The Spotlight banner and the installers, because they replace files of the web client.

[1.0.0]: https://github.com/StrongeGurke/hadal-jellyfin/releases/tag/v1.0.0
