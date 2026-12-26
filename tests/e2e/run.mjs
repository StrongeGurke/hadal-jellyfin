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
// --only "island" runs just the checks with that in their name.
const only = new RegExp(option('only', ''));
// Another stylesheet can be put through the same checks with --css.
const css = readFileSync(option('css', fileURLToPath(new URL('../../dist/hadal.min.css', import.meta.url))), 'utf8');
mkdirSync(work, { recursive: true });

const results = [];
async function check(name, run, page) {
    if (!only.test(name)) return;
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

// The sizes that get the island at the bottom.
/** Older browsers open menus in the middle or at the button instead. */
const ANCHORS = "CSS.supports('left', 'anchor(--a left, 0px)')";
const PHONES = /^(phone|small|landscape)$/;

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
    let page = await context.newPage();
    const tv = profile.startsWith('tv');
    await check(`${server.version} ${ui} ${profile} keyboard focus`, async () => {
        const problems = [];
        for (const view of [ 'home', 'movies', 'movie', 'display' ]) {
            if (engine === 'webkit') {
                // WebKit forgets where the focus was when Jellyfin changes the page, with and without a theme.
                await page.close();
                page = await context.newPage();
            }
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

/** A card grows under the pointer. No ancestor may cut it off, and its neighbours stay below it. */
async function hover(browser, server, all, ui) {
    const context = await openContext(browser, server, 'desktop', { ui, engine });
    const page = await context.newPage();
    for (const view of [ 'home', 'movies', 'movie' ]) {
        await check(`${server.version} ${ui} desktop hover on ${view}`, async () => {
            await visit(page, all[view]);
            const cards = page.locator('.page:not(.hide) .card-hoverable:visible');
            const problems = [];
            let grown = 0;
            for (const index of [ 0, 1, Math.min(6, await cards.count() - 1) ]) {
                const card = cards.nth(index);
                await card.scrollIntoViewIfNeeded();
                await card.hover();
                await page.waitForTimeout(600);
                const { scale, cut } = await card.evaluate(element => {
                    const art = element.querySelector('.cardScalable');
                    const inner = art.getBoundingClientRect();
                    const clipping = [];
                    for (let node = art.parentElement; node && node !== document.body; node = node.parentElement) {
                        const style = getComputedStyle(node);
                        if (style.overflowX === 'visible' && style.overflowY === 'visible' && !/paint|content|strict/.test(style.contain)) continue;
                        const outer = node.getBoundingClientRect();
                        // A row may cut off its last card at the edge of the window, never a card at its top, bottom or start.
                        const over = Math.max(outer.top - inner.top, inner.bottom - outer.bottom, node === element ? inner.right - outer.right : 0, inner.left < 0 ? 0 : outer.left - inner.left);
                        if (over > 0.5) clipping.push(`.${node.className.split(' ')[0]} cuts ${over.toFixed(1)}px off a card`);
                    }
                    return { scale: inner.width / art.offsetWidth, cut: clipping };
                });
                if (scale > 1.02) grown++;
                problems.push(...cut);
                await page.mouse.move(1, 1);
            }
            if (!grown) problems.push('no card reacted to the pointer');
            return [ ...new Set(problems) ];
        }, page);
    }
    await context.close();
}

/** Plugins put plain buttons into the header, which have to match the ones Jellyfin draws there. */
async function pluginButton(browser, server, all, ui, profile) {
    const context = await openContext(browser, server, profile, { ui, engine });
    const page = await context.newPage();
    await check(`${server.version} ${ui} ${profile} plugin button in the header`, async () => {
        await visit(page, all.home);
        const found = await page.evaluate(modern => {
            const host = document.querySelector(modern ? 'header.MuiAppBar-root .MuiToolbar-root' : '.skinHeader .headerRight');
            // Jellyfin Enhanced forces a size of its own on the buttons of every plugin.
            const style = document.createElement('style');
            style.textContent = '.MuiToolbar-root .headerButton.paper-icon-button-light { height: 48px !important; margin: 0 !important; padding: 0 !important; width: 48px !important; }';
            document.head.append(style);
            const button = document.createElement('button');
            button.className = 'headerButton headerButtonRight paper-icon-button-light';
            button.innerHTML = '<span class="material-icons star" aria-hidden="true"></span>';
            host.insertBefore(button, host.lastElementChild);
            // While a part glides in, the page must not show through the island.
            const holes = [];
            for (const animation of modern ? button.getAnimations() : []) {
                animation.pause();
                for (const time of [ 0, 60, 200, 400 ]) {
                    animation.currentTime = time;
                    const now = getComputedStyle(button);
                    if (now.opacity !== '1' || now.backgroundColor !== 'rgb(0, 0, 0)') holes.push(time);
                }
            }
            // What counts is where the button ends up.
            for (const animation of button.getAnimations()) animation.finish();
            const box = element => {
                const { width, height, top } = element.getBoundingClientRect();
                return { width, height, middle: top + (height / 2) };
            };
            return { holes, own: box(button), other: box(host.querySelector(modern ? '.MuiIconButton-root' : '.headerSearchButton, .headerCastButton')), outside: [ ...host.children ].map(element => element.getBoundingClientRect()).filter(rect => rect.width && (rect.left < 0 || rect.right > window.innerWidth)).length };
        }, ui === 'modern');
        const problems = [];
        if (Math.abs(found.own.width - found.other.width) > 6) problems.push(`width ${found.own.width} beside ${found.other.width}`);
        if (Math.abs(found.own.height - found.other.height) > 3) problems.push(`height ${found.own.height} beside ${found.other.height}`);
        if (Math.abs(found.own.middle - found.other.middle) > 1.5) problems.push('not on one line with the other buttons');
        if (found.holes.length) problems.push(`the page shows through a new part after ${found.holes.join(', ')} ms`);
        if (found.outside) problems.push(`${found.outside} buttons outside the window`);
        return problems;
    }, page);
    await context.close();
}

/** Everything in the header is one black shape in the middle, on every page and while it is scrolled. */
async function island(browser, server, all, ui, profile, signedIn = true) {
    const context = await openContext(browser, server, profile, { ui, engine, signedIn });
    const page = await context.newPage();
    await check(`${server.version} ${ui} ${profile} one island in the middle${signedIn ? '' : ', signed out'}`, async () => {
        const problems = [];
        const places = signedIn ? [ [ 'home', 0 ], [ 'home', 400 ], [ 'movies', 0 ], [ 'movies', 400 ], [ 'movie', 0 ], [ 'settings', 0 ] ] : [ [ 'login', 0 ], [ 'forgotpassword', 0 ] ];
        for (const [ view, y ] of places) {
            await visit(page, all[view] || `/${view}`);
            await page.evaluate(top => window.scrollTo(0, top), y);
            await page.waitForTimeout(700);
            const found = await page.evaluate(({ modern, signedIn }) => {
                const bar = document.querySelector(modern ? 'header.MuiAppBar-root .MuiToolbar-root' : '.skinHeader .headerTop');
                // Jellyfin Enhanced brings a part along whose name comes from the classic interface.
                if (modern && signedIn && !bar.querySelector('.headerRight')) {
                    const part = document.createElement('div');
                    part.className = 'headerRight je-header-actions-host';
                    part.innerHTML = '<button class="headerButton headerButtonRight paper-icon-button-light"></button>';
                    bar.insertBefore(part, bar.lastElementChild);
                    for (const animation of part.getAnimations()) animation.finish();
                }
                const whole = !modern && signedIn && window.innerWidth >= 1600;
                const parts = (whole ? [ bar ] : [ ...bar.children ]).filter(element => element.getBoundingClientRect().width);
                const boxes = parts.map(element => element.getBoundingClientRect());
                // A browser shrinks corners that do not fit, so a narrow part would look cut off.
                const corner = (element, side) => {
                    const style = getComputedStyle(element);
                    const { width } = element.getBoundingClientRect();
                    const [ left, right ] = [ parseFloat(style.borderTopLeftRadius), parseFloat(style.borderTopRightRadius) ];
                    return Math.round((side === 'left' ? left : right) * Math.min(1, width / (left + right || 1)));
                };
                return {
                    corners: [ corner(parts[0], 'left'), corner(parts[parts.length - 1], 'right') ],
                    colours: [ ...new Set(parts.map(element => getComputedStyle(element).backgroundColor)) ].join(' '),
                    gap: Math.max(0, ...boxes.slice(1).map((box, index) => Math.abs(box.left - boxes[index].right))),
                    lines: [ ...new Set(parts.map(element => getComputedStyle(element).borderTopWidth)) ].join(' '),
                    heights: [ ...new Set(boxes.map(box => Math.round(box.height))) ].length,
                    above: boxes[0].top, below: window.innerHeight - boxes[0].bottom,
                    left: boxes[0].left, right: document.documentElement.clientWidth - boxes[boxes.length - 1].right
                };
            }, { modern: ui === 'modern', signedIn });
            const where = `${view} at ${y}`;
            if (Math.min(...found.corners) < 25) problems.push(`${where}: an end is not round (${found.corners})`);
            if (found.colours !== 'rgb(0, 0, 0)') problems.push(`${where}: colours ${found.colours}`);
            if (found.lines !== '1px') problems.push(`${where}: outline ${found.lines}`);
            if (found.gap > 0.6 || found.heights > 1) problems.push(`${where}: the parts do not form one shape (gap ${found.gap}, ${found.heights} heights)`);
            if (Math.abs(found.left - found.right) > 2) problems.push(`${where}: ${found.left} left, ${found.right} right of it`);
            if (found.left < 0) problems.push(`${where}: wider than the window`);
            // The page of a phone may be scrolled, which makes the island a tenth smaller.
            const distance = PHONES.test(profile) ? found.below : found.above;
            // On televisions the classic header leaves with the page, on tablets it hides while scrolling down.
            if (!(y && ui === 'classic' && /^(tv|tablet)/.test(profile)) && (distance < 5 || distance > 20)) problems.push(`${where}: ${distance} from the ${PHONES.test(profile) ? 'bottom' : 'top'} edge`);
        }
        return problems;
    }, page);
    await context.close();
}

/** On a phone the island is in reach of the thumb, so it shares the bottom edge with music, menus and the end of the page. */
async function thumb(browser, server, all, ui, profile) {
    const context = await openContext(browser, server, profile, { ui, engine });
    const bar = ui === 'modern' ? 'header.MuiAppBar-root .MuiToolbar-root' : '.skinHeader .headerTop';
    const state = page => page.evaluate(selector => {
        const island = document.querySelector(selector);
        const buttons = [ ...island.querySelectorAll('button, a') ].map(button => button.getBoundingClientRect()).filter(box => box.width);
        const boxes = [ ...island.children ].map(part => part.getBoundingClientRect()).filter(box => box.width);
        return {
            covered: buttons.filter(box => !island.contains(document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2))).length,
            opacity: Number(getComputedStyle(island).opacity),
            left: boxes[0].left, right: boxes[boxes.length - 1].right, top: boxes[0].top, bottom: boxes[0].bottom
        };
    }, bar);
    let page = await context.newPage();
    await check(`${server.version} ${ui} ${profile} the island within reach of the thumb`, async () => {
        const problems = [];
        for (const view of [ 'home', 'movies', 'livetv', 'movie', 'settings' ]) {
            await visit(page, all[view]);
            await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
            await page.waitForTimeout(700);
            const { top, covered } = await state(page);
            const last = await page.evaluate(() => Math.max(...[ ...document.querySelectorAll('.page:not(.hide) .card, .page:not(.hide) .listItem') ].map(card => card.getBoundingClientRect().bottom)));
            if (last > top) problems.push(`${view}: the end of the page stays behind the island (${Math.round(last)} below ${Math.round(top)})`);
            // This is how plugins find out whether they can put a button into it.
            if (!await page.evaluate(selector => document.querySelector(selector).offsetParent, ui === 'modern' ? bar : '.skinHeader .headerRight')) problems.push(`${view}: plugins take the island for hidden`);
            const [ row, start ] = await page.evaluate(() => {
                window.scrollTo(0, 0);
                const row = document.querySelector('header.MuiAppBar-root .MuiToolbar-root + .MuiToolbar-root');
                return [ row ? row.getBoundingClientRect().bottom : 0, document.querySelector('.page:not(.hide)').getBoundingClientRect().top ];
            });
            if (row && (start < row || start > row + 24)) problems.push(`${view}: the page starts at ${start}, the row above it ends at ${row}`);
            if (covered) problems.push(`${view}: ${covered} buttons of the island are covered`);
        }
        await ACTIONS.actionSheet(page, all);
        if ((await state(page)).opacity !== 0) problems.push('it stays in front of a menu');
        await page.mouse.click(5, 5);
        await page.waitForSelector('.actionSheet', { state: 'detached' });
        await page.waitForTimeout(700);
        const after = await state(page);
        if (after.opacity !== 1 || after.covered) problems.push('it does not come back after a menu');
        return problems;
    }, page);
    await page.close();
    // The WebKit for Linux cannot play the music of the test library.
    if (engine !== 'webkit') {
        page = await context.newPage();
        await check(`${server.version} ${ui} ${profile} music and the island are one shape`, async () => {
            const problems = [];
            await ACTIONS.nowPlaying(page, all);
            const found = await state(page);
            const music = await page.evaluate(() => {
                const { left, right, top, bottom } = document.querySelector('.nowPlayingBar').getBoundingClientRect();
                const play = document.querySelector('.nowPlayingBar .playPauseButton').getBoundingClientRect();
                return { left, right, top, bottom, play: play.bottom };
            });
            if (found.covered) problems.push(`${found.covered} buttons of the island are covered`);
            if (music.left > found.left || music.right < found.right || music.bottom < found.bottom || music.top > found.top) problems.push('the island sticks out of the music');
            if (music.play > found.top) problems.push('the island covers the controls');
            return problems;
        }, page);
        await page.close();
    }
    await context.close();
}

/** Messages come out of the island and stay inside the window, and it answers to a dialog. */
async function answers(browser, server, all, ui, profile) {
    const context = await openContext(browser, server, profile, { ui, engine });
    const page = await context.newPage();
    await check(`${server.version} ${ui} ${profile} messages and the loading sign belong to the island`, async () => {
        const problems = [];
        await visit(page, all.home);
        await page.evaluate(() => {
            const container = document.createElement('div');
            container.className = 'toastContainer';
            container.innerHTML = `<div class="toast">${'A message that is a little longer. '.repeat(2)}</div>`;
            document.body.append(container);
            document.querySelector('.docspinner').classList.add('mdlSpinnerActive');
        });
        await page.waitForTimeout(100);
        await page.evaluate(() => document.querySelector('.toast').classList.add('toastVisible'));
        await page.waitForTimeout(900);
        const { toast, sign, width, height } = await page.evaluate(() => ({
            toast: document.querySelector('.toast').getBoundingClientRect().toJSON(),
            sign: document.querySelector('.docspinner').getBoundingClientRect().toJSON(),
            width: document.documentElement.clientWidth, height: window.innerHeight
        }));
        for (const [ name, box ] of Object.entries({ toast, sign })) {
            const distance = PHONES.test(profile) ? height - box.bottom : box.top;
            if (Math.abs(box.left + box.right - width) > 4) problems.push(`the ${name} is not in the middle`);
            if (distance < 62 || distance > 100 || box.left < 0) problems.push(`the ${name} is ${Math.round(distance)} from the edge`);
        }
        await page.evaluate(() => {
            document.querySelector('.toastContainer').remove();
            document.querySelector('.docspinner').classList.remove('mdlSpinnerActive');
        });
        await page.waitForTimeout(600);
        // A pressed symbol answers for itself; the island gives way only beside the symbols.
        if (!profile.startsWith('tv') && ui === 'modern') {
            const bar = 'header.MuiAppBar-root .MuiToolbar-root';
            const points = await page.evaluate(selector => {
                const island = document.querySelector(selector);
                const box = island.lastElementChild.getBoundingClientRect();
                const y = box.top + box.height / 2;
                const found = {};
                for (let x = box.right - 1; x > 0; x--) {
                    const element = document.elementFromPoint(x, y);
                    if (element && island.contains(element)) found[element.closest('a, button') ? 'symbol' : 'beside'] ??= [ x - (element.closest('a, button') ? 10 : 0), y ];
                }
                return found;
            }, bar);
            for (const [ name, point ] of Object.entries(points)) {
                await page.mouse.move(...point);
                await page.waitForTimeout(500);
                await page.mouse.down();
                await page.waitForTimeout(250);
                const still = await page.evaluate(selector => getComputedStyle(document.querySelector(selector)).transform === 'none', bar);
                if (still !== (name === 'symbol')) problems.push(`the island ${still ? 'holds still' : 'gives way'} when pressed at a ${name}`);
                await page.mouse.up();
                await page.waitForTimeout(400);
                await page.mouse.click(5, 400);
                await page.waitForTimeout(400);
            }
        }
        return problems;
    }, page);
    await context.close();
}

/** Buttons, parts and menus that do not exist yet must fit in, and a menu has to be one shape with the island. */
async function future(browser, server, all, profile) {
    const context = await openContext(browser, server, profile, { ui: 'modern', engine });
    const page = await context.newPage();
    await check(`${server.version} modern ${profile} unknown buttons and menus become part of the island`, async () => {
        const problems = [];
        await visit(page, all.home);
        await page.evaluate(() => {
            const bar = document.querySelector('header.MuiAppBar-root .MuiToolbar-root');
            const part = document.createElement('section');
            part.innerHTML = '<style>.new-one:hover { background: rgba(255, 255, 255, 0.1); }</style><button class="new-one paper-icon-button-light">x</button>';
            bar.insertBefore(part, bar.lastElementChild);
        });
        const button = page.locator('.new-one');
        if (profile === 'desktop') await button.hover();
        await page.waitForTimeout(500);
        const found = await button.evaluate(element => ({
            background: getComputedStyle(element).backgroundColor, height: element.parentElement.offsetHeight,
            part: getComputedStyle(element.parentElement).backgroundColor
        }));
        if (found.background !== 'rgba(0, 0, 0, 0)') problems.push(`a second shape behind the button: ${found.background}`);
        if (found.part !== 'rgb(0, 0, 0)' || found.height !== 52) problems.push(`a new part is ${found.part} and ${found.height} high`);
        for (const id of [ 'app-user-menu', 'app-new-menu' ]) {
            await page.evaluate(name => {
                document.querySelector('#app-user-menu').id = name;
            }, id);
            await page.locator('button[aria-label="User Menu"]').click();
            await page.waitForTimeout(900);
            const { menu, island, items } = await page.evaluate(name => ({
                menu: document.querySelector(`#${name} .MuiMenu-paper`).getBoundingClientRect().toJSON(),
                items: [ ...document.querySelectorAll(`#${name} .MuiMenuItem-root`) ].map(item => item.getBoundingClientRect()).filter(box => !document.elementFromPoint(box.left + 30, box.top + box.height / 2)?.closest(`#${name}`)).length,
                island: document.querySelector('header.MuiAppBar-root .MuiToolbar-root').lastElementChild.getBoundingClientRect().toJSON()
            }), id);
            if (menu.top > island.bottom || menu.bottom < island.top) problems.push(`${id} does not touch the island`);
            if (items) problems.push(`${items} entries of ${id} are covered`);
            // With a mouse, it opens below its button at the end of the island.
            if (profile === 'desktop' && id === 'app-user-menu' && await page.evaluate(ANCHORS) && Math.abs(menu.right - island.right) > 1) problems.push(`${id} ends at ${menu.right}, the island at ${island.right}`);
            // Once beside the menu and once on the island
            if (id === 'app-user-menu') await page.mouse.click(40, profile === 'landscape' ? 30 : 400);
            else await page.mouse.click(island.left + island.width / 2, island.top + island.height / 2);
            await page.waitForTimeout(500);
            if (await page.locator('.MuiMenu-paper:visible').count()) problems.push(`${id} stays open`);
        }
        return problems;
    }, page);
    await context.close();
}

/** The title and the controls of a film are islands, and a menu grows out of the controls. */
async function watching(browser, server, all, ui, profile) {
    const context = await openContext(browser, server, profile, { ui, engine });
    const page = await context.newPage();
    await check(`${server.version} ${ui} ${profile} the player and its menus are islands`, async () => {
        const problems = [];
        await ACTIONS.playerMenu(page, all);
        await page.waitForTimeout(500);
        const found = await page.evaluate(() => {
            const box = selector => document.querySelector(selector).getBoundingClientRect().toJSON();
            const colour = selector => getComputedStyle(document.querySelector(selector)).backgroundColor;
            const bar = document.querySelector('.osdHeader .videoOsd-appBar');
            return {
                menu: box('.actionSheet'), controls: box('.osdControls'), width: window.innerWidth,
                colours: [ colour('.actionSheet'), colour('.osdControls'), ...(bar ? [ ...bar.children ].map(part => getComputedStyle(part).backgroundColor) : []) ],
                covered: [ ...document.querySelectorAll('.actionSheetMenuItem') ].filter(item => {
                    item.scrollIntoView({ block: 'nearest' });
                    const { left, top, height } = item.getBoundingClientRect();
                    return !item.contains(document.elementFromPoint(left + 30, top + height / 2));
                }).length
            };
        });
        const { menu, controls } = found;
        if (found.colours.some(colour => colour !== 'rgb(0, 0, 0)')) problems.push(`colours: ${found.colours.join(' ')}`);
        if (menu.left < 0 || menu.right > found.width || menu.top < 0) problems.push('the menu leaves the window');
        if (found.covered) problems.push(`${found.covered} entries are covered`);
        if (await page.evaluate(ANCHORS) && Math.abs(menu.bottom - controls.top) > 2) problems.push(`the menu ends at ${menu.bottom}, the controls start at ${controls.top}`);
        await page.mouse.click(5, 200);
        await page.waitForSelector('.actionSheet', { state: 'detached', timeout: 3000 }).catch(() => problems.push('the menu stays open'));
        return problems;
    }, page);
    await context.close();
}

/** The backdrop is blurred behind rows and posters only, and the slideshow of Media Bar Enhanced fits in. */
async function backdrops(browser, server, all, ui, profile) {
    const context = await openContext(browser, server, profile, { ui, engine, backdrops: true });
    const page = await context.newPage();
    await check(`${server.version} ${ui} ${profile} backdrop and slideshow`, async () => {
        const problems = [];
        const blurred = () => page.evaluate(() => /blur/.test(getComputedStyle(document.querySelector('.backdropContainer')).filter));
        await visit(page, all.home);
        if (await blurred() === profile.startsWith('tv')) problems.push('wrong backdrop on the home page');
        const slide = await page.evaluate(() => {
            const slides = document.createElement('div');
            slides.id = 'slides-container';
            slides.className = 'transition-effect-fade';
            slides.innerHTML = '<div class="slide active"><div class="backdrop-container"><div class="backdrop-overlay"></div></div><div class="gradient-overlay"></div><div class="button-container"><button class="detailButton detail-button"></button><button class="detailButton trailer-button">Trailer</button><button class="favorite-button"></button></div></div><div class="slide"></div>';
            document.body.append(slides);
            const style = selector => getComputedStyle(slides.querySelector(selector));
            return {
                buttons: [ ...slides.querySelectorAll('button') ].map(button => getComputedStyle(button).backgroundColor),
                layers: [ '.backdrop-overlay', '.gradient-overlay' ].filter(selector => style(selector).display !== 'none').length,
                old: style('.slide:not(.active)').visibility
            };
        });
        if (slide.buttons.some(colour => colour !== 'rgb(16, 16, 16)')) problems.push(`slideshow buttons: ${slide.buttons.join(' ')}`);
        if (slide.layers || slide.old !== 'hidden') problems.push('the slideshow keeps layers that nobody sees');
        await visit(page, all.movie);
        if (await blurred()) problems.push('blurred picture on the page of a film');
        return problems;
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
                if (profile === 'desktop') jobs.push(() => hover(browser, server, all, ui));
                if (/^(desktop|small|tablet)$/.test(profile)) jobs.push(() => pluginButton(browser, server, all, ui, profile));
                jobs.push(() => island(browser, server, all, ui, profile));
                jobs.push(() => island(browser, server, all, ui, profile, false));
                if (ui === 'modern' && /^(desktop|tablet|phone|landscape)$/.test(profile)) jobs.push(() => future(browser, server, all, profile));
                // The WebKit for Linux cannot play the films of the test library.
                if (engine !== 'webkit' && /^(desktop|tablet|phone|landscape)$/.test(profile)) jobs.push(() => watching(browser, server, all, ui, profile));
                if (PHONES.test(profile)) jobs.push(() => thumb(browser, server, all, ui, profile));
                if (/^(desktop|phone|tv)$/.test(profile)) jobs.push(() => answers(browser, server, all, ui, profile));
                if (/^(desktop|phone|tv)$/.test(profile)) jobs.push(() => backdrops(browser, server, all, ui, profile));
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
