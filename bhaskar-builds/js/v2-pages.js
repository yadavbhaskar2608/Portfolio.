/* Garage + Talent First pages */
(function () {
    'use strict';
    var main = document.querySelector('main.v2p');
    if (!main) return;
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var hasIO = 'IntersectionObserver' in window;

    /* ---------- scroll-in reveal + count-up ---------- */
    function countUp(el) {
        var end = parseInt(el.getAttribute('data-count'), 10) || 0;
        if (reduce || end === 0) { el.textContent = end; return; }
        var start = null, dur = 1400;
        function tick(t) {
            if (start === null) start = t;
            var p = Math.min(1, (t - start) / dur);
            el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3)));
            if (p < 1) requestAnimationFrame(tick);
        }
        requestAnimationFrame(tick);
    }
    var items = Array.prototype.slice.call(main.querySelectorAll('.v2p-in'));
    if (hasIO && !reduce) {
        main.classList.add('is-js');
        // siblings that appear together come in one after another
        items.forEach(function (el) {
            var sibs = Array.prototype.filter.call(el.parentNode.children, function (c) { return c.classList.contains('v2p-in'); });
            el.style.setProperty('--delay', (Math.min(sibs.indexOf(el), 5) * 0.08) + 's');
        });
        var io = new IntersectionObserver(function (entries) {
            entries.forEach(function (en) {
                if (!en.isIntersecting) return;
                en.target.classList.add('is-seen');
                Array.prototype.forEach.call(en.target.querySelectorAll('[data-count]'), countUp);
                io.unobserve(en.target);
            });
        }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });
        items.forEach(function (el) { io.observe(el); });
    } else {
        Array.prototype.forEach.call(main.querySelectorAll('[data-count]'), function (el) { el.textContent = el.getAttribute('data-count'); });
    }

    /* ---------- Garage: stage tabs (auto-advance when the bar fills, click or arrow keys to pick) ---------- */
    var bench = document.getElementById('gxSteps');
    if (bench) {
        var tabs = Array.prototype.slice.call(bench.querySelectorAll('.gx-tab'));
        var panels = Array.prototype.slice.call(bench.querySelectorAll('.gx-panel'));
        var current = 0;
        function select(i, focus) {
            current = (i + tabs.length) % tabs.length;
            tabs.forEach(function (t, k) {
                var on = k === current;
                t.classList.toggle('is-on', on);
                t.setAttribute('aria-selected', on ? 'true' : 'false');
                t.tabIndex = on ? 0 : -1;
                // restart the bar animation
                var bar = t.querySelector('.gx-tab-bar i');
                if (on && bar) { bar.style.animation = 'none'; void bar.offsetWidth; bar.style.animation = ''; }
            });
            panels.forEach(function (p, k) {
                p.hidden = k !== current;
                p.classList.toggle('is-on', k === current);
            });
            if (focus) tabs[current].focus();
            // keep the active tab visible in the sideways strip on small screens
            var strip = tabs[current].parentNode;
            if (strip.scrollWidth > strip.clientWidth) {
                strip.scrollTo({ left: tabs[current].offsetLeft - 10, behavior: reduce ? 'auto' : 'smooth' });
            }
        }
        tabs.forEach(function (t, i) {
            t.tabIndex = i === 0 ? 0 : -1;
            t.addEventListener('click', function () { select(i); });
            t.addEventListener('keydown', function (e) {
                if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); select(current + 1, true); }
                else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); select(current - 1, true); }
                else if (e.key === 'Home') { e.preventDefault(); select(0, true); }
                else if (e.key === 'End') { e.preventDefault(); select(tabs.length - 1, true); }
            });
            var bar = t.querySelector('.gx-tab-bar i');
            if (bar && !reduce) bar.addEventListener('animationend', function () { if (i === current) select(current + 1); });
        });
        // the timer only runs while the section is on screen
        if (hasIO && !reduce) {
            new IntersectionObserver(function (entries) {
                bench.classList.toggle('is-live', entries[0].isIntersecting);
            }, { threshold: 0.35 }).observe(bench);
        }
    }

    /* ---------- Garage: road fills with scroll ---------- */
    var road = document.getElementById('gxRoadList');
    if (road) {
        var stops = Array.prototype.slice.call(road.querySelectorAll('.gx-stop'));
        var ticking = false;
        function update() {
            ticking = false;
            var r = road.getBoundingClientRect();
            var vh = window.innerHeight;
            // 0 when the list's top reaches 80% of the screen, 1 when its bottom reaches 45%
            var p = (vh * 0.8 - r.top) / Math.max(1, (r.height + vh * 0.35));
            p = Math.min(1, Math.max(0, p));
            road.style.setProperty('--gx-fill', p.toFixed(3));
            stops.forEach(function (s, i) { s.classList.toggle('is-on', p >= i / stops.length + 0.02 || p === 1); });
        }
        function queue() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }
        if (reduce) {
            road.style.setProperty('--gx-fill', '1');
            stops.forEach(function (s) { s.classList.add('is-on'); });
        } else {
            window.addEventListener('scroll', queue, { passive: true });
            window.addEventListener('resize', queue);
            update();
        }
    }

    /* ---------- Talent First: the badge types a new role, stamps it, then clears ---------- */
    var roleEl = document.getElementById('tfRole');
    if (roleEl && !reduce) {
        var badge = roleEl.closest('.tf-badge');
        var roles = ['Full-Stack Developer', 'UI/UX Designer', 'Sales', 'Performance Marketing', 'Operations', 'Problem Solver', 'Future Teammate'];
        var r = 0, n = roles[0].length, typing = false;
        function step() {
            var word = roles[r];
            if (typing) {
                n++;
                roleEl.textContent = word.slice(0, n);
                if (n >= word.length) {
                    typing = false;
                    badge.classList.remove('is-stamped'); void badge.offsetWidth; badge.classList.add('is-stamped');
                    return setTimeout(step, 2600);
                }
                return setTimeout(step, 70 + Math.random() * 60);
            }
            n--;
            roleEl.textContent = word.slice(0, Math.max(0, n));
            if (n <= 0) {
                r = (r + 1) % roles.length;
                typing = true;
                badge.classList.remove('is-stamped');
                return setTimeout(step, 350);
            }
            return setTimeout(step, 35);
        }
        badge.classList.add('is-stamped');
        setTimeout(step, 2600);
    }

    /* ---------- Talent First: application modal + form ---------- */
    var modal = document.getElementById('careerApplication');
    var form = document.getElementById('careerApplicationForm');
    if (modal && form) {
        var roleInput = document.getElementById('applicationRole');
        var status = document.getElementById('careerFormStatus');
        var submit = form.querySelector('[type="submit"]');
        var lastLink = null;

        // the badge beside the form: name and role fill in as the visitor types
        var pass = document.getElementById('tfPass');
        var passName = document.getElementById('tfPassName'), passRole = document.getElementById('tfPassRole');
        var nameInput = document.getElementById('applicantName');
        var cvInput = document.getElementById('applicantCv'), dropName = document.getElementById('tfDropName');
        function paintPass() {
            if (!pass) return;
            var first = nameInput.value.trim().split(/\s+/)[0];
            passName.textContent = first || 'You';
            passName.style.fontSize = first.length > 8 ? Math.max(0.9, 1.9 * 8.5 / first.length).toFixed(2) + 'rem' : '';
            passRole.textContent = roleInput.value;
            var f = cvInput.files && cvInput.files[0];
            dropName.textContent = f ? f.name : 'Choose a file or drop it here';
            dropName.parentNode.classList.toggle('has-file', !!f);
        }
        nameInput.addEventListener('input', paintPass);
        cvInput.addEventListener('change', paintPass);
        roleInput.addEventListener('input', function () { roleInput.setCustomValidity(''); paintPass(); });

        function openForm(link) {
            lastLink = link;
            roleInput.value = link.getAttribute('data-career-role') || '';
            // a role from the list is fixed; "Introduce yourself" leaves it blank, to be filled in
            var open = roleInput.value === '';
            roleInput.readOnly = !open;
            roleInput.setCustomValidity('');
            if (pass) pass.classList.remove('is-stamped');
            paintPass();
            status.textContent = '';
            status.className = 'tf-status';
            modal.classList.add('is-open');
            modal.setAttribute('aria-hidden', 'false');
            document.body.classList.add('career-modal-open');
            setTimeout(function () { (open ? roleInput : nameInput).focus(); }, 120);
        }
        function closeForm() {
            modal.classList.remove('is-open');
            modal.setAttribute('aria-hidden', 'true');
            document.body.classList.remove('career-modal-open');
            if (lastLink) lastLink.focus();
        }
        Array.prototype.forEach.call(document.querySelectorAll('[data-career-role]'), function (link) {
            link.addEventListener('click', function (e) { e.preventDefault(); openForm(link); });
        });
        Array.prototype.forEach.call(modal.querySelectorAll('[data-career-modal-close]'), function (b) {
            b.addEventListener('click', closeForm);
        });
        document.addEventListener('keydown', function (e) {
            if (!modal.classList.contains('is-open')) return;
            if (e.key === 'Escape') { closeForm(); return; }
            // keep Tab inside the dialog
            if (e.key === 'Tab') {
                var f = Array.prototype.filter.call(modal.querySelectorAll('.tf-modal-panel button, .tf-modal-panel input:not([readonly]), .tf-modal-panel textarea'), function (el) { return !el.disabled; });
                if (!f.length) return;
                var first = f[0], last = f[f.length - 1];
                if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
                else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
            }
        });

        form.addEventListener('submit', function (e) {
            e.preventDefault();
            var chosen = roleInput.value.trim();
            if (!chosen) {
                roleInput.setCustomValidity('Please enter the position you want.');
                roleInput.reportValidity();
                return;
            }
            roleInput.value = chosen;
            submit.disabled = true;
            submit.innerHTML = 'Submitting&hellip;';
            status.textContent = 'Uploading your CV and sending the application…';
            status.className = 'tf-status';
            fetch(form.action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } })
                .then(function (res) {
                    return res.json().catch(function () { return {}; }).then(function (data) {
                        if (!res.ok || !data.success) throw new Error(data.message || 'The application could not be sent. Please try again.');
                        return data;
                    });
                })
                .then(function (data) {
                    if (pass) pass.classList.add('is-stamped');
                    form.reset();
                    dropName.textContent = 'Choose a file or drop it here';
                    dropName.parentNode.classList.remove('has-file');
                    roleInput.value = chosen;
                    status.textContent = data.message;
                    status.className = 'tf-status is-success';
                })
                .catch(function (err) {
                    status.textContent = err.message;
                    status.className = 'tf-status is-error';
                })
                .then(function () {
                    submit.disabled = false;
                    submit.innerHTML = 'Submit application <span aria-hidden="true">&rarr;</span>';
                });
        });
    }
})();

