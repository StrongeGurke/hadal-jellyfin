// Builds dist/ from src/. With --check it only verifies that dist/ is up to date.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import autoprefixer from 'autoprefixer';
import postcss from 'postcss';
import customProperties from 'postcss-custom-properties';
import atImport from 'postcss-import';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const { version, browserslist } = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
const banner = `/*! Hadal ${version} | MIT | Copyright (c) 2026 StrongeGurke | Successor of Abyss, Copyright (c) 2026 Om Gupta | https://github.com/StrongeGurke/hadal-jellyfin */\n`;
const targets = { overrideBrowserslist: browserslist };

/**
 * Only removes comments and whitespace. Optimising minifiers merge rules and drop "overridden"
 * declarations, which are exactly the fallbacks that older TV browsers depend on.
 */
function minify(root) {
    const css = root.clone();
    css.walkComments(comment => {
        comment.remove();
    });
    css.walk(node => {
        node.raws.before = '';
        if (node.type === 'decl') {
            node.raws.between = ':';
            node.value = node.value.replace(/\s+/g, ' ').replace(/, /g, ',');
            if (node.important) node.raws.important = '!important';
        } else {
            node.raws.between = '';
            node.raws.after = '';
            node.raws.semicolon = false;
            if (node.type === 'rule') node.selector = node.selector.replace(/\s+/g, ' ').replace(/, /g, ',').replace(/ ([>+]) /g, '$1');
        }
    });
    css.raws.after = '';
    return css.toString();
}

export async function build() {
    const from = join(root, 'src/index.css');
    const readable = await postcss([
        atImport(),
        // Writes the resolved value in front of every var(), for TV browsers without custom properties.
        customProperties({ preserve: true }),
        autoprefixer(targets)
    ]).process(readFileSync(from, 'utf8'), { from });
    return {
        'dist/hadal.css': banner + readable.css,
        'dist/hadal.min.css': `${banner}${minify(readable.root)}\n`
    };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
    const check = process.argv.includes('--check');
    mkdirSync(join(root, 'dist'), { recursive: true });
    for (const [ file, css ] of Object.entries(await build())) {
        if (check) {
            let current = '';
            try {
                current = readFileSync(join(root, file), 'utf8');
            } catch { /* Reported below. */ }
            if (current !== css) {
                console.error(`${file} is out of date. Run "npm run build" and commit the result.`);
                process.exitCode = 1;
            }
        } else {
            writeFileSync(join(root, file), css);
            console.log(`${file} ${(css.length / 1024).toFixed(1)} KB`);
        }
    }
}
