# Hadal for Jellyfin

A black, cinematic theme for Jellyfin 10.11 and 12: full-screen artwork, floating islands and soft motion. One line of CSS, no plugin, no changes to your server files.

Hadal is the successor of [Abyss](https://github.com/AumGupta/abyss-jellyfin) by Om Gupta. It keeps the idea of a dark, content-first interface and is written from scratch, so that it also runs well on televisions and weak devices.

![Details page of a film](docs/images/details.jpg)

| Home | Library |
|---|---|
| ![Home](docs/images/home.jpg) | ![Library](docs/images/library.jpg) |

![Home, film, music and a menu on a phone](docs/images/phone.jpg)

![Home on a television, with a clear focus ring](docs/images/tv.jpg)

## Install

1. Open **Dashboard > Branding** as an administrator.
2. Paste this line into **Custom CSS code**. It has to be the first line of the field:

   ```css
   @import url("https://cdn.jsdelivr.net/gh/StrongeGurke/hadal-jellyfin@2/dist/hadal.min.css");
   ```

3. Save, then reload the page. Jellyfin 12 remembers the old CSS for up to a minute.

`@2` follows every 2.x release. Use `@2.5.0` to stay on one version. If you do not want your devices to contact a CDN, or are coming from Abyss, see the [installation guide](docs/installation.md). If you already use `@1`, change it to `@2` to get the new design.

## What it does

- **Artwork first.** The page of a film or series is its picture, sharp and edge to edge, with the logo in place of the title and one clear play button. The interface itself is black and white, so all colour comes from your library.
- **One island.** Views, search, plugins and your picture share one black island: in the middle of the top edge, and on phones at the bottom, within reach of the thumb. It opens from its centre, draws together to symbols while you scroll with a mouse, opens again under the pointer, and the mark of the current view glides along. In a scrolled library it grows and takes the tools in.
- **It answers.** Messages and the loading sign come out of the island, the island grows into its menus, and on phones it grows around the music that plays.
- **Islands instead of bars.** Menus, lists, settings, the music bar and the player controls are solid, rounded shapes, too. On phones, menus rise from the bottom edge.
- **Moves like an app.** Pages settle in, menus spring open, posters come towards the pointer and rows arrive as you scroll. Only position, size and opacity are animated, and nothing keeps moving on its own.
- **Looks native.** Text uses the typeface of the device, such as San Francisco, Segoe UI or Roboto.
- **Covers both interfaces.** The classic and the modern interface of Jellyfin 12, and the classic and the experimental one of 10.11, look the same.
- **Made for touch, mouse and remote.** Phones, tablets, ultrawide monitors and the ten-foot television layout each have their own rules. Keyboard and remote focus is always visible.
- **Includes plugins.** Buttons that plugins add to the header match the rest. [JellyNotify](https://github.com/StrongeGurke/JellyNotify) and [JellyfinWrapped](https://github.com/StrongeGurke/JellyfinWrapped) get the same islands for their windows, and the slideshow of Media Bar Enhanced melts into the page.
- **Light.** 104 KB, or 16 KB compressed. The blurred backdrop stands still, so scrolling does not pay for it. No endless animations, no web fonts, no further downloads.
- **Works in old browsers.** Each colour has a static fallback, and recent CSS features only add to a page that works without them. Checked down to Chrome 56.
- **Translated.** The label of the play button comes from Jellyfin, so it appears in the user's language. Right-to-left languages are supported.
- **Accessible.** Text colours reach WCAG AA on every surface, and `prefers-reduced-motion` is respected.
- **Easy to recolour.** One line changes the accent. See [customisation](docs/customisation.md).

![Four accent colours](docs/images/accents.jpg)

## Compatibility

| | Jellyfin 12.4 | Jellyfin 10.11.11 |
|---|---|---|
| Chromium 159: desktop, tablet, phone and TV layouts | tested | tested |
| Firefox 159: desktop, tablet, phone and TV layouts | tested | not tested |
| WebKit 27.2: desktop, tablet, phone and TV layouts | tested, except HLS video on phones | not tested |
| Chrome 64, 70, 79, 87 and 94: TV layout | tested, main pages | not tested |
| Android app 2.7.3, in an emulator | tested, main pages | not tested |
| Jellyfin Desktop 2.1.0-pre2 and Jellyfin Media Player 1.12.0, for Linux | tested, main pages | not tested |
| Chrome 56: TV layout | tested, main pages | tested, main pages |

These are browser engines and apps in containers and an emulator. **No physical television or phone has been tested yet.** Jellyfin versions before 10.11 are not supported.

What that means for Android, iOS, Android TV, webOS, Tizen and the desktop player, and what a CSS theme cannot reach, is written down in [compatibility](docs/compatibility.md). Reports from real devices are welcome.

## Speed

CPU time of the whole browser with backdrops switched on, in the television layout at 1080p with a slowed-down processor. Lower is better.

| | Jellyfin without a theme | Abyss 1.2.3 | Hadal |
|---|---|---|---|
| Open a library | **1330 ms** | 1980 ms | 1440 ms |
| Open a series | 1970 ms | 2210 ms | **1560 ms** |
| Scroll the home page, per frame | **20.9 ms** | 28.7 ms | 21.4 ms |
| Scroll a library, per frame | **20.9 ms** | 21.9 ms | 21.0 ms |

Overall this is close to Jellyfin without a theme. Opening a series is faster, because Hadal shortens a costly full-screen fade. On desktops scrolling costs up to a tenth more than without a theme, and opening a page up to a third more, once, for the blurred backdrop and the entrances. The method and the limits are described in [compatibility](docs/compatibility.md#speed).

## Differences from Abyss

Hadal is a stylesheet and nothing else. The Spotlight banner and the installers of Abyss replace files of the web client, which breaks with updates and does not reach apps, so they are not part of it. If you want those, Abyss is the better choice.

## Development

```bash
npm ci
npm run build        # src/ to dist/
npm run check        # dist/ is current, static rules, contrast
npm run test:e2e     # both Jellyfin versions in throwaway containers, needs Docker and Playwright's Chromium
```

Details are in [CONTRIBUTING.md](CONTRIBUTING.md).

## Licence

[MIT](LICENSE). Copyright (c) 2026 Om Gupta for Abyss and (c) 2026 StrongeGurke for Hadal. Not affiliated with the Jellyfin project.
