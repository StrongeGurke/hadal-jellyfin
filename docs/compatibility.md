# Compatibility

This page separates what was tested from what is only expected to work.

## Tested

All tests ran against real Jellyfin servers in containers, with a library of generated media.

| Engine | Jellyfin | Scope | Result |
|---|---|---|---|
| Chromium 159 | 12.4 | 9 screen sizes, classic and modern interface, 21 pages, 9 menus and players, keyboard, hover, the island with buttons of plugins, without a user, at the bottom of phones and together with music, messages, backdrop, reduced motion, real installation | 546 of 546 checks, see below |
| Chromium 159 | 10.11.11 | the same | 546 of 546 checks, see below |
| Firefox 159 | 12.4 | desktop, tablet, two phones and television | 321 of 321 checks |
| WebKit 27.2 (Linux build) | 12.4 | desktop, tablet, two phones and television | 317 of 317 checks, see below |
| Chrome 70, 79, 87 and 94 | 12.4 | television, 6 pages | no problems |
| Chrome 64 | 12.4 | television, 6 pages | no problems |
| Chrome 56 | 12.4 and 10.11.11 | television, 6 pages | no problems |

The screen sizes are 1440x900, 2560x1080, 820x1180, 480x800, 390x844, 320x568, 844x390, 1920x1080 and 1280x720. Each check looks for sideways scrolling, unreadable contrast, covered titles, missing focus, script errors, requests for outside stylesheets, fonts or images, blur and endless animations.

In Chromium, 540 checks passed in one run of 2.4.0 on each version. The other 6 all concerned the end of pages and the header on phones; after a fix they passed when the 30 checks of the island on phones were repeated. The rows with Chrome 56 to 94 are from 2.3.1.

One oddity came up once and could not be repeated: in an earlier WebKit run, one page reported "ResizeObserver loop completed with undelivered notifications" and looked right. It did not come back in 37 more tries with and without the theme.

Jellyfin 10.11.11 can leave out the custom CSS on the very first visit of a new user, with any theme: when several sessions open at the same moment, the server answers one of them with an error (`UNIQUE constraint failed: DisplayPreferences`), and the web client then skips the custom CSS. Reloading the page helps. Jellyfin 12.4 did not do this.

The table is from 2.4.0. For 2.5.0, the checks of the island, its menus, music and messages were repeated in Chromium on both versions (112 of 112) and in Firefox on 12.4, and the desktop, phone and television runs of the automatic tests. WebKit was not repeated.

For 2.6.0, the checks of the island, the player, its menus and music ran in Chromium on both versions (70 each) and those of the player and the header menus in Firefox on 12.4 (21), and the automatic tests again. WebKit was not repeated, and no physical phone, tablet or television was used. Menus find their button through CSS anchor positioning. In browsers without it, header menus open in the middle of the island and those of the player at their button.

For 2.7.0, the checks of the island, its menus, the player, dialogs, messages and the keyboard ran in Chromium on both versions and, for the desktop and a phone size, in Firefox on 12.4 (22), and the automatic tests again. WebKit and physical devices were not used. In browsers without `:has()` the island does not give way at all.

Two things differ in WebKit, both also without any custom CSS. Jellyfin sends HLS to an iPhone, which only WebKit on Apple systems plays by itself, so the phone tests get the file directly. And WebKit loses the keyboard focus when Jellyfin changes the page, so the keyboard tests open each page anew. Video playback in Safari itself remains **untested**.

Arabic (right to left) was checked by eye in Chromium, on desktop and phone. For 1.0.0, German and the base themes Light, Purple Haze and Blue Radiance were checked as well.

### Official apps

These are the real apps, but they ran in an emulator and on a virtual screen, **not on physical devices**. Colours, speed and touch on a real one can differ. They were tried with 2.3.1, before the island moved to the bottom on phones. **The new place was not tried in the Android app**, only in browser engines at the size of a phone, and there without an on-screen keyboard or a notch.

| App | Where | Looked at | Result |
|---|---|---|---|
| Jellyfin for Android 2.7.3 (libre, debug build) | Android 14 emulator, web view 113, 360x736 | sign-in, 7 pages, drawer, menus, swiping through a library, landscape, starting a film | no problems |
| Jellyfin Desktop 2.1.0-pre2 | Ubuntu 24.04, Chromium 140 inside, 1280x720 | sign-in and 5 pages; the server was opened directly, because the client's own connection page stayed empty in the container | no problems; video was not played |
| Jellyfin Media Player 1.12.0 | Ubuntu 24.04, Chromium 87 inside, 1280x720 | sign-in and 5 pages, in desktop and in television mode, arrow keys | no problems; video was not played |

## Expected, but not tested

These clients show the web interface of the server or of a bundled web client, so the custom CSS should reach them. **None of them was tested.** The engine tests above are only an indication.

| Client | Reasoning |
|---|---|
| iOS app | Shows the web interface in a web view. Playback may use a native player, which is not affected. |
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
- Of the plugins, only JellyNotify 1.2.0 and JellyfinWrapped 1.0.2 were tested on Jellyfin 12.4 and 10.11.11, and Media Bar Enhanced 3.14.0 and the header buttons of Jellyfin Enhanced 12.19.0 and 12.20.0 on 12.4, in Chromium and Firefox. The arrangement of 2.4.0 on phones was looked at with all of them on 12.4 in Chromium. Trailers inside the slideshow were not played, and of its transitions only the fade was looked at. Others are covered as far as they use the elements of Jellyfin, such as its header buttons and dialogs. If a colourful look was picked in one of the two, its colours stay and only the shapes change. The story of JellyfinWrapped keeps its own look.
- Settings pages of plugins are part of the dashboard and therefore not reachable.
- The posters of a library do not follow the scrolling. With a hundred of them this doubled the cost of a frame.
- The mark of the current view only glides in browsers with anchor positioning, seen in Chromium 159 and Firefox 159. The names in the island only fold away with a mouse, because a finger could not find out what the symbols mean.
- Until the custom CSS has arrived, Jellyfin shows its own header for a moment. A stylesheet cannot change that, but [a small script can](installation.md#without-the-short-flash-at-the-start).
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
