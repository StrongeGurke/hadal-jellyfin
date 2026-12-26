# Compatibility

This page separates what was tested from what is only expected to work.

## Tested for 1.0.0

All tests ran against real Jellyfin servers in containers, with a library of generated media.

| Engine | Jellyfin | Scope | Result |
|---|---|---|---|
| Chromium 159 | 12.4 | 9 screen sizes, classic and modern interface, 21 pages, 9 menus and players, keyboard, reduced motion, real installation | 480 of 480 checks |
| Chromium 159 | 10.11.11 | the same | 480 of 480 checks |
| Firefox 159 | 12.4 | desktop, tablet, phone and television | 213 of 213 checks |
| WebKit 27.2 (Linux build) | 12.4 | desktop, tablet, phone and television | 207 of 213 checks, see below |
| Chrome 64 | 12.4 | television, 6 pages | no problems |
| Chrome 56 | 12.4 and 10.11.11 | television, 6 pages | no problems |

The screen sizes are 1440x900, 2560x1080, 820x1180, 480x800, 390x844, 320x568, 844x390, 1920x1080 and 1280x720. Each check looks for sideways scrolling, unreadable contrast, covered titles, missing focus, script errors, requests for outside stylesheets, fonts or images, blur and endless animations.

The six deviations in WebKit are not caused by the theme as far as could be determined. Video did not start on the phone layout, and the keyboard only reached one element on a settings page. Both kinds of failure also occurred without any custom CSS. The sixth was a script error of the web client while scrolling, which was not seen again. Video playback in Safari therefore remains **untested**.

In addition, Arabic (right to left), German and the base themes Light, Purple Haze and Blue Radiance were checked by eye in Chromium.

## Expected, but not tested on a device

These clients show the web interface of the server or of a bundled web client, so the custom CSS should reach them. **None of them was tested.** The engine tests above are only an indication.

| Client | Reasoning |
|---|---|
| Android app, iOS app | Show the web interface in a web view. Playback may use a native player, which is not affected. |
| Jellyfin Media Player / Jellyfin Desktop | Shows the web interface in Chromium. |
| webOS and Tizen | Show the web interface in the browser engine of the television. Models older than Chrome 56 were not covered at all. |
| Browsers of consoles and other televisions | Depends on the engine. |

## Not reachable for any CSS theme

- **Jellyfin for Android TV and Fire TV, Roku, Swiftfin, Findroid, Kodi and other native clients** draw their own interface and ignore custom CSS.
- **The dashboard, including the metadata manager.** Jellyfin does not load custom CSS there.

## Known limits

- In right-to-left languages, the home and detail pages of the classic desktop interface are shifted sideways. This also happens in Jellyfin 12.4 without a theme.
- Subtitles overlap the player controls while these are visible, as they do without a theme.
- Plugins that bring their own pages are only covered as far as they use the elements of Jellyfin.
- Jellyfin before 10.11 is not supported.

## Speed

`tests/tools/perf.mjs` adds up the CPU time of all browser processes while it opens pages and scrolls for three seconds. Chromium drew in software, slowed down four times, with backdrops on. The table shows the median of three rounds.

| | Without a theme | Abyss 1.2.3 | Hadal 1.0.0 |
|---|---|---|---|
| **Television, 1920x1080** | | | |
| Open a library | 1660 ms | 2110 ms | 1300 ms |
| Open a series | 1830 ms | 2160 ms | 1650 ms |
| Scroll home, per frame | 19.9 ms | 29.1 ms | 17.3 ms |
| Scroll a library, per frame | 20.0 ms | 21.6 ms | 17.2 ms |
| Scroll a series, per frame | 16.8 ms | 22.8 ms | 16.1 ms |
| **Desktop, 1440x900** | | | |
| Open a library | 1690 ms | 1890 ms | 1410 ms |
| Open a series | 2000 ms | 2250 ms | 1800 ms |
| Scroll home, per frame | 22.9 ms | 26.2 ms | 22.0 ms |
| Scroll a library, per frame | 17.6 ms | 19.1 ms | 17.9 ms |
| Scroll a series, per frame | 18.8 ms | 21.5 ms | 18.3 ms |

Opening pages was faster with Hadal in every run after the backdrop fade had been shortened. Scrolling varies by about 10 percent between runs, and in one earlier desktop run, which did not count frames, Abyss used the least CPU time while scrolling. A device with a graphics chip will show other numbers.

There is no separate low-power version. Removing all corners, shadows and transitions on top did not make scrolling measurably cheaper, and the one costly effect that was found, the fade of the backdrop, is already off on televisions.
