# Customisation

Put your changes below the `@import` line. One block is enough:

```css
@import url("https://cdn.jsdelivr.net/gh/StrongeGurke/hadal-jellyfin@2/dist/hadal.min.css");

:root {
    --hadal-accent: 240, 178, 92;
    --hadal-radius: 8px;
}
```

## Accent colours

The accent is written as three numbers, red, green and blue, so that the theme can derive transparent shades in old browsers too.

| Name | Value |
|---|---|
| White (default) | `255, 255, 255` |
| Deep sea | `126, 205, 226` |
| Amber | `240, 178, 92` |
| Coral | `255, 143, 122` |
| Violet | `180, 160, 255` |
| Mint | `128, 214, 166` |
| Rose | `245, 150, 190` |
| Silver | `200, 208, 218` |

All of them keep a contrast of at least 4.5 to 1 on every surface. With a dark accent, set `--hadal-on-accent` to a light colour, because it is used for text on top of the accent.

## All variables

| Variable | Default | Meaning |
|---|---|---|
| `--hadal-accent` | `255, 255, 255` | Highlights, the current view, progress and focus, as R, G, B |
| `--hadal-on-accent` | `#000000` | Text and icons on the accent |
| `--hadal-bg` | `0, 0, 0` | Page background, as R, G, B |
| `--hadal-surface` | `#101010` | Islands: navigation, menus, dialogs, player |
| `--hadal-raised` | `#1a1a1b` | Buttons, fields and empty cards |
| `--hadal-high` | `#2a2a2c` | The same while hovered or selected |
| `--hadal-line` | `rgba(255, 255, 255, 0.11)` | Hairlines |
| `--hadal-island` | `#000000` | The island at the top |
| `--hadal-island-line` | `#29292b` | Its outline |
| `--hadal-text` | `#f5f5f7` | Main text |
| `--hadal-muted` | `#a1a1a6` | Secondary text |
| `--hadal-danger` | `#ff453a` | Favourites, recordings, deleting |
| `--hadal-star` | `#ffd60a` | Rating stars |
| `--hadal-radius` | `14px` | Corners of posters and cards |
| `--hadal-radius-control` | `14px` | Corners of rows and fields |
| `--hadal-radius-panel` | `28px` | Corners of menus, dialogs and sheets |
| `--hadal-backdrop-top` | `0.6` | How far backdrops behind home and libraries are covered at the top, from 0 to 1 |
| `--hadal-backdrop-bottom` | `0.96` | The same at the bottom |
| `--hadal-font` | the system font | One or more fonts, separated by commas |
| `--hadal-speed` | `200ms` | Length of the small transitions |
| `--hadal-ease` | `cubic-bezier(0.16, 1, 0.3, 1)` | Curve of things that arrive |
| `--hadal-glide` | `cubic-bezier(0.22, 0.8, 0.24, 1)` | Curve of posters under the pointer |
| `--hadal-spring` | `linear(…)`, or `cubic-bezier(0.16, 1.2, 0.3, 1)` in older browsers | Curve of islands, a spring that swings a little |

Browsers without custom properties, before Chrome 49, always show the default colours.

## Pictures behind the pages

On computers, Jellyfin shows the picture of an item behind its page by default. On televisions it does not. Switch on **Settings > Display > Backdrops** there to get the same full-screen pages. The setting is stored on each device.
