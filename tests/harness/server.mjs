// Starts disposable Jellyfin servers for the tests and fills them with the generated library.
//
//   node tests/harness/server.mjs up 12 --work /tmp/hadal     prints the address as JSON and leaves the server running
//   node tests/harness/server.mjs down 12 --work /tmp/hadal   removes the container again
//
// The containers sit in an internal Docker network without internet access, publish no ports,
// and are limited to one CPU and 1.2 GB of memory. Only resources named "hadal-test-*" are touched.
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

import { ALBUMS, MOVIES, PEOPLE, SHOWS } from './library.mjs';
import { generate } from './media.mjs';

export const IMAGES = {
    12: process.env.HADAL_IMAGE_12 || 'jellyfin/jellyfin:12.4',
    10.11: process.env.HADAL_IMAGE_1011 || 'jellyfin/jellyfin:10.11.11'
};
export const NETWORK = 'hadal-test-net';
const USER = 'demo';
const PASSWORD = 'demo-password';

const docker = (...args) => execFileSync('docker', args, { encoding: 'utf8', stdio: [ 'ignore', 'pipe', 'pipe' ] }).trim();
const quiet = (...args) => {
    try {
        return docker(...args);
    } catch {
        return null;
    }
};
const sleep = ms => new Promise(done => setTimeout(done, ms));

async function until(what, check, seconds = 150) {
    const end = Date.now() + seconds * 1000;
    let last;
    while (Date.now() < end) {
        try {
            const value = await check();
            if (value) return value;
        } catch (error) {
            last = error;
        }
        await sleep(1000);
    }
    throw new Error(`Timed out waiting for ${what}${last ? `: ${last.message}` : ''}`);
}

export class Server {
    constructor(version, url, token, userId) {
        Object.assign(this, { version, url, token, userId, user: USER, password: PASSWORD });
    }

    async api(path, method = 'GET', body, contentType = 'application/json') {
        const authorization = `MediaBrowser Client="hadal-tests", Device="tests", DeviceId="hadal-tests", Version="1.0"${this.token ? `, Token="${this.token}"` : ''}`;
        const response = await fetch(this.url + path, {
            method,
            headers: { Authorization: authorization, ...(body !== undefined && { 'Content-Type': contentType }) },
            body: body === undefined ? undefined : (contentType === 'application/json' ? JSON.stringify(body) : body)
        });
        const text = await response.text();
        if (!response.ok) throw new Error(`${method} ${path} -> ${response.status} ${text.slice(0, 200)}`);
        try {
            return JSON.parse(text);
        } catch {
            return text;
        }
    }

    items(query) {
        return this.api(`/Items?userId=${this.userId}&recursive=true&${query}`).then(result => result.Items);
    }

    /** Sets the custom CSS exactly the way an administrator does under Dashboard > Branding. */
    async setCss(css) {
        const branding = await this.api('/System/Configuration/branding').catch(() => ({}));
        await this.api('/System/Configuration/branding', 'POST', { ...branding, CustomCss: css });
    }
}

