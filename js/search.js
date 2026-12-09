/* Andreas Papageorgiou: site search.
 * A command palette over the page's own content: sections, roles, cases, domains of expertise and repositories.
 * The index is read from the DOM when the page loads. Vanilla JS, no dependencies, no network requests. */
(function () {
    'use strict';

    var doc = document;
    var button = doc.querySelector('.nav__search');
    if (!button || typeof HTMLDialogElement !== 'function') return;

    var $ = function (sel, ctx) { return (ctx || doc).querySelector(sel); };
    var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || doc).querySelectorAll(sel)); };
    var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var isMac = /Mac|iPhone|iPad|iPod/.test(navigator.platform || navigator.userAgent);
    var pad = function (n) { return (n < 10 ? '0' : '') + n; };

    /* Text: fold case, accents and punctuation so "mt4/mt5" finds "MT4 / MT5"
     * ------------------------------------------------------------------ */
    var nonWord;
    try { nonWord = new RegExp('[^\\p{L}\\p{N}]', 'u'); } catch (err) { nonWord = /[^a-z0-9À-ɏ]/; }

    // map[i] is the index, in the original string, of folded character i (for highlighting)
    var foldMap = function (str) {
        var out = '', map = [];
        for (var i = 0; i < str.length; i++) {
            var f = str.charAt(i).toLowerCase();
            if (f.normalize) f = f.normalize('NFD').replace(/[̀-ͯ]/g, '');
            for (var j = 0; j < f.length; j++) {
                out += nonWord.test(f.charAt(j)) ? ' ' : f.charAt(j);
                map.push(i);
            }
        }
        return { s: out, map: map };
    };
    var fold = function (str) { return foldMap(str).s; };
    var squash = function (s) { return s.replace(/\s+/g, ' ').trim(); };

    // inline text of an element, optionally without the descendants matching `skip`
    var inline = function (el, skip) {
        if (!el) return '';
        if (skip) {
            el = el.cloneNode(true);
            $$(skip, el).forEach(function (n) { n.parentNode.removeChild(n); });
        }
        return squash(el.textContent);
    };
    // text of a block, with a space between elements ("Role" and "Chief Technology Officer" stay apart)
    var words = function (el) {
        if (!el) return '';
        var parts = [], walker = doc.createTreeWalker(el, NodeFilter.SHOW_TEXT);
        while (walker.nextNode()) parts.push(walker.currentNode.nodeValue);
        return squash(parts.join(' '));
    };

    /* Index, read from the page
     * ------------------------------------------------------------------ */
    var GROUPS = [
        { key: 'section', label: 'Sections' },
        { key: 'experience', label: 'Experience' },
        { key: 'work', label: 'Selected work' },
        { key: 'domain', label: 'Domains of expertise' },
        { key: 'repo', label: 'Open source' }
    ];
    var entries = [];

    var add = function (group, el, badge, title, meta, body, opts) {
        opts = opts || {};
        // el: scrolled into view; focus: receives focus and the arrival mark; block: where el lands in the viewport
        entries.push({
            group: group, el: el, badge: badge, title: title, meta: meta, body: body || '',
            ft: fold(title), fm: fold(meta), fb: fold(body || ''),
            focus: opts.focus || el, block: opts.block || 'center', isCase: !!opts.isCase
        });
    };

    // numbered sections ("01 — Profile"); sections without their own items are searchable by their text
    $$('main section[id]').forEach(function (section) {
        var eyebrow = $('.eyebrow', section);
        var m = eyebrow && inline(eyebrow).match(/^(\d+)\s*[—–-]\s*(.+)$/);
        if (!m) return;
        var heading = $('h2', section);
        var hasItems = $('.role, .credentials, .work-card, .cap, .repo', section);
        add('section', section, m[1], m[2], inline(heading), hasItems ? '' : words(section), { focus: heading, block: 'start' });
    });

    $$('.role').forEach(function (role) {
        var period = inline($('.role__period', role));
        var org = inline($('.role__org', role), '.role__badge');
        var body = words($('.role__desc', role)) + ' ' + words($('.role__juris', role));
        add('experience', role, (period.match(/\d{4}/) || [''])[0], inline($('h3', role)), org + ' · ' + period, body);
    });

    $$('.credentials__group').forEach(function (group) {
        var kind = inline($('.credentials__title', group));
        $$('li', group).forEach(function (li) {
            var parts = $$('span', li);
            var source = inline(parts[1]);
            add('experience', li, (source.match(/\d{4}/) || [''])[0], inline(parts[0]), kind + ' · ' + source.replace(/\s*·\s*\d{4}$/, ''));
        });
    });

    $$('.work-card').forEach(function (card) {
        var body = [words($('.work-card__desc', card)), words($('.work-card__detail', card)), words($('.tags', card))].join(' ');
        add('work', card, inline($('.work-card__meta span', card)), inline($('.work-card__title', card)), inline($('.work-card__cat', card)), body, { isCase: true });
    });

    $$('.cap').forEach(function (cap, i) {
        var items = $$('li', cap).map(function (li) { return inline(li); }).join(' · ');
        add('domain', cap, pad(i + 1), inline($('h3', cap)), items);
    });

    $$('.repo').forEach(function (repo) {
        add('repo', repo, inline($('.repo__lang', repo)), inline($('h3', repo)), inline($('p', repo)), inline($('.repo__owner', repo)) + ' GitHub');
    });

    if (!entries.length) return;

    /* Dialog
     * ------------------------------------------------------------------ */
    var dialog = doc.createElement('dialog');
    dialog.className = 'search';
    dialog.id = 'search';
    dialog.setAttribute('aria-labelledby', 'search-label');
    dialog.innerHTML =
        '<div class="search__bar">' +
            '<svg class="icon search__icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="m15.5 15.5 5 5" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>' +
            '<label class="search__sr" id="search-label" for="search-input">Search the site</label>' +
            '<input class="search__input" id="search-input" type="text" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="search-results"' +
                ' autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="go" placeholder="Search roles, cases and expertise">' +
            '<button class="search__close" type="button" aria-label="Close search"><span class="search__esc" aria-hidden="true">Esc</span>' +
                '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="none" stroke="currentColor" stroke-width="1.6" d="m6 6 12 12M18 6 6 18"/></svg></button>' +
        '</div>' +
        '<div class="search__results" id="search-results" role="listbox" aria-label="Results"></div>' +
        '<p class="search__empty" hidden></p>' +
        '<div class="search__foot">' +
            '<p class="search__status" role="status"></p>' +
            '<p class="search__keys" aria-hidden="true"><span><kbd>↑</kbd><kbd>↓</kbd>Select</span><span><kbd>↵</kbd>Open</span><span><kbd>Esc</kbd>Close</span></p>' +
        '</div>';
    doc.body.appendChild(dialog);

    var input = $('.search__input', dialog);
    var results = $('.search__results', dialog);
    var empty = $('.search__empty', dialog);
    var status = $('.search__status', dialog);
    var options = [];
    var active = -1;
    var opener = null;
    var restoreFocus = true;

    var make = function (tag, cls, attrs) {
        var n = doc.createElement(tag);
        if (cls) n.className = cls;
        if (attrs) Object.keys(attrs).forEach(function (k) { n.setAttribute(k, attrs[k]); });
        return n;
    };

    /* Matching: every word must match; the title counts most, then the summary line, then the body
     * ------------------------------------------------------------------ */
    var WEIGHT = { title: [0, 40, 70, 100], meta: [0, 12, 25, 25], body: [0, 4, 8, 8] };

    // 0: absent, 1: inside a word, 2: at the start of a word, 3: at the start of the text
    var find = function (hay, t) {
        var i = hay.indexOf(t);
        if (i < 0) return 0;
        if (i === 0) return 3;
        for (; i > 0; i = hay.indexOf(t, i + 1)) if (hay.charAt(i - 1) === ' ') return 2;
        return 1;
    };

    var score = function (e, tokens) {
        var total = 0, bodyOnly = null;
        for (var k = 0; k < tokens.length; k++) {
            var t = tokens[k];
            var st = WEIGHT.title[find(e.ft, t)], sm = WEIGHT.meta[find(e.fm, t)], sb = WEIGHT.body[find(e.fb, t)];
            var best = Math.max(st, sm, sb);
            if (!best) return null;
            if (!st && !sm && bodyOnly === null) bodyOnly = t;
            total += best;
        }
        return { score: total, snippet: bodyOnly };
    };

    // wrap the matched words in <mark>; prefers matches at the start of a word
    var highlight = function (str, tokens) {
        var frag = doc.createDocumentFragment();
        var f = foldMap(str), ranges = [];
        tokens.forEach(function (t) {
            var all = [], starts = [];
            for (var i = f.s.indexOf(t); i !== -1; i = f.s.indexOf(t, i + t.length)) {
                var r = [f.map[i], f.map[i + t.length - 1] + 1];
                all.push(r);
                if (i === 0 || f.s.charAt(i - 1) === ' ') starts.push(r);
            }
            ranges = ranges.concat(starts.length ? starts : all);
        });
        ranges.sort(function (a, b) { return a[0] - b[0]; });
        var pos = 0;
        ranges.forEach(function (r) {
            if (r[1] <= pos) return;
            var start = Math.max(r[0], pos);
            if (start > pos) frag.appendChild(doc.createTextNode(str.slice(pos, start)));
            var mark = doc.createElement('mark');
            mark.textContent = str.slice(start, r[1]);
            frag.appendChild(mark);
            pos = r[1];
        });
        if (pos < str.length) frag.appendChild(doc.createTextNode(str.slice(pos)));
        return frag;
    };

    // a line of body text around the first match of `t` (the summary line clips it with an ellipsis)
    var snippet = function (body, t) {
        var f = foldMap(body);
        var i = (' ' + f.s).indexOf(' ' + t); // the start of a word first, then anywhere
        if (i < 0) i = f.s.indexOf(t);
        var at = f.map[Math.max(0, i)] || 0;
        var start = Math.max(0, at - 32);
        if (start > 0) {
            var space = body.indexOf(' ', start);
            if (space !== -1 && space < at) start = space + 1;
        }
        return (start > 0 ? '… ' : '') + body.slice(start, start + 200);
    };

    /* Rendering
     * ------------------------------------------------------------------ */
    var ensureVisible = function (node) {
        var top = node.offsetTop, bottom = top + node.offsetHeight;
        var prev = node.previousElementSibling;
        if (prev && prev.classList.contains('search__group')) top = prev.offsetTop;
        if (top < results.scrollTop) results.scrollTop = top;
        else if (bottom > results.scrollTop + results.clientHeight) results.scrollTop = bottom - results.clientHeight;
    };

    var setActive = function (i, scroll) {
        if (options[active]) options[active].node.setAttribute('aria-selected', 'false');
        active = i;
        if (!options[i]) { input.removeAttribute('aria-activedescendant'); return; }
        options[i].node.setAttribute('aria-selected', 'true');
        input.setAttribute('aria-activedescendant', options[i].node.id);
        if (scroll !== false) ensureVisible(options[i].node);
    };

    var render = function (query) {
        var tokens = fold(query).split(' ').filter(Boolean);
        var hits = [];
        entries.forEach(function (e, i) {
            if (!tokens.length) {
                if (e.group === 'section') hits.push({ e: e, score: 0, i: i });
                return;
            }
            var r = score(e, tokens);
            if (r) hits.push({ e: e, score: r.score, i: i, snippet: r.snippet });
        });
        hits.sort(function (a, b) { return b.score - a.score || a.i - b.i; });

        // groups in the order of their best match, then in page order
        var groups = GROUPS.map(function (g, gi) {
            var list = hits.filter(function (h) { return h.e.group === g.key; });
            return { g: g, gi: gi, list: list, best: list.length ? list[0].score : -1 };
        }).filter(function (x) { return x.list.length; });
        groups.sort(function (a, b) { return b.best - a.best || a.gi - b.gi; });

        results.textContent = '';
        options = [];
        active = -1;
        groups.forEach(function (x) {
            var group = make('div', 'search__set', { role: 'group', 'aria-labelledby': 'search-group-' + x.gi });
            var head = make('div', 'search__group', { role: 'presentation', id: 'search-group-' + x.gi });
            head.textContent = x.g.label;
            group.appendChild(head);
            x.list.forEach(function (h) {
                var n = options.length;
                var opt = make('div', 'search__option', { role: 'option', id: 'search-option-' + n, 'aria-selected': 'false', 'data-index': String(n) });
                var badge = make('span', 'search__badge', { 'aria-hidden': 'true' });
                badge.textContent = h.e.badge;
                var text = make('span', 'search__text');
                var title = make('span', 'search__title');
                title.appendChild(highlight(h.e.title, tokens));
                var meta = make('span', 'search__meta');
                meta.appendChild(highlight(h.snippet ? snippet(h.e.body, h.snippet) : h.e.meta, tokens));
                text.appendChild(title);
                text.appendChild(meta);
                var enter = make('span', 'search__enter', { 'aria-hidden': 'true' });
                enter.textContent = '↵';
                opt.appendChild(badge);
                opt.appendChild(text);
                opt.appendChild(enter);
                group.appendChild(opt);
                options.push({ node: opt, entry: h.e });
            });
            results.appendChild(group);
        });

        var count = options.length;
        results.hidden = !count;
        empty.hidden = !!count;
        if (!count) empty.textContent = 'No results for “' + squash(query) + '”.';
        status.textContent = !tokens.length ? 'Type to search the site'
            : count ? count + (count === 1 ? ' result' : ' results') : 'No results';
        input.setAttribute('aria-expanded', String(count > 0));
        results.scrollTop = 0;
        setActive(count ? 0 : -1);
    };

    /* Open, close and go to a result
     * ------------------------------------------------------------------ */
    var otherDialogOpen = function () { return $$('dialog[open]').some(function (d) { return d !== dialog; }); };

    var openSearch = function () {
        if (dialog.open || otherDialogOpen()) return;
        opener = doc.activeElement;
        restoreFocus = true;
        input.value = '';
        render('');
        doc.documentElement.classList.add('search-open');
        dialog.showModal();
        input.focus();
    };

    var closeSearch = function () {
        doc.documentElement.classList.remove('search-open');
        if (dialog.open) dialog.close();
    };

    dialog.addEventListener('close', function () {
        doc.documentElement.classList.remove('search-open');
        if (restoreFocus && opener && opener.focus && doc.contains(opener)) opener.focus({ preventScroll: true });
        restoreFocus = true;
    });

    // the mobile menu stays open behind the search; close it before moving to a result
    var closeMenu = function () {
        var header = $('.site-header'), toggle = $('.menu-toggle');
        if (header && toggle && header.classList.contains('is-open')) toggle.click();
    };

    var lastHit = null, hitTimer = 0;
    var flash = function (el) {
        if (lastHit) lastHit.classList.remove('search-hit');
        void el.offsetWidth;
        el.classList.add('search-hit');
        lastHit = el;
        window.clearTimeout(hitTimer);
        hitTimer = window.setTimeout(function () { el.classList.remove('search-hit'); }, 2600);
    };

    var scrollTo = function (el, block) {
        el.scrollIntoView({ block: block, behavior: reduceMotion ? 'auto' : 'smooth' });
    };

    // a long smooth scroll outlasts the mark, so mark the result again once the page comes to rest
    var afterScroll = function (fn) {
        if (!('onscrollend' in window)) return;
        var timer = 0;
        var run = function () { window.removeEventListener('scrollend', run); window.clearTimeout(timer); fn(); };
        window.addEventListener('scrollend', run);
        timer = window.setTimeout(function () { window.removeEventListener('scrollend', run); }, 3000);
    };

    // a case may be hidden by the category filter or collapsed under "Load more": reveal it, then open its case view
    var openCase = function (card) {
        if (card.hidden) {
            var all = $('.filter[data-filter="all"]');
            if (all) all.click();
        }
        var more = $('.work-more__btn');
        for (var n = 0; more && card.classList.contains('is-collapsed') && n < 20; n++) more.click();
        card.classList.remove('is-collapsed');
        if (card.hidden) card.hidden = false;
        card.classList.add('is-visible');
        var media = $('.work-card__media', card);
        scrollTo(card, 'center');
        if (!media) return;
        media.focus({ preventScroll: true });
        media.click();
    };

    var choose = function (e) {
        restoreFocus = false;
        closeSearch();
        closeMenu();
        if (e.isCase) { openCase(e.el); return; }
        var target = e.focus || e.el;
        if (target.tabIndex < 0) {
            target.setAttribute('tabindex', '-1');
            target.classList.add('search-focus');
        }
        scrollTo(e.el, e.block);
        target.focus({ preventScroll: true });
        flash(target);
        if (!reduceMotion) afterScroll(function () { flash(target); });
    };

    /* Events
     * ------------------------------------------------------------------ */
    input.addEventListener('input', function () { render(input.value); });

    input.addEventListener('keydown', function (e) {
        if (e.isComposing) return;
        var count = options.length;
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault();
            if (!count) return;
            var down = e.key === 'ArrowDown';
            setActive(active < 0 ? (down ? 0 : count - 1) : (active + (down ? 1 : -1) + count) % count);
        } else if (e.key === 'Enter') {
            e.preventDefault();
            if (options[active]) choose(options[active].entry);
        }
    });

    // Esc closes the search only (not the mobile menu behind it), and focus returns to where it was
    dialog.addEventListener('keydown', function (e) {
        if (e.key !== 'Escape') return;
        e.preventDefault();
        e.stopPropagation();
        closeSearch();
    });

    dialog.addEventListener('click', function (e) { if (e.target === dialog) closeSearch(); });
    $('.search__close', dialog).addEventListener('click', function () { closeSearch(); });

    var optionOf = function (e) {
        var node = e.target.closest && e.target.closest('[role="option"]');
        return node ? parseInt(node.getAttribute('data-index'), 10) : -1;
    };
    results.addEventListener('mousedown', function (e) { if (optionOf(e) >= 0) e.preventDefault(); });
    results.addEventListener('mousemove', function (e) {
        var i = optionOf(e);
        if (i >= 0 && i !== active) setActive(i, false);
    });
    results.addEventListener('click', function (e) {
        var i = optionOf(e);
        if (options[i]) choose(options[i].entry);
    });

    // Ctrl/⌘+K anywhere, or "/" outside a text field
    var typing = function (t) { return t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)); };
    doc.addEventListener('keydown', function (e) {
        if (e.defaultPrevented || e.isComposing) return;
        if ((e.key === 'k' || e.key === 'K') && (e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey) {
            if (dialog.open) { e.preventDefault(); closeSearch(); }
            else if (!otherDialogOpen()) { e.preventDefault(); openSearch(); }
        } else if (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey && !dialog.open && !otherDialogOpen() && !typing(e.target)) {
            e.preventDefault();
            openSearch();
        }
    });

    button.addEventListener('click', openSearch);
    button.title = 'Search (' + (isMac ? '⌘K' : 'Ctrl+K') + ')';
    button.hidden = false;
})();
