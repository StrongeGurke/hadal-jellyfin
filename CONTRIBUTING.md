# Contributing

Bug reports are most useful with the Jellyfin version, the device and app, the display mode (**Settings > Display**) and a screenshot. Reports from real televisions and phones are especially welcome, whether something is broken or not.

## Working on the theme

`src/` holds one file per part of the interface, `dist/` the result. Both are committed, because the CDN serves `dist/`. Run `npm run build` after every change.

Rules that `npm run check` enforces:

- No blur, filters, large shadows, or transitions of size and shadow.
- Nothing is loaded from elsewhere.
- No CSS that Chrome 56 does not understand, unless a fallback precedes it. A selector that old browsers reject needs a rule of its own, because they drop the whole rule.
- Text colours reach WCAG AA on every surface.

## End-to-end tests

```bash
npx playwright install chromium
npm run test:e2e
npm run test:e2e -- --versions 12 --profiles phone,tv
npm run test:e2e -- --versions 12 --only island
```

This generates a small library, starts Jellyfin in containers that are limited to one CPU and 1.2 GB of memory, have no internet access and publish no ports, and removes them afterwards. It never needs an existing server. Linux with Docker is required.

To keep a server while working on something:

```bash
npm run server -- up 12 --work /tmp/hadal
node tests/tools/shots.mjs --work /tmp/hadal --versions 12 --ui classic,modern --profiles desktop,phone --views home,movie --css dist/hadal.min.css --out /tmp/hadal/shots
npm run server -- down 12 --work /tmp/hadal
```

## Releases

1. Raise the version in `package.json`, add a section to `CHANGELOG.md` and run `npm run build`.
2. Tag the commit `vX.Y.Z` and publish a GitHub release. jsDelivr picks up the tag on its own.
