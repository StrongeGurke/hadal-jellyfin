// What has to be true for every page, whatever it shows.

/** Returns a list of problems on the current page. Runs in old browsers too, so no recent syntax. */
export function audit(page, { view }) {
    return page.evaluate(name => {
        const problems = [];
        const describe = element => `${element.tagName.toLowerCase()}${element.id ? `#${element.id}` : ''}.${String(element.getAttribute('class') || '').trim().split(/\s+/).slice(0, 4).join('.')}`;
        const root = document.documentElement;
        const channels = value => (value.match(/[\d.]+/g) || []).map(Number);
        const shown = element => {
            const box = element.getBoundingClientRect();
            return box.width > 1 && box.height > 1 && box.bottom > 0 && box.top < innerHeight && box.right > 0 && box.left < innerWidth;
        };

        if (getComputedStyle(root).getPropertyValue('--hadal-accent') === '') problems.push('the theme is not active');
        // Without a value on the root element, the browser applies the one of the body to the window.
        const sideways = [ getComputedStyle(root).overflowX, getComputedStyle(document.body).overflowX ].find(value => value !== 'visible');
        if (sideways !== 'hidden' && root.scrollWidth > root.clientWidth + 1) problems.push(`the page scrolls sideways by ${root.scrollWidth - root.clientWidth} px`);

        const elements = [ ...document.body.querySelectorAll('*') ].filter(shown);
        for (const element of elements) {
            const style = getComputedStyle(element);
            if ((style.backdropFilter || style.webkitBackdropFilter || 'none') !== 'none') problems.push(`backdrop filter on ${describe(element)}`);
        }
        for (const animation of document.getAnimations ? document.getAnimations() : []) {
            const target = animation.effect && animation.effect.target;
            if (animation.playState === 'running' && animation.effect.getTiming().iterations === Infinity && target && shown(target)) problems.push(`endless animation on ${describe(target)}`);
        }

        // Contrast, wherever text sits on plain colours. Text on pictures cannot be judged this way.
        const luminance = colour => colour.slice(0, 3).map(part => part / 255).map(part => (part <= 0.03928 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4))
            .reduce((sum, part, index) => sum + part * [ 0.2126, 0.7152, 0.0722 ][index], 0);
        const over = (top, bottom) => {
            const alpha = top.length > 3 ? top[3] : 1;
            return [ 0, 1, 2 ].map(index => top[index] * alpha + bottom[index] * (1 - alpha));
        };
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        const judged = new Set();
        while (walker.nextNode()) {
            const element = walker.currentNode.parentElement;
            if (!walker.currentNode.nodeValue.trim() || judged.has(element) || !shown(element)) continue;
            judged.add(element);
            const style = getComputedStyle(element);
            // Icon fonts are named by their ligature text.
            if (/material/i.test(style.fontFamily) || element.closest('[disabled], .Mui-disabled, [aria-disabled="true"], .videoSubtitles, .subtitleappearance-preview, option, script, style')) continue;
            const box = element.getBoundingClientRect();
            const hit = document.elementFromPoint(Math.min(innerWidth - 1, Math.max(0, box.left + box.width / 2)), Math.min(innerHeight - 1, Math.max(0, box.top + box.height / 2)));
            if (!hit || !(element.contains(hit) || hit.contains(element))) continue;
            const layers = [];
            let picture = false;
            let opacity = 1;
            for (let node = element; node; node = node.parentElement) {
                const { backgroundColor, backgroundImage, opacity: own } = getComputedStyle(node);
                opacity *= Number(own);
                if (backgroundImage !== 'none') picture = true;
                const colour = channels(backgroundColor);
                // The mark behind the current view is drawn by the island and has to sit right behind the name.
                const mark = node === element ? null : getComputedStyle(node, '::before');
                if (mark && mark.position === 'absolute' && mark.content !== 'none' && Number(mark.opacity) === 1) {
                    const left = node.getBoundingClientRect().left + node.clientLeft + parseFloat(mark.left);
                    if (left <= box.left + 2 && left + parseFloat(mark.width) >= box.right - 2) layers.push(channels(mark.backgroundColor));
                }
                if (colour.length >= 3 && (colour.length > 3 ? colour[3] : 1) > 0) layers.push(colour);
                if (picture || (colour.length >= 3 && (colour.length > 3 ? colour[3] : 1) === 1)) break;
            }
            if (picture || opacity < 0.99) continue;
            const background = layers.reverse().reduce((bottom, top) => over(top, bottom), [ 9, 12, 17 ]);
            const text = over(channels(style.color), background);
            const [ low, high ] = [ luminance(text), luminance(background) ].sort((a, b) => a - b);
            const ratio = (high + 0.05) / (low + 0.05);
            const size = parseFloat(style.fontSize);
            const large = size >= 24 || (size >= 18.6 && Number(style.fontWeight) >= 700);
            if (ratio < (large ? 3 : 4.5)) problems.push(`contrast ${ratio.toFixed(2)} for "${walker.currentNode.nodeValue.trim().slice(0, 24)}" in ${describe(element)}`);
        }

        // The letters beside a library must not lie on its posters.
        const letters = elements.find(element => element.matches('.alphaPicker-fixed-right .MuiToggleButtonGroup-root, .alphaPicker-fixed-right.alphaPicker-vertical'));
        if (letters && [ 'movies', 'shows' ].includes(name)) {
            const strip = letters.getBoundingClientRect();
            const covered = elements.find(element => element.matches('.card .cardScalable') && element.getBoundingClientRect().right > strip.left && element.getBoundingClientRect().left < strip.right);
            if (covered) problems.push(`the letters cover posters by ${(covered.getBoundingClientRect().right - strip.left).toFixed(1)} px`);
        }

        const current = document.querySelector('.itemDetailPage:not(.hide)');
        if (current && [ 'movie', 'show', 'season', 'episode', 'album', 'artist', 'person', 'playlist', 'collection' ].includes(name)) {
            const poster = current.querySelector('.detailImageContainer .card');
            const card = poster && poster.getBoundingClientRect();
            const overlaps = [ ...current.querySelectorAll('.nameContainer .itemName, .nameContainer .parentName, .itemMiscInfo-primary > *, .mainDetailButtons > .detailButton:not(.hide)') ].filter(shown).filter(element => {
                const range = document.createRange();
                range.selectNodeContents(element);
                const box = element.matches('.detailButton') ? element.getBoundingClientRect() : range.getBoundingClientRect();
                return card && box.width && box.left < card.right - 1 && box.right > card.left + 1 && box.top < card.bottom - 1 && box.bottom > card.top + 1;
            });
            if (overlaps.length) problems.push(`the poster covers ${describe(overlaps[0])}`);
            const play = current.querySelector('.btnPlay:not(.hide)');
            if (play && !/\w/.test(getComputedStyle(play, '::after').content)) problems.push('the play button has no label');
        }
        return [ ...new Set(problems) ];
    }, view);
}

