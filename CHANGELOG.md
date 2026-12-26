# Changelog

All notable changes to this project are documented here. The project follows [Semantic Versioning](https://semver.org/).

## [2.2.0] - 2026-12-26

### Added

- Rows glide when they are paged with their arrows, over 760 ms instead of 270.
- The cards of the first rows, the posters of a library and the entries of lists arrive one after the other.
- The picture of a film comes to rest while its title arrives, and rows below the description glide up while they are scrolled into view. On phones the picture stays behind and goes out.
- Islands of the header drop into place at the start, and the pill of the current view opens from its middle.
- Progress bars fill up, check marks pop, and buttons give way when they are pressed.
- Under the pointer, the play button of a poster comes forward, symbols in the header grow, and the letters of the alphabet swell around it.
- Texts of the slideshow leave upwards before the next ones arrive.

All of this is off with reduced motion. Televisions keep their pages still.

## [2.1.0] - 2026-12-26

### Added

- The look for the slideshow of the plugin Media Bar Enhanced: black buttons with one white play button, the typeface of the rest, a narrow text column, and slides that fade over each other without a dark moment in between. Its picture dissolves into the backdrop while the page is scrolled.
- The buttons and the button list of Jellyfin Enhanced fit into the header.
- `--hadal-glide` for the curve of posters under the pointer.

### Changed

- The backdrop behind the home page and libraries is blurred. Pages of films keep it sharp, and televisions and browsers without `:has()` keep the plain gradient.
- Posters glide instead of springing, and a rim of light replaces the glint that ran across them.
- Pages fade in.

### Fixed

- Header buttons of other plugins keep their size and distance next to Jellyfin Enhanced, and no longer overlap on phones.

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

[2.2.0]: https://github.com/StrongeGurke/hadal-jellyfin/releases/tag/v2.2.0
[2.1.0]: https://github.com/StrongeGurke/hadal-jellyfin/releases/tag/v2.1.0
[2.0.0]: https://github.com/StrongeGurke/hadal-jellyfin/releases/tag/v2.0.0
[1.0.0]: https://github.com/StrongeGurke/hadal-jellyfin/releases/tag/v1.0.0
