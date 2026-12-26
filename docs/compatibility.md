# Compatibility

This page separates what was tested from what is only expected to work.

## Tested

All tests ran against real Jellyfin servers in containers, with a library of generated media.

| Engine | Jellyfin | Scope | Result |
|---|---|---|---|
| Chromium 159 | 12.4 | 9 screen sizes, classic and modern interface, 21 pages, 9 menus and players, keyboard, hover, the island at the top with buttons of plugins, backdrop, reduced motion, real installation | 513 of 513 checks |
| Chromium 159 | 10.11.11 | the same | 513 of 513 checks |
| Firefox 159 | 12.4 | desktop, tablet, phone and television | 235 of 235 checks |
| WebKit 27.2 (Linux build) | 12.4 | desktop, tablet, phone and television | 226 of 235 checks, see below |
| Chrome 64 | 12.4 | television, 6 pages | no problems |
| Chrome 56 | 12.4 and 10.11.11 | television, 6 pages | no problems |

The screen sizes are 1440x900, 2560x1080, 820x1180, 480x800, 390x844, 320x568, 844x390, 1920x1080 and 1280x720. Each check looks for sideways scrolling, unreadable contrast, covered titles, missing focus, script errors, requests for outside stylesheets, fonts or images, blur and endless animations.

The nine deviations in WebKit are not caused by the theme as far as could be determined. Video did not start on the phone layouts, and the keyboard only reached one element on a settings page. Both kinds of failure also occurred without any custom CSS. Video playback in Safari therefore remains **untested**.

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
- Of the plugins, only JellyNotify 1.2.0 and JellyfinWrapped 1.0.2 were tested on Jellyfin 12.4 and 10.11.11, and Media Bar Enhanced 3.14.0 and the header buttons of Jellyfin Enhanced 12.19.0 on 12.4, in Chromium and Firefox. Trailers inside the slideshow were not played, and of its transitions only the fade was looked at. Others are covered as far as they use the elements of Jellyfin, such as its header buttons and dialogs. If a colourful look was picked in one of the two, its colours stay and only the shapes change. The story of JellyfinWrapped keeps its own look.
- Settings pages of plugins are part of the dashboard and therefore not reachable.
- The posters of a library do not follow the scrolling. With a hundred of them this doubled the cost of a frame.
- The mark of the current view only glides in browsers with anchor positioning, seen in Chromium 159 and Firefox 159. The names in the island only fold away with a mouse, because a finger could not find out what the symbols mean.
- Until the custom CSS has arrived, Jellyfin shows its own header for a moment. A stylesheet cannot change that.
- Rows of the home page only follow the scrolling in browsers with view timelines. Others show the same entrance once, when the page opens. The picture of the slideshow dissolves under the same condition.
- The backdrop is only blurred in browsers with `:has()`, and never on televisions. Opening a page on a desktop takes up to a third more CPU time than without a theme because of it and the entrances.
- Jellyfin before 10.11 is not supported.

## Speed

`tests/tools/perf.mjs` adds up the CPU time of all browser processes while it opens pages and scrolls for three seconds. Chromium drew in software, slowed down four times, with backdrops on. The table shows the median of three rounds. The desktop numbers of Jellyfin and Hadal are from version 2.2.0, the others from 2.0.0. With the pointer over the page, scrolling 2.3.0 cost the same as 2.2.0.

| | Without a theme | Abyss 1.2.3 | Hadal |
|---|---|---|---|
| **Television, 1920x1080** |  |  |  |
| Open a library | 1330 ms | 1980 ms | 1440 ms |
| Open a series | 1970 ms | 2210 ms | 1560 ms |
| Scroll home, per frame | 20.9 ms | 28.7 ms | 21.4 ms |
| Scroll a library, per frame | 20.9 ms | 21.9 ms | 21.0 ms |
| Scroll a series, per frame | 19.8 ms | 23.2 ms | 21.3 ms |
| **Desktop, 1440x900** |  |  |  |
| Open a library | 1620 ms | 1970 ms | 2120 ms |
| Open a series | 1970 ms | 2270 ms | 2320 ms |
| Scroll home, per frame | 22.0 ms | 26.1 ms | 21.3 ms |
| Scroll a library, per frame | 18.2 ms | 19.1 ms | 19.0 ms |
| Scroll a series, per frame | 19.0 ms | 21.5 ms | 20.8 ms |

On televisions Hadal shortens the fade of the backdrop. The numbers vary by about 10 percent between runs, opening a library on television by up to 30, so small differences mean little. A device with a graphics chip will show other numbers.

There is no separate low-power version. Removing all corners, shadows and transitions on top did not make scrolling measurably cheaper, and the one costly effect that was found, the fade of the backdrop, is already off on televisions.
