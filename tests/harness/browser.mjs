// Opens the Jellyfin web client in a given form factor with a given stylesheet.

// Jellyfin picks its mobile layout from the user agent, also inside the modern interface.
const PHONE = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36';
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';
const TABLET = 'Mozilla/5.0 (Linux; Android 14; SM-X710) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36';

export const PROFILES = {
    desktop: { layout: 'desktop', viewport: { width: 1440, height: 900 } },
    wide: { layout: 'desktop', viewport: { width: 2560, height: 1080 } },
    tablet: { layout: 'mobile', userAgent: TABLET, viewport: { width: 820, height: 1180 }, hasTouch: true },
    narrow: { layout: 'desktop', viewport: { width: 480, height: 800 } },
    phone: { layout: 'mobile', userAgent: PHONE, viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true },
    small: { layout: 'mobile', userAgent: PHONE, viewport: { width: 320, height: 568 }, hasTouch: true, isMobile: true },
    landscape: { layout: 'mobile', userAgent: PHONE, viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true },
    tv: { layout: 'tv', viewport: { width: 1920, height: 1080 } },
    tv720: { layout: 'tv', viewport: { width: 1280, height: 720 } }
};

/** The new interface: "modern" in Jellyfin 12, "experimental" in 10.11. */
export const modernLayout = version => (String(version).startsWith('12') ? 'modern' : 'experimental');

/** The value of the classic layouts, which got a "-legacy" suffix for desktop and mobile in Jellyfin 12. */
export const classicLayout = (version, layout) => (String(version).startsWith('12') && layout !== 'tv' ? `${layout}-legacy` : layout);

/**
 * `css` replaces the server's custom CSS for this context only; leave it undefined to use what the server delivers.
 */
export async function openContext(browser, server, profileName, { ui = 'classic', css, theme, signedIn = true, backdrops = false, reducedMotion = 'no-preference', scale = 1, engine = 'chromium' } = {}) {
    const { layout, isMobile, ...options } = PROFILES[profileName];
    const context = await browser.newContext({
        ...options, ...(isMobile && engine !== 'firefox' && { isMobile }), ...(engine === 'webkit' && isMobile && { userAgent: IPHONE }), baseURL: server.url, reducedMotion, deviceScaleFactor: scale, locale: 'en-US', serviceWorkers: 'block'
    });
    const info = await server.api('/System/Info/Public');
    const state = {
        language: process.env.HADAL_LANGUAGE,
        layout: ui === 'modern' ? modernLayout(server.version) : classicLayout(server.version, layout),
        credentials: JSON.stringify({ Servers: [ { Id: info.Id, Name: info.ServerName, ManualAddress: server.url, LastConnectionMode: 2, manualAddressOnly: true, DateLastAccessed: Date.now(), ...(signedIn && { AccessToken: server.token, UserId: server.userId }) } ] }),
        userId: server.userId, theme, backdrops
    };
    await context.addInitScript(values => {
        localStorage.setItem('layout', values.layout);
        localStorage.setItem('jellyfin_credentials', values.credentials);
        localStorage.setItem('enableAutoLogin', 'true');
        localStorage.setItem(`${values.userId}-enableBackdrops`, String(values.backdrops));
        if (values.language) {
            localStorage.setItem(`${values.userId}-language`, values.language);
            localStorage.setItem('language', values.language);
        }
        if (values.theme) localStorage.setItem(`${values.userId}-appTheme`, values.theme);
    }, state);
    if (css !== undefined) {
        await context.route('**/Branding/Configuration*', async route => {
            const response = await route.fetch();
            await route.fulfill({ response, json: { ...await response.json(), CustomCss: css } });
        });
    }
    if (engine === 'webkit' && isMobile) {
        // Jellyfin sends HLS to an iPhone. Only WebKit on Apple systems plays that by itself, so the test gets the file instead.
        await context.route('**/PlaybackInfo*', async route => {
            const response = await route.fetch();
            const info = await response.json();
            for (const source of info.MediaSources || []) {
                source.SupportsDirectPlay = true;
                delete source.TranscodingUrl;
            }
            await route.fulfill({ response, json: info });
        });
    }
    return context;
}

