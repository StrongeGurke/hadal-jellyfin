// Takes screenshots and joins them into contact sheets for reviewing.
//   node tests/tools/shots.mjs --work DIR --versions 12,10.11 --profiles desktop,phone --ui classic,modern --views home,movie --css dist/hadal.css|none --out DIR
import { mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright';

import { ACTIONS } from '../harness/actions.mjs';
import { openContext, routes, visit } from '../harness/browser.mjs';
import { attach } from '../harness/server.mjs';

const args = Object.fromEntries(process.argv.slice(2).join(' ').split('--').filter(Boolean).map(part => part.trim().split(/\s+/)));
const list = (name, fallback) => (args[name] || fallback).split(',');
const out = args.out || 'shots';
mkdirSync(out, { recursive: true });
const css = !args.css || args.css === 'none' ? '' : args.css.split('+').map(file => readFileSync(file, 'utf8')).join('\n');

const browser = await chromium.launch();
const jobs = [];
for (const version of list('versions', '12')) {
    const server = attach(version, args.work);
    const all = await routes(server);
    for (const ui of list('ui', 'classic')) {
        for (const profile of list('profiles', 'desktop')) {
            jobs.push(async () => {
                const context = await openContext(browser, server, profile, { ui, css, theme: args.theme, signedIn: !args.signedout, backdrops: args.backdrops === 'on' });
                let page = await context.newPage();
                const files = [];
                for (const view of list('views', 'home')) {
                    const file = join(out, `${version}-${ui}-${profile}-${view}.png`);
                    try {
                        if (ACTIONS[view]) await ACTIONS[view](page, all);
                        else await visit(page, all[view]);
                    } catch (error) {
                        console.error(`${file}: ${error.message.split('\n')[0]}`);
                    }
                    if (args.scroll) await page.evaluate(y => window.scrollTo(0, y), Number(args.scroll)).then(() => page.waitForTimeout(400));
                    await page.screenshot({ path: file });
                    files.push({ file, view });
                    if (ACTIONS[view]) {
                        await page.close();
                        page = await context.newPage();
                    }
                }
                await context.close();
                return { name: `${version}-${ui}-${profile}`, files };
            });
        }
    }
}
const sheets = [];
await Promise.all(Array.from({ length: 3 }, async () => {
    while (jobs.length) sheets.push(await jobs.shift()());
}));
const page = await browser.newPage();
for (const { name, files } of sheets) {
    const narrow = /phone|small|tablet/.test(name);
    const width = Number(args.cell) || (narrow ? 390 : 960);
    await page.setViewportSize({ width: width * Math.min(files.length, narrow ? 5 : 2) + 8, height: 200 });
    await page.setContent(`<style>body{margin:0;background:#f0f;display:flex;flex-wrap:wrap;gap:4px;font:12px sans-serif}figure{margin:0;width:${width - 2}px}img{width:100%;display:block}figcaption{background:#fff;padding:1px 4px}</style>`
        + files.map(({ file, view }) => `<figure><figcaption>${name} ${view}</figcaption><img src="data:image/png;base64,${readFileSync(file).toString('base64')}"></figure>`).join(''));
    await page.screenshot({ path: join(out, `sheet-${name}.png`), fullPage: true });
}
await browser.close();
