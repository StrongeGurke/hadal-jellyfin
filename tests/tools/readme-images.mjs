// Takes the pictures of the README. They only show the generated library.
//   node tests/tools/readme-images.mjs --work DIR
import { mkdirSync, readFileSync } from 'node:fs';
import { chromium } from 'playwright';

import { ACTIONS } from '../harness/actions.mjs';
import { openContext, routes, visit } from '../harness/browser.mjs';
import { attach } from '../harness/server.mjs';

const work = process.argv[process.argv.indexOf('--work') + 1];
const css = readFileSync('dist/hadal.min.css', 'utf8');
const server = attach('12', work);
const all = await routes(server);
const browser = await chromium.launch();
mkdirSync('docs/images', { recursive: true });

async function shoot(profile, ui, views, scale, extra = '') {
    const context = await openContext(browser, server, profile, { ui, css: css + extra, scale });
    const pictures = [];
    for (const [ view, name ] of views) {
        const page = await context.newPage();
        await (ACTIONS[view] ? ACTIONS[view](page, all) : visit(page, all[view]));
        pictures.push(await page.screenshot({ type: 'jpeg', quality: 84, ...(name && { path: `docs/images/${name}.jpg` }) }));
        await page.close();
    }
    await context.close();
    return pictures;
}

async function join(pictures, name, width, height, columns) {
    const page = await browser.newPage({ viewport: { width: columns * (width + 24) + 24, height: Math.ceil(pictures.length / columns) * (height + 24) + 24 }, deviceScaleFactor: 2 });
    await page.setContent(`<style>body{margin:12px;background:#0b0b0c;display:flex;flex-wrap:wrap}img{width:${width}px;height:${height}px;margin:12px;border-radius:14px;box-shadow:0 0 0 1px #ffffff22}</style>`
        + pictures.map(data => `<img src="data:image/jpeg;base64,${data.toString('base64')}">`).join(''));
    await page.waitForTimeout(300);
    await page.screenshot({ type: 'jpeg', quality: 84, path: `docs/images/${name}.jpg` });
    await page.close();
}

await shoot('desktop', 'modern', [ [ 'movie', 'details' ], [ 'home', 'home' ], [ 'movies', 'library' ] ], 2);
await shoot('tv', 'classic', [ [ 'home', 'tv' ] ], 1);
await join(await shoot('phone', 'modern', [ [ 'home' ], [ 'movie' ], [ 'nowPlaying' ], [ 'actionSheet' ] ], 2), 'phone', 300, 650, 4);
const accents = [];
for (const accent of [ '240, 178, 92', '255, 143, 122', '180, 160, 255', '128, 214, 166' ]) {
    accents.push(...await shoot('phone', 'modern', [ [ 'album' ] ], 2, `\n:root { --hadal-accent: ${accent}; }`));
}
await join(accents, 'accents', 300, 650, 4);
await browser.close();
