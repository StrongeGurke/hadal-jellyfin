# Changelog

All notable changes to this project are documented here. The project follows [Semantic Versioning](https://semver.org/).

## [2.0.0] - 2026-12-26

A new design. Everything set through the variables keeps working, but the defaults look different, which is why this is a new major version. To update, change `@1` to `@2` in your `@import` line. `@1` stays as it was.

### Changed

- Black and white instead of blue: the background is pure black, the accent white, and colour comes from the artwork.
- Pages of films, series and music show their picture edge to edge, with the logo instead of the title. The poster only remains where there is no picture.
- Navigation, tabs, tools, menus, music bar and player controls are floating islands.
- Phones centre the item page and open menus as sheets from the bottom edge.
- The home page gives more room to what you are watching and less to the list of libraries.
- Text uses the typeface of the device instead of Noto Sans.
- Preferences, track and episode lists, the queue, the TV guide, library tools, the alphabet and search suggestions are islands as well.
- The magnifier sits inside the search field, and the programmes of the guide are separate blocks.
- Settings are shown as separate rows, and people who can sign in as circles.
- Small posters on phones no longer carry a permanent play button.

### Added

- Soft motion for pages, menus, posters, buttons and the music bar. It is off with reduced motion, and pages do not move on televisions.
- Rows of the home page arrive while they are scrolled into view, in browsers that can do this without a script.
- Posters grow under the pointer, their captions make room and a glint runs across.
- The look for plugins: buttons they add to the header, and the windows of [JellyNotify](https://github.com/StrongeGurke/JellyNotify) and [JellyfinWrapped](https://github.com/StrongeGurke/JellyfinWrapped).
- `--hadal-ease` and `--hadal-spring` for the curves.

### Fixed

- The alphabet of the experimental layout in Jellyfin 10.11 no longer reaches under the header.
- Header buttons stay inside the window on the smallest phones when plugins add more of them.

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

[2.0.0]: https://github.com/StrongeGurke/hadal-jellyfin/releases/tag/v2.0.0
[1.0.0]: https://github.com/StrongeGurke/hadal-jellyfin/releases/tag/v1.0.0
