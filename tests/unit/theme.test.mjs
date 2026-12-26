import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import postcss from 'postcss';

const read = file => readFileSync(new URL(`../../${file}`, import.meta.url), 'utf8');
const css = read('dist/hadal.css');
const min = read('dist/hadal.min.css');
const root = postcss.parse(css);
const small = postcss.parse(min);

const declarations = tree => {
    const found = [];
    tree.walkDecls(decl => found.push(`${decl.prop}:${decl.value.replace(/\s+/g, ' ').replace(/, /g, ',')}${decl.important ? '!' : ''}`));
    return found;
};

test('the minified file holds every declaration of the readable one, in the same order', () => {
    assert.deepEqual(declarations(small), declarations(root));
});

test('the stylesheet is small', () => {
    assert.ok(min.length < 148 * 1024, `${min.length} bytes`);
});

test('nothing is loaded from anywhere', () => {
    assert.doesNotMatch(css.replace(/\/\*[\s\S]*?\*\//g, ''), /@import|@font-face|https?:|url\((?!["']?data:)/);
});

test('nothing depends on Abyss, which this theme once started from', () => {
    for (const file of [ 'README.md', 'docs/installation.md', 'docs/customisation.md' ]) {
        for (const [ address ] of read(file).matchAll(/https:\/\/[^\s"')]*(?:jsdelivr|raw\.githubusercontent|releases\/download)[^\s"')]*/g)) assert.match(address, /StrongeGurke\/hadal-jellyfin/, `${file}: ${address}`);
    }
    // Its name may only stand in the licence line.
    assert.doesNotMatch(css.replace(/^\/\*![^\n]*\n/, ''), /abyss/i);
});

test('no expensive effects', () => {
    root.walkDecls(decl => {
        const { selector } = decl.parent;
        assert.doesNotMatch(decl.prop, /mix-blend-mode/, decl.toString());
        // These may only be switched off, apart from two pictures that stand still: the blurred
        // backdrop, and the slideshow of a plugin, where one mask takes the place of three.
        if (/^(-webkit-)?(backdrop-)?filter$/.test(decl.prop) && !/\) \.backdropContainer$/.test(selector)) assert.equal(decl.value, 'none', selector);
        if (/^(-webkit-)?mask/.test(decl.prop)) assert.equal(selector, '#slides-container .backdrop-container');
        if (decl.prop === 'will-change') assert.equal(decl.value, 'auto', selector);
        if (decl.prop === 'transition') assert.doesNotMatch(decl.value, /\ball\b|width|height|box-shadow/, decl.toString());
        if (decl.prop === 'box-shadow' && decl.value !== 'none') {
            const blur = decl.value.replace(/(rgba?|var)\([^()]*(\([^()]*\))?[^()]*\)/g, '').match(/-?[\d.]+(px|em)?/g) || [];
            assert.ok(parseFloat(blur[2] || 0) <= 32, `large shadow: ${decl}`);
        }
    });
});

test('selectors only use syntax that Chrome 38 understands, or stand alone', () => {
    root.walkRules(rule => {
        assert.doesNotMatch(rule.selector, /:(is|where)\(|&/, rule.selector);
        // :has() may refine a page that already works without it.
        if (rule.selector.includes(':has(')) assert.equal(rule.parent.params, 'selector(:has(*))', rule.selector);
        // One unknown pseudo-class or pseudo-element makes a browser drop the whole rule.
        const newer = rule.selectors.filter(selector => /:focus-visible|::-moz|::-webkit|:-moz|:-webkit|::placeholder|:-ms|::-ms/.test(selector));
        if (newer.length) assert.equal(newer.length, rule.selectors.length, `mixes old and new selectors: ${rule.selector}`);
    });
});

test('every value with a custom property has a static fallback in front of it', () => {
    root.walkDecls(decl => {
        if (decl.prop.startsWith('--') || !decl.value.includes('var(--hadal')) return;
        const earlier = decl.parent.nodes.slice(0, decl.parent.index(decl));
        assert.ok(earlier.some(node => node.prop === decl.prop && !node.value.includes('var(')), `${decl.parent.selector} { ${decl} }`);
    });
});

test('newer functions and properties are not relied upon', () => {
    root.walkDecls(decl => {
        // A browser that knows anchors knows max() as well.
        if (/\banchor\(/.test(decl.value)) return;
        assert.doesNotMatch(decl.value, /color-mix|clamp\(|\bmin\(|\bmax\(|oklch|\d(dvh|svh|lvh)/, decl.toString());
        assert.doesNotMatch(decl.prop, /^(inset|gap|aspect-ratio|translate|scale|rotate)$/, decl.toString());
    });
    root.walkAtRules(rule => assert.match(rule.name, /^(media|supports|keyframes|-webkit-keyframes)$/, rule.name));
});

test('text colours reach WCAG AA on every surface', () => {
    const token = {};
    postcss.parse(read('src/tokens.css')).walkRules(':root', rule => rule.walkDecls(decl => {
        token[decl.prop.replace('--hadal-', '')] = decl.value;
    }));
    const rgb = value => (value.startsWith('#') ? value.slice(1).match(/../g).map(part => parseInt(part, 16)) : value.split(',').map(Number));
    const luminance = value => rgb(value).map(part => part / 255).map(part => (part <= 0.03928 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4))
        .reduce((sum, part, index) => sum + part * [ 0.2126, 0.7152, 0.0722 ][index], 0);
    const contrast = (a, b) => {
        const [ low, high ] = [ luminance(token[a]), luminance(token[b]) ].sort((x, y) => x - y);
        return (high + 0.05) / (low + 0.05);
    };
    for (const surface of [ 'bg', 'surface', 'raised', 'high' ]) {
        for (const text of [ 'text', 'muted', 'accent' ]) assert.ok(contrast(text, surface) >= 4.5, `${text} on ${surface}: ${contrast(text, surface).toFixed(2)}`);
    }
    assert.ok(contrast('on-accent', 'accent') >= 7);
});

test('the licence notice names both copyright holders', () => {
    for (const text of [ css, min, read('LICENSE') ]) {
        assert.match(text, /Copyright \(c\) 2026 Om Gupta/);
        assert.match(text, /Copyright \(c\) 2026 StrongeGurke/);
    }
});

test('the version is the same everywhere', () => {
    const { version } = JSON.parse(read('package.json'));
    assert.ok(css.startsWith(`/*! Hadal ${version} `));
    assert.match(read('CHANGELOG.md'), new RegExp(`^## \\[?${version.replace(/\./g, '\\.')}\\b`, 'm'));
    assert.match(read('README.md'), new RegExp(`hadal-jellyfin@${version.split('.')[0]}`));
});
