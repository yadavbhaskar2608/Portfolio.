/* "Begin a dialogue", anywhere on the site: the button that is clicked grows until it covers the whole screen.
   Inside it stands the top of the Begin a Dialogue page (contact.php), so the page opens without a jump; its
   fields then come in one by one (.dl-arrive, css/dialogue.css). Look: css/site-v2.css (.od). */
(function () {
    'use strict';
    var here = /\/contact(\.php)?$/, box = null, TIME = 850;
    if (here.test(location.pathname) || !document.body.animate || !window.CSS || !CSS.supports('clip-path', 'inset(0)')) return;

    function link(e) {
        var a = e.target.closest && e.target.closest('a[href]');
        return a && a.origin === location.origin && here.test(a.pathname) && a.target !== '_blank' ? a : null;
    }
    // the page is fetched as soon as somebody reaches for the button
    var ready = false;
    function fetchAhead(e) {
        var a = !ready && link(e);
        if (!a) return;
        ready = true;
        var l = document.createElement('link');
        l.rel = 'prefetch'; l.href = a.href.split('#')[0];
        document.head.appendChild(l);
    }
    ['pointerover', 'focusin', 'touchstart'].forEach(function (n) { document.addEventListener(n, fetchAhead, { passive: true }); });

    document.addEventListener('click', function (e) {
        var a = link(e);
        if (!a || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        e.preventDefault();
        if (box) return;
        var r = a.getBoundingClientRect(), paint = getComputedStyle(a).backgroundColor;
        box = document.createElement('div');
        box.className = 'od';
        box.setAttribute('aria-hidden', 'true');
        box.innerHTML = '<div class="od-ours"><p class="dl-ask"><span>Hello.</span><em>Let us talk.</em></p></div><i></i>';
        document.body.appendChild(box);
        var W = box.clientWidth, H = box.clientHeight, cover = box.lastChild;
        // a plain link has no box of its own: it starts as an ivory one
        if (!/rgba\(.*, 0\)|transparent/.test(paint)) cover.style.background = paint;
        var px = function (v) { return Math.max(0, v).toFixed(1) + 'px'; };
        var from = 'inset(' + [r.top, W - r.right, H - r.bottom, r.left].map(px).join(' ') + ')';
        var ease = 'cubic-bezier(0.7, 0, 0.16, 1)';
        box.animate([{ clipPath: from }, { clipPath: 'inset(0px 0px 0px 0px)' }], { duration: TIME, easing: ease, fill: 'both' });
        cover.animate([{ opacity: 1 }, { opacity: 1, offset: 0.35 }, { opacity: 0 }], { duration: TIME, easing: 'linear', fill: 'both' });
        box.querySelector('.dl-ask').animate([{ opacity: 0, transform: 'translateY(40px)' }, { opacity: 1, transform: 'none' }], { duration: 500, delay: TIME - 430, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'both' });
        setTimeout(function () {
            try { sessionStorage.setItem('bb-dialogue', '1'); } catch (err) { /* it simply opens */ }
            location.href = a.href;
        }, TIME + 80);
    }, true);

    // coming back with the browser's back button: the page is as it was
    window.addEventListener('pageshow', function (e) { if (e.persisted && box) { box.remove(); box = null; } });
})();
