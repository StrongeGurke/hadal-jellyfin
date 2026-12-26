// Interactions that bring up parts of the interface which have no address of their own.
import { settled, visit } from './browser.mjs';

const visible = '.page:not(.hide), [data-role="page"]:not(.hide)';

export const ACTIONS = {
    async drawer(page, all) {
        await visit(page, all.home);
        const button = page.locator('.mainDrawerButton:visible, button[aria-label*="menu" i]:visible').first();
        await button.click();
        await page.waitForTimeout(500);
    },
    async userMenu(page, all) {
        await visit(page, all.home);
        await page.locator('.headerUserButton:visible, button[aria-label="User Menu"]:visible').first().click();
        await settled(page);
        await page.waitForTimeout(400);
    },
    async actionSheet(page, all) {
        await visit(page, all.movie);
        await page.locator('.page:not(.hide) .btnMoreCommands:visible').click();
        await page.waitForSelector('.actionSheet');
        await page.waitForTimeout(400);
    },
    async filter(page, all) {
        await visit(page, all.movies);
        await page.locator('.btnFilter:visible, button[title="Filter"]:visible, button[aria-label="Filter"]:visible').first().click();
        await settled(page);
        await page.waitForTimeout(500);
    },
    async dialog(page, all) {
        await visit(page, all.movie);
        await page.locator('.page:not(.hide) .btnMoreCommands:visible').click();
        // The menu still moves while it opens; a click that starts on one entry may end on the next.
        await page.waitForSelector('.actionSheet');
        await page.waitForTimeout(400);
        await page.locator('.actionSheet [data-id="playlist"], .actionSheet [data-id="addtoplaylist"]').first().click();
        await page.waitForSelector('.formDialog');
        await settled(page);
        await page.waitForTimeout(500);
    },
    async nowPlaying(page, all) {
        await visit(page, all.album);
        await page.locator('.page:not(.hide) .btnPlay:visible').click();
        await page.waitForSelector('.nowPlayingBar:not(.nowPlayingBar-hidden)', { timeout: 20000 });
        await page.waitForTimeout(1200);
    },
    async queue(page, all) {
        await visit(page, all.album);
        await page.locator('.page:not(.hide) .btnPlay:visible').click();
        await page.waitForFunction(() => document.querySelector('audio')?.currentTime > 0, null, { timeout: 20000 });
        if (!page.url().includes('/queue')) await visit(page, all.queue);
    },
    async lyrics(page, all) {
        await ACTIONS.nowPlaying(page, all);
        await visit(page, '/lyrics');
    },
    async player(page, all) {
        await visit(page, all.movie);
        await page.locator('.page:not(.hide) .btnPlay:visible').click();
        await page.waitForSelector('.videoPlayerContainer video', { timeout: 20000 });
        await page.waitForFunction(() => document.querySelector('.videoPlayerContainer video')?.currentTime > 0, null, { timeout: 20000 });
        await showControls(page);
    },
    async playerMenu(page, all) {
        await ACTIONS.player(page, all);
        await page.locator('.btnVideoOsdSettings:visible').first().click();
        await page.waitForSelector('.actionSheet');
        await page.waitForTimeout(400);
    },
    async hover(page, all) {
        await visit(page, all.movies);
        await page.locator(`${visible} >> .card:visible`).nth(2).hover();
        await page.waitForTimeout(400);
    },
    async bottom(page, all) {
        await visit(page, all.movie);
        await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
        await settled(page);
        await page.waitForTimeout(600);
    }
};

export async function showControls(page) {
    const { width, height } = page.viewportSize();
    await page.mouse.move(width / 2, height / 2);
    await page.mouse.move(width / 2 + 30, height / 2 + 30);
    await page.waitForFunction(() => {
        const bar = document.querySelector('.videoOsdBottom');
        return bar && !bar.classList.contains('hide') && !bar.classList.contains('videoOsdBottom-hidden');
    }, null, { timeout: 8000 }).catch(() => {});
    await page.waitForTimeout(500);
}