async function configure(server, mediaFolder) {
    await until('the setup wizard', () => server.api('/Startup/Configuration'));
    await server.api('/Startup/Configuration', 'POST', { ServerName: 'Hadal Demo', UICulture: 'en-US', MetadataCountryCode: 'US', PreferredMetadataLanguage: 'en' });
    await until('the first user', () => server.api('/Startup/User'));
    await server.api('/Startup/User', 'POST', { Name: USER, Password: PASSWORD });
    await server.api('/Startup/Complete', 'POST');
    const login = await until('the login', () => server.api('/Users/AuthenticateByName', 'POST', { Username: USER, Pw: PASSWORD }));
    server.token = login.AccessToken;
    server.userId = login.User.Id;
    // Jellyfin 10.11 fails when several sessions of a new user ask for these at once, and its client then loads no custom CSS.
    await server.api(`/DisplayPreferences/usersettings?userId=${server.userId}&client=emby`);

    const options = { EnableInternetProviders: false, EnableRealtimeMonitor: false, EnableChapterImageExtraction: false, ExtractChapterImagesDuringLibraryScan: false, EnableTrickplayImageExtraction: false, TypeOptions: [], PathInfos: [] };
    for (const [ name, type, folder ] of [ [ 'Movies', 'movies', 'movies' ], [ 'Shows', 'tvshows', 'shows' ], [ 'Music', 'music', 'music' ] ]) {
        await server.api(`/Library/VirtualFolders?name=${name}&collectionType=${type}&refreshLibrary=false`, 'POST',
            { LibraryOptions: { ...options, AutomaticallyAddToCollection: type === 'movies', PathInfos: [ { Path: `/media/${folder}` } ] } });
    }
    await server.api('/Library/Refresh', 'POST');

    const expected = MOVIES.length + SHOWS.reduce((sum, show) => sum + show.seasons * show.episodes, 0) + ALBUMS.reduce((sum, album) => sum + album.tracks.length, 0);
    await until('the library scan', async () => {
        const [ counts, tasks ] = await Promise.all([ server.api('/Items/Counts'), server.api('/ScheduledTasks') ]);
        const idle = tasks.every(task => task.Key !== 'RefreshLibrary' || task.State === 'Idle');
        return idle && counts.MovieCount + counts.EpisodeCount + counts.SongCount >= expected;
    }, 240);

    await Promise.all(PEOPLE.map(async ([ name ]) => {
        const person = await server.api(`/Persons/${encodeURIComponent(name)}`);
        await server.api(`/Items/${person.Id}/Images/Primary`, 'POST', readFileSync(join(mediaFolder, 'people', `${name}.jpg`)).toString('base64'), 'image/jpeg');
    }));

    // Some history, so that every kind of indicator shows up.
    const movies = await server.items('includeItemTypes=Movie&sortBy=SortName');
    const episodes = await server.items('includeItemTypes=Episode&sortBy=SeriesSortName,ParentIndexNumber,IndexNumber');
    const position = (item, seconds) => server.api(`/UserItems/${item.Id}/UserData?userId=${server.userId}`, 'POST', { PlaybackPositionTicks: seconds * 1e7, LastPlayedDate: new Date().toISOString() });
    await Promise.all([
        position(movies[3], 24), position(movies[6], 41), position(movies[9], 12), position(episodes[7], 33),
        server.api(`/UserPlayedItems/${movies[0].Id}?userId=${server.userId}`, 'POST'), server.api(`/UserPlayedItems/${movies[4].Id}?userId=${server.userId}`, 'POST'),
        server.api(`/UserPlayedItems/${episodes[0].Id}?userId=${server.userId}`, 'POST'), server.api(`/UserPlayedItems/${episodes[10].Id}?userId=${server.userId}`, 'POST'),
        server.api(`/UserFavoriteItems/${movies[1].Id}?userId=${server.userId}`, 'POST'), server.api(`/UserFavoriteItems/${movies[7].Id}?userId=${server.userId}`, 'POST'),
        server.api(`/UserFavoriteItems/${episodes[2].Id}?userId=${server.userId}`, 'POST')
    ]);
    const songs = await server.items('includeItemTypes=Audio&sortBy=Album,IndexNumber');
    await server.api('/Playlists', 'POST', { Name: 'Night Dive', Ids: songs.slice(2, 10).map(song => song.Id), UserId: server.userId, MediaType: 'Audio' });
    await server.api(`/Collections?name=${encodeURIComponent('Staff Picks')}&ids=${movies.slice(2, 7).map(movie => movie.Id).join(',')}`, 'POST');

    // Live TV is optional for the theme, so a failure here must not stop the run.
    try {
        await server.api('/LiveTv/TunerHosts', 'POST', { Type: 'm3u', Url: '/media/livetv/channels.m3u', TunerCount: 1 });
        await server.api('/LiveTv/ListingProviders?validateListings=false', 'POST', { Type: 'xmltv', Path: '/media/livetv/guide.xml', EnableAllTuners: true });
        const task = (await server.api('/ScheduledTasks')).find(({ Key }) => Key === 'RefreshGuide');
        if (task) {
            await server.api(`/ScheduledTasks/Running/${task.Id}`, 'POST');
            await until('the guide', async () => (await server.api('/LiveTv/Programs?limit=1')).TotalRecordCount > 0, 40);
        }
    } catch (error) {
        console.error(`Live TV is not available in this run: ${error.message}`);
    }
}

export async function up(version, work) {
    const image = IMAGES[version];
    if (!image) throw new Error(`Unknown Jellyfin version ${version}`);
    const name = `hadal-test-${version}`;
    const media = await generate(join(work, 'media'));
    const data = join(work, name);
    if (quiet('network', 'inspect', NETWORK) === null) quiet('network', 'create', '--internal', '--label', 'hadal-test', NETWORK);
    quiet('rm', '-f', name);
    rmSync(data, { recursive: true, force: true });
    mkdirSync(data, { recursive: true });
    docker('run', '-d', '--name', name, '--label', 'hadal-test', '--network', NETWORK, '--cpus', '1', '--cpu-shares', '256', '--memory', '1200m', '--memory-swap', '1200m',
        '--user', `${process.getuid()}:${process.getgid()}`, '-v', `${media}:/media:ro`, '-v', `${data}:/config`, '--tmpfs', '/cache:mode=1777', '-e', 'DOTNET_gcServer=0', image);
    const address = docker('inspect', name, '--format', '{{range .NetworkSettings.Networks}}{{.IPAddress}}{{end}}');
    const server = new Server(version, `http://${address}:8096`);
    await configure(server, media);
    writeFileSync(join(work, `${name}.json`), JSON.stringify(server));
    return server;
}

export function attach(version, work) {
    const { url, token, userId } = JSON.parse(readFileSync(join(work, `hadal-test-${version}.json`), 'utf8'));
    return new Server(version, url, token, userId);
}

export function down(version, work) {
    quiet('rm', '-f', `hadal-test-${version}`);
    quiet('network', 'rm', NETWORK); // Refuses on its own while another test server still uses it.
    rmSync(join(work, `hadal-test-${version}`), { recursive: true, force: true });
    rmSync(join(work, `hadal-test-${version}.json`), { force: true });
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
    const [ command, version ] = process.argv.slice(2);
    const flag = process.argv.indexOf('--work');
    const work = resolve(flag > 0 ? process.argv[flag + 1] : join(tmpdir(), 'hadal-tests'));
    mkdirSync(work, { recursive: true });
    if (command === 'up') console.log(JSON.stringify(await up(version, work)));
    else if (command === 'down') down(version, work);
    else throw new Error('Usage: server.mjs up|down 12|10.11 [--work folder]');
}