/** Resolves the client route for every view that the tests look at. */
export async function routes(server) {
    const [ views, movies, shows, albums, artists, people, playlists, boxsets, episodes ] = await Promise.all([
        server.api(`/UserViews?userId=${server.userId}`).then(result => result.Items),
        server.items('includeItemTypes=Movie&sortBy=SortName'), server.items('includeItemTypes=Series&sortBy=SortName'),
        server.items('includeItemTypes=MusicAlbum&sortBy=SortName'), server.api('/Artists/AlbumArtists?limit=5').then(result => result.Items),
        server.api('/Persons?limit=20').then(result => result.Items), server.items('includeItemTypes=Playlist'), server.items('includeItemTypes=BoxSet'),
        server.items('includeItemTypes=Episode&sortBy=SeriesSortName,ParentIndexNumber,IndexNumber')
    ]);
    const view = type => views.find(item => item.CollectionType === type)?.Id;
    const movie = movies.find(item => item.Name === 'Nine Winters');
    const show = shows.find(item => item.Name === 'Harbour Lights');
    const season = (await server.api(`/Shows/${show.Id}/Seasons?userId=${server.userId}`)).Items[0];
    return {
        home: '/home', movies: `/movies?topParentId=${view('movies')}&collectionType=movies`, shows: `/tv?topParentId=${view('tvshows')}&collectionType=tvshows`,
        music: `/music?topParentId=${view('music')}&collectionType=music`, livetv: '/livetv?collectionType=livetv', guide: '/livetv?collectionType=livetv&tab=1',
        movie: `/details?id=${movie.Id}`, show: `/details?id=${show.Id}`, season: `/details?id=${season.Id}`, episode: `/details?id=${episodes[2].Id}`,
        album: `/details?id=${albums.find(item => item.Name === 'Slow Machines').Id}`, artist: `/details?id=${artists.find(item => item.Name === 'Coral Engine').Id}`,
        person: `/details?id=${people.find(item => item.Name === 'Mara Lindqvist').Id}`, playlist: `/details?id=${playlists[0].Id}`, collection: `/details?id=${boxsets[0].Id}`,
        search: '/search', results: '/search?query=the', settings: '/mypreferencesmenu', display: `/mypreferencesdisplay?userId=${server.userId}`, playback: `/mypreferencesplayback?userId=${server.userId}`, subtitles: `/mypreferencessubtitles?userId=${server.userId}`,
        profile: `/userprofile?userId=${server.userId}`, quickconnect: '/quickconnect', metadata: `/metadata?id=${movie.Id}`, queue: '/queue', login: '/login'
    };
}

const inFlight = new WeakMap();

function track(page) {
    if (inFlight.has(page)) return inFlight.get(page);
    const state = { open: new Set(), changed: Date.now() };
    const done = request => {
        state.open.delete(request);
        state.changed = Date.now();
    };
    page.on('request', request => {
        // JellyNotify keeps one request open all the time to hear about news.
        if (request.url().includes('/Me/Changes')) return;
        state.open.add(request);
        state.changed = Date.now();
    });
    page.on('requestfinished', done);
    page.on('requestfailed', done);
    inFlight.set(page, state);
    return state;
}

/** Waits until no request is open, the loading spinner is gone and the images have faded in. */
export async function settled(page, { quiet = 350, timeout = 15000 } = {}) {
    const state = track(page);
    const end = Date.now() + timeout;
    while (Date.now() < end) {
        const spinning = await page.evaluate(() => Boolean(document.querySelector('.mdlSpinnerActive, .MuiCircularProgress-root'))).catch(() => true);
        if (!spinning && state.open.size === 0 && Date.now() - state.changed > quiet) break;
        await page.waitForTimeout(60);
    }
    await page.evaluate(() => document.fonts.ready.then(() => {}));
}

/** Opens a client route and waits for it to settle. */
export async function visit(page, route, { settle = 450 } = {}) {
    track(page);
    if (page.url().includes('/web/')) {
        await page.evaluate(target => {
            window.location.hash = `#${target}`;
        }, route);
    } else {
        await page.goto(`/web/#${route}`, { waitUntil: 'domcontentloaded' });
    }
    await page.waitForTimeout(250);
    await page.waitForFunction(() => document.querySelector('.page:not(.hide), [data-role="page"]:not(.hide), .MuiContainer-root'), null, { timeout: 30000 });
    await settled(page);
    await page.waitForTimeout(settle);
    // Some views, such as the search, start loading again after a short pause.
    await settled(page);
}
