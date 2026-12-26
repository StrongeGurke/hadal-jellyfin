# Installation

## Requirements

- Jellyfin 10.11 or 12, and an administrator account.
- A client that shows the Jellyfin web interface and loads its custom CSS. [Compatibility](compatibility.md) lists what that includes.

## With one line

Open **Dashboard > Branding**, put this at the very top of **Custom CSS code** and save:

```css
@import url("https://cdn.jsdelivr.net/gh/StrongeGurke/hadal-jellyfin@2/dist/hadal.min.css");
```

Browsers ignore an `@import` that comes after other rules. Your own additions belong below it.

| Address | Behaviour |
|---|---|
| `hadal-jellyfin@2` | Follows every 2.x release. The CDN picks up a new one within a day, browsers may keep the old file for up to a week. |
| `hadal-jellyfin@2.3.1` | Never changes. |

Every device that opens Jellyfin then loads this one file from jsDelivr.

## Without a CDN

Copy the content of [`dist/hadal.min.css`](https://raw.githubusercontent.com/StrongeGurke/hadal-jellyfin/v2.3.1/dist/hadal.min.css) into the **Custom CSS code** field instead of the line above. Nothing is loaded from outside your server then. This also helps on networks without internet access. To update, replace the text.

## Without the short flash at the start

Jellyfin asks for the custom CSS only after it has drawn its own header, so that header is visible for a moment, about 0.2 to 0.7 seconds in a test. A stylesheet cannot change that. If you use the plugin [JavaScript Injector](https://github.com/n00bcodr/Jellyfin-JavaScript-Injector), add this script to it, enabled and without *Requires authentication*:

```js
const theme = document.createElement('link');
theme.rel = 'stylesheet';
theme.href = 'https://cdn.jsdelivr.net/gh/StrongeGurke/hadal-jellyfin@2/dist/hadal.min.css';
document.head.append(theme);
```

The theme is then there before the header is. Keep the line in **Custom CSS code** as well: your own variables belong there, and clients that bring their own copy of the web interface only read that field.

This is optional and was tested with JavaScript Injector 4.2.0 on Jellyfin 12.4 in Chromium.

## Updating from 1.x

Change `@1` to `@2` in the line above, or replace the pasted text. Version 2 is a new design; your own variables keep working. `@1` stays available and does not change.

## Only for one user or device

Open **Settings > Display**, paste the same line into **Custom CSS code** there and save. This applies to the browser you are using.

## Coming from Abyss

1. Remove the `@import` line of Abyss from the custom CSS field. Two themes at once do not work.
2. If you installed the Spotlight banner, remove it the way the Abyss documentation describes. Hadal neither needs nor changes files of the web client.
3. Variables that start with `--abyss` have no effect any more. The new names are in [customisation](customisation.md).

## Recommended settings

- **Base theme:** any. Hadal looks the same on all of them. *Dark* is the best choice, because it is what you see in the dashboard, which no custom CSS can change.
- **Backdrops** (**Settings > Display**): nice on fast devices, and the first thing to switch off on slow ones.

## If something looks wrong

- **Nothing changed:** reload after a minute. Jellyfin 12 caches the CSS for that long. Then check that the `@import` is the first line, and that **Disable server-provided custom CSS code** under **Settings > Display** is off.
- **It works in the browser but not in an app:** the app may have its own interface. See [compatibility](compatibility.md).
- **Still wrong:** [open an issue](https://github.com/StrongeGurke/hadal-jellyfin/issues) with your Jellyfin version, the device, the display mode and a screenshot.

## Uninstall

Delete the line and save. Nothing else was changed.
