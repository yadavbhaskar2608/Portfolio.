// ============================================================
// Bhaskar Builds · The Domains ("Industries We Engineer For")
// Interactive industry radar, sector filters, reveals, spotlight glow
// ============================================================
(function () {
    'use strict';

    var root = document.getElementById('domainsPage');
    if (!root) return;

    var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // 1. Header light/dark state over white contrast band
    (function headerTheme() {
        var header = document.getElementById('siteHeader');
        var lightBands = Array.prototype.slice.call(document.querySelectorAll('[data-header="light"]'));
        if (!header) return;

        function update() {
            var y = window.scrollY;
            header.classList.toggle('is-away', y > 40);
            var h = header.getBoundingClientRect().height || 80;
            var onLight = lightBands.some(function (sec) {
                var r = sec.getBoundingClientRect();
                return r.top < h * 0.6 && r.bottom > h * 0.4;
            });
            header.classList.toggle('on-light', onLight);
        }

        window.addEventListener('scroll', update, { passive: true });
        window.addEventListener('resize', update);
        update();
    })();

    // 2. Reveals (rect-based to avoid clip-path zero-area observer quirks)
    (function reveals() {
        var targets = Array.prototype.slice.call(root.querySelectorAll('[data-dm-reveal], .dm-wipe'));
        if (!targets.length) return;

        if (reduceMotion) {
            targets.forEach(function (el) { el.classList.add('is-in'); });
            return;
        }

        var ticking = false;
        function check() {
            ticking = false;
            var cutoff = window.innerHeight * 0.94;
            targets.forEach(function (el) {
                if (el.classList.contains('is-in')) return;
                if (el.getBoundingClientRect().top <= cutoff) {
                    el.classList.add('is-in');
                }
            });
        }
        function queue() {
            if (!ticking) { ticking = true; requestAnimationFrame(check); }
        }

        window.addEventListener('scroll', queue, { passive: true });
        window.addEventListener('resize', queue);
        check();
        setTimeout(check, 220);
    })();

    // 3. Connected Domain Desk — glowing wires from industry artefacts to hub (home Act 01 style)
    (function domainBoard() {
        var board = document.getElementById('domainBoard');
        var wires = document.getElementById('domainWires');
        var hub = document.getElementById('domainHub');
        if (!board || !wires || !hub) return;

        var frags = Array.prototype.slice.call(board.querySelectorAll('.dm-frag'));
        if (!frags.length) return;

        var SVGNS = 'http://www.w3.org/2000/svg';
        var wirePairs = [];

        function buildWires() {
            while (wires.firstChild) wires.removeChild(wires.firstChild);
            wirePairs = [];
            if (window.innerWidth <= 1120) return;

            var bRect = board.getBoundingClientRect();
            var hRect = hub.getBoundingClientRect();
            if (!bRect.width || !hRect.width) return;

            var hx = hRect.left - bRect.left + hRect.width / 2;
            var hy = hRect.top - bRect.top + hRect.height / 2;

            frags.forEach(function (frag, i) {
                var doc = frag.querySelector('.dm-doc') || frag;
                var dRect = doc.getBoundingClientRect();
                var fx = dRect.left - bRect.left + dRect.width / 2;
                var fy = dRect.top - bRect.top + dRect.height / 2;

                var mx = (fx + hx) / 2 + (i % 2 === 0 ? 18 : -18);
                var my = (fy + hy) / 2 + (fy < hy ? -16 : 16);
                var d = 'M' + fx.toFixed(1) + ',' + fy.toFixed(1) + ' Q' + mx.toFixed(1) + ',' + my.toFixed(1) + ' ' + hx.toFixed(1) + ',' + hy.toFixed(1);

                var base = document.createElementNS(SVGNS, 'path');
                base.setAttribute('d', d);
                base.setAttribute('class', 'dm-wire-base');
                wires.appendChild(base);

                var pulse = document.createElementNS(SVGNS, 'path');
                pulse.setAttribute('d', d);
                pulse.setAttribute('class', 'dm-wire-pulse');
                pulse.style.animationDelay = (-i * 0.55) + 's';
                wires.appendChild(pulse);

                wirePairs.push(pulse);
            });
        }

        frags.forEach(function (frag, i) {
            frag.addEventListener('mouseenter', function () {
                if (wirePairs[i]) wirePairs[i].classList.add('is-hot');
            });
            frag.addEventListener('mouseleave', function () {
                if (wirePairs[i]) wirePairs[i].classList.remove('is-hot');
            });
            frag.addEventListener('focus', function () {
                if (wirePairs[i]) wirePairs[i].classList.add('is-hot');
            });
            frag.addEventListener('blur', function () {
                if (wirePairs[i]) wirePairs[i].classList.remove('is-hot');
            });
            frag.addEventListener('click', function () {
                var targetId = frag.dataset.target;
                var card = targetId && document.getElementById(targetId);
                if (card) {
                    card.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
                }
            });
        });

        window.addEventListener('resize', buildWires);
        if (document.fonts && document.fonts.ready) {
            document.fonts.ready.then(buildWires);
        } else {
            window.addEventListener('load', buildWires);
        }
        setTimeout(buildWires, 120);
    })();

    // 4. Sector category filter
    (function sectorFilters() {
        var btns = Array.prototype.slice.call(root.querySelectorAll('.dm-filter'));
        var cards = Array.prototype.slice.call(root.querySelectorAll('.dm-card'));
        if (!btns.length || !cards.length) return;

        btns.forEach(function (btn) {
            btn.addEventListener('click', function () {
                var cat = btn.dataset.filter || 'all';
                btns.forEach(function (b) {
                    var on = b === btn;
                    b.classList.toggle('is-active', on);
                    b.setAttribute('aria-pressed', on ? 'true' : 'false');
                });
                cards.forEach(function (card) {
                    var cats = (card.dataset.cat || '').split(/\s+/);
                    var match = cat === 'all' || cats.indexOf(cat) !== -1;
                    card.classList.toggle('is-hidden', !match);
                });
            });
        });
    })();

    // 5. Pointer spotlight glow on industry & methodology cards
    Array.prototype.slice.call(root.querySelectorAll('.dm-card, .dm-step-card')).forEach(function (card) {
        card.addEventListener('pointermove', function (e) {
            var r = card.getBoundingClientRect();
            card.style.setProperty('--gx', (e.clientX - r.left) + 'px');
            card.style.setProperty('--gy', (e.clientY - r.top) + 'px');
        });
    });
})();
