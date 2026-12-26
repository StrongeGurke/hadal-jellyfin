# Hadal for Jellyfin

A calm, fast dark theme for Jellyfin 10.11 and 12. One line of CSS, no plugin, no changes to your server files.

Hadal is the successor of [Abyss](https://github.com/AumGupta/abyss-jellyfin) by Om Gupta. It keeps the idea of a near-black, content-first interface and rebuilds the stylesheet from scratch, so that it also runs well on televisions and weak devices.

![Details page of a film](docs/images/details.jpg)

| Home | Library |
|---|---|
| ![Home](docs/images/home.jpg) | ![Library](docs/images/library.jpg) |

![Home, film, album and queue on a phone](docs/images/phone.jpg)

![Home on a television, with a clear focus ring](docs/images/tv.jpg)

## Install

1. Open **Dashboard > Branding** as an administrator.
2. Paste this line into **Custom CSS code**. It has to be the first line of the field:

   ```css
   @import url("https://cdn.jsdelivr.net/gh/StrongeGurke/hadal-jellyfin@1/dist/hadal.min.css");
   ```

3. Save, then reload the page. Jellyfin 12 remembers the old CSS for up to a minute.

`@1` follows every 1.x release. Use `@1.0.0` to stay on one version. If you do not want your devices to contact a CDN, or are coming from Abyss, see the [installation guide](docs/installation.md).

## What it does

- **Covers both interfaces.** The classic and the modern interface of Jellyfin 12, and the classic and the experimental one of 10.11, look the same.
- **Made for touch, mouse and remote.** Phones, tablets, ultrawide monitors and the ten-foot television layout each have their own rules. Keyboard and remote focus is always visible.
- **Light.** 40 KB, or 7 KB compressed. No blur, no large shadows, no endless animations, no web fonts, no further downloads.
- **Works in old browsers.** Each colour has a static fallback, and nothing depends on recent CSS features. Checked down to Chrome 56.
- **Translated.** The label of the play button comes from Jellyfin, so it appears in the user's language. Right-to-left languages are supported.
- **Accessible.** Text colours reach WCAG AA on every surface, and `prefers-reduced-motion` is respected.
- **Easy to recolour.** One line changes the accent. See [customisation](docs/customisation.md).

![Four accent colours](docs/images/accents.jpg)

## Compatibility

| | Jellyfin 12.4 | Jellyfin 10.11.11 |
|---|---|---|
| Chromium 159: desktop, tablet, phone and TV layouts | tested | tested |
| Firefox 159: desktop, tablet, phone and TV layouts | tested | not tested |
| WebKit 27.2: desktop, tablet, phone and TV layouts | tested, except video playback on phones | not tested |
| Chrome 64: TV layout | tested, main pages | not tested |
| Chrome 56: TV layout | tested, main pages | tested, main pages |

These are browser engines in containers, not physical devices. **No real television, phone or native app has been tested yet.** Jellyfin versions before 10.11 are not supported.

What that means for Android, iOS, Android TV, webOS, Tizen and the desktop player, and what a CSS theme cannot reach, is written down in [compatibility](docs/compatibility.md). Reports from real devices are welcome.

## Speed

CPU time of the whole browser with backdrops switched on, in the television layout at 1080p with a slowed-down processor. Lower is better.

| | Jellyfin without a theme | Abyss 1.2.3 | Hadal |
|---|---|---|---|
| Open a library | 1660 ms | 2110 ms | **1300 ms** |
| Open a series | 1830 ms | 2160 ms | **1650 ms** |
| Scroll the home page, per frame | 19.9 ms | 29.1 ms | **17.3 ms** |
| Scroll a library, per frame | 20.0 ms | 21.6 ms | **17.2 ms** |
| Stylesheet, compressed | none | 14.1 KB | 7.1 KB |

Opening pages is faster than without a theme, because Hadal shortens a costly full-screen fade. While scrolling, differences to plain Jellyfin are within the noise. The method and the limits are described in [compatibility](docs/compatibility.md#speed).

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
