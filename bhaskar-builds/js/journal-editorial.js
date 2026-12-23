/* Notes & Notions listing (both designs): reveals, in-place filtering and paging,
   search shortcut, go-to page, newsletter, design switch, and each design's details. */
(function () {
    'use strict';
    var doc = document;
    var root = doc.documentElement;
    root.classList.add('jx-js');
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var main = doc.querySelector('main.px, main.st');

    /* ---------- scroll-in reveal ---------- */
    var io = ('IntersectionObserver' in window) ? new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
            if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
        });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 }) : null;

    function reveal(scope) {
        var items = (scope || doc).querySelectorAll('[data-reveal]:not(.is-in)');
        var lastTop = null, step = 0;
        items.forEach(function (el) {
            var top = Math.round(el.getBoundingClientRect().top / 40);
            step = top === lastTop ? step + 1 : 0;
            lastTop = top;
            el.style.setProperty('--rd', Math.min(step, 4) * 0.09 + 's');
            if (!io || reduce) { el.classList.add('is-in'); } else { io.observe(el); }
        });
    }
    reveal();

    /* ---------- "/" focuses the search ---------- */
    doc.addEventListener('keydown', function (e) {
        if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
        var t = e.target;
        if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
        var s = doc.getElementById('jxSearch');
        if (s) { e.preventDefault(); s.focus(); s.select(); }
    });

    /* ---------- in-place navigation for filters, search and pages ---------- */
    var busy = false;
    function feed() { return doc.querySelector('[data-jx-feed]'); }

    function load(url, push) {
        var box = feed();
        if (!box || busy || !window.fetch || !window.DOMParser) { window.location.href = url; return; }
        busy = true;
        box.classList.add('is-loading');
        fetch(url, { credentials: 'same-origin', headers: { 'X-Requested-With': 'fetch' } })
            .then(function (r) { if (!r.ok) throw new Error(r.status); return r.text(); })
            .then(function (html) {
                var next = new DOMParser().parseFromString(html, 'text/html').querySelector('[data-jx-feed]');
                if (!next) throw new Error('no feed');
                box.innerHTML = next.innerHTML;
                if (push) history.pushState({ jx: 1 }, '', url);
                syncSwitch();
                reveal(box);
                initRail();
                initPages();
                window.dispatchEvent(new Event('scroll'));
                var y = box.getBoundingClientRect().top + window.pageYOffset - 20;
                if (Math.abs(window.pageYOffset - y) > 40 && push !== null) window.scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' });
            })
            .catch(function () { window.location.href = url; })
            .then(function () { busy = false; box.classList.remove('is-loading'); });
    }

    doc.addEventListener('click', function (e) {
        var a = e.target.closest && e.target.closest('a[data-jx-nav]');
        if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        load(a.href, true);
    });

    function formUrl(form) {
        var params = new URLSearchParams(new FormData(form));
        params.forEach(function (v, k) { if (v === '') params.delete(k); });
        var q = params.toString();
        return form.action.split('#')[0].split('?')[0] + (q ? '?' + q : '') + '#jxFeed';
    }

    doc.addEventListener('submit', function (e) {
        var f = e.target;
        if (f.matches('[data-jx-search]')) {
            e.preventDefault();
            var input = f.querySelector('input[name="q"]');
            if (input) input.value = input.value.trim();
            if (input && input.value.length === 1) { input.focus(); return; }
            load(formUrl(f), true);
        } else if (f.matches('[data-jx-goto]')) {
            e.preventDefault();
            var field = f.querySelector('input[name="page"]');
            var max = parseInt(f.getAttribute('data-max'), 10) || 1;
            var n = parseInt(field.value, 10);
            if (!n || n < 1 || n > max) {
                f.classList.remove('is-bad');
                void f.offsetWidth;
                f.classList.add('is-bad');
                field.setAttribute('aria-invalid', 'true');
                field.focus();
                return;
            }
            field.removeAttribute('aria-invalid');
            load(formUrl(f), true);
        } else if (f.matches('[data-jx-news]')) {
            e.preventDefault();
            subscribe(f);
        }
    });

    window.addEventListener('popstate', function () { load(window.location.href, null); });

    /* the switch keeps the current filters when changing design */
    function syncSwitch() {
        doc.querySelectorAll('.jx-switch-b[data-look]').forEach(function (b) {
            var u = new URL(window.location.href);
            u.hash = '';
            u.searchParams.set('look', b.getAttribute('data-look'));
            b.href = u.toString();
        });
    }
    doc.addEventListener('click', function (e) {
        var b = e.target.closest && e.target.closest('.jx-switch-b[data-look]');
        if (!b) return;
        doc.cookie = 'nn_look=' + b.getAttribute('data-look') + ';path=/;max-age=31536000;samesite=lax';
    });

    /* ---------- newsletter (real request to subscribe-newsletter.php) ---------- */
    function subscribe(f) {
        var email = f.querySelector('input[type="email"]');
        var status = f.querySelector('.jx-news-status');
        var btn = f.querySelector('button[type="submit"]');
        function say(msg, bad) { status.textContent = msg; status.classList.toggle('is-bad', !!bad); }
        var v = (email.value || '').trim();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) { say('Please enter a valid email address.', true); email.focus(); return; }
        btn.disabled = true;
        say('Subscribing…');
        fetch(f.action, { method: 'POST', body: new FormData(f), credentials: 'same-origin', headers: { 'Accept': 'application/json' } })
            .then(function (r) { return r.json().catch(function () { return { success: false }; }); })
            .then(function (d) {
                if (d && d.success) { say(d.message || 'You are on the list. Thank you.'); f.reset(); }
                else { say((d && d.message) || 'Something went wrong. Please try again.', true); }
            })
            .catch(function () { say('Could not reach the server. Please try again.', true); })
            .then(function () { btn.disabled = false; });
    }

    /* ---------- Press: headline reveal, cursor readout, rail ---------- */
    function initRail() {
        var track = doc.querySelector('[data-rail-track]');
        if (!track || track.dataset.ready) return;
        track.dataset.ready = '1';
        var sec = track.closest('.px-rail');
        sec.querySelectorAll('[data-rail]').forEach(function (b) {
            b.addEventListener('click', function () {
                var item = track.querySelector('.px-rail-item');
                var w = item ? item.getBoundingClientRect().width : 300;
                track.scrollBy({ left: w * parseInt(b.getAttribute('data-rail'), 10), behavior: reduce ? 'auto' : 'smooth' });
            });
        });
        var down = false, startX = 0, startL = 0, moved = false;
        track.addEventListener('pointerdown', function (e) {
            if (e.pointerType !== 'mouse') return;
            down = true; moved = false; startX = e.clientX; startL = track.scrollLeft;
        });
        window.addEventListener('pointermove', function (e) {
            if (!down) return;
            var dx = e.clientX - startX;
            if (!moved && Math.abs(dx) > 5) { moved = true; track.classList.add('is-drag'); }
            if (moved) track.scrollLeft = startL - dx;
        });
        window.addEventListener('pointerup', function () {
            if (!down) return;
            down = false;
            setTimeout(function () { track.classList.remove('is-drag'); }, 0);
        });
    }

    if (main && main.classList.contains('px')) {
        requestAnimationFrame(function () { requestAnimationFrame(function () { main.classList.add('is-ready'); }); });
        var cover = doc.getElementById('pxCover') || doc.querySelector('.pa-head');
        var xy = doc.getElementById('pxXY');
        if (cover && xy && window.matchMedia('(pointer: fine)').matches) {
            cover.addEventListener('pointermove', function (e) {
                var r = cover.getBoundingClientRect();
                xy.textContent = 'x ' + ((e.clientX - r.left) / r.width).toFixed(3) + ' / y ' + ((e.clientY - r.top) / r.height).toFixed(3);
            });
            cover.addEventListener('pointerleave', function () { xy.textContent = 'x 0.000 / y 0.000'; });
        }
        initRail();
    }


    /* ---------- Press archive: the rising column of page numbers ----------
       It drifts on its own; with the cursor on it the mouse wheel scrolls the numbers
       (not the page), and on touch screens it can be dragged. */
    var pagesRun = 0;
    function initPages() {
        var nav = doc.querySelector('.pv-pages');
        if (!nav || nav.dataset.ready) return;
        nav.dataset.ready = '1';
        var win = nav.querySelector('.pv-pages-win');
        var track = nav.querySelector('.pv-pages-track');
        track.classList.add('is-js');
        var run = ++pagesRun;
        var pos = 0, hover = false, drag = null, last = 0;
        var speed = reduce ? 0 : 34; // px per second
        function vertical() { return getComputedStyle(track).flexDirection === 'column'; }
        function half() { return (vertical() ? track.scrollHeight : track.scrollWidth) / 2; }
        function wrap() { var h = half(); if (h > 0) { pos = pos % h; if (pos > 0) pos -= h; } }
        function paint() { track.style.transform = vertical() ? 'translate3d(0,' + pos + 'px,0)' : 'translate3d(' + pos + 'px,0,0)'; }
        function tick(t) {
            if (run !== pagesRun || !doc.body.contains(track)) return;
            var dt = last ? Math.min(0.05, (t - last) / 1000) : 0;
            last = t;
            if (!hover && !drag) { pos -= speed * dt; wrap(); paint(); }
            requestAnimationFrame(tick);
        }
        requestAnimationFrame(tick);
        nav.addEventListener('mouseenter', function () { hover = true; });
        nav.addEventListener('mouseleave', function () { hover = false; });
        nav.addEventListener('focusin', function () { hover = true; });
        nav.addEventListener('focusout', function () { hover = false; });
        win.addEventListener('wheel', function (e) {
            e.preventDefault();
            var d = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
            if (e.deltaMode === 1) d *= 32;
            pos -= d; wrap(); paint();
        }, { passive: false });
        win.addEventListener('pointerdown', function (e) {
            if (e.pointerType === 'mouse') return;
            drag = { x: e.clientX, y: e.clientY, p: pos, moved: false };
        });
        win.addEventListener('pointermove', function (e) {
            if (!drag) return;
            var d = vertical() ? e.clientY - drag.y : e.clientX - drag.x;
            if (Math.abs(d) > 4) drag.moved = true;
            pos = drag.p + d; wrap(); paint();
        });
        function end() { setTimeout(function () { drag = null; }, 0); }
        win.addEventListener('pointerup', end);
        win.addEventListener('pointercancel', end);
        win.addEventListener('click', function (e) { if (drag && drag.moved) { e.preventDefault(); e.stopPropagation(); } }, true);
    }
    initPages();

    /* ---------- article page: progress, contents, copy link ---------- */
    var prose = doc.getElementById('npProse');
    if (prose) {
        var prog = doc.getElementById('npProgress');
        var pct = doc.getElementById('jaPct');
        var ring = doc.querySelector('.sa-ring');
        var toc = doc.getElementById('jaToc');
        var heads = [].slice.call(prose.querySelectorAll('h2'));
        var links = [];
        if (toc && heads.length > 1) {
            var ol = toc.querySelector('ol');
            heads.forEach(function (h, i) {
                if (!h.id) h.id = 'section-' + (i + 1);
                var li = doc.createElement('li');
                var a = doc.createElement('a');
                a.href = '#' + h.id;
                a.textContent = h.textContent.trim();
                li.appendChild(a);
                ol.appendChild(li);
                links.push(a);
            });
            toc.hidden = false;
        }
        var t2 = false;
        var upd = function () {
            t2 = false;
            var r = prose.getBoundingClientRect();
            var total = r.height - window.innerHeight * 0.6;
            var p = total > 0 ? Math.min(1, Math.max(0, -r.top / total)) : 1;
            if (prog) prog.style.setProperty('--p', p.toFixed(4));
            if (ring) ring.style.setProperty('--p', p.toFixed(4));
            if (pct) pct.textContent = Math.round(p * 100);
            if (links.length) {
                var on = -1;
                heads.forEach(function (h, i) { if (h.getBoundingClientRect().top < window.innerHeight * 0.3) on = i; });
                links.forEach(function (a, i) { a.classList.toggle('is-on', i === on); });
            }
        };
        window.addEventListener('scroll', function () { if (!t2) { t2 = true; requestAnimationFrame(upd); } }, { passive: true });
        window.addEventListener('resize', upd);
        upd();

        var copy = doc.getElementById('npCopy');
        if (copy) {
            copy.addEventListener('click', function () {
                var done = function () {
                    copy.classList.add('is-done');
                    copy.setAttribute('aria-label', 'Link copied');
                    setTimeout(function () { copy.classList.remove('is-done'); copy.setAttribute('aria-label', 'Copy link'); }, 1800);
                };
                var url = window.location.href.replace(/([?&])look=[^&#]*&?/, '$1').replace(/[?&](#|$)/, '$1');
                if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(url).then(done, done); } else { done(); }
            });
        }
    }

    /* ---------- gentle scroll parallax (Press bleed picture, Studio scene) ---------- */
    if (!reduce && main) {
        var ticking = false;
        var scene = doc.querySelector('.st-scene');
        function para() {
            ticking = false;
            var vh = window.innerHeight;
            if (scene) {
                var p = Math.max(0, Math.min(1, window.pageYOffset / vh));
                scene.style.setProperty('--sy', p.toFixed(3));
            }
            // Press archive: the left picture drifts up, the right one drifts down
            doc.querySelectorAll('[data-drift]').forEach(function (img) {
                var r = img.parentNode.getBoundingClientRect();
                if (r.bottom < -100 || r.top > vh + 100) return;
                var c = Math.max(-1, Math.min(1, (r.top + r.height / 2 - vh / 2) / vh));
                img.style.setProperty('--py', ((img.getAttribute('data-drift') === 'up' ? c : -c) * 7).toFixed(2) + '%');
            });
            doc.querySelectorAll('.t-bleed .px-img').forEach(function (el) {
                var r = el.getBoundingClientRect();
                if (r.bottom < 0 || r.top > vh) return;
                var c = (r.top + r.height / 2 - vh / 2) / vh;
                el.style.setProperty('--py', (c * -60).toFixed(1) + 'px');
            });
        }
        window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(para); } }, { passive: true });
        para();
    }
})();

/* page numbers: the dots open the hidden ones */
document.addEventListener('click', function (e) {
    var dots = e.target.closest && e.target.closest('[data-pv-dots]');
    if (!dots) return;
    var list = dots.closest('ol'), hidden = dots.parentNode.nextElementSibling;
    list.classList.add('is-all');
    var link = hidden && hidden.querySelector('a');
    if (link) link.focus({ preventScroll: true });
});
