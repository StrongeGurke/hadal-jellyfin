// End-to-end tests against real Jellyfin servers.
//
//   npm run test:e2e                              both versions, every form factor; starts and removes the servers
//   npm run test:e2e -- --versions 12 --profiles phone,tv --reuse --work DIR
//   npm run test:e2e -- --engine firefox          or webkit, if that Playwright browser is installed
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as playwright from 'playwright';

import { ACTIONS } from '../harness/actions.mjs';
import { openContext, PROFILES, routes, settled, visit } from '../harness/browser.mjs';
import { attach, down, up } from '../harness/server.mjs';
import { audit, focusRing } from './audit.mjs';

const words = process.argv.slice(2);
const option = (name, fallback) => (words.includes(`--${name}`) ? words[words.indexOf(`--${name}`) + 1] : fallback);
const work = resolve(option('work', join(tmpdir(), 'hadal-tests')));
const engine = option('engine', 'chromium');
const reuse = words.includes('--reuse');
const profiles = option('profiles', Object.keys(PROFILES).join(',')).split(',');
// Another stylesheet can be put through the same checks with --css.
const css = readFileSync(option('css', fileURLToPath(new URL('../../dist/hadal.min.css', import.meta.url))), 'utf8');
mkdirSync(work, { recursive: true });

const results = [];
async function check(name, run, page) {
    const started = Date.now();
    try {
        const problems = await run();
        results.push({ name, ok: !problems?.length, problems: problems || [], ms: Date.now() - started });
    } catch (error) {
        results.push({ name, ok: false, problems: [ error.message.split('\n').slice(0, 2).join(' ') ], ms: Date.now() - started });
    }
    const last = results[results.length - 1];
    if (!last.ok) {
        console.log(`FAIL ${name}\n     ${last.problems.slice(0, 6).join('\n     ')}`);
        await page?.screenshot({ path: join(work, `failed-${name.replace(/[^\w.]+/g, '-')}.png`) }).catch(() => {});
    }
}

const VIEWS = [ 'home', 'movies', 'shows', 'music', 'guide', 'movie', 'show', 'season', 'episode', 'album', 'artist', 'person', 'playlist', 'collection', 'search', 'results', 'settings', 'display', 'playback', 'subtitles', 'profile' ];
const OVERLAYS = [ 'drawer', 'userMenu', 'actionSheet', 'dialog', 'filter', 'nowPlaying', 'queue', 'player', 'playerMenu' ];
// Televisions show music on the queue page instead of in a bar.
const skipped = (ui, profile, action) => (action === 'nowPlaying' && profile.startsWith('tv')) || action === 'drawer' && (profile.startsWith('tv') || (ui === 'modern' && !/phone|small|narrow|tablet|landscape/.test(profile)));

/** Collects everything a page must not do. */
function watch(page, server) {
    const problems = [];
    page.on('request', request => {
        const url = new URL(request.url());
        // Jellyfin itself asks Google for its Chromecast library, with or without a theme.
        if (/^http/.test(url.protocol) && url.origin !== server.url && request.resourceType() !== 'script') problems.push(`external request: ${url.origin}`);
    });
    page.on('pageerror', error => problems.push(`script error: ${error.message}`));
    return problems;
}

async function layout(browser, server, all, ui, profile) {
    const name = `${server.version} ${ui} ${profile}`;
    const context = await openContext(browser, server, profile, { ui, engine });
    const page = await context.newPage();
    const problems = watch(page, server);
    for (const view of VIEWS) {
        await check(`${name} ${view}`, async () => {
            await visit(page, all[view]);
            return [ ...await audit(page, { view }), ...problems.splice(0) ];
        }, page);
    }
    await page.close();
    for (const action of OVERLAYS.filter(item => !skipped(ui, profile, item))) {
        const fresh = await context.newPage();
        const issues = watch(fresh, server);
        await check(`${name} ${action}`, async () => {
            await ACTIONS[action](fresh, all);
            return [ ...await audit(fresh, { view: action }), ...issues ];
        }, fresh);
        await fresh.close();
    }
    await context.close();
}

async function keyboard(browser, server, all, ui, profile) {
    const context = await openContext(browser, server, profile, { ui, engine });
    const page = await context.newPage();
    const tv = profile.startsWith('tv');
    await check(`${server.version} ${ui} ${profile} keyboard focus`, async () => {
        const problems = [];
        for (const view of [ 'home', 'movies', 'movie', 'display' ]) {
            await visit(page, all[view]);
            const seen = new Set();
            for (const key of tv ? [ 'ArrowDown', 'ArrowRight', 'ArrowRight', 'ArrowDown', 'ArrowDown', 'ArrowUp' ] : Array(14).fill('Tab')) {
                await page.keyboard.press(key);
                await page.waitForTimeout(tv ? 250 : 60);
                const { id, problem } = await focusRing(page);
                seen.add(id);
                if (problem) problems.push(`${view}: ${problem}`);
            }
            if (seen.size < 3) problems.push(`${view}: focus reached only ${seen.size} elements`);
        }
        return [ ...new Set(problems) ];
    }, page);
    await context.close();
}

