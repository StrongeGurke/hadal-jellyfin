// Generates the test library: artwork through Chromium, audio and video through the ffmpeg
// that ships in the Jellyfin image. Usage: node tests/harness/media.mjs <target folder>
import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright';

import { artwork, logo } from './artwork.mjs';
import { ALBUMS, CHANNELS, MOVIES, OVERVIEW, PEOPLE, SHOWS } from './library.mjs';

export const FFMPEG_IMAGE = 'jellyfin/jellyfin:10.11.11';

const escape = text => text.replace(/&/g, '&amp;').replace(/</g, '&lt;');

function ffmpeg(folder, ...args) {
    execFileSync('docker', [
        'run', '--rm', '--network', 'none', '--cpus', '1.5', '--memory', '1g', '--user', `${process.getuid()}:${process.getgid()}`,
        '-v', `${folder}:/out`, '--entrypoint', '/usr/lib/jellyfin-ffmpeg/ffmpeg', FFMPEG_IMAGE, '-v', 'error', '-y', ...args
    ], { stdio: [ 'ignore', 'ignore', 'inherit' ] });
}

function xmltvDate(date) {
    return `${date.toISOString().replace(/[-:T]/g, '').slice(0, 14)} +0000`;
}

export async function generate(folder) {
    if (existsSync(join(folder, '.complete'))) return folder;
    for (const name of [ 'raw', 'movies', 'shows', 'music', 'livetv', 'people' ]) mkdirSync(join(folder, name), { recursive: true });

    const browser = await chromium.launch();
    const page = await browser.newPage();
    const draw = async (svg, file, transparent = false) => {
        const [ , width, height ] = svg.match(/width="(\d+)" height="(\d+)"/);
        await page.setViewportSize({ width: Number(width), height: Number(height) });
        await page.setContent(`<style>html,body{margin:0;background:transparent}svg{display:block}</style>${svg}`);
        await page.screenshot(transparent ? { path: file, omitBackground: true } : { path: file, type: 'jpeg', quality: 86 });
    };

    // One minute of calm, moving colour with chapters. VP9 and Opus play in every test browser without transcoding.
    writeFileSync(join(folder, 'raw', 'chapters.txt'), ';FFMETADATA1\n' + [ 'Surface', 'Twilight', 'Midnight', 'Trench' ].map((title, i) =>
        `[CHAPTER]\nTIMEBASE=1/1000\nSTART=${i * 15000}\nEND=${(i + 1) * 15000}\ntitle=${title}\n`).join(''));
    ffmpeg(folder, '-f', 'lavfi', '-i', 'gradients=size=854x480:rate=24:c0=0x0b1d3a:c1=0x1f5f8b:c2=0xf2a65a:nb_colors=3:speed=0.01:duration=60',
        '-f', 'lavfi', '-i', 'sine=frequency=174:duration=60', '-i', '/out/raw/chapters.txt', '-map_metadata', '2', '-map', '0:v', '-map', '1:a',
        '-af', 'volume=0.05', '-c:v', 'libvpx-vp9', '-deadline', 'realtime', '-cpu-used', '8', '-b:v', '300k', '-c:a', 'libopus', '-b:a', '48k', '/out/raw/video.webm');
    const video = join(folder, 'raw', 'video.webm');
    const subtitles = Array.from({ length: 15 }, (_, i) =>
        `${i + 1}\n00:00:${String(i * 4).padStart(2, '0')},000 --> 00:00:${String(i * 4 + 3).padStart(2, '0')},500\nLine ${i + 1}: the pressure is only a number.\n`).join('\n');

    const actors = PEOPLE.map(([ name, role ]) => `<actor><name>${name}</name><role>${role}</role><type>Actor</type></actor>`).join('')
        + '<director>Ingrid Solheim</director><credits>Tomas Reyes</credits>';
    for (const [ name ] of [ ...PEOPLE, [ 'Ingrid Solheim' ], [ 'Tomas Reyes' ] ]) {
        await draw(artwork(name, 400, 600, { kind: 'person' }), join(folder, 'people', `${name}.jpg`));
    }

    for (const movie of MOVIES) {
        const base = join(folder, 'movies', `${movie.title} (${movie.year})`);
        mkdirSync(base, { recursive: true });
        copyFileSync(video, join(base, `${movie.title} (${movie.year}).webm`));
        writeFileSync(join(base, `${movie.title} (${movie.year}).en.srt`), subtitles);
        await draw(artwork(movie.title, 600, 900, { title: movie.title, subtitle: movie.genres[0] }), join(base, 'poster.jpg'));
        await draw(artwork(movie.title, 1920, 1080), join(base, 'backdrop.jpg'));
        await draw(artwork(movie.title, 960, 540, { title: movie.title }), join(base, 'landscape.jpg'));
        await draw(logo(movie.title, 800, 220), join(base, 'logo.png'), true);
        writeFileSync(join(base, 'movie.nfo'), `<?xml version="1.0" encoding="utf-8"?><movie><title>${escape(movie.title)}</title><year>${movie.year}</year><premiered>${movie.year}-03-14</premiered>`
            + `<rating>${movie.rating}</rating><criticrating>${movie.critic}</criticrating><mpaa>${movie.mpaa}</mpaa><tagline>Some depths look back.</tagline><plot>${OVERVIEW}</plot>`
            + movie.genres.map(genre => `<genre>${genre}</genre>`).join('') + '<studio>Trench Pictures</studio><tag>deep sea</tag><tag>slow cinema</tag>'
            + (movie.collection ? `<set><name>${movie.collection}</name></set>` : '') + `${actors}</movie>`);
    }

    for (const show of SHOWS) {
        const base = join(folder, 'shows', `${show.title} (${show.year})`);
        mkdirSync(base, { recursive: true });
        await draw(artwork(show.title, 600, 900, { title: show.title, subtitle: show.genres[0] }), join(base, 'poster.jpg'));
        await draw(artwork(show.title, 1920, 1080), join(base, 'backdrop.jpg'));
        await draw(artwork(show.title, 960, 540, { title: show.title }), join(base, 'landscape.jpg'));
        await draw(logo(show.title, 800, 220), join(base, 'logo.png'), true);
        writeFileSync(join(base, 'tvshow.nfo'), `<?xml version="1.0" encoding="utf-8"?><tvshow><title>${show.title}</title><year>${show.year}</year><premiered>${show.year}-09-01</premiered>`
            + `<rating>${show.rating}</rating><mpaa>TV-14</mpaa><plot>${OVERVIEW}</plot>${show.genres.map(genre => `<genre>${genre}</genre>`).join('')}<studio>Trench Television</studio><status>Continuing</status>${actors}</tvshow>`);
        for (let season = 1; season <= show.seasons; season++) {
            const seasonFolder = join(base, `Season ${String(season).padStart(2, '0')}`);
            mkdirSync(seasonFolder, { recursive: true });
            await draw(artwork(`${show.title}${season}`, 600, 900, { title: `Season ${season}`, subtitle: show.title }), join(base, `season${String(season).padStart(2, '0')}-poster.jpg`));
            for (let episode = 1; episode <= show.episodes; episode++) {
                const name = `${show.title} S${String(season).padStart(2, '0')}E${String(episode).padStart(2, '0')}`;
                copyFileSync(video, join(seasonFolder, `${name}.webm`));
                await draw(artwork(name, 640, 360), join(seasonFolder, `${name}-thumb.jpg`));
                writeFileSync(join(seasonFolder, `${name}.nfo`), `<?xml version="1.0" encoding="utf-8"?><episodedetails><title>Chapter ${episode}: ${[ 'Departure', 'Cold Water', 'The Long Watch', 'Echoes', 'Below the Line', 'Landfall' ][episode - 1]}</title>`
                    + `<season>${season}</season><episode>${episode}</episode><aired>${show.year + season - 1}-09-${String(episode * 4).padStart(2, '0')}</aired><rating>8.${episode}</rating><plot>${OVERVIEW}</plot></episodedetails>`);
            }
        }
    }

    for (const { artist, album, year, tracks } of ALBUMS) {
        const base = join(folder, 'music', artist, album);
        mkdirSync(base, { recursive: true });
        await draw(artwork(album, 800, 800, { kind: 'album', title: album }), join(base, 'cover.jpg'));
        await draw(artwork(artist, 800, 800, { kind: 'person' }), join(folder, 'music', artist, 'folder.jpg'));
        await draw(artwork(artist, 1920, 1080), join(folder, 'music', artist, 'backdrop.jpg'));
        tracks.forEach((track, i) => {
            const name = `${String(i + 1).padStart(2, '0')} - ${track}`;
            ffmpeg(folder, '-f', 'lavfi', '-i', `sine=frequency=${196 + i * 24}:duration=${70 + i * 9}`, '-af', 'volume=0.05', '-c:a', 'libmp3lame', '-b:a', '48k',
                '-metadata', `title=${track}`, '-metadata', `artist=${artist}`, '-metadata', `album_artist=${artist}`, '-metadata', `album=${album}`,
                '-metadata', `track=${i + 1}/${tracks.length}`, '-metadata', `date=${year}`, '-metadata', 'genre=Ambient', `/out/music/${artist}/${album}/${name}.mp3`);
            writeFileSync(join(base, `${name}.lrc`), Array.from({ length: 14 }, (_, line) =>
                `[00:${String(line * 4).padStart(2, '0')}.00]${[ 'We let the anchor go', 'The light went thin and blue', 'I counted every metre', 'And every one was you' ][line % 4]}`).join('\n'));
        });
    }

    // A tiny live TV setup: an M3U playlist and an XMLTV guide around the current time.
    writeFileSync(join(folder, 'livetv', 'channels.m3u'), '#EXTM3U\n' + CHANNELS.map((name, i) =>
        `#EXTINF:-1 tvg-id="ch${i + 1}" tvg-chno="${i + 1}" tvg-name="${name}",${name}\nhttp://127.0.0.1:9/${i + 1}.ts\n`).join(''));
    const start = new Date();
    start.setUTCMinutes(0, 0, 0);
    start.setUTCHours(start.getUTCHours() - 3);
    const categories = [ 'Series', 'News', 'Kids', 'Movie', 'Sports' ];
    let guide = '<?xml version="1.0" encoding="UTF-8"?><tv>' + CHANNELS.map((name, i) => `<channel id="ch${i + 1}"><display-name>${name}</display-name></channel>`).join('');
    CHANNELS.forEach((name, i) => {
        for (let slot = 0; slot < 60; slot++) {
            const length = 30 + ((i + slot) % 3) * 30;
            const from = new Date(start.getTime() + slot * 3600e3);
            guide += `<programme start="${xmltvDate(from)}" stop="${xmltvDate(new Date(from.getTime() + Math.min(length, 60) * 60e3))}" channel="ch${i + 1}"><title>${[ 'Tide Report', 'Deep Dive', 'Night Shift', 'Bubble Club', 'Final Lap' ][(i + slot) % 5]}</title><desc>${OVERVIEW}</desc><category>${categories[i]}</category></programme>`;
        }
    });
    writeFileSync(join(folder, 'livetv', 'guide.xml'), `${guide}</tv>`);

    await browser.close();
    writeFileSync(join(folder, '.complete'), '');
    return folder;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
    await generate(process.argv[2]);
}
