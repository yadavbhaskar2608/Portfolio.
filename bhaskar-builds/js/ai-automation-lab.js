/**
 * AI & Automation Lab — cinematic robot jump reel + scrub slider
 */
(function () {
    'use strict';

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

    // Platform positions as % of stage (match CSS --px/--py)
    const PLATS = [
        { x: 12, y: 72 },
        { x: 34, y: 54 },
        { x: 56, y: 68 },
        { x: 74, y: 46 },
        { x: 88, y: 62 }
    ];

    // ---------- Reveal ----------
    const revealEls = document.querySelectorAll('.lab-reveal');
    if (revealEls.length && 'IntersectionObserver' in window) {
        const obs = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (!entry.isIntersecting) return;
                    entry.target.classList.add('is-visible');
                    obs.unobserve(entry.target);
                });
            },
            { threshold: 0.15 }
        );
        revealEls.forEach((el) => obs.observe(el));
    } else {
        revealEls.forEach((el) => el.classList.add('is-visible'));
    }

    // ---------- Intro orbit: rotate on scroll ----------
    const openSection = document.getElementById('labOpen');
    const orbit = document.getElementById('labOrbit');
    if (openSection && orbit) {
        let orbitTick = false;

        const updateOrbit = () => {
            orbitTick = false;
            if (prefersReducedMotion.matches) {
                orbit.style.setProperty('--spin', '0deg');
                orbit.style.transform = 'rotateX(18deg) rotateZ(0deg)';
                return;
            }
            const rect = openSection.getBoundingClientRect();
            const view = window.innerHeight || 1;
            // 0 when section enters, 1 when it leaves
            const p = Math.min(Math.max((view - rect.top) / (view + rect.height), 0), 1);
            // Gentle orbit — full 360 flipped labels mid-scroll; keep motion readable
            const spin = p * 140 - 20;
            const tilt = 16 + p * 8;
            orbit.style.setProperty('--spin', spin.toFixed(2) + 'deg');
            orbit.style.transform =
                'rotateX(' + tilt.toFixed(2) + 'deg) rotateZ(' + spin.toFixed(2) + 'deg)';
        };

        const requestOrbit = () => {
            if (orbitTick) return;
            orbitTick = true;
            requestAnimationFrame(updateOrbit);
        };

        window.addEventListener('scroll', requestOrbit, { passive: true });
        window.addEventListener('resize', requestOrbit);
        updateOrbit();
    }

    // ---------- Play button scrolls into reel ----------
    const playBtn = document.getElementById('labPlayBtn');
    const reel = document.getElementById('labReel');
    if (playBtn && reel) {
        playBtn.addEventListener('click', () => {
            const top = reel.getBoundingClientRect().top + window.scrollY + 8;
            window.scrollTo({ top, behavior: prefersReducedMotion.matches ? 'auto' : 'smooth' });
        });
    }

    // ---------- Meeting walk + touch capabilities ----------
    const meetTrack = document.getElementById('labMeetTrack');
    const meetBoard = document.getElementById('labMeetBoard');
    const meetMan = document.getElementById('labMeetMan');
    const meetCap = document.getElementById('labMeetCaption');
    const meetCapNum = document.getElementById('labMeetCapNum');
    const meetCapLabel = document.getElementById('labMeetCapLabel');
    const meetCapText = document.getElementById('labMeetCapText');
    const meetTiles = Array.from(document.querySelectorAll('.lab-meet-tiles [data-tile]'));
    const meetPath = document.getElementById('labMeetPath');
    const meetLight = document.getElementById('labMeetLight');
    const meetThoughtCard = document.getElementById('labMeetThoughtCard');
    const meetThoughtText = document.getElementById('labMeetThoughtText');

    const WALK_THOUGHTS = [
        {
            num: '01',
            label: 'In his mind',
            thought: 'Handoffs',
            text: 'Teams are stuck in manual steps — every handoff costs time and clarity.'
        },
        {
            num: '02',
            label: 'In his mind',
            thought: 'Start?',
            text: 'There are too many processes. He needs one safe, high-ROI place to begin.'
        },
        {
            num: '03',
            label: 'In his mind',
            thought: 'ROI',
            text: 'Leadership wants numbers — time saved, accuracy, and a path that proves value.'
        },
        {
            num: '04',
            label: 'In his mind',
            thought: 'Safe AI?',
            text: 'He wants intelligence in the workflow — with checkpoints, not blind automation.'
        }
    ];

    // After arrival: touching each capability
    const MEET_CAPS = [
        {
            num: '01',
            label: 'Process automation',
            text: 'Replace manual handoffs with intelligent steps that classify, route and complete routine work.'
        },
        {
            num: '02',
            label: 'Custom assistants',
            text: 'Role-aware copilots that draft, summarise, search and suggest the next best action.'
        },
        {
            num: '03',
            label: 'Document intelligence',
            text: 'Extract fields, validate data and push structured results into CRM, ERP or ops tools.'
        },
        {
            num: '04',
            label: 'Decision signals',
            text: 'Prioritisation, risk flags and forecasts so leaders act earlier — with logic you can audit.'
        }
    ];

    // Point angle per tile (SVG arm rotate): top row higher, bottom row lower
    const POINT_ANGLE = ['-62deg', '-48deg', '-28deg', '-18deg'];

    if (meetTrack && meetMan) {
        let meetTick = false;
        let meetScene = '';
        let thoughtIndex = -1;

        const lerp = (a, b, t) => a + (b - a) * t;
        const clamp01 = (n) => Math.min(Math.max(n, 0), 1);
        const smoothstep = (t) => t * t * (3 - 2 * t);

        const applyBottom = (num, label, text, key) => {
            if (key === meetScene) return;
            meetScene = key;

            const apply = () => {
                if (meetCapNum) meetCapNum.textContent = num;
                if (meetCapLabel) meetCapLabel.textContent = label;
                if (meetCapText) meetCapText.textContent = text;
                if (meetCap) {
                    meetCap.classList.remove('is-swap');
                    meetCap.classList.add('is-pulse');
                    setTimeout(() => meetCap.classList.remove('is-pulse'), 450);
                }
            };

            if (prefersReducedMotion.matches || !meetCap) {
                apply();
            } else {
                meetCap.classList.add('is-swap');
                setTimeout(apply, 160);
            }
        };

        const setThoughtCard = (index, thinking) => {
            meetMan.classList.toggle('is-thinking', !!thinking);

            if (!thinking || index < 0) {
                thoughtIndex = -1;
                return;
            }

            const item = WALK_THOUGHTS[index];
            if (!item) return;

            if (index !== thoughtIndex && meetThoughtText && meetThoughtCard) {
                const swap = () => {
                    meetThoughtText.textContent = item.thought;
                    meetThoughtCard.classList.remove('is-swap');
                };
                if (prefersReducedMotion.matches || thoughtIndex < 0) {
                    swap();
                } else {
                    meetThoughtCard.classList.add('is-swap');
                    setTimeout(swap, 160);
                }
                thoughtIndex = index;
            }

            applyBottom(item.num, item.label, item.text, 'walk-' + index);
        };

        const setTouch = (tileIndex) => {
            meetTiles.forEach((tile) => {
                const n = Number(tile.getAttribute('data-tile'));
                const on = tileIndex >= 0 && n === tileIndex;
                const lit = tileIndex >= 0 && n <= tileIndex;
                tile.classList.toggle('is-touch', on);
                tile.classList.toggle('is-on', lit);
            });

            if (tileIndex >= 0) {
                meetMan.classList.add('is-point');
                meetMan.style.setProperty('--point', POINT_ANGLE[tileIndex] || '-40deg');
                const cap = MEET_CAPS[tileIndex];
                if (cap) applyBottom(cap.num, cap.label, cap.text, 'touch-' + tileIndex);
            } else {
                meetMan.classList.remove('is-point');
                meetMan.style.removeProperty('--point');
            }
        };

        // Place man so the pointing hand meets the board's left edge
        const getArriveX = () => {
            const stage = meetMan.parentElement;
            if (!stage || !meetBoard) return window.innerWidth <= 900 ? 52 : 72;
            const stageW = Math.max(stage.offsetWidth, 1);
            const manW = meetMan.offsetWidth || stageW * 0.12;
            // Hand sits near the right of the SVG; pointing reaches just past the body
            const handReach = manW * 0.92;
            // offsetLeft ignores CSS transforms — stays stable while the board animates
            const targetLeft = meetBoard.offsetLeft - handReach;
            const pct = (targetLeft / stageW) * 100;
            return Math.min(Math.max(pct, 28), 78);
        };

        const updateMeet = () => {
            meetTick = false;
            const rect = meetTrack.getBoundingClientRect();
            const travel = Math.max(rect.height - window.innerHeight, 1);
            const p = clamp01(-rect.top / travel);
            const isMobile = window.innerWidth <= 900;

            const walkStartX = 4;
            const arriveX = getArriveX();
            // Approach just short of the board, then step in for the touch
            const walkEndX = Math.max(walkStartX + 8, arriveX - (isMobile ? 6 : 8));

            let mx = walkStartX;
            let ms = isMobile ? 0.98 : 1;
            let mry = isMobile ? 10 : 12;
            let boardO = 0.45;
            let boardX = 0;
            let boardRy = -14;
            let boardSc = 0.95;
            let pathW = 14;
            let light = 0.1;
            let walking = false;
            let tileIndex = -1;

            // Phase A: walk + one thought card at a time
            if (p < 0.36) {
                const t = smoothstep(p / 0.36);
                mx = lerp(walkStartX, walkEndX, t);
                ms = lerp(isMobile ? 1.02 : 1.04, 0.9, t);
                mry = lerp(isMobile ? 12 : 14, 4, t);
                walking = t > 0.03 && t < 0.97;
                boardO = lerp(0.4, 0.95, t);
                boardRy = lerp(-16, -12, t);
                pathW = lerp(10, Math.min(walkEndX + 12, 88), t);
                light = lerp(0.08, 0.24, t);
                setTouch(-1);
                setThoughtCard(Math.min(3, Math.floor(t * 4)), true);
            }
            // Phase B: arrive
            else if (p < 0.42) {
                const t = smoothstep((p - 0.36) / 0.06);
                mx = lerp(walkEndX, arriveX, t);
                ms = 0.9;
                mry = 2;
                walking = false;
                boardO = 1;
                boardSc = 1;
                pathW = lerp(Math.min(walkEndX + 12, 88), Math.min(arriveX + 14, 92), t);
                light = lerp(0.24, 0.3, t);
                setTouch(-1);
                setThoughtCard(3, t < 0.55);
            }
            // Phase C: touch capabilities
            else {
                mx = arriveX;
                ms = 0.9;
                mry = 2;
                walking = false;
                boardO = 1;
                boardSc = 1;
                boardRy = -10;
                pathW = Math.min(arriveX + 14, 92);
                light = 0.34;
                const touchT = clamp01((p - 0.42) / 0.58);
                tileIndex = Math.min(3, Math.floor(touchT * 4));
                setThoughtCard(-1, false);
                setTouch(tileIndex);
            }

            if (meetBoard) {
                meetBoard.style.setProperty('--board-o', boardO.toFixed(3));
                meetBoard.style.setProperty('--board-x', boardX.toFixed(1) + 'px');
                meetBoard.style.setProperty('--board-ry', boardRy.toFixed(1) + 'deg');
                meetBoard.style.setProperty('--board-sc', boardSc.toFixed(3));
            }

            meetMan.style.setProperty('--mx', mx.toFixed(2) + '%');
            meetMan.style.setProperty('--ms', ms.toFixed(3));
            meetMan.style.setProperty('--mry', mry.toFixed(1) + 'deg');

            if (meetPath) meetPath.style.setProperty('--path', pathW.toFixed(1) + '%');
            if (meetLight) meetLight.style.setProperty('--light', light.toFixed(3));

            if (!prefersReducedMotion.matches) {
                meetMan.classList.toggle('is-walk', walking);
            } else {
                meetMan.classList.remove('is-walk');
            }
        };

        const requestMeet = () => {
            if (meetTick) return;
            meetTick = true;
            requestAnimationFrame(updateMeet);
        };

        // Tap a capability
        meetTiles.forEach((tile) => {
            tile.style.cursor = 'pointer';
            tile.setAttribute('role', 'button');
            tile.tabIndex = 0;
            const activate = () => {
                const n = Number(tile.getAttribute('data-tile'));
                setThoughtCard(-1, false);
                setTouch(n);
                const rect = meetTrack.getBoundingClientRect();
                const absoluteTop = window.scrollY + rect.top;
                const travel = Math.max(meetTrack.offsetHeight - window.innerHeight, 1);
                const nextP = 0.42 + ((n + 0.5) / 4) * 0.58;
                window.scrollTo({
                    top: absoluteTop + nextP * travel,
                    behavior: prefersReducedMotion.matches ? 'auto' : 'smooth'
                });
            };
            tile.addEventListener('click', activate);
            tile.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    activate();
                }
            });
        });

        window.addEventListener('scroll', requestMeet, { passive: true });
        window.addEventListener('resize', requestMeet);
        updateMeet();
    }

    // ---------- Reel cinematic ----------
    const stage = document.getElementById('labStage');
    const bot = document.getElementById('labReelBot');
    const progressFill = document.getElementById('labProgressFill');
    const slides = Array.from(document.querySelectorAll('.lab-slide'));
    const platforms = Array.from(document.querySelectorAll('.lab-platform'));
    const dust = document.getElementById('labDust');
    const pathEl = document.getElementById('labPath');

    if (!reel || !stage || !bot) return;

    let progress = 0; // 0..1
    let activeScene = -1;
    let ticking = false;

    const clamp = (n, a, b) => Math.min(Math.max(n, a), b);

    const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

    /** Position along jump arc between two platforms */
    const sampleJump = (from, to, t) => {
        const e = easeInOut(clamp(t, 0, 1));
        const x = from.x + (to.x - from.x) * e;
        // Parabola peak in the middle
        const baseY = from.y + (to.y - from.y) * e;
        const lift = Math.sin(Math.PI * e) * 22; // % of stage height
        return { x, y: baseY - lift, airborne: e > 0.08 && e < 0.92 };
    };

    const getBotPose = (p) => {
        const max = PLATS.length - 1;
        const scaled = p * max;
        const i = Math.min(Math.floor(scaled), max - 1);
        const local = scaled - i;

        if (p >= 0.999) {
            return { x: PLATS[max].x, y: PLATS[max].y, airborne: false, scene: max, local: 1 };
        }

        // Hold on platform briefly, then jump
        const hold = 0.18;
        if (local < hold) {
            return { x: PLATS[i].x, y: PLATS[i].y, airborne: false, scene: i, local: 0 };
        }

        const jumpT = (local - hold) / (1 - hold);
        const pose = sampleJump(PLATS[i], PLATS[i + 1], jumpT);
        // Scene switches when past mid-jump
        const scene = jumpT > 0.55 ? i + 1 : i;
        return { ...pose, scene, local: jumpT };
    };

    const setScene = (index) => {
        if (index === activeScene) return;
        const prev = activeScene;
        activeScene = index;

        slides.forEach((slide) => {
            const on = Number(slide.getAttribute('data-slide')) === index;
            slide.classList.toggle('is-active', on);
        });

        platforms.forEach((plat) => {
            const n = Number(plat.getAttribute('data-plat'));
            plat.classList.toggle('is-active', n === index);
            plat.classList.toggle('is-done', n < index);
        });

        // Landing squash when arriving at a new platform
        if (prev >= 0 && index !== prev && !prefersReducedMotion.matches) {
            bot.classList.remove('is-landing');
            void bot.offsetWidth;
            bot.classList.add('is-landing');
            if (dust) {
                const plat = PLATS[index];
                dust.style.setProperty('--dx', plat.x + '%');
                dust.style.setProperty('--dy', plat.y + '%');
                dust.classList.remove('is-burst');
                void dust.offsetWidth;
                dust.classList.add('is-burst');
                setTimeout(() => dust.classList.remove('is-burst'), 350);
            }
            setTimeout(() => bot.classList.remove('is-landing'), 400);
        }
    };

    const placeBot = (pose) => {
        const w = stage.clientWidth;
        const h = stage.clientHeight;
        const px = (pose.x / 100) * w;
        const py = (pose.y / 100) * h;

        // Slight forward lean while jumping
        const lean = pose.airborne ? -12 : 0;
        const stretch = pose.airborne ? 'scale(0.92, 1.12)' : 'scale(1, 1)';

        bot.style.transform =
            'translate3d(' + px.toFixed(1) + 'px,' + py.toFixed(1) + 'px,0) ' +
            'rotate(' + lean + 'deg) ' + stretch;

        bot.classList.toggle('is-jumping', !!pose.airborne && !prefersReducedMotion.matches);

        // Path dash reveal
        if (pathEl && pathEl.getTotalLength) {
            const len = pathEl.getTotalLength();
            pathEl.style.strokeDasharray = String(len);
            pathEl.style.strokeDashoffset = String(len * (1 - progress));
        }
    };

    const applyProgress = (p) => {
        progress = clamp(p, 0, 1);
        const pose = getBotPose(progress);
        placeBot(pose);
        setScene(pose.scene);
        if (progressFill) progressFill.style.width = (progress * 100).toFixed(2) + '%';
    };

    const progressFromScroll = () => {
        const rect = reel.getBoundingClientRect();
        const travel = Math.max(rect.height - window.innerHeight, 1);
        const p = clamp(-rect.top / travel, 0, 1);
        applyProgress(p);
    };

    const onScroll = () => {
        if (ticking) return;
        ticking = true;
        requestAnimationFrame(() => {
            ticking = false;
            progressFromScroll();
        });
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', () => {
        applyProgress(progress);
    });

    applyProgress(0);
    progressFromScroll();

    // Path length init
    if (pathEl && pathEl.getTotalLength) {
        const len = pathEl.getTotalLength();
        pathEl.style.strokeDasharray = String(len);
        pathEl.style.strokeDashoffset = String(len);
    }
})();
