# Customisation

Put your changes below the `@import` line. One block is enough:

```css
@import url("https://cdn.jsdelivr.net/gh/StrongeGurke/hadal-jellyfin@1/dist/hadal.min.css");

:root {
    --hadal-accent: 240, 178, 92;
    --hadal-radius: 6px;
}
```

## Accent colours

The accent is written as three numbers, red, green and blue, so that the theme can derive transparent shades in old browsers too.

| Name | Value |
|---|---|
| Hadal (default) | `126, 205, 226` |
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
| `--hadal-accent` | `126, 205, 226` | Highlights, progress, focus and selection, as R, G, B |
| `--hadal-on-accent` | `#06141a` | Text and icons on the accent |
| `--hadal-bg` | `9, 12, 17` | Page background, as R, G, B. `0, 0, 0` suits OLED screens |
| `--hadal-surface` | `#12171f` | Menus, dialogs and panels |
| `--hadal-raised` | `#1b222d` | Buttons, fields and empty cards |
| `--hadal-high` | `#28313f` | The same while hovered or selected |
| `--hadal-line` | `rgba(255, 255, 255, 0.09)` | Hairlines |
| `--hadal-text` | `#edf1f6` | Main text |
| `--hadal-muted` | `#a9b3c1` | Secondary text |
| `--hadal-danger` | `#e5484d` | Favourites, recordings, deleting |
| `--hadal-star` | `#f3bd4e` | Rating stars |
| `--hadal-radius` | `12px` | Corners of posters and cards |
| `--hadal-radius-control` | `10px` | Corners of buttons and fields |
| `--hadal-radius-panel` | `16px` | Corners of menus and dialogs |
| `--hadal-backdrop-top` | `0.62` | How far the backdrop is covered at the top, from 0 to 1 |
| `--hadal-backdrop-bottom` | `0.96` | The same at the bottom |
| `--hadal-font` | `"Noto Sans"` | A font that is installed on the device, or one you load yourself |
| `--hadal-speed` | `140ms` | Length of the small transitions |

Browsers without custom properties, before Chrome 49, always show the default colours.
