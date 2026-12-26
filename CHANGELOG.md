# Changelog

All notable changes to this project are documented here. The project follows [Semantic Versioning](https://semver.org/).

## [2.7.0] - 2026-12-26

### Changed

- Everything answers sooner. Movements are about a third shorter and wait half as long for each other. The user menu, for example, is fully open after 0.41 instead of 0.6 seconds.
- The island holds still when one of its symbols is pressed. The symbol itself sinks in and springs back, and only the menu flows out. The island gives way when it is pressed beside a symbol.
- Dialogs of wide windows come out of the island and go back into it.
- The stylesheet grew from 141 to 146 KB.

### Added

- A symbol stays lit as long as its menu is open, and its neighbours make room for it under the pointer.
- The island swells while a message drops out of it and when a button of a film is pressed.
- The search field of wide windows flows out of the island, and the symbols in menus lean towards the pointer.
- A test that the island holds still under a pressed symbol and gives way beside it.

## [2.6.0] - 2026-12-26

### Changed

- With a mouse, the menus of the header open where they were asked for. The user menu goes down along the end of the island below the picture, and SyncPlay, the remote players and the list of JellyNotify hang below their buttons. Before, all of them opened in the middle.
- The video player is made of black islands: one with the title and its tools, one with the controls. Both draw together when they leave and spring back when they return.
- The menus of the player, such as settings, audio and subtitles, grow out of the upper edge of the controls. On phones they are as wide as the controls, and both form one card.
- While a menu of the player is open, the film is dimmed less.
- The stylesheet grew from 130 to 141 KB.

### Added

- Tests that the user menu opens at the end of the island, and that the menus of the player touch the controls, stay inside the window and close.

## [2.5.0] - 2026-12-26

### Changed

- The menus of the header are no longer windows of their own: the island grows into them. In a wide window the user menu, SyncPlay, the remote players and the list of JellyNotify flow out of its lower edge, and on phones and tablets the whole island becomes the menu. A click on the island closes them.
- All other menus of the modern interface unroll from their button.
- The shade behind the island fades out into it when the page is back at the top. Before, it vanished at once. The black ground of a library's row does the same.
- The stylesheet grew from 119 to 130 KB, or from 18 to 19 KB compressed.

### Fixed

- Search, casting and the buttons of some plugins had two circles under the pointer.
- On phones with many plugins the island could get wider than the window. Its buttons now move closer together.

### Added

- Buttons, parts and header menus that Jellyfin or a plugin adds in the future are recognised by how they are built and named, not by a list. A test puts unknown ones into the island.

## [2.4.0] - 2026-12-26

### Changed

- On phones, upright and on their side, the island floats at the bottom edge, within reach of the thumb. The page starts at the top instead. The video player keeps its header, because its controls are at the bottom.
- Music makes the island on a phone grow: cover, title and controls open out of its shape and stay one piece with it.
- Menus on a phone unfold from the shape of the island, which makes room for them. The user menu, SyncPlay, the list of remote players and the list of JellyNotify open above it.
- Short messages come out of the island and go back into it, on every device. Before, they appeared in a corner.
- While something loads, a small drop with the loading sign comes off the island instead of a wheel in the middle of the page. Short loads do not show it at all, and during playback the sign stays in the middle.
- The island gives way under a finger or a click, leans towards a menu it opens, steps back behind dialogs, and on phones makes itself a little smaller while the page is scrolled. All of it moves with transform, opacity and clip-path, and none of it with reduced motion.
- In the classic interface on phones only the tabs hide while scrolling down, and the island stays.
- The announcement of JellyfinWrapped and the small popups of JellyNotify stay clear of the island on phones.
- The stylesheet grew from 106 to 119 KB, or from 16 to 18 KB compressed.

### Added

- Tests that the island is at the right edge, that nothing covers it and it covers nothing at the end of a page, that music and island are one shape, and that messages stay inside the window.

## [2.3.1] - 2026-12-26

### Fixed

- On the sign-in page and the other pages without a user, the right half of the island was missing. It is now closed on both sides and holds only the sign of the server, or its name.
- On phones, the letters beside a library covered the edge of the posters.
- While a button of a plugin slipped into the island, the page showed through for a moment, longest on slow devices.
- On televisions below 1600 pixels, the island of the home page had a hole behind the sign of the server.

### Added

- The [installation guide](docs/installation.md#without-the-short-flash-at-the-start) shows how to load the theme before Jellyfin draws its own header.
- The theme was tried in the official Android app, in Jellyfin Desktop and in Jellyfin Media Player, and in Chrome 70, 79, 87 and 94 for televisions. [Compatibility](docs/compatibility.md) has the details.
- Tests for pages without a user, for round ends of the island, for holes in it and for posters below the letters. `--only` runs a part of the end-to-end tests.

## [2.3.0] - 2026-12-26

### Changed

- The header is one black island in the middle, in both interfaces and on every screen size. Before, it was a bar of views and a row of round buttons.
- While a page is scrolled with a mouse, the island draws together to symbols. The view under the pointer, or with the focus, shows its name again. Windows below 1500 pixels start that way.
- The mark of the current view glides from one to the next. This needs anchor positioning and `:has()`; other browsers open it in its new place, as before.
- The name of a library, its count and its tools are plain text and symbols on the page. When the library is scrolled, they become part of the island. With a mouse they appear when the pointer comes near.
- Tabs of the classic interface are plain names with a mark behind the current one. On televisions and very wide windows they sit inside the island.
- The list of JellyNotify unrolls from the island, and menus of the header are black like it.
- `--hadal-spring` is a real spring in browsers that know `linear()`.
- The stylesheet grew from 92 to 104 KB, or from 15 to 16 KB compressed.

### Fixed

- Buttons in the header jumped to the middle and back while the client started, because plugins add theirs one after the other. Late buttons now slip into the island and push it apart.

### Added

- `--hadal-island` and `--hadal-island-line` for the colours of the island.
- Tests that the header is one shape in the middle, and that nothing refers to Abyss.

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

[2.7.0]: https://github.com/StrongeGurke/hadal-jellyfin/releases/tag/v2.7.0
[2.6.0]: https://github.com/StrongeGurke/hadal-jellyfin/releases/tag/v2.6.0
[2.5.0]: https://github.com/StrongeGurke/hadal-jellyfin/releases/tag/v2.5.0
[2.4.0]: https://github.com/StrongeGurke/hadal-jellyfin/releases/tag/v2.4.0
[2.3.1]: https://github.com/StrongeGurke/hadal-jellyfin/releases/tag/v2.3.1
[2.3.0]: https://github.com/StrongeGurke/hadal-jellyfin/releases/tag/v2.3.0
[2.2.0]: https://github.com/StrongeGurke/hadal-jellyfin/releases/tag/v2.2.0
[2.1.0]: https://github.com/StrongeGurke/hadal-jellyfin/releases/tag/v2.1.0
[2.0.0]: https://github.com/StrongeGurke/hadal-jellyfin/releases/tag/v2.0.0
[1.0.0]: https://github.com/StrongeGurke/hadal-jellyfin/releases/tag/v1.0.0