async function reducedMotion(browser, server, all) {
    const context = await openContext(browser, server, 'desktop', { engine, reducedMotion: 'reduce' });
    const page = await context.newPage();
    await check(`${server.version} reduced motion`, async () => {
        await ACTIONS.actionSheet(page, all);
        const slow = await page.evaluate(() => [ ...document.querySelectorAll('*') ].filter(element => {
            const style = getComputedStyle(element);
            return !/Spinner|spinner|Progress/.test(element.getAttribute('class') || '')
                && [ ...style.transitionDuration.split(','), ...style.animationDuration.split(',') ].some(value => parseFloat(value) > 0.001);
        }).map(element => `still moves: ${element.tagName}.${element.className}`).slice(0, 5));
        // Closing waits for an end event, so this fails if the animations were switched off altogether.
        await page.mouse.click(1300, 800);
        await page.waitForSelector('.actionSheet', { state: 'detached', timeout: 3000 });
        return slow;
    }, page);
    await context.close();
}

/** The way every user gets the theme: saved as branding on the server, signed out, then a normal login. */
async function realInstallation(browser, server) {
    await server.setCss(css);
    const context = await browser.newContext({ baseURL: server.url, viewport: PROFILES.desktop.viewport, serviceWorkers: 'block' });
    const page = await context.newPage();
    await check(`${server.version} default interface, branding CSS and login form`, async () => {
        await page.goto('/web/');
        await page.waitForSelector('#txtManualName, .manualLoginForm input, .btnManual', { timeout: 60000 });
        await settled(page);
        const manual = page.locator('.btnManual:visible');
        if (await manual.count()) await manual.first().click();
        const problems = await audit(page, { view: 'login' });
        await page.locator('#txtManualName').fill(server.user);
        await page.locator('#txtManualPassword').fill(server.password);
        await page.locator('.manualLoginForm [type="submit"]').click();
        await page.waitForSelector('.card:visible', { timeout: 30000 });
        await settled(page);
        return [ ...problems, ...await audit(page, { view: 'home' }) ];
    }, page);
    await context.close();
    // A new visitor, because Jellyfin 12 keeps the branding for a minute.
    await server.setCss(`${css}\n:root { --hadal-accent: 240, 160, 90; }`);
    const second = await openContext(browser, server, 'desktop', { engine });
    const home = await second.newPage();
    await check(`${server.version} one line changes the accent colour`, async () => {
        await visit(home, '/home');
        await home.waitForFunction(() => {
            const probe = document.createElement('button');
            probe.className = 'button-submit emby-button raised';
            document.body.appendChild(probe);
            const { backgroundColor } = getComputedStyle(probe);
            probe.remove();
            return backgroundColor === 'rgb(240, 160, 90)';
        }, null, { timeout: 10000 });
    }, home);
    await second.close();
    await server.setCss(css);
}

const started = Date.now();
const browser = await playwright[engine].launch();
console.log(`${engine} ${browser.version()}`);
for (const version of option('versions', '12,10.11').split(',')) {
    const server = reuse ? attach(version, work) : await up(version, work);
    try {
        const info = await server.api('/System/Info/Public');
        console.log(`Jellyfin ${info.Version}`);
        await server.setCss(css);
        const all = await routes(server);
        const jobs = [ () => reducedMotion(browser, server, all) ];
        for (const profile of profiles) {
            for (const ui of [ 'classic', 'modern' ]) {
                // Televisions always get the classic interface.
                if (ui === 'modern' && profile.startsWith('tv')) continue;
                jobs.push(() => layout(browser, server, all, ui, profile));
                if (/^(desktop|tv)$/.test(profile)) jobs.push(() => keyboard(browser, server, all, ui, profile));
            }
        }
        await Promise.all(Array.from({ length: Number(option('parallel', '3')) }, async () => {
            while (jobs.length) await jobs.shift()();
        }));
        await realInstallation(browser, server);
    } finally {
        if (!reuse) down(version, work);
    }
}
await browser.close();
const failed = results.filter(result => !result.ok);
writeFileSync(join(work, `e2e-${engine}-${option('versions', 'all')}.json`), JSON.stringify(results, null, 1));
console.log(`${results.length - failed.length} of ${results.length} checks passed in ${Math.round((Date.now() - started) / 1000)} s`);
process.exitCode = failed.length ? 1 : 0;