/** Tells whether the focused element looks different from its unfocused state. */
export function focusRing(page) {
    return page.evaluate(async () => {
        const element = document.activeElement;
        if (!element || element === document.body) return { id: 'body' };
        const parts = () => [ element, ...element.querySelectorAll('*'), element.parentElement ].slice(0, 40).map(part => [ null, '::after', '::before' ].map(pseudo => {
            const style = getComputedStyle(part, pseudo);
            return [ style.outlineStyle, style.outlineWidth, style.outlineColor, style.boxShadow, style.backgroundColor, style.borderTopColor, style.color, style.borderBottomColor ].join();
        }).join('|')).join('\n');
        const id = `${element.tagName}.${element.className}.${element.getAttribute('data-id') || element.textContent.trim().slice(0, 20)}`;
        const focused = parts();
        // Compare with the same element at rest, without running transitions in between.
        const still = document.createElement('style');
        still.textContent = '*,*::before,*::after{transition:none!important}';
        document.head.append(still);
        const settledFocus = parts();
        element.blur();
        // React removes its focus classes a moment later.
        await new Promise(done => setTimeout(done, 40));
        const rest = parts();
        element.focus({ focusVisible: true, preventScroll: true });
        still.remove();
        return { id, problem: focused === rest && settledFocus === rest ? `no visible focus on ${id.replace(/\s+/g, ' ')}` : null };
    });
}
