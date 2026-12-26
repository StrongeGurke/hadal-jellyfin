// Procedural artwork for the test library. Everything is generated from a seed, so the
// repository and its screenshots never contain real media.

function random(seed) {
    let state = 2166136261;
    for (const char of seed) {
        state = Math.imul(state ^ char.charCodeAt(0), 16777619);
    }
    return () => {
        state = Math.imul(state ^ (state >>> 15), 2246822507);
        state = Math.imul(state ^ (state >>> 13), 3266489909);
        state ^= state >>> 16;
        return (state >>> 0) / 4294967296;
    };
}

const PALETTES = [
    [ '#0b1d3a', '#1f5f8b', '#f2a65a', '#ffe9c9' ],
    [ '#1a1033', '#5b2a86', '#e86a92', '#ffd9c0' ],
    [ '#06251f', '#13705a', '#9fd356', '#f4f7c5' ],
    [ '#2b0f14', '#8c2f39', '#f2994a', '#ffe0b5' ],
    [ '#0d1b2a', '#33658a', '#86bbd8', '#f6f7eb' ],
    [ '#1c1c28', '#4a4e69', '#c9ada7', '#f2e9e4' ],
    [ '#10222b', '#1b7f79', '#ff7f50', '#ffe5d0' ],
    [ '#22162b', '#724cf9', '#ca7df9', '#f6e7ff' ]
];

function ridge(next, width, base, amplitude, steps) {
    let path = `M0 ${base}`;
    for (let i = 0; i <= steps; i++) {
        path += ` L${(width / steps) * i} ${base - next() * amplitude}`;
    }
    return path;
}

export function artwork(seed, width, height, { title, subtitle, kind = 'scene' } = {}) {
    const next = random(seed);
    const [ dark, mid, warm, light ] = PALETTES[Math.floor(next() * PALETTES.length)];
    const horizon = height * (0.55 + next() * 0.15);
    const sun = { x: width * (0.25 + next() * 0.5), y: height * (0.2 + next() * 0.25), r: Math.min(width, height) * (0.1 + next() * 0.14) };
    let shapes = '';

    if (kind === 'album') {
        const rings = 5 + Math.floor(next() * 5);
        for (let i = rings; i > 0; i--) {
            shapes += `<circle cx="${sun.x}" cy="${height * 0.5}" r="${(width * 0.6 * i) / rings}" fill="${[ dark, mid, warm, light ][i % 4]}" opacity="0.72"/>`;
        }
    } else if (kind === 'person') {
        shapes += `<circle cx="${width / 2}" cy="${height * 0.4}" r="${width * 0.2}" fill="${light}" opacity="0.9"/>`
            + `<ellipse cx="${width / 2}" cy="${height * 0.95}" rx="${width * 0.38}" ry="${height * 0.33}" fill="${warm}" opacity="0.9"/>`;
    } else {
        shapes += `<circle cx="${sun.x}" cy="${sun.y}" r="${sun.r * 1.7}" fill="${light}" opacity="0.12"/>`
            + `<circle cx="${sun.x}" cy="${sun.y}" r="${sun.r}" fill="${light}" opacity="0.92"/>`;
        [ [ mid, 0.55, 0.3 ], [ dark, 0.8, 0.22 ], [ '#05070c', 0.95, 0.16 ] ].forEach(([ fill, opacity, amplitude ], layer) => {
            const base = horizon + height * 0.12 * layer;
            shapes += `<path d="${ridge(next, width, base, height * amplitude, 7 + layer * 4)} L${width} ${height} L0 ${height}Z" fill="${fill}" opacity="${opacity}"/>`;
        });
    }

    const words = title ? title.toUpperCase().split(' ') : [];
    const lines = [];
    for (const word of words) {
        const last = lines[lines.length - 1];
        if (last && (last + ' ' + word).length <= 13) lines[lines.length - 1] = `${last} ${word}`;
        else lines.push(word);
    }
    const size = Math.min(width * 0.1, height * 0.14, (width * 1.2) / Math.max(1, ...lines.map(line => line.length)));
    const text = lines.map((line, i) =>
        `<text x="${width / 2}" y="${height * 0.93 - (lines.length - 1 - i) * size * 1.1}" font-size="${size}" text-anchor="middle" fill="#fff" font-family="DejaVu Sans, Arial, sans-serif" font-weight="700" letter-spacing="${size * 0.06}">${line}</text>`).join('');
    const small = subtitle ? `<text x="${width / 2}" y="${height * 0.08}" font-size="${size * 0.36}" text-anchor="middle" fill="#fff" opacity="0.85" font-family="DejaVu Sans, Arial, sans-serif" letter-spacing="${size * 0.1}">${subtitle.toUpperCase()}</text>` : '';

    return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">`
        + `<defs><linearGradient id="g" x1="0" y1="0" x2="0.3" y2="1"><stop offset="0" stop-color="${dark}"/><stop offset="0.6" stop-color="${mid}"/><stop offset="1" stop-color="${warm}"/></linearGradient></defs>`
        + `<rect width="100%" height="100%" fill="url(#g)"/>${shapes}${small}${text}</svg>`;
}

/** A transparent title logo, the way Jellyfin expects `logo.png`. */
export function logo(title, width, height) {
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><text x="50%" y="62%" font-size="${Math.min(height * 0.5, (width / title.length) * 1.35)}" text-anchor="middle" fill="#fff" font-family="DejaVu Sans, Arial, sans-serif" font-weight="700" letter-spacing="4">${title.toUpperCase()}</text></svg>`;
}
