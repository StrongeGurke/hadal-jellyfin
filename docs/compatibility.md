# Compatibility

This page separates what was tested from what is only expected to work.

## Tested

All tests ran against real Jellyfin servers in containers, with a library of generated media.

| Engine | Jellyfin | Scope | Result |
|---|---|---|---|
| Chromium 159 | 12.4 | 9 screen sizes, classic and modern interface, 21 pages, 9 menus and players, keyboard, reduced motion, real installation | 480 of 480 checks |
| Chromium 159 | 10.11.11 | the same | 480 of 480 checks |
| Firefox 159 | 12.4 | desktop, tablet, phone and television | 213 of 213 checks |
| WebKit 27.2 (Linux build) | 12.4 | desktop, tablet, phone and television | 208 of 213 checks, see below |
| Chrome 64 | 12.4 | television, 6 pages | no problems |
| Chrome 56 | 12.4 and 10.11.11 | television, 6 pages | no problems |

The screen sizes are 1440x900, 2560x1080, 820x1180, 480x800, 390x844, 320x568, 844x390, 1920x1080 and 1280x720. Each check looks for sideways scrolling, unreadable contrast, covered titles, missing focus, script errors, requests for outside stylesheets, fonts or images, blur and endless animations.

The five deviations in WebKit are not caused by the theme as far as could be determined. Video did not start on the phone layout, and the keyboard only reached one element on a settings page. Both kinds of failure also occurred without any custom CSS. Video playback in Safari therefore remains **untested**.

Arabic (right to left) was checked by eye in Chromium, on desktop and phone. For 1.0.0, German and the base themes Light, Purple Haze and Blue Radiance were checked as well.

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

- In right-to-left languages, the home and detail pages of the desktop interface are shifted sideways. This also happens in Jellyfin 12.4 without a theme.
- Titles are replaced by logos only in browsers with `:has()`, such as Chrome 105, Safari 15.4 and Firefox 121 or newer. Older ones show both.
- Typefaces were only seen as they appear on Linux. San Francisco, Segoe UI and Roboto were not checked.
- Subtitles overlap the player controls while these are visible, as they do without a theme.
- Plugins that bring their own pages are only covered as far as they use the elements of Jellyfin.
- Jellyfin before 10.11 is not supported.

## Speed

`tests/tools/perf.mjs` adds up the CPU time of all browser processes while it opens pages and scrolls for three seconds. Chromium drew in software, slowed down four times, with backdrops on. The table shows the median of three rounds.

| | Without a theme | Abyss 1.2.3 | Hadal |
|---|---|---|---|
| **Television, 1920x1080** |  |  |  |
| Open a library | 1720 ms | 1910 ms | 1360 ms |
| Open a series | 1910 ms | 2230 ms | 1600 ms |
| Scroll home, per frame | 20.2 ms | 28.4 ms | 21.0 ms |
| Scroll a library, per frame | 20.5 ms | 21.9 ms | 20.7 ms |
| Scroll a series, per frame | 19.6 ms | 22.4 ms | 20.9 ms |
| **Desktop, 1440x900** |  |  |  |
| Open a library | 1730 ms | 2040 ms | 1450 ms |
| Open a series | 1970 ms | 2140 ms | 1810 ms |
| Scroll home, per frame | 22.3 ms | 25.3 ms | 22.7 ms |
| Scroll a library, per frame | 18.6 ms | 19.3 ms | 18.6 ms |
| Scroll a series, per frame | 19.3 ms | 21.6 ms | 18.6 ms |

Opening pages is faster because Hadal shortens the fade of the backdrop. Scrolling varies by about 10 percent between runs, so the differences to plain Jellyfin mean nothing. A device with a graphics chip will show other numbers.

There is no separate low-power version. Removing all corners, shadows and transitions on top did not make scrolling measurably cheaper, and the one costly effect that was found, the fade of the backdrop, is already off on televisions.