/* Privacy policy: the contents list follows the section you are reading */
(function () {
    'use strict';
    var toc = document.getElementById('ppToc');
    if (!toc) return;
    var links = Array.prototype.slice.call(toc.querySelectorAll('a'));
    var secs = links.map(function (a) { return document.querySelector(a.getAttribute('href')); }).filter(Boolean);
    function update() {
        var line = window.innerHeight * 0.35, cur = 0;
        secs.forEach(function (s, i) { if (s.getBoundingClientRect().top <= line) cur = i; });
        links.forEach(function (a, i) {
            a.classList.toggle('is-on', i === cur);
            if (i === cur) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
        });
        var first = secs[0].getBoundingClientRect(), last = secs[secs.length - 1].getBoundingClientRect();
        var total = last.bottom - first.top - window.innerHeight * 0.5;
        var p = Math.min(1, Math.max(0, (line - first.top) / Math.max(1, total)));
        toc.style.setProperty('--pp-p', p.toFixed(3));
    }
    // eight sections: cheap enough to measure straight from the scroll event
    var queue = update;
    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', queue);
    // opening the page on a section link jumps after this script runs
    window.addEventListener('load', queue);
    window.addEventListener('hashchange', queue);
    setTimeout(queue, 300);
    update();
})();

/* AI Garage belt: each box turns from raw to done exactly where it crosses the beam */
(function () {
    'use strict';
    var line = document.querySelector('.gx-line');
    var beam = line && line.querySelector('.gx-gate-beam');
    if (!line || !beam) return;
    var items = Array.prototype.slice.call(line.querySelectorAll('.gx-item'));
    var gate = line.querySelector('.gx-gate');
    // a black and white copy of every card, shown only between the posts of the machine
    items.forEach(function (it) {
        Array.prototype.slice.call(it.querySelectorAll('.gx-face')).forEach(function (f) {
            var c = f.cloneNode(true);
            c.classList.add('is-mono');
            it.appendChild(c);
        });
    });
    line.classList.add('is-wipe');
    var running = false, raf = 0;

    function frame() {
        var b = beam.getBoundingClientRect();
        var bx = b.left + b.width / 2;
        var g = gate.getBoundingClientRect(), gi = g.left + 10, go = g.right - 10;
        items.forEach(function (it) {
            if (it.offsetParent === null) return;  // hidden on phones
            var r = it.getBoundingClientRect();
            var cut = Math.min(r.width, Math.max(0, bx - r.left));
            it.style.setProperty('--cut', cut.toFixed(1) + 'px');
            it.style.setProperty('--mi', Math.min(r.width, Math.max(0, gi - r.left)).toFixed(1) + 'px');
            it.style.setProperty('--mo', Math.min(r.width, Math.max(0, go - r.left)).toFixed(1) + 'px');
            it.style.setProperty('--seam', cut > 0 && cut < r.width ? '1' : '0');
        });
        if (running) raf = requestAnimationFrame(frame);
    }
    function start() { if (!running) { running = true; raf = requestAnimationFrame(frame); } }
    function stop() { running = false; cancelAnimationFrame(raf); }

    // only work while the belt is on screen
    if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (en) { if (en[0].isIntersecting) start(); else stop(); }).observe(line);
    } else {
        start();
    }
    window.addEventListener('resize', frame);
    frame();
})();
