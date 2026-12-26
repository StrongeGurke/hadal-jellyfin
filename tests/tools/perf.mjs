// Compares stylesheets by the CPU time the whole browser spends on the same actions.
// Scrolling runs for three seconds, so it also counts the frames: a slow page saves CPU time by skipping some.
//   node tests/tools/perf.mjs --work DIR --version 12 --profile tv --rounds 5 stock=none hadal=dist/hadal.min.css other=FILE
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright';

import { openContext, routes, visit } from '../harness/browser.mjs';
import { attach } from '../harness/server.mjs';

const words = process.argv.slice(2);
const option = (name, fallback) => (words.includes(`--${name}`) ? words[words.indexOf(`--${name}`) + 1] : fallback);
const variants = words.filter(word => word.includes('=')).map(word => word.split('='))
    .map(([ name, file ]) => ({ name, css: file === 'none' ? '' : readFileSync(file, 'utf8') }));
const profile = option('profile', 'desktop');
const server = attach(option('version', '12'), option('work', '.work'));
const all = await routes(server);
const median = values => values.sort((a, b) => a - b)[Math.floor(values.length / 2)];
const results = {};

async function round({ name, css }) {
    const browser = await chromium.launch();
    const context = await openContext(browser, server, profile, { css, ui: option('ui', 'classic'), backdrops: true });
    // Only the server under test may answer, so the network cannot influence the numbers.
    await context.route(url => url.origin !== new URL(server.url).origin && url.protocol.startsWith('http'), route => route.abort());
    const page = await context.newPage();
    const system = await browser.newBrowserCDPSession();
    const client = await context.newCDPSession(page);
    await client.send('Performance.enable');
    await client.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    const cpu = async () => (await system.send('SystemInfo.getProcessInfo')).processInfo.reduce((sum, process) => sum + process.cpuTime, 0) * 1000;
    const metrics = async () => Object.fromEntries((await client.send('Performance.getMetrics')).metrics.map(({ name: key, value }) => [ key, value * 1000 ]));
    const measure = async (label, action) => {
        const [ before, start ] = [ await metrics(), await cpu() ];
        const frames = await action();
        const [ after, end ] = [ await metrics(), await cpu() ];
        const row = (results[name] ||= {})[label] ||= { cpu: [], style: [], layout: [], frames: [] };
        row.cpu.push(end - start);
        if (frames) row.frames.push(frames);
        row.style.push(after.RecalcStyleDuration - before.RecalcStyleDuration);
        row.layout.push(after.LayoutDuration - before.LayoutDuration);
    };
    const scroll = () => page.evaluate(() => new Promise(resolve => {
        const end = performance.now() + 3000;
        let step = 24;
        let frames = 0;
        (function frame(now) {
            frames++;
            const before = window.scrollY;
            window.scrollBy(0, step);
            if (window.scrollY === before) step = -step;
            if (now < end) requestAnimationFrame(frame);
            else resolve(frames);
        })(performance.now());
    }));
    await visit(page, all.home);
    await measure('open library', () => visit(page, all.movies));
    await measure('open details', () => visit(page, all.show));
    await visit(page, all.movies);
    if (!words.includes('--open-only')) {
        await measure('scroll library', scroll);
        await visit(page, all.show);
        await measure('scroll details', scroll);
        await visit(page, all.home);
        await measure('scroll home', scroll);
    }
    await browser.close();
}

for (let index = 0; index < Number(option('rounds', '5')); index++) {
    for (const variant of variants) await round(variant);
}
for (const [ name, rows ] of Object.entries(results)) {
    for (const [ label, row ] of Object.entries(rows)) {
        console.log(`${name.padEnd(8)} ${label.padEnd(15)} cpu ${median(row.cpu).toFixed(0).padStart(6)} ms   style ${median(row.style).toFixed(0).padStart(5)} ms   layout ${median(row.layout).toFixed(0).padStart(5)} ms`
            + (row.frames.length ? `   frames ${median(row.frames)}   cpu per frame ${median(row.cpu.map((cpu, index) => cpu / row.frames[index])).toFixed(1)} ms` : ''));
    }
}
