/* Andreas Papageorgiou: site behaviour. Vanilla JS, no dependencies. */
(function () {
    'use strict';

    var doc = document;
    var $ = function (sel, ctx) { return (ctx || doc).querySelector(sel); };
    var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || doc).querySelectorAll(sel)); };
    var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var hasIO = 'IntersectionObserver' in window;

    /* Header: solid background once the page scrolls
     * ------------------------------------------------------------------ */
    var header = $('.site-header');
    var onScroll = function () { header.classList.toggle('is-scrolled', window.scrollY > 16); };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });

    /* Mobile menu
     * ------------------------------------------------------------------ */
    var toggle = $('.menu-toggle');
    var nav = $('#site-nav');

    var setMenu = function (open) {
        header.classList.toggle('is-open', open);
        doc.body.classList.toggle('menu-open', open);
        toggle.setAttribute('aria-expanded', String(open));
        toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    };

    toggle.addEventListener('click', function () { setMenu(!header.classList.contains('is-open')); });
    nav.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
    doc.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && header.classList.contains('is-open')) { setMenu(false); toggle.focus(); }
    });
    if (window.matchMedia) {
        var desktop = window.matchMedia('(min-width: 1101px)');
        var onDesktop = function (m) { if (m.matches) setMenu(false); };
        if (desktop.addEventListener) desktop.addEventListener('change', onDesktop);
    }

    /* Highlight the nav link for the section in view
     * ------------------------------------------------------------------ */
    var links = {};
    $$('.nav__list a[href^="#"]').forEach(function (a) { links[a.getAttribute('href').slice(1)] = a; });

    if (hasIO) {
        var spy = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (!entry.isIntersecting) return;
                var target = entry.target.getAttribute('data-nav');
                Object.keys(links).forEach(function (id) {
                    var on = id === target;
                    links[id].classList.toggle('is-active', on);
                    if (on) links[id].setAttribute('aria-current', 'true'); else links[id].removeAttribute('aria-current');
                });
            });
        }, { rootMargin: '-45% 0px -50% 0px' });
        $$('[data-nav]').forEach(function (s) { spy.observe(s); });
    }

    /* Reveal content as it scrolls into view
     * ------------------------------------------------------------------ */
    var reveals = $$('[data-reveal]');
    if (hasIO && !reduceMotion) {
        var io = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (entry.isIntersecting) { entry.target.classList.add('is-visible'); io.unobserve(entry.target); }
            });
        }, { rootMargin: '0px 0px -6% 0px', threshold: 0.06 });
        reveals.forEach(function (el) { io.observe(el); });
    } else {
        reveals.forEach(function (el) { el.classList.add('is-visible'); });
    }

    /* Work: category filter, "load more" in pages of five, and balanced rows
     * ------------------------------------------------------------------ */
    var filters = $$('.filter');
    var cards = $$('.work-card');
    var PAGE = 5;
    var shown = PAGE;
    var currentFilter = 'all';
    var more = $('.work-more');
    var moreBtn = $('.work-more__btn');
    var moreCount = $('.work-more__count');

    // remember which cases are featured by design; others may take the wide layout to balance a row
    cards.forEach(function (c) { if (c.classList.contains('work-card--feature')) c.setAttribute('data-feature', ''); });

    var inFilter = function (card) {
        var cats = (card.getAttribute('data-cat') || '').split(' ');
        return currentFilter === 'all' || cats.indexOf(currentFilter) !== -1;
    };

    var layout = function () {
        var matching = cards.filter(inFilter);
        cards.forEach(function (card) { card.hidden = !inFilter(card); });
        matching.forEach(function (card, i) { card.classList.toggle('is-collapsed', i >= shown); });
        var open = matching.filter(function (c) { return !c.classList.contains('is-collapsed'); });

        // an odd case out takes the wide, featured layout so rows stay even
        var regular = open.filter(function (c) { return !c.hasAttribute('data-feature'); });
        cards.forEach(function (c) { if (!c.hasAttribute('data-feature')) c.classList.remove('work-card--feature'); });
        if (regular.length % 2 === 1) regular[regular.length - 1].classList.add('work-card--feature');

        var remaining = matching.length - open.length;
        if (more) {
            more.hidden = remaining <= 0;
            if (moreCount) moreCount.textContent = ('0' + Math.min(remaining, PAGE)).slice(-2);
        }
        return open;
    };

    filters.forEach(function (btn) {
        btn.addEventListener('click', function () {
            currentFilter = btn.getAttribute('data-filter');
            filters.forEach(function (b) { b.setAttribute('aria-pressed', String(b === btn)); });
            shown = PAGE;
            layout().forEach(function (card) { card.classList.add('is-visible'); });
        });
    });

    if (moreBtn) {
        moreBtn.addEventListener('click', function () {
            var before = cards.filter(function (c) { return !c.hidden && !c.classList.contains('is-collapsed'); }).length;
            shown += PAGE;
            var first = layout()[before];
            if (first) {
                // new cases appear above the button: bring them into view and move focus to the first
                first.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
                var link = $('.work-card__media', first);
                if (link) link.focus({ preventScroll: true });
            }
        });
    }

    layout();

    /* Work: case view (native <dialog>; falls back to opening the image)
     * ------------------------------------------------------------------ */
    var dialog = $('#case');
    if (dialog && typeof dialog.showModal === 'function') {
        var img = $('#case-img');
        var counter = $('#case-counter');
        var cat = $('#case-cat');
        var title = $('#case-title');
        var text = $('#case-text');
        var list = [];
        var pos = 0;
        var pad = function (n) { return (n < 10 ? '0' : '') + n; };

        var render = function () {
            var card = list[pos];
            var media = $('.work-card__media', card);
            img.src = media.getAttribute('href');
            img.alt = $('img', media).alt;
            counter.textContent = pad(pos + 1) + ' / ' + pad(list.length);
            cat.textContent = $('.work-card__cat', card).textContent;
            title.textContent = $('.work-card__title', card).textContent;

            while (text.firstChild) text.removeChild(text.firstChild);
            $$('.work-card__detail > *', card).forEach(function (n) { text.appendChild(n.cloneNode(true)); });
            // tags, then the case's link(s): a group of links when there is one, otherwise the single link
            ['.tags', $('.work-card__links', card) ? '.work-card__links' : '.work-card__link'].forEach(function (sel) {
                var n = $(sel, card);
                if (n) text.appendChild(n.cloneNode(true));
            });
            dialog.scrollTop = 0;
        };

        var step = function (d) { pos = (pos + d + list.length) % list.length; render(); };

        cards.forEach(function (card) {
            $('.work-card__media', card).addEventListener('click', function (e) {
                e.preventDefault();
                list = cards.filter(function (c) { return !c.hidden; });
                pos = Math.max(0, list.indexOf(card));
                render();
                dialog.showModal();
            });
        });

        dialog.addEventListener('click', function (e) {
            var action = e.target.closest('[data-case]');
            if (action) {
                var a = action.getAttribute('data-case');
                if (a === 'close') dialog.close();
                else step(a === 'next' ? 1 : -1);
            } else if (e.target === dialog) {
                dialog.close();
            }
        });

        dialog.addEventListener('keydown', function (e) {
            if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
            if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
        });
    }

    /* Achievements: count the headline figures up once they scroll into view
     * ------------------------------------------------------------------ */
    var countUp = function (el) {
        var final = el.textContent;
        var m = final.match(/^([^0-9]*)([0-9]+(?:\.[0-9]+)?)(.*)$/);
        if (!m) return;
        var prefix = m[1], target = parseFloat(m[2]), suffix = m[3];
        var decimals = (m[2].split('.')[1] || '').length;
        var start = null, duration = 1400;
        el.setAttribute('aria-label', final);
        var tick = function (t) {
            if (start === null) start = t;
            var p = Math.min(1, (t - start) / duration);
            var eased = 1 - Math.pow(1 - p, 3);
            el.textContent = p < 1 ? prefix + (target * eased).toFixed(decimals) + suffix : final;
            if (p < 1) window.requestAnimationFrame(tick);
        };
        window.requestAnimationFrame(tick);
    };
    if (hasIO && !reduceMotion) {
        var figures = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (entry.isIntersecting) { countUp(entry.target); figures.unobserve(entry.target); }
            });
        }, { threshold: 0.6 });
        $$('.achievement__value').forEach(function (el) { figures.observe(el); });
    }

    /* Footer year
     * ------------------------------------------------------------------ */
    var year = $('#year');
    if (year) year.textContent = String(new Date().getFullYear());
})();
