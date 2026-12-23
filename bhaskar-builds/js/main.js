// ============================================================
// Bhaskar Builds — Main JS
// ============================================================

document.addEventListener('DOMContentLoaded', () => {

    const header = document.getElementById('siteHeader');
    const hamburger = document.getElementById('hamburger');
    const mainNav = document.getElementById('mainNav');
    const overlay = document.getElementById('navOverlay');
    const navLinks = document.querySelectorAll('.nav-link');

    // ---------- Header scroll effect ----------
    // Home video hero: transparent jab tak next section na aaye
    const onScroll = () => {
        const mobileHeader = window.innerWidth <= 900;
        const heroTrack = document.querySelector('.hero-video-mode');
        let shouldSolid = false;

        if (heroTrack && header) {
            const nextSection = heroTrack.nextElementSibling;
            const headerH = header.offsetHeight || 80;
            if (nextSection) {
                shouldSolid = nextSection.getBoundingClientRect().top <= headerH + 12;
            } else {
                shouldSolid = heroTrack.getBoundingClientRect().bottom <= headerH + 12;
            }
        } else {
            shouldSolid = !mobileHeader && window.scrollY > 40;
        }

        header.classList.toggle('scrolled', shouldSolid);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    onScroll();

    // ---------- Mobile menu ----------
    const closeAllSubmenus = () => {
        document.querySelectorAll('.has-submenu.submenu-open').forEach((item) => {
            item.classList.remove('submenu-open');
            item.querySelectorAll('[aria-expanded]').forEach((el) => {
                el.setAttribute('aria-expanded', 'false');
            });
        });
    };

    const toggleMenu = (open) => {
        const isOpen = open ?? !mainNav.classList.contains('open');
        mainNav.classList.toggle('open', isOpen);
        hamburger.classList.toggle('open', isOpen);
        overlay.classList.toggle('show', isOpen);
        hamburger.setAttribute('aria-expanded', isOpen);
        document.body.style.overflow = isOpen ? 'hidden' : '';
        if (!isOpen) closeAllSubmenus();
    };

    hamburger.addEventListener('click', () => toggleMenu());
    overlay.addEventListener('click', () => toggleMenu(false));

    // Mobile: each dropdown arrow opens/closes its own submenu
    document.querySelectorAll('.submenu-arrow').forEach((submenuToggle) => {
        submenuToggle.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            if (window.innerWidth > 900) return;

            const parent = submenuToggle.closest('.has-submenu');
            if (!parent) return;

            const willOpen = !parent.classList.contains('submenu-open');
            parent.classList.toggle('submenu-open', willOpen);
            submenuToggle.setAttribute('aria-expanded', String(willOpen));
            const parentLink = parent.querySelector('.nav-link');
            if (parentLink) parentLink.setAttribute('aria-expanded', String(willOpen));
        });
    });

    // Link click par menu band + active state
    // Mobile Services text: also toggle submenu (arrow primary; name also works)
    navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            const submenuParent = link.closest('.has-submenu');
            if (submenuParent && window.innerWidth <= 900) {
                e.preventDefault();
                const willOpen = !submenuParent.classList.contains('submenu-open');
                submenuParent.classList.toggle('submenu-open', willOpen);
                link.setAttribute('aria-expanded', String(willOpen));
                const arrowBtn = submenuParent.querySelector('.submenu-arrow');
                if (arrowBtn) arrowBtn.setAttribute('aria-expanded', String(willOpen));
                return;
            }

            navLinks.forEach(l => l.classList.remove('active'));
            link.classList.add('active');
            toggleMenu(false);
        });
    });

    // Submenu service links: close mobile drawer after navigate
    document.querySelectorAll('.services-submenu a').forEach((subLink) => {
        subLink.addEventListener('click', () => {
            if (window.innerWidth <= 900) toggleMenu(false);
        });
    });

    // ---------- Schedule a Demo modal (same contact form) ----------
    const demoModal = document.getElementById('demoContactModal');
    const demoForm = document.getElementById('demoContactForm');
    const demoStatus = document.getElementById('demoFormStatus');
    let demoLastTrigger = null;

    const openDemoModal = (trigger) => {
        if (!demoModal) return;
        demoLastTrigger = trigger || null;
        if (demoStatus) {
            demoStatus.textContent = '';
            demoStatus.classList.remove('is-error');
        }
        toggleMenu(false);
        demoModal.classList.add('is-open');
        demoModal.setAttribute('aria-hidden', 'false');
        document.body.classList.add('demo-modal-open');
        window.setTimeout(() => {
            demoForm?.querySelector('input[name="name"]')?.focus();
        }, 100);
    };

    const closeDemoModal = () => {
        if (!demoModal) return;
        demoModal.classList.remove('is-open');
        demoModal.setAttribute('aria-hidden', 'true');
        document.body.classList.remove('demo-modal-open');
        // Marquee clones are aria-hidden, so never hand focus back to one
        if (demoLastTrigger?.isConnected && !demoLastTrigger.closest('[aria-hidden="true"]')) {
            demoLastTrigger.focus();
        }
    };

    // Delegated: marquee cards are cloned after load, so per-node listeners would miss them
    document.addEventListener('click', (event) => {
        const trigger = event.target.closest?.('[data-demo-modal-open]');
        if (!trigger) return;
        event.preventDefault();
        openDemoModal(trigger);
    });

    demoModal?.querySelectorAll('[data-demo-modal-close]').forEach((closeButton) => {
        closeButton.addEventListener('click', closeDemoModal);
    });

    demoForm?.addEventListener('submit', async (event) => {
        event.preventDefault();
        if (!demoStatus) return;

        const submitButton = demoForm.querySelector('button[type="submit"]');
        demoStatus.classList.remove('is-error');
        demoStatus.textContent = 'Sending your message...';
        if (submitButton) submitButton.disabled = true;

        try {
            const response = await fetch(demoForm.action, {
                method: 'POST',
                body: new FormData(demoForm),
                headers: { Accept: 'application/json' }
            });
            const result = await response.json().catch(() => ({}));
            if (!response.ok || !result.success) {
                throw new Error(result.message || 'Your message could not be sent.');
            }
            demoStatus.textContent = result.message;
            demoForm.reset();
        } catch (error) {
            demoStatus.classList.add('is-error');
            demoStatus.textContent = error.message || 'Something went wrong. Please try again later.';
        } finally {
            if (submitButton) submitButton.disabled = false;
        }
    });

    // Escape key se menu / demo modal band
    document.addEventListener('keydown', (e) => {
        if (e.key !== 'Escape') return;
        if (demoModal?.classList.contains('is-open')) {
            closeDemoModal();
            return;
        }
        toggleMenu(false);
    });

    // ---------- Scroll direction + section handoff helpers ----------
    // Neeche scroll par dark dive/curtain seams ke liye chahiye;
    // upar scroll par wahi overlays black screen bana dete hain.
    // Direction se reverse soft karte hain — back-scroll smooth rahe.
    let scrollDir = 1; // 1 = down, -1 = up
    let lastScrollY = window.scrollY;
    window.addEventListener('scroll', () => {
        const y = window.scrollY;
        if (y > lastScrollY + 1) {
            if (scrollDir !== 1) {
                document.body.classList.remove('is-scroll-up');
            }
            scrollDir = 1;
        } else if (y < lastScrollY - 1) {
            // Reverse start: saari fixed pins turant hatao + z-index
            // ladder ulta (body.is-scroll-up) taaki peeche section
            // upar aaye, higher-z next section cover na kare
            if (scrollDir !== -1) {
                document.querySelectorAll('.is-pinned').forEach((el) => {
                    el.classList.remove('is-pinned');
                });
                document.body.classList.add('is-scroll-up');
            }
            scrollDir = -1;
        }
        lastScrollY = y;
    }, { passive: true });

    // Pin sirf DOWN-scroll handoff ke dauran.
    // Upar scroll par fixed pin + ascending z-index peeche
    // wali section ko cover karke atka dete hain — native sticky
    // se reverse smooth rehta hai (FAQ→CTA jaisa, bina stuck).
    const pinDuringHandoff = (rect, vh) => {
        if (scrollDir < 0) return false;
        const entering = rect.top > 0 && rect.top < vh;
        const exiting = rect.top <= 0 && rect.bottom > 0 && rect.bottom < vh;
        return entering || exiting;
    };

    // Dive/endfade: upar scroll par turant clear (no black flash)
    const diveProgress = (raw) => (scrollDir < 0 ? 0 : raw);

    // Entry curtain: sirf neeche aate waqt — reverse par mat dikhao
    const entryCurtain = (introT) =>
        (scrollDir < 0 ? 0 : Math.max(1 - introT * 6, 0));

    // ---------- Hero: 3dhome video + colorful word animations ----------
    const heroTrack = document.getElementById('heroTrack');
    const heroVideo = document.getElementById('heroVideo');
    const heroHighlight = document.getElementById('heroHighlight');
    const heroSub = document.getElementById('heroSub');
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (heroVideo) {
        heroVideo.muted = true;
        heroVideo.playsInline = true;
        const tryPlay = () => {
            const playPromise = heroVideo.play();
            if (playPromise && typeof playPromise.catch === 'function') {
                playPromise.catch(() => {});
            }
        };
        tryPlay();
        document.addEventListener('visibilitychange', () => {
            if (!document.hidden) tryPlay();
        });
    }

    const wrapSubWords = (html) => {
        const parts = html.split(/(<br\s*\/?>)/i);
        let wordIndex = 0;
        return parts.map((part) => {
            if (/^<br\s*\/?>$/i.test(part)) return '<br>';
            return part.split(/(\s+)/).map((token) => {
                if (!token || /^\s+$/.test(token)) return token;
                const i = wordIndex++;
                return `<span class="hero-sub-word" style="--si:${i}">${token}</span>`;
            }).join('');
        }).join('');
    };

    const renderAccentWords = (text, startIndex = 2) => {
        const words = text.trim().split(/\s+/);
        const wordHtml = words.map((word, i) =>
            `<span class="hero-word" style="--i:${startIndex + i}">${word}</span>`
        ).join('');
        return `${wordHtml}<span class="hero-accent-underline" aria-hidden="true"></span>`;
    };

    if (heroTrack && heroHighlight && heroSub) {
        const heroTitle = document.getElementById('heroTitle');
        const heroThemeDots = document.getElementById('heroThemeDots');
        const heroCopy = [
            {
                theme: 'brand',
                highlight: 'I Brand It.',
                sub: 'Premium by design. Distinctly yours.'
            },
            {
                theme: 'build',
                highlight: 'I Build It.',
                sub: 'Designed for companies that refuse to settle <br> for ordinary.'
            },
            {
                theme: 'scale',
                highlight: 'I Scale It.',
                sub: 'CRM systems that turn every lead into lasting growth.'
            },
            {
                theme: 'prove',
                highlight: 'I Prove It.',
                sub: 'Live reports that make every decision clearer and faster.'
            }
        ];

        let heroCopyIndex = -1;
        let heroCopyTimer = 0;
        let heroScrollTicking = false;

        const syncHeroTheme = (index) => {
            const theme = heroCopy[index]?.theme || 'build';
            const sticky = heroTrack.querySelector('.hero-sticky');
            if (sticky) sticky.setAttribute('data-theme', theme);
            heroTrack.setAttribute('data-theme', theme);

            if (heroThemeDots) {
                heroThemeDots.querySelectorAll('span').forEach((dot, i) => {
                    dot.classList.toggle('is-active', i === index);
                });
            }
        };

        // Initial sub word animation
        if (!prefersReducedMotion) {
            heroSub.innerHTML = wrapSubWords(heroSub.innerHTML);
            window.setTimeout(() => {
                if (heroTitle) heroTitle.classList.add('is-settled');
            }, 1200);
        } else if (heroTitle) {
            heroTitle.classList.add('is-settled');
        }

        const setHeroCopy = (index, force) => {
            const copy = heroCopy[index];
            if (!copy) return;
            if (!force && index === heroCopyIndex) return;
            heroCopyIndex = index;

            window.clearTimeout(heroCopyTimer);

            if (prefersReducedMotion) {
                heroHighlight.textContent = copy.highlight;
                heroHighlight.setAttribute('data-theme', copy.theme);
                heroSub.innerHTML = copy.sub;
                syncHeroTheme(index);
                return;
            }

            heroHighlight.classList.remove('is-entering');
            heroHighlight.classList.add('is-swapping');
            heroSub.classList.add('is-swapping');

            heroCopyTimer = window.setTimeout(() => {
                heroHighlight.setAttribute('data-theme', copy.theme);
                heroHighlight.innerHTML = renderAccentWords(copy.highlight, 2);
                heroHighlight.classList.remove('is-swapping');
                heroHighlight.classList.add('is-entering');

                heroSub.innerHTML = wrapSubWords(copy.sub);
                heroSub.classList.remove('is-swapping');
                syncHeroTheme(index);

                window.setTimeout(() => {
                    heroHighlight.classList.remove('is-entering');
                }, 700);
            }, 220);
        };

        const updateHeroByScroll = () => {
            heroScrollTicking = false;

            const rect = heroTrack.getBoundingClientRect();
            const scrollable = Math.max(rect.height - window.innerHeight, 1);
            const progress = Math.min(Math.max(-rect.top / scrollable, 0), 1);
            const total = heroCopy.length;
            const index = Math.min(Math.floor(progress * total), total - 1);

            setHeroCopy(index);
        };

        window.addEventListener('scroll', () => {
            if (!heroScrollTicking) {
                heroScrollTicking = true;
                requestAnimationFrame(updateHeroByScroll);
            }
        }, { passive: true });

        window.addEventListener('resize', () => {
            requestAnimationFrame(updateHeroByScroll);
        });

        // First paint
        setHeroCopy(0, true);
        updateHeroByScroll();

        window.addEventListener('pagehide', () => {
            window.clearTimeout(heroCopyTimer);
        });
    }

    // ---------- Showcase: cinematic video scroll ----------
    // Scroll progress se video zoom-in hota hai (0.72 → 1)
    // aur left side text steps ek-ek karke active hote hain.
    const showcaseTrack = document.getElementById('showcaseTrack');
    const showcaseMedia = document.getElementById('showcaseMedia');
    const showcaseSteps = document.querySelectorAll('.showcase-step');
    const showcaseCount = document.getElementById('showcaseCount');
    const showcaseBar = document.getElementById('showcaseBar');
    const showcaseVideo = document.getElementById('showcaseVideo');
    const showcaseEndfade = document.getElementById('showcaseEndfade');

    if (showcaseTrack && showcaseMedia && showcaseSteps.length) {
        const showcaseSticky = showcaseTrack.querySelector('.showcase-sticky');
        const totalSteps = showcaseSteps.length;
        let currentStep = -1;
        let showcaseTicking = false;

        const setStep = (index) => {
            if (index === currentStep) return;
            currentStep = index;

            showcaseSteps.forEach((step, i) =>
                step.classList.toggle('is-active', i === index));

            if (showcaseCount) {
                showcaseCount.textContent =
                    String(index + 1).padStart(2, '0') + ' / ' +
                    String(totalSteps).padStart(2, '0');
            }
        };

        const updateShowcase = () => {
            showcaseTicking = false;

            const rect = showcaseTrack.getBoundingClientRect();
            const scrollable = rect.height - window.innerHeight;
            const progress = Math.min(Math.max(-rect.top / scrollable, 0), 1);

            // Pin sirf EXIT + DOWN scroll — reverse par native sticky
            // (warna showcase fixed reh kar peeche sections atka deta hai)
            if (showcaseSticky) {
                const vh = window.innerHeight;
                const exiting = scrollDir > 0
                    && rect.top <= 0
                    && rect.bottom > 0
                    && rect.bottom < vh;
                showcaseSticky.classList.toggle('is-pinned', exiting);
            }

            // Zoom: pehle ~35% scroll me video 0.72 → 1 scale hota hai
            const zoomProgress = Math.min(progress / 0.35, 1);
            const scale = 0.72 + zoomProgress * 0.28;
            const radius = 32 * (1 - zoomProgress);
            showcaseMedia.style.transform = 'scale(' + scale.toFixed(4) + ')';
            showcaseMedia.style.borderRadius = radius.toFixed(1) + 'px';

            // Text steps — poori track me evenly spread (last step
            // end ke paas hold), taaki reverse scroll pe bhi pace natural rahe
            const index = Math.min(
                Math.floor(progress * totalSteps * 0.92),
                totalSteps - 1
            );
            setStep(index);

            // Progress bar
            if (showcaseBar) {
                showcaseBar.style.transform = 'scaleX(' + progress.toFixed(4) + ')';
            }

            // End fade: aakhri ~2% scroll me screen dark teal ho jaati
            // hai — expertise section ka curtain isi color se start hota
            // hai, isliye section boundary invisible rehti hai.
            // Reverse scroll par clear — black flash nahi.
            if (showcaseEndfade) {
                const fade = diveProgress(
                    Math.min(Math.max((progress - 0.98) / 0.02, 0), 1));
                showcaseEndfade.style.opacity = fade.toFixed(3);
            }
        };

        window.addEventListener('scroll', () => {
            if (!showcaseTicking) {
                showcaseTicking = true;
                requestAnimationFrame(updateShowcase);
            }
        }, { passive: true });

        updateShowcase();

        // Video sirf viewport me hone par play ho (performance)
        if (showcaseVideo && 'IntersectionObserver' in window) {
            const videoObserver = new IntersectionObserver((entries) => {
                entries.forEach(entry => {
                    if (entry.isIntersecting) {
                        showcaseVideo.play().catch(() => {});
                    } else {
                        showcaseVideo.pause();
                    }
                });
            }, { threshold: 0.15 });
            videoObserver.observe(showcaseTrack);
        }
    }

    // ---------- Expertise: zoom-out reveal + 3D scroll cards ----------
    // Phase 1 (pehla 20% scroll): showcase ke fullscreen video se
    // nikalte waqt pura scene scale(1.45) + blur + dark curtain se
    // zoom-out hokar reveal hota hai — seamless transition feel.
    // Phase 2 (baki 80%): har card scroll progress ke hisaab se 3D me
    // niche se upar travel karta hai (translateY + rotateX + translateZ).
    const expertiseTrack = document.getElementById('expertiseTrack');
    const expertiseZoom = document.getElementById('expertiseZoom');
    const expertiseDarkFade = document.getElementById('expertiseDarkFade');
    const expertiseEndfade = document.getElementById('expertiseEndfade');
    const expertiseBg = document.getElementById('expertiseBg');
    const expertiseGhost = document.getElementById('expertiseGhost');
    const expertiseHead = document.getElementById('expertiseHead');
    const expertiseCards = document.querySelectorAll('.expertise-card');
    const expertiseCount = document.getElementById('expertiseCount');
    const expertiseBar = document.getElementById('expertiseBar');

    if (expertiseTrack && expertiseCards.length) {
        const expertiseSticky = expertiseTrack.querySelector('.expertise-sticky');
        const totalCards = expertiseCards.length;
        const reduceExpertiseMotion =
            window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        let currentCard = -1;
        let expertiseTicking = false;
        let expertiseSnapTimer = 0;

        const setCard = (index) => {
            if (index === currentCard) return;
            currentCard = index;

            expertiseCards.forEach((card, i) =>
                card.classList.toggle('is-front', i === index));

            if (expertiseCount) {
                expertiseCount.textContent =
                    String(index + 1).padStart(2, '0') + ' / ' +
                    String(totalCards).padStart(2, '0');
            }
        };

        const updateExpertise = () => {
            expertiseTicking = false;

            const rect = expertiseTrack.getBoundingClientRect();
            const scrollable = rect.height - window.innerHeight;
            const progress = Math.min(Math.max(-rect.top / scrollable, 0), 1);
            const vh = window.innerHeight;

            // Pin: entry/exit handoff only — fully past par unpin
            if (expertiseSticky) {
                expertiseSticky.classList.toggle(
                    'is-pinned', pinDuringHandoff(rect, vh));
            }

            // ---- Phase 1: entry reveal ----
            // Handoff ke pehle ~60vh me dark curtain + zoom resolve ho
            // jaata hai — sticky pin hone ki wajah se yeh in-place
            // crossfade jaisa dikhta hai, slide jaisa nahi.
            const zoomT = Math.min(Math.max((vh - rect.top) / (vh * 0.6), 0), 1);
            // Reverse: reveal resolved rakho — blur/zoom flash nahi
            const zoomEase = scrollDir < 0 ? 1 : (1 - Math.pow(1 - zoomT, 3));

            // ---- Cards vs end-dive split ----
            // Cards pehle ~76% me complete; phir last card (04) hold
            // rehti hai taaki clearly dikhe; aakhri ~14% me hi
            // services dive start hota hai.
            const cardsEnd = 0.76;
            const holdEnd = 0.86;

            // ---- End phase: zoom-in dive (aakhri ~14%) ----
            // Camera scene ke andar dive karta hai + dark ho jaata hai,
            // taaki services section usi "camera" se continue lage.
            // Reverse scroll: dive clear — black screen nahi.
            const endT = diveProgress(
                Math.min(Math.max((progress - holdEnd) / (1 - holdEnd), 0), 1));
            const endEase = endT * endT * endT; // ease-in — end par accelerate

            if (expertiseZoom) {
                const zoomScale = 1.35 - zoomEase * 0.35 + endEase * 0.35;
                const zoomBlur = (1 - zoomEase) * 6 + endEase * 6;
                expertiseZoom.style.transform = 'scale(' + zoomScale.toFixed(4) + ')';
                expertiseZoom.style.filter =
                    zoomBlur > 0.1 ? 'blur(' + zoomBlur.toFixed(1) + 'px)' : 'none';
            }

            // End fade: scene services ke dark color me doob jaata hai
            if (expertiseEndfade) {
                expertiseEndfade.style.opacity = (endT * endT).toFixed(3);
            }

            // Dark curtain: sirf neeche aate waqt; reverse par clear
            if (expertiseDarkFade) {
                expertiseDarkFade.style.opacity = entryCurtain(zoomT).toFixed(3);
            }

            // ---- Phase 2: cards ka local progress ----
            // cardsEnd par saari cards complete; holdEnd tak last
            // card front par tiki rehti hai (end-dive se pehle)
            const cardProgress = Math.min(progress / cardsEnd, 1);

            // Background: dhire-dhire upar sarakta hai (parallax)
            if (expertiseBg) {
                expertiseBg.style.transform =
                    'translateY(' + (cardProgress * vh * 0.08).toFixed(1) + 'px)';
            }

            // Ghost word: right → left slide
            if (expertiseGhost) {
                const ghostX = (0.5 - cardProgress) * 18;
                expertiseGhost.style.transform =
                    'translate(calc(-50% + ' + ghostX.toFixed(2) + 'vw), -50%)';
            }

            // Heading: halka sa upar float
            if (expertiseHead) {
                expertiseHead.style.transform =
                    'translateY(' + (cardProgress * -24).toFixed(1) + 'px)';
            }

            // Cards: har card ka apna local progress d (-1 → 0 → 1)
            // d = -1: niche 3D me door | d = 0: front & center | d = 1: upar nikal gaya
            expertiseCards.forEach((card, i) => {
                const center = (i + 0.5) / totalCards;
                let d = (cardProgress - center) * totalCards;

                // Pehla card start par hi visible, aakhri card end tak tika rahe
                if (i === 0) d = Math.max(d, 0);
                if (i === totalCards - 1) d = Math.min(d, 0);
                d = Math.min(Math.max(d, -1), 1);

                const ty = -d * vh * 0.75;
                const rx = -d * 32;
                const tz = -Math.abs(d) * 320;
                const scale = 1 - Math.abs(d) * 0.08;
                const opacity = Math.max(1 - Math.abs(d) * 1.35, 0);

                card.style.transform =
                    'translateY(' + ty.toFixed(1) + 'px)' +
                    ' translateZ(' + tz.toFixed(1) + 'px)' +
                    ' rotateX(' + rx.toFixed(2) + 'deg)' +
                    ' scale(' + scale.toFixed(3) + ')';
                card.style.opacity = opacity.toFixed(3);
            });

            // Active card index + progress bar (cards phase par based)
            const index = Math.min(
                Math.floor(cardProgress * totalCards),
                totalCards - 1
            );
            setCard(index);

            if (expertiseBar) {
                expertiseBar.style.transform = 'scaleX(' + cardProgress.toFixed(4) + ')';
            }
        };

        // Wheel/trackpad rukte hi nearest expertise card ko uski exact
        // front-and-center position par settle karo.
        const snapExpertiseCard = () => {
            const rect = expertiseTrack.getBoundingClientRect();
            const scrollable = rect.height - window.innerHeight;
            if (scrollable <= 0) return;

            const progress = Math.min(Math.max(-rect.top / scrollable, 0), 1);
            const cardsEnd = 0.76;
            if (progress <= 0 || progress >= cardsEnd) return;

            const cardProgress = progress / cardsEnd;
            const index = Math.min(
                Math.floor(cardProgress * totalCards),
                totalCards - 1
            );
            const centeredCardProgress =
                index === 0 ? 0 : (index + 0.5) / totalCards;
            const targetProgress = centeredCardProgress * cardsEnd;
            const trackTop = window.scrollY + rect.top;
            const targetY = trackTop + targetProgress * scrollable;

            if (Math.abs(window.scrollY - targetY) < 2) return;
            window.scrollTo({
                top: targetY,
                behavior: reduceExpertiseMotion ? 'auto' : 'smooth'
            });
        };

        window.addEventListener('scroll', () => {
            if (!expertiseTicking) {
                expertiseTicking = true;
                requestAnimationFrame(updateExpertise);
            }

            window.clearTimeout(expertiseSnapTimer);
            expertiseSnapTimer = window.setTimeout(snapExpertiseCard, 140);
        }, { passive: true });

        window.addEventListener('resize', updateExpertise);

        updateExpertise();
    }

    // ---------- Services: horizontal offer-card rail ----------
    // 12 offer cards ek horizontal rail par. Scroll progress se
    // rail translateX hota hai; dark fade / zoom handoffs same.
    const servicesTrack = document.getElementById('services');
    const servicesZoom = document.getElementById('servicesZoom');
    const servicesDarkFade = document.getElementById('servicesDarkFade');
    const servicesEndfade = document.getElementById('servicesEndfade');
    const servicesRing = document.getElementById('servicesRing');
    const servicePanels = document.querySelectorAll('.service-panel');
    const servicesBg = document.getElementById('servicesBg');
    const servicesGhost = document.getElementById('servicesGhost');
    const servicesHead = document.getElementById('servicesHead');
    const servicesCount = document.getElementById('servicesCount');
    const servicesBar = document.getElementById('servicesBar');
    const isOfferRail = !!(servicesRing && servicesRing.classList.contains('svc-offer-rail'));

    if (servicesTrack && servicesRing && servicePanels.length) {
        const servicesSticky = servicesTrack.querySelector('.services-sticky');
        const totalServices = servicePanels.length;
        const stepAngle = 360 / totalServices;
        let ringRadius = 0;
        let currentService = -1;
        let servicesTicking = false;
        let maxRailShift = 0;

        const measureRing = () => {
            if (isOfferRail) {
                const stage = servicesTrack.querySelector('.services-stage--offers');
                const stageWidth = stage ? stage.clientWidth : window.innerWidth;
                maxRailShift = Math.max(0, servicesRing.scrollWidth - stageWidth + 24);
                return;
            }
            const panelWidth = servicePanels[0].offsetWidth || 320;
            ringRadius = Math.round(
                (panelWidth / 2) / Math.tan(Math.PI / totalServices) + 70
            );
        };

        const setService = (index) => {
            if (index === currentService) return;
            currentService = index;

            servicePanels.forEach((panel, i) =>
                panel.classList.toggle('is-front', i === index));

            if (servicesCount) {
                servicesCount.textContent =
                    String(index + 1).padStart(2, '0') + ' / ' +
                    String(totalServices).padStart(2, '0');
            }
        };

        const updateServices = () => {
            servicesTicking = false;

            const rect = servicesTrack.getBoundingClientRect();
            const scrollable = rect.height - window.innerHeight;
            const progress = Math.min(Math.max(-rect.top / scrollable, 0), 1);
            const vh = window.innerHeight;

            if (servicesSticky) {
                servicesSticky.classList.toggle(
                    'is-pinned', pinDuringHandoff(rect, vh));
            }

            const introT = Math.min(Math.max((vh - rect.top) / (vh * 0.6), 0), 1);
            const introEase = scrollDir < 0 ? 1 : (1 - Math.pow(1 - introT, 3));
            const tiltX = (1 - introEase) * -14;

            const carouselEnd = 0.78;
            const holdEnd = 0.88;
            const carouselProgress = Math.min(progress / carouselEnd, 1);

            const endT = diveProgress(
                Math.min(Math.max((progress - holdEnd) / (1 - holdEnd), 0), 1));
            const endEase = endT * endT * endT;

            if (servicesZoom) {
                const zoomScale = 1.3 - introEase * 0.3 + endEase * 0.3;
                const zoomBlur = (1 - introEase) * 6 + endEase * 6;
                servicesZoom.style.transform = 'scale(' + zoomScale.toFixed(4) + ')';
                servicesZoom.style.filter =
                    zoomBlur > 0.1 ? 'blur(' + zoomBlur.toFixed(1) + 'px)' : 'none';
            }

            if (servicesEndfade) {
                servicesEndfade.style.opacity = (endT * endT).toFixed(3);
            }

            if (servicesDarkFade) {
                servicesDarkFade.style.opacity = entryCurtain(introT).toFixed(3);
            }

            if (isOfferRail) {
                const shift = carouselProgress * maxRailShift;
                servicesRing.style.transform =
                    'translate3d(' + (-shift).toFixed(1) + 'px, 0, 0)';

                servicePanels.forEach((panel, i) => {
                    const target = totalServices <= 1 ? 0 : i / (totalServices - 1);
                    const away = Math.min(Math.abs(carouselProgress - target) * 2.4, 1);
                    panel.style.opacity = (1 - away * 0.35).toFixed(3);
                    panel.style.filter = away > 0.55
                        ? 'brightness(' + (1 - away * 0.2).toFixed(3) + ')'
                        : 'none';
                    panel.style.pointerEvents = 'auto';
                });
            } else {
                const ringAngle = -carouselProgress * stepAngle * (totalServices - 1);

                servicesRing.style.transform =
                    'translateZ(' + (-ringRadius) + 'px)' +
                    ' rotateX(' + tiltX.toFixed(2) + 'deg)' +
                    ' rotateY(' + ringAngle.toFixed(2) + 'deg)';

                servicePanels.forEach((panel, i) => {
                    const baseAngle = i * stepAngle;
                    panel.style.transform =
                        'translateY(-50%)' +
                        ' rotateY(' + baseAngle + 'deg)' +
                        ' translateZ(' + ringRadius + 'px)';

                    let eff = ((baseAngle + ringAngle) % 360 + 360) % 360;
                    if (eff > 180) eff -= 360;
                    const away = Math.abs(eff) / 180;

                    const bright = 1 - away * 0.75;
                    const blur = away * 5;
                    panel.style.opacity = Math.max(1 - away * 1.6, 0).toFixed(3);
                    panel.style.filter =
                        'brightness(' + bright.toFixed(3) + ')' +
                        (blur > 0.3 ? ' blur(' + blur.toFixed(1) + 'px)' : '');

                    panel.style.pointerEvents = away < 0.45 ? 'auto' : 'none';
                });
            }

            if (servicesBg) {
                const bgScale = 1.15 - introEase * 0.06;
                servicesBg.style.transform =
                    'translateY(' + (progress * vh * 0.07).toFixed(1) + 'px)' +
                    ' scale(' + bgScale.toFixed(4) + ')';
            }

            if (servicesGhost) {
                const ghostX = (progress - 0.5) * 16;
                servicesGhost.style.transform =
                    'translate(calc(-50% + ' + ghostX.toFixed(2) + 'vw), -50%)';
            }

            if (servicesHead) {
                servicesHead.style.opacity = introEase.toFixed(3);
                servicesHead.style.transform =
                    'translateY(' + ((1 - introEase) * 28).toFixed(1) + 'px)';
            }

            const index = Math.min(
                Math.round(carouselProgress * (totalServices - 1)),
                totalServices - 1
            );
            setService(index);

            if (servicesBar) {
                servicesBar.style.transform = 'scaleX(' + carouselProgress.toFixed(4) + ')';
            }
        };

        window.addEventListener('scroll', () => {
            if (!servicesTicking) {
                servicesTicking = true;
                requestAnimationFrame(updateServices);
            }
        }, { passive: true });

        window.addEventListener('resize', () => {
            measureRing();
            updateServices();
        });

        measureRing();
        updateServices();

        const carouselEndClick = 0.78;
        servicePanels.forEach((panel, i) => {
            panel.addEventListener('click', (event) => {
                // Let CTA / heading links navigate normally
                if (event.target.closest('a')) return;

                const scrollable = servicesTrack.offsetHeight - window.innerHeight;
                const trackTop = servicesTrack.getBoundingClientRect().top + window.scrollY;
                const target = trackTop +
                    (i / Math.max(totalServices - 1, 1)) * carouselEndClick * scrollable;
                window.scrollTo({ top: target, behavior: 'smooth' });
            });
        });
    }

    // ---------- Service image fullscreen preview ----------
    const serviceImages = document.querySelectorAll('.service-media img');

    if (serviceImages.length) {
        const lightbox = document.createElement('div');
        lightbox.className = 'service-lightbox';
        lightbox.setAttribute('role', 'dialog');
        lightbox.setAttribute('aria-modal', 'true');
        lightbox.setAttribute('aria-hidden', 'true');
        lightbox.innerHTML =
            '<button class="service-lightbox-close" type="button" aria-label="Close image preview">&times;</button>' +
            '<img src="" alt="">';
        document.body.appendChild(lightbox);

        const previewImage = lightbox.querySelector('img');
        const closeButton = lightbox.querySelector('.service-lightbox-close');
        let previousOverflow = '';

        const closeServiceLightbox = () => {
            lightbox.classList.remove('is-open');
            lightbox.setAttribute('aria-hidden', 'true');
            document.body.style.overflow = previousOverflow;
        };

        serviceImages.forEach(image => {
            image.parentElement.addEventListener('click', (event) => {
                event.stopPropagation();
                previousOverflow = document.body.style.overflow;
                previewImage.src = image.currentSrc || image.src;
                previewImage.alt = image.alt;
                lightbox.classList.add('is-open');
                lightbox.setAttribute('aria-hidden', 'false');
                document.body.style.overflow = 'hidden';
                closeButton.focus();
            });
        });

        closeButton.addEventListener('click', closeServiceLightbox);
        lightbox.addEventListener('click', event => {
            if (event.target === lightbox) closeServiceLightbox();
        });
        document.addEventListener('keydown', event => {
            if (event.key === 'Escape' && lightbox.classList.contains('is-open')) {
                closeServiceLightbox();
            }
        });
    }

    // ---------- Stats: 3D floating bubble scroll (5th) ----------
    // Services ke dark dive se same color me continue hota hai —
    // dark curtain fade + zoom-out se lagta hai wahi camera aage
    // badh raha hai, alag section niche se aata hua feel nahi hota.
    // Scroll par bubbles depth (translateZ) se stagger hokar pop-in
    // hote hain aur numbers scroll ke saath count-up karte hain
    // (reverse scroll par count-down bhi — sab scroll-driven).
    const statsTrack = document.getElementById('statsTrack');
    const statsZoom = document.getElementById('statsZoom');
    const statsDarkFade = document.getElementById('statsDarkFade');
    const statsEndfade = document.getElementById('statsEndfade');
    const statsGhost = document.getElementById('statsGhost');
    const statsHead = document.getElementById('statsHead');
    const statBubbles = document.querySelectorAll('.stat-bubble');

    if (statsTrack && statBubbles.length) {
        const statsSticky = statsTrack.querySelector('.stats-sticky');
        const totalStats = statBubbles.length;
        const clamp01 = (v) => Math.min(Math.max(v, 0), 1);
        let statsTicking = false;

        // Har bubble ka number element + target value cache karo
        const statNums = [];
        statBubbles.forEach(bubble => {
            const num = bubble.querySelector('.stat-num');
            statNums.push({
                el: num,
                target: parseInt(num.dataset.count, 10) || 0,
                current: -1
            });
        });

        const updateStats = () => {
            statsTicking = false;

            const rect = statsTrack.getBoundingClientRect();
            const scrollable = rect.height - window.innerHeight;
            const progress = clamp01(-rect.top / scrollable);
            const vh = window.innerHeight;
            const compactStats = window.innerWidth <= 900;

            // Pin: entry/exit handoff only — fully past par unpin
            if (statsSticky) {
                statsSticky.classList.toggle(
                    'is-pinned', pinDuringHandoff(rect, vh));
            }

            // Entry reveal: services ke dive se continue hokar pura
            // scene scale(1.3) + blur se normal par aata hai
            const introT = clamp01((vh - rect.top) / (vh * 0.6));
            const introEase = scrollDir < 0 ? 1 : (1 - Math.pow(1 - introT, 3));

            // ---- End phase: zoom-in dive (aakhri ~12%) ----
            // Reverse scroll: dive clear — black screen nahi.
            const endT = diveProgress(clamp01((progress - 0.88) / 0.12));
            const endEase = endT * endT * endT;

            if (statsZoom) {
                if (compactStats) {
                    statsZoom.style.transform = 'none';
                    statsZoom.style.filter = 'none';
                } else {
                    const zoomScale = 1.3 - introEase * 0.3 + endEase * 0.3;
                    const zoomBlur = (1 - introEase) * 6 + endEase * 6;
                    statsZoom.style.transform = 'scale(' + zoomScale.toFixed(4) + ')';
                    statsZoom.style.filter =
                        zoomBlur > 0.1 ? 'blur(' + zoomBlur.toFixed(1) + 'px)' : 'none';
                }
            }

            // End fade: scene why ke dark color me doob jaata hai
            if (statsEndfade) {
                statsEndfade.style.opacity = (endT * endT).toFixed(3);
            }

            // Dark curtain: sirf neeche aate waqt; reverse par clear
            if (statsDarkFade) {
                statsDarkFade.style.opacity = entryCurtain(introT).toFixed(3);
            }

            // Ghost word: right → left drift
            if (statsGhost) {
                const ghostX = (0.5 - progress) * 16;
                statsGhost.style.transform =
                    'translate(calc(-50% + ' + ghostX.toFixed(2) + 'vw), -50%)';
            }

            // Heading: entry par fade-up
            if (statsHead) {
                statsHead.style.opacity = introEase.toFixed(3);
                statsHead.style.transform =
                    'translateY(' + ((1 - introEase) * 28).toFixed(1) + 'px)';
            }

            // Bubbles: stagger pop-in — har bubble apne slot par
            // depth se front me aata hai (translateZ + Y + scale).
            // Pehle ~70% scroll me sab reveal ho jaate hain, baaki
            // scroll floating idle state me settle rehta hai.
            statBubbles.forEach((bubble, i) => {
                const start = 0.08 + i * 0.13;
                const t = clamp01((progress - start) / 0.22);
                const e = 1 - Math.pow(1 - t, 3); // ease-out cubic

                const ty = (1 - e) * vh * 0.35;
                const tz = (1 - e) * -420;
                const scale = 0.55 + e * 0.45;

                bubble.style.opacity = e.toFixed(3);
                bubble.style.transform = compactStats
                    ? 'translateY(' + Math.round(ty) + 'px)'
                    : 'translateY(' + ty.toFixed(1) + 'px)' +
                        ' translateZ(' + tz.toFixed(1) + 'px)' +
                        ' scale(' + scale.toFixed(3) + ')';

                // Count-up: bubble ke reveal ke saath number bhi
                // scroll-linked badhta hai (reverse par ghatta hai)
                const stat = statNums[i];
                const value = Math.round(stat.target * e);
                if (value !== stat.current) {
                    stat.current = value;
                    stat.el.textContent = value;
                }
            });
        };

        window.addEventListener('scroll', () => {
            if (!statsTicking) {
                statsTicking = true;
                requestAnimationFrame(updateStats);
            }
        }, { passive: true });

        window.addEventListener('resize', updateStats);
        updateStats();
    }

    // ---------- Stats: interactive 3D detail modal ----------
    const statDetailModal = document.getElementById('statDetailModal');

    if (statDetailModal && statBubbles.length) {
        const statDetails = [
            {
                icon: '7',
                visual: 'Clear process',
                kicker: 'How I work',
                title: 'Simple Process. Powerful Results.',
                text: 'A transparent development journey designed to move faster, reduce risks and deliver software your team loves to use.',
                items: ['Think', ' Plan', 'Design', 'Build', 'Test', 'Deploy', 'Evolve'],
                metrics: [['Phases', '07'], ['Updates', 'Live'], ['Goal', 'Growth']]
            },
            {
                icon: '14+',
                visual: 'Industries',
                kicker: 'Industries',
                title: 'Infinite Possibilities.',
                text: 'Every industry has its own challenges. I build intelligent software tailored to the way your business operates—not the way generic software expects you to.',
                items: [' Manufacturing', 'Healthcare', ' Hospitality', 'Real estate', 'Retail & Wholesale', 'Education', ' Finance', ' IT & AI'],
                metrics: [['Sectors', '14+'], ['Insight', 'Deep'], ['Approach', 'Custom']]
            },
            {
                icon: '2–4',
                visual: 'Weeks to launch',
                kicker: 'Fast, focused delivery',
                title: 'Built Faster. Launched Smarter.',
                text: 'Your custom software doesn\'t have to take months. I transform ideas into production-ready platforms with a transparent, milestone-driven delivery process.',
                items: ['Discovery & Strategy: 2–3 days', 'UI/UX & Prototype: 2–4 Days', 'Development Sprint:5–12 Weeks', 'Testing & Go Live: 13–14 Days'],
                metrics: [['Plan', '2–3d'], ['Build', '1–1.5w'], ['Launch', '1–2d']]
            },
            {
                icon: '100%',
                visual: 'Built for you',
                kicker: 'Made around your business',
                title: 'Built Around the Way You Work',
                text: 'Your business isn\'t standard—your software shouldn\'t be either. Every platform is engineered around your workflow, brand identity and growth strategy.',
                items: ['Process-Driven Architecture', 'Brand-First Experience', 'Enterprise Scalability', 'Seamless Integrations', '100% Source Code Ownership', 'Future-Ready Technology'],
                metrics: [['Business fit', '100%'], ['Templates', '0%'], ['Ownership', 'Full']]
            }
        ];
        const detailIcon = document.getElementById('statDetailIcon');
        const visualLabel = document.getElementById('statVisualLabel');
        const visualIndex = document.getElementById('statVisualIndex');
        const visualGhost = document.getElementById('statVisualGhost');
        const metricLabels = [
            document.getElementById('statMetricOneLabel'),
            document.getElementById('statMetricTwoLabel'),
            document.getElementById('statMetricThreeLabel')
        ];
        const metricValues = [
            document.getElementById('statMetricOneValue'),
            document.getElementById('statMetricTwoValue'),
            document.getElementById('statMetricThreeValue')
        ];
        const detailKicker = document.getElementById('statDetailKicker');
        const detailTitle = document.getElementById('statDetailTitle');
        const detailText = document.getElementById('statDetailText');
        const detailList = document.getElementById('statDetailList');
        const closeButton = statDetailModal.querySelector('.stat-detail-close');
        const closeTargets = statDetailModal.querySelectorAll('[data-stat-close]');
        let activeBubble = null;
        let previousOverflow = '';

        const openStatDetail = (bubble) => {
            const detail = statDetails[Number(bubble.dataset.stat)];
            if (!detail) return;

            const detailIndex = Number(bubble.dataset.stat);
            activeBubble = bubble;
            detailIcon.textContent = detail.icon;
            visualLabel.textContent = detail.visual;
            visualIndex.textContent = '0' + (detailIndex + 1) + ' / 04';
            visualGhost.textContent = detail.icon;
            detail.metrics.forEach((metric, index) => {
                metricLabels[index].textContent = metric[0];
                metricValues[index].textContent = metric[1];
            });
            detailKicker.textContent = detail.kicker;
            detailTitle.textContent = detail.title;
            detailText.textContent = detail.text;
            detailList.innerHTML = detail.items
                .map(item => '<span class="stat-detail-item">' + item + '</span>')
                .join('');

            previousOverflow = document.body.style.overflow;
            document.body.style.overflow = 'hidden';
            statDetailModal.classList.add('is-open');
            statDetailModal.setAttribute('aria-hidden', 'false');
            closeButton.focus();
        };

        const closeStatDetail = () => {
            statDetailModal.classList.remove('is-open');
            statDetailModal.setAttribute('aria-hidden', 'true');
            document.body.style.overflow = previousOverflow;
            if (activeBubble) activeBubble.focus();
        };

        statBubbles.forEach(bubble => {
            bubble.addEventListener('click', () => openStatDetail(bubble));
            bubble.addEventListener('keydown', event => {
                if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    openStatDetail(bubble);
                }
            });
        });

        closeTargets.forEach(target => target.addEventListener('click', closeStatDetail));

        statDetailModal.addEventListener('keydown', event => {
            if (event.key === 'Escape') {
                closeStatDetail();
                return;
            }

            if (event.key === 'Tab') {
                const focusable = Array.from(
                    statDetailModal.querySelectorAll('button, a[href]')
                );
                const first = focusable[0];
                const last = focusable[focusable.length - 1];

                if (event.shiftKey && document.activeElement === first) {
                    event.preventDefault();
                    last.focus();
                } else if (!event.shiftKey && document.activeElement === last) {
                    event.preventDefault();
                    first.focus();
                }
            }
        });
    }

    // ---------- Why Us: stairs + robot + rocket scroll (6th) ----------
    // Stats ke dark dive se same color me continue hota hai.
    // Scroll par robot SVG stairs par hop karta hai — har landing
    // ke saath ek "vs" row flip-in hoti hai aur stair light-up
    // hota hai. Top par pahunch kar robot celebrate karta hai
    // aur rocket launch ho jaata hai (flame + smoke + speed lines).
    // Sab scroll progress se drive hota hai — reverse bhi chalta hai.
    const whyTrack = document.getElementById('whyTrack');
    const whyZoom = document.getElementById('whyZoom');
    const whyDarkFade = document.getElementById('whyDarkFade');
    const whyEndfade = document.getElementById('whyEndfade');
    const whyGhost = document.getElementById('whyGhost');
    const whyHead = document.getElementById('whyHead');
    const whyScene = document.getElementById('whyScene');
    const whyRobot = document.getElementById('whyRobot');
    const whyMobileRobot = document.getElementById('whyMobileRobot');
    const whyRocketWrap = document.getElementById('whyRocketWrap');
    const whyFlame = document.getElementById('whyFlame');
    const whyCta = document.getElementById('whyCta');
    const whyCount = document.getElementById('whyCount');
    const whyBar = document.getElementById('whyBar');
    const whyTitle = document.getElementById('whyTitle');
    const vsRows = document.querySelectorAll('.vs-row');
    const whyStairs = document.querySelectorAll('.wstair');

    if (whyTrack && whyScene && whyRobot && vsRows.length) {
        const whySticky = whyTrack.querySelector('.why-sticky');
        const clamp01 = (v) => Math.min(Math.max(v, 0), 1);
        let whyTicking = false;
        let whyTitleStep = -1;
        let whyTitleTimer = 0;

        // Har stair landing ke saath headline sync hoti hai
        const whyTitles = [
            "Why ambitious businesses don't settle for ordinary software.",
            "Why growth shouldn't wait months for a single launch.",
            "Why the best partners stay long after delivery day.",
            "Why transparent pricing builds lasting trust."
        ];

        // Robot ke waypoints (SVG coords) — ground se shuru,
        // phir har stair ke top-center par landing
        const waypoints = [
            { x: 14,  y: 468 },  // ground (start)
            { x: 82,  y: 398 },  // stair 01
            { x: 187, y: 328 },  // stair 02
            { x: 292, y: 258 },  // stair 03
            { x: 397, y: 188 }   // stair 04
        ];

        // Robot journey ki scroll window — is range me robot
        // CONTINUOUS chalta hai (koi dead scroll nahi, har scroll
        // tick par movement milta hai — smooth feel)
        const journeyStart = 0.06;
        const journeyEnd = 0.72;
        const totalSegs = waypoints.length - 1;

        const updateWhy = () => {
            whyTicking = false;

            const rect = whyTrack.getBoundingClientRect();
            const scrollable = rect.height - window.innerHeight;
            const progress = clamp01(-rect.top / scrollable);
            const vh = window.innerHeight;

            // Pin entry + exit — next section (sol) higher z-index
            // se upar aati hai, sticky peeche atakti nahi
            if (whySticky) {
                whySticky.classList.toggle(
                    'is-pinned', pinDuringHandoff(rect, vh));
            }

            // Entry reveal: stats ke dive se continue hokar pura
            // scene scale(1.3) + blur se normal par aata hai
            const introT = clamp01((vh - rect.top) / (vh * 0.6));
            const introEase = scrollDir < 0 ? 1 : (1 - Math.pow(1 - introT, 3));

            if (whyZoom) {
                const zoomScale = 1.3 - introEase * 0.3;
                const zoomBlur = (1 - introEase) * 6;
                whyZoom.style.transform = 'scale(' + zoomScale.toFixed(4) + ')';
                whyZoom.style.filter =
                    zoomBlur > 0.1 ? 'blur(' + zoomBlur.toFixed(1) + 'px)' : 'none';
            }

            // Dark curtain: sirf neeche aate waqt; reverse par clear
            if (whyDarkFade) {
                whyDarkFade.style.opacity = entryCurtain(introT).toFixed(3);
            }

            // End fade: reverse par clear — black flash nahi
            if (whyEndfade) {
                const endT = diveProgress(clamp01((progress - 0.9) / 0.1));
                whyEndfade.style.opacity = (endT * endT).toFixed(3);
            }

            // Ghost word: left → right drift
            if (whyGhost) {
                const ghostX = (progress - 0.5) * 14;
                whyGhost.style.transform =
                    'translate(calc(-50% + ' + ghostX.toFixed(2) + 'vw), -50%)';
            }

            // Copy column: entry par fade-up
            if (whyHead) {
                whyHead.style.opacity = introEase.toFixed(3);
                whyHead.style.transform =
                    'translateY(' + ((1 - introEase) * 28).toFixed(1) + 'px)';
            }

            // ---- Robot: continuous stair journey ----
            // Scroll ke saath robot lagataar aage badhta hai —
            // s (0 → 4) journey parameter hai; har segment ke andar
            // smoothstep + sin arc se hop jaisa natural motion aata
            // hai, par movement kabhi rukta nahi (no dead scroll).
            const s = clamp01((progress - journeyStart) /
                      (journeyEnd - journeyStart)) * totalSegs;
            const seg = Math.min(Math.floor(s), totalSegs - 1);
            const segT = s - seg;
            const landed = Math.floor(s);
            const walking = s > 0.02 && s < totalSegs - 0.02 && segT > 0.04 && segT < 0.96;

            const a = waypoints[seg];
            const b = waypoints[seg + 1];
            const e = segT * segT * (3 - 2 * segT); // smoothstep
            const rx = a.x + (b.x - a.x) * e;
            const ry = a.y + (b.y - a.y) * e - Math.sin(segT * Math.PI) * 42;

            const mobileRobotScale = window.innerWidth <= 900 ? 1.45 : 1;
            whyRobot.setAttribute('transform',
                'translate(' + rx.toFixed(1) + ' ' + ry.toFixed(1) + ')' +
                ' scale(' + mobileRobotScale + ')');
            whyRobot.classList.toggle('is-walking', walking);

            if (whyMobileRobot) {
                const mobileLeft = 8 + (rx / 560) * 84;
                const mobileTop = (ry / 520) * 100;
                whyMobileRobot.style.left = mobileLeft.toFixed(2) + '%';
                whyMobileRobot.style.top = mobileTop.toFixed(2) + '%';
                whyMobileRobot.classList.toggle('is-walking', walking);
            }

            // Top stair par pahunch kar celebration (arms upar)
            whyRobot.classList.toggle('is-celebrating',
                landed >= totalSegs && progress > journeyEnd + 0.02);

            // ---- Rows + stairs: landing ke saath reveal ----
            const mobileWhy = window.innerWidth <= 900;
            const mobileActiveIndex =
                Math.min(Math.max(landed, 1), vsRows.length) - 1;
            vsRows.forEach((row, i) => {
                const on = mobileWhy
                    ? i === mobileActiveIndex
                    : landed > i;
                row.classList.toggle('is-on', on);
                row.classList.toggle('is-active',
                    mobileWhy ? on : landed === i + 1);
            });
            whyStairs.forEach(stair => {
                const i = parseInt(stair.dataset.stair, 10);
                stair.classList.toggle('is-lit', landed > i);
            });

            // Count + progress bar
            const shown = Math.max(landed, 1);
            if (whyCount) {
                whyCount.textContent =
                    String(shown).padStart(2, '0') + ' / ' +
                    String(vsRows.length).padStart(2, '0');
            }
            if (whyBar) {
                whyBar.style.transform = 'scaleX(' + progress.toFixed(4) + ')';
            }

            // Headline: step change par fade + swap
            if (whyTitle) {
                const titleIdx = Math.min(shown - 1, whyTitles.length - 1);
                if (titleIdx !== whyTitleStep) {
                    whyTitleStep = titleIdx;
                    whyTitle.classList.add('is-swapping');
                    window.clearTimeout(whyTitleTimer);
                    whyTitleTimer = window.setTimeout(() => {
                        whyTitle.textContent = whyTitles[titleIdx];
                        whyTitle.classList.remove('is-swapping');
                    }, 160);
                }
            }

            // ---- Rocket launch (aakhri phase) ----
            // Pehle flame ignite hota hai (shake + smoke + speed lines),
            // phir rocket accelerate hokar frame se bahar nikal jaata hai
            const launchT = clamp01((progress - 0.76) / 0.22);
            whyScene.classList.toggle('is-launching', launchT > 0.02);

            if (whyFlame) {
                const flameScale = Math.min(launchT * 4, 1);
                whyFlame.setAttribute('transform',
                    'scale(1 ' + flameScale.toFixed(3) + ')');
            }

            if (whyRocketWrap) {
                const riseT = clamp01((launchT - 0.3) / 0.7);
                const riseEase = riseT * riseT * riseT; // ease-in — accelerate
                const rocketTravel = window.innerWidth <= 900 ? 30 : 620;
                const rocketY = 148 - riseEase * rocketTravel;
                whyRocketWrap.setAttribute('transform',
                    'translate(500 ' + rocketY.toFixed(1) + ')');
            }

            // CTA: liftoff ke saath pop-in
            if (whyCta) {
                const mobileJourneyDone =
                    window.innerWidth <= 900 && landed >= totalSegs;
                whyCta.classList.toggle('is-on',
                    launchT > 0.35 || mobileJourneyDone);
            }
        };

        window.addEventListener('scroll', () => {
            if (!whyTicking) {
                whyTicking = true;
                requestAnimationFrame(updateWhy);
            }
        }, { passive: true });

        window.addEventListener('resize', updateWhy);
        updateWhy();
    }

    // ---------- Solutions: gate reveal story scroll (7th) ----------
    // Why ke dark dive se same color me continue hota hai.
    // Act 1: stressed businessman band gate ke saamne, stress
    // chips float karti hain. Act 2: doors 3D me khulte hain,
    // andar se roshni — banda happy (arms up, briefcase hawa me).
    // Act 3: camera gate ke through walk karta hai — scene zoom
    // hokar white flash me ghul jaata hai. Act 4: light stage
    // par pricing cards flip-in + Web/Web+Mobile live toggle.
    // Sab scroll progress se drive hota hai — reverse bhi chalta hai.
    const solTrack = document.getElementById('solutionsTrack');
    const solZoom = document.getElementById('solZoom');
    const solDarkFade = document.getElementById('solDarkFade');
    const solEndfade = document.getElementById('solEndfade');
    const solGhost = document.getElementById('solGhost');
    const gateScene = document.getElementById('gateScene');
    const gateDoorL = document.getElementById('gateDoorL');
    const gateDoorR = document.getElementById('gateDoorR');
    const gateGlow = document.getElementById('gateGlow');
    const gateFlash = document.getElementById('gateFlash');
    const gateHint = document.getElementById('gateHint');
    const bizman = document.getElementById('bizman');
    const solStage = document.getElementById('solStage');
    const solHead = document.getElementById('solHead');
    const solToggleRow = document.getElementById('solToggleRow');
    const gateCaps = document.querySelectorAll('.gate-cap');
    const stressChips = document.querySelectorAll('.stress-chip');
    const solCardsEl = document.getElementById('solCards');
    const solCardsTrack = document.getElementById('solCardsTrack');

    // Infinite marquee: clone cards once so -50% translate loops cleanly
    if (solCardsTrack && !solCardsTrack.dataset.cloned) {
        const originals = Array.from(solCardsTrack.children);
        originals.forEach((card) => {
            const clone = card.cloneNode(true);
            clone.setAttribute('aria-hidden', 'true');
            clone.querySelectorAll('a').forEach((a) => {
                a.setAttribute('tabindex', '-1');
            });
            solCardsTrack.appendChild(clone);
        });
        solCardsTrack.dataset.cloned = '1';
    }

    if (solTrack && gateScene && gateDoorL && gateDoorR && solStage) {
        const solSticky = solTrack.querySelector('.sol-sticky');
        const clamp01 = (v) => Math.min(Math.max(v, 0), 1);
        let solTicking = false;

        const updateSolutions = () => {
            solTicking = false;

            const rect = solTrack.getBoundingClientRect();
            const scrollable = rect.height - window.innerHeight;
            const progress = clamp01(-rect.top / scrollable);
            const vh = window.innerHeight;

            // Pin entry + exit — quest higher z-index se upar aata
            // hai (FAQ→CTA jaisa handoff, bina atke)
            if (solSticky) {
                solSticky.classList.toggle(
                    'is-pinned', pinDuringHandoff(rect, vh));
            }

            // Entry reveal: why ke dive se continue hokar pura
            // scene scale(1.3) + blur se normal par aata hai
            const introT = clamp01((vh - rect.top) / (vh * 0.6));
            const introEase = scrollDir < 0 ? 1 : (1 - Math.pow(1 - introT, 3));

            if (solZoom) {
                const zoomScale = 1.3 - introEase * 0.3;
                const zoomBlur = (1 - introEase) * 6;
                solZoom.style.transform = 'scale(' + zoomScale.toFixed(4) + ')';
                solZoom.style.filter =
                    zoomBlur > 0.1 ? 'blur(' + zoomBlur.toFixed(1) + 'px)' : 'none';
            }

            // Dark curtain: sirf neeche aate waqt; reverse par clear
            if (solDarkFade) {
                solDarkFade.style.opacity = entryCurtain(introT).toFixed(3);
            }

            // Ghost word: right → left drift
            if (solGhost) {
                const ghostX = (0.5 - progress) * 14;
                solGhost.style.transform =
                    'translate(calc(-50% + ' + ghostX.toFixed(2) + 'vw), -50%)';
            }

            // ---- Story phases ----
            // doorT: gate opening | walkT: camera walk-through
            const doorT = clamp01((progress - 0.24) / 0.22);
            const walkT = clamp01((progress - 0.5) / 0.16);
            const contentT = clamp01((progress - 0.64) / 0.09);

            // Scroll hint: thoda scroll hote hi gayab
            if (gateHint) {
                gateHint.style.opacity =
                    (1 - clamp01((progress - 0.05) / 0.05)).toFixed(3);
            }

            // Captions: pehle problem, phir welcome
            if (gateCaps.length === 2) {
                gateCaps[0].classList.toggle('is-on',
                    introT > 0.5 && doorT < 0.5);
                gateCaps[1].classList.toggle('is-on',
                    doorT >= 0.5 && walkT < 0.55);
            }

            // Stress chips: ek-ek karke pop-in; gate khulte hi fly-away
            stressChips.forEach((chip, i) => {
                const chipOn = progress > 0.07 + i * 0.035;
                const flyOff = doorT > 0.12;
                chip.classList.toggle('is-on', chipOn && !flyOff);
                chip.classList.toggle('is-off', flyOff);
            });

            // ---- Doors: 3D swing (andar ki taraf khulte hain) ----
            const doorEase = doorT < 0.5
                ? 4 * doorT * doorT * doorT
                : 1 - Math.pow(-2 * doorT + 2, 3) / 2; // easeInOutCubic
            const doorAngle = doorEase * 112;

            gateDoorL.style.transform = 'rotateY(' + (-doorAngle).toFixed(2) + 'deg)';
            gateDoorR.style.transform = 'rotateY(' + doorAngle.toFixed(2) + 'deg)';
            // Businessman ke happy/smile state ke saath logo reveal ho.
            gateScene.classList.toggle('is-open', doorT > 0.6);

            // Roshni ka burst — doors ke saath badhta hai,
            // walk-through me flash ko handover kar deta hai
            if (gateGlow) {
                const glow = Math.min(doorT * 1.5, 1) * (1 - walkT);
                gateGlow.style.opacity = glow.toFixed(3);
            }

            // Businessman: gate aadha khulte hi khushi (arms up!)
            if (bizman) {
                bizman.classList.toggle('is-happy', doorT > 0.6);
            }

            // ---- Camera walk-through: scene zoom + fade ----
            const walkEase = walkT * walkT; // ease-in — accelerate
            const sceneScale = 1 + walkEase * 2.2;
            const sceneOpacity = 1 - clamp01((walkT - 0.5) / 0.5);
            gateScene.style.transform = 'scale(' + sceneScale.toFixed(4) + ')';
            gateScene.style.opacity = sceneOpacity.toFixed(3);
            gateScene.style.visibility = sceneOpacity <= 0 ? 'hidden' : 'visible';

            // White flash: walk ke beech me peak, content par fade-out
            if (gateFlash) {
                const flashIn = clamp01((walkT - 0.25) / 0.55);
                const flashOut = clamp01((progress - 0.68) / 0.09);
                gateFlash.style.opacity = (flashIn * (1 - flashOut)).toFixed(3);
            }

            // ---- Act 4: solutions stage reveal ----
            solStage.style.opacity = contentT.toFixed(3);
            solStage.style.transform =
                'scale(' + (1.05 - contentT * 0.05).toFixed(4) + ')';
            solStage.classList.toggle('is-live', contentT > 0.9);

            // Heading + toggle: fade-up stagger
            if (solHead) {
                const hT = clamp01((progress - 0.67) / 0.08);
                const hE = 1 - Math.pow(1 - hT, 3);
                solHead.style.opacity = hE.toFixed(3);
                solHead.style.transform =
                    'translateY(' + ((1 - hE) * 30).toFixed(1) + 'px)';
            }
            if (solToggleRow) {
                const tT = clamp01((progress - 0.71) / 0.07);
                const tE = 1 - Math.pow(1 - tT, 3);
                solToggleRow.style.opacity = tE.toFixed(3);
                solToggleRow.style.transform =
                    'translateY(' + ((1 - tE) * 24).toFixed(1) + 'px)';
            }

            // Cards slider: whole track fades/slides in once,
            // then hold 3 cards briefly before marquee starts
            if (solCardsEl) {
                const cT = clamp01((progress - 0.74) / 0.12);
                const cE = 1 - Math.pow(1 - cT, 3);
                solCardsEl.style.opacity = cE.toFixed(3);
                solCardsEl.style.transform =
                    'translateY(' + ((1 - cE) * 40).toFixed(1) + 'px)' +
                    ' scale(' + (0.96 + cE * 0.04).toFixed(4) + ')';

                if (solCardsTrack && cE > 0.95 && !solCardsTrack.dataset.started) {
                    solCardsTrack.dataset.started = '1';
                    window.setTimeout(() => {
                        solCardsTrack.classList.add('is-running');
                    }, 1400);
                }
            }

            // End dive → quest section seamless handoff
            if (solEndfade) {
                const endT = diveProgress(clamp01((progress - 0.9) / 0.1));
                solEndfade.style.opacity = (endT * endT).toFixed(3);
            }
        };

        window.addEventListener('scroll', () => {
            if (!solTicking) {
                solTicking = true;
                requestAnimationFrame(updateSolutions);
            }
        }, { passive: true });

        window.addEventListener('resize', updateSolutions);
        updateSolutions();
    }

    // ---------- Solutions: Web / Web+Mobile toggle ----------
    // Switch dabane par timelines swap hoti hain (4→6, 8→12,
    // 16→20 weeks) + "Web + mobile scope" line reveal hoti hai.
    const solSwitch = document.getElementById('solSwitch');

    if (solSwitch && solStage) {
        const labelWeb = document.querySelector('.sol-label-web');
        const labelMobile = document.querySelector('.sol-label-mobile');
        const weekEls = document.querySelectorAll('.sol-weeks');

        solSwitch.addEventListener('click', () => {
            const mobileScope =
                solSwitch.getAttribute('aria-checked') !== 'true';

            solSwitch.setAttribute('aria-checked', String(mobileScope));
            solStage.classList.toggle('is-mobile-scope', mobileScope);
            if (labelWeb) labelWeb.classList.toggle('is-active', !mobileScope);
            if (labelMobile) labelMobile.classList.toggle('is-active', mobileScope);

            // Number swap — chhota fade-up micro animation
            weekEls.forEach(el => {
                el.classList.add('is-swapping');
                setTimeout(() => {
                    el.textContent = mobileScope
                        ? el.dataset.mobile : el.dataset.web;
                    el.classList.remove('is-swapping');
                }, 200);
            });
        });
    }

    // ---------- Solutions cards: hover stays still (no 3D tilt) ----------
    // Intentionally no pointer tilt — cards should not shake on hover.

    // ---------- Growth Quest: reward run (8th) ----------
    // Solutions ke dark dive se continue. Robot START se FINISH
    // tak path follow karta hai; beech me benefit cards unlock.
    // FINISH pe chest khulta hai → cracker burst → % discount
    // count-up → niche CTA. Sab scroll progress se reverse-safe.
    const questTrack = document.getElementById('questTrack');
    const questZoom = document.getElementById('questZoom');
    const questDarkFade = document.getElementById('questDarkFade');
    const questGhost = document.getElementById('questGhost');
    const questHead = document.getElementById('questHead');
    const questStage = document.getElementById('questStage');
    const questHud = document.getElementById('questHud');
    const questHudFill = document.getElementById('questHudFill');
    const questScore = document.getElementById('questScore');
    const questBoard = document.getElementById('questBoard');
    const questBoardTilt = document.getElementById('questBoardTilt');
    const questRouteGlow = document.getElementById('questRouteGlow');
    const questRobotWrap = document.getElementById('questRobotWrap');
    const questRobot = document.getElementById('questRobot');
    const questTrail = document.getElementById('questTrail');
    const questEnd = document.getElementById('questEnd');
    const questPopper = document.getElementById('questPopper');
    const questCracker = document.getElementById('questCracker');
    const questShockwave = document.getElementById('questShockwave');
    const questFlash = document.getElementById('questFlash');
    const questPrize = document.getElementById('questPrize');
    const questConfetti = document.getElementById('questConfetti');
    const questPct = document.getElementById('questPct');
    const questCta = document.getElementById('questCta');
    const questHint = document.getElementById('questHint');
    const questBenefits = document.querySelectorAll('.quest-benefit');
    const questNodes = document.querySelectorAll('.quest-node');
    const questGems = document.querySelectorAll('.quest-hud-gem');

    if (questTrack && questRobotWrap && questRobot) {
        const questSticky = questTrack.querySelector('.quest-sticky');
        const clamp01 = (v) => Math.min(Math.max(v, 0), 1);
        let questTicking = false;
        let crackerFired = false;
        let routeLen = 1200;
        let renderedProgress = null;
        const reduceQuestMotion = window.matchMedia(
            '(prefers-reduced-motion: reduce)').matches;
        const unlocked = [false, false, false, false];

        if (questRouteGlow) {
            routeLen = questRouteGlow.getTotalLength() || 1200;
            questRouteGlow.style.strokeDasharray = routeLen.toFixed(1);
            questRouteGlow.style.strokeDashoffset = routeLen.toFixed(1);
        }

        // Path waypoints — START → checkpoints → FINISH (x%, y%)
        const route = [
            { x: 8,  y: 72 },
            { x: 11, y: 78 },
            { x: 30, y: 14 },
            { x: 66, y: 82 },
            { x: 72, y: 14 },
            { x: 78, y: 22 },
            { x: 86, y: 22 }
        ];

        const lerp = (a, b, t) => a + (b - a) * t;

        const pointOnRoute = (t) => {
            const n = route.length - 1;
            const scaled = clamp01(t) * n;
            const i = Math.min(Math.floor(scaled), n - 1);
            const local = scaled - i;
            const s = local * local * (3 - 2 * local);
            return {
                x: lerp(route[i].x, route[i + 1].x, s),
                y: lerp(route[i].y, route[i + 1].y, s)
            };
        };

        // Subtle 3D board tilt on mouse
        const canTiltQuestBoard = window.matchMedia(
            '(min-width: 901px) and (pointer: fine)').matches;
        if (questBoard && questBoardTilt && canTiltQuestBoard) {
            const maxTilt = 7;
            const prefersReduced = window.matchMedia(
                '(prefers-reduced-motion: reduce)').matches;

            if (!prefersReduced) {
                questBoard.addEventListener('pointermove', (e) => {
                    const r = questBoard.getBoundingClientRect();
                    const px = (e.clientX - r.left) / r.width - 0.5;
                    const py = (e.clientY - r.top) / r.height - 0.5;
                    questBoardTilt.style.transform =
                        'rotateX(' + (-py * maxTilt).toFixed(2) + 'deg)' +
                        ' rotateY(' + (px * maxTilt * 1.4).toFixed(2) + 'deg)';
                });

                questBoard.addEventListener('pointerleave', () => {
                    questBoardTilt.style.transform = '';
                });
            }
        }

        const updateQuest = () => {
            const rect = questTrack.getBoundingClientRect();
            const scrollable = rect.height - window.innerHeight;
            let targetProgress = clamp01(-rect.top / scrollable);

            // Scroll-wheel/touch deltas ko damp karke game motion smooth rakho.
            // First render aur reduced-motion mode me exact position use hoti hai.
            if (renderedProgress === null || reduceQuestMotion) {
                renderedProgress = targetProgress;
            } else {
                renderedProgress += (targetProgress - renderedProgress) * 0.16;
            }
            const progress = renderedProgress;
            const vh = window.innerHeight;

            if (questSticky) {
                questSticky.classList.toggle(
                    'is-pinned', pinDuringHandoff(rect, vh));
            }

            const introT = clamp01((vh - rect.top) / (vh * 0.55));
            const introEase = scrollDir < 0 ? 1 : (1 - Math.pow(1 - introT, 3));

            if (questZoom) {
                const zoomScale = 1.25 - introEase * 0.25;
                const zoomBlur = (1 - introEase) * 5;
                questZoom.style.transform = 'scale(' + zoomScale.toFixed(4) + ')';
                questZoom.style.filter =
                    zoomBlur > 0.1 ? 'blur(' + zoomBlur.toFixed(1) + 'px)' : 'none';
            }

            if (questDarkFade) {
                questDarkFade.style.opacity = entryCurtain(introT).toFixed(3);
            }

            if (questGhost) {
                const ghostX = (0.5 - progress) * 12;
                questGhost.style.transform =
                    'translate(calc(-50% + ' + ghostX.toFixed(2) + 'vw), -50%)';
            }

            // Head + HUD fade-in
            const headT = clamp01((progress - 0.02) / 0.1);
            const headE = 1 - Math.pow(1 - headT, 3);

            if (questHead) {
                questHead.style.opacity = headE.toFixed(3);
                questHead.style.transform =
                    'translateY(' + ((1 - headE) * 24).toFixed(1) + 'px)';
            }

            if (questHud) {
                questHud.style.opacity = headE.toFixed(3);
                questHud.style.transform =
                    'translateY(' + ((1 - headE) * 16).toFixed(1) + 'px)';
            }

            if (questHint) {
                questHint.style.opacity =
                    (1 - clamp01((progress - 0.04) / 0.06)).toFixed(3);
            }

            // Robot walk along path
            // Journey ko section ke end tak spread rakho, taaki FINISH
            // ke baad reward ke liye extra blank scroll na karna pade.
            const walkT = clamp01((progress - 0.08) / 0.82);
            const pos = pointOnRoute(walkT);
            questRobotWrap.style.left = pos.x.toFixed(2) + '%';
            questRobotWrap.style.top = pos.y.toFixed(2) + '%';

            const isRunning = walkT > 0.02 && walkT < 0.98;
            questRobot.classList.toggle('is-running', isRunning);

            if (questTrail) {
                questTrail.classList.toggle('is-on', isRunning);
            }

            const lookAhead = pointOnRoute(Math.min(walkT + 0.02, 1));
            const facingRight = lookAhead.x >= pos.x - 0.01;
            questRobotWrap.style.transform =
                'translate(-50%, -78%) scaleX(' + (facingRight ? 1 : -1) + ')';

            // Glowing path trail follows robot
            if (questRouteGlow) {
                const offset = routeLen * (1 - walkT);
                questRouteGlow.style.strokeDashoffset = offset.toFixed(1);
            }

            if (questHudFill) {
                questHudFill.style.width = (walkT * 100).toFixed(1) + '%';
            }

            // Unlock checkpoints — sirf robot pahunchne par dikhao
            let unlockCount = 0;
            const canUnlock = walkT > 0.01;

            questBenefits.forEach((card, i) => {
                const unlockAt = (i + 1) / (route.length - 1);
                const on = canUnlock && walkT >= unlockAt - 0.015;

                if (on && !unlocked[i]) {
                    unlocked[i] = true;
                    card.classList.add('is-pop');
                    setTimeout(() => card.classList.remove('is-pop'), 600);
                }
                if (!on) unlocked[i] = false;

                card.classList.toggle('is-on', on);
                if (on) unlockCount++;

                if (questNodes[i]) {
                    questNodes[i].classList.toggle('is-on', on);
                }
                if (questGems[i]) {
                    questGems[i].classList.toggle('is-on', on);
                }
            });

            if (questScore) {
                questScore.textContent = unlockCount + ' of 4';
            }

            // Finish: popper → flash → cracker → reward panel → CTA
            const finishT = clamp01((progress - 0.89) / 0.025);
            const prizeT = clamp01((progress - 0.9) / 0.03);
            const ctaT = clamp01((progress - 0.905) / 0.03);
            const showReward = prizeT > 0.08;

            if (questStage) {
                questStage.classList.toggle('is-reward', showReward);
            }
            if (questSticky) {
                questSticky.classList.toggle('is-reward', showReward);
            }

            if (questPopper) {
                questPopper.classList.toggle('is-pop', finishT > 0.15 && finishT < 0.55);
            }

            if (questEnd) {
                questEnd.classList.toggle('is-open', finishT > 0.35);
            }

            if (questFlash) {
                const flash = finishT > 0.38 && finishT < 0.62
                    ? (1 - Math.abs(finishT - 0.5) / 0.12) : 0;
                questFlash.style.opacity = (flash * 0.85).toFixed(3);
            }

            if (questCracker) {
                if (finishT > 0.4 && !crackerFired) {
                    crackerFired = true;
                    questCracker.classList.remove('is-burst');
                    void questCracker.offsetWidth;
                    questCracker.classList.add('is-burst');
                    questRobot.classList.add('is-celebrate');

                    if (questShockwave) {
                        questShockwave.classList.remove('is-burst');
                        void questShockwave.offsetWidth;
                        questShockwave.classList.add('is-burst');
                    }
                }
                if (finishT < 0.25) {
                    crackerFired = false;
                    questCracker.classList.remove('is-burst');
                    questRobot.classList.remove('is-celebrate');
                    if (questShockwave) {
                        questShockwave.classList.remove('is-burst');
                    }
                }
            }

            if (questPrize) {
                questPrize.classList.toggle('is-on', showReward);
            }

            if (questConfetti) {
                questConfetti.classList.toggle('is-on', prizeT > 0.2);
                if (prizeT <= 0.2) {
                    questConfetti.querySelectorAll('span').forEach(s => {
                        s.style.animation = 'none';
                        void s.offsetWidth;
                        s.style.animation = '';
                    });
                }
            }

            if (questPct) {
                questPct.textContent = String(Math.round(prizeT * 20));
            }

            if (questCta) {
                questCta.classList.toggle('is-on', ctaT > 0.15);
            }

            if (!reduceQuestMotion &&
                Math.abs(targetProgress - renderedProgress) > 0.0001) {
                questTicking = true;
                requestAnimationFrame(updateQuest);
            } else {
                renderedProgress = targetProgress;
                questTicking = false;
            }
        };

        window.addEventListener('scroll', () => {
            if (!questTicking) {
                questTicking = true;
                requestAnimationFrame(updateQuest);
            }
        }, { passive: true });

        window.addEventListener('resize', updateQuest);
        updateQuest();
    }

    // ---------- FAQ Voyage: 3D scroll FAQ reveal (9th) ----------
    const faqVoyageTrack = document.getElementById('faqVoyageTrack');
    const faqVoyageSticky = document.getElementById('faqVoyageSticky');
    const faqVoyageZoom = document.getElementById('faqVoyageZoom');
    const faqVoyageFade = document.getElementById('faqVoyageFade');
    const faqVoyageHead = document.getElementById('faqVoyageHead');
    const faqVoyageCore = document.getElementById('faqVoyageCore');
    const faqVoyageServiceGrid = document.querySelector('.faq-voyage-app-tiles');
    const faqVoyageServiceTiles = document.querySelectorAll('.faq-voyage-app-tile');
    const faqVoyageProgress = document.getElementById('faqVoyageProgress');
    const faqVoyageItems = document.querySelectorAll('.faq-voyage-item');

    if (faqVoyageTrack && faqVoyageItems.length) {
        const clamp01 = (v) => Math.min(Math.max(v, 0), 1);
        let faqTicking = false;

        const updateFaqVoyage = () => {
            faqTicking = false;
            const rect = faqVoyageTrack.getBoundingClientRect();
            const vh = window.innerHeight;
            const scrollable = Math.max(rect.height - vh, 1);
            const progress = clamp01(-rect.top / scrollable);

            if (faqVoyageSticky) {
                faqVoyageSticky.classList.toggle(
                    'is-pinned', pinDuringHandoff(rect, vh));
            }

            const introT = clamp01((vh - rect.top) / (vh * 0.55));
            // Reverse: zoom already settled — blur/scale stuck na rahe
            const introEase = scrollDir < 0 ? 1 : (1 - Math.pow(1 - introT, 3));

            if (faqVoyageZoom) {
                const zoomScale = 1.14 - introEase * 0.14;
                const blur = (1 - introEase) * 4;
                faqVoyageZoom.style.transform = 'scale(' + zoomScale.toFixed(4) + ')';
                faqVoyageZoom.style.filter = blur > 0.08
                    ? 'blur(' + blur.toFixed(1) + 'px)'
                    : 'none';
            }

            if (faqVoyageFade) {
                faqVoyageFade.style.opacity = entryCurtain(introT).toFixed(3);
            }

            const headT = clamp01((progress - 0.02) / 0.16);
            const headEase = 1 - Math.pow(1 - headT, 3);
            if (faqVoyageHead) {
                faqVoyageHead.style.opacity = headEase.toFixed(3);
                faqVoyageHead.style.transform =
                    'translateY(' + ((1 - headEase) * 22).toFixed(1) + 'px)';
            }

            if (faqVoyageProgress) {
                const lineT = clamp01((progress - 0.08) / 0.82);
                faqVoyageProgress.style.width = (lineT * 100).toFixed(1) + '%';
            }

            if (faqVoyageCore) {
                const spin = Math.sin(progress * Math.PI * 4) * 12;
                const tiltX = -8 + progress * 16;
                faqVoyageCore.style.transform =
                    'rotateY(' + spin.toFixed(2) + 'deg)' +
                    ' rotateX(' + tiltX.toFixed(2) + 'deg)';
            }

            if (faqVoyageServiceGrid) {
                const orbit = progress * 360;
                faqVoyageServiceGrid.style.transform =
                    'translateZ(26px) rotateZ(' + orbit.toFixed(2) + 'deg)';
                faqVoyageServiceTiles.forEach((tile) => {
                    tile.style.transform = 'rotateZ(' + (-orbit).toFixed(2) + 'deg)';
                });
            }

            const total = faqVoyageItems.length;
            faqVoyageItems.forEach((item, i) => {
                const start = 0.14 + i * 0.16;
                const localT = clamp01((progress - start) / 0.18);
                const active = localT > 0.25;
                const offsetY = (1 - localT) * 18;
                const scale = 0.96 + localT * 0.04;

                item.classList.toggle('is-active', active);
                item.style.opacity = (0.28 + localT * 0.72).toFixed(3);
                item.style.transform =
                    'translateY(' + offsetY.toFixed(1) + 'px) scale(' + scale.toFixed(3) + ')';
                item.style.zIndex = String(total - i);
            });
        };

        window.addEventListener('scroll', () => {
            if (!faqTicking) {
                faqTicking = true;
                requestAnimationFrame(updateFaqVoyage);
            }
        }, { passive: true });

        window.addEventListener('resize', updateFaqVoyage);
        updateFaqVoyage();
    }

    // ---------- Marketing zoom: section 3 → 4 transition ----------
    // Expertise ke aakhri hisse me digital marketing ki pic small se
    // fullscreen tak zoom hoti hai; phir services entry par wapas
    // small hokar fade out hoti hai — peeche section 4 apne aap
    // reveal ho jaata hai. Sab scroll progress se drive hota hai.
    const marketingZoom = document.getElementById('marketingZoom');

    if (marketingZoom && expertiseTrack && servicesTrack) {
        const marketingImg = marketingZoom.querySelector('img');
        const clamp01 = (v) => Math.min(Math.max(v, 0), 1);
        let mzTicking = false;

        const updateMarketingZoom = () => {
            mzTicking = false;

            const vh = window.innerHeight;
            const exRect = expertiseTrack.getBoundingClientRect();
            const svRect = servicesTrack.getBoundingClientRect();

            // Reverse scroll: marketing overlay hatao — warna fullscreen
            // image / dark gap flash hota hai jab wapas upar jaate ho
            if (scrollDir < 0) {
                marketingZoom.style.opacity = '0';
                marketingZoom.style.visibility = 'hidden';
                return;
            }

            // Phase A — last card hold ke baad (~14%) me pic zoom-in
            // holdEnd (0.86) se sync — Digital Marketing pehle clearly
            // dikhe, phir hi marketing zoom start ho
            const exProgress = clamp01(-exRect.top / (exRect.height - vh));
            const holdEnd = 0.86;
            const inT = clamp01((exProgress - holdEnd) / (1 - holdEnd));

            // Phase B — services entry par pic small + fade out
            const outT = clamp01((vh - svRect.top) / (vh * 0.6));

            if (inT <= 0 || outT >= 1) {
                marketingZoom.style.opacity = '0';
                marketingZoom.style.visibility = 'hidden';
                return;
            }
            marketingZoom.style.visibility = 'visible';

            let scale, radius, opacity;
            if (outT > 0) {
                // Shrink: fullscreen se chhoti hote hue fade
                const e = 1 - Math.pow(1 - outT, 3);
                scale = 1 - e * 0.84;
                radius = e * 30;
                opacity = 1 - clamp01((outT - 0.5) / 0.5);
            } else {
                // Grow: chhoti pic se fullscreen tak
                const e = 1 - Math.pow(1 - inT, 3);
                scale = 0.3 + e * 0.7;
                radius = (1 - e) * 30;
                opacity = Math.min(inT * 3, 1);
            }

            marketingZoom.style.opacity = opacity.toFixed(3);
            marketingImg.style.transform = 'scale(' + scale.toFixed(4) + ')';
            marketingImg.style.borderRadius = radius.toFixed(1) + 'px';
        };

        window.addEventListener('scroll', () => {
            if (!mzTicking) {
                mzTicking = true;
                requestAnimationFrame(updateMarketingZoom);
            }
        }, { passive: true });

        window.addEventListener('resize', updateMarketingZoom);
        updateMarketingZoom();
    }

    // ---------- About page: 3D visual + company story steps ----------
    const aboutStoryTrack = document.getElementById('aboutStoryTrack');
    const aboutStoryVisual = document.getElementById('aboutStoryVisual');
    const aboutStoryImage = document.getElementById('aboutStoryImage');
    const aboutStorySteps = document.querySelectorAll('[data-about-step]');
    const aboutStoryProgress = document.getElementById('aboutStoryProgress');
    const aboutStoryCount = document.getElementById('aboutStoryCount');

    if (aboutStoryTrack && aboutStorySteps.length) {
        const clamp01 = (value) => Math.min(Math.max(value, 0), 1);
        const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
        const hasCrispCloudArt = aboutStoryImage?.querySelector('.about-cloud-art');
        let activeAboutStep = -1;
        let aboutTicking = false;

        const setAboutStep = (index) => {
            if (index === activeAboutStep) return;
            activeAboutStep = index;
            aboutStorySteps.forEach((step, i) => {
                step.classList.toggle('is-active', i === index);
                step.setAttribute('aria-hidden', i === index ? 'false' : 'true');
            });
            if (aboutStoryCount) {
                aboutStoryCount.textContent = String(index + 1).padStart(2, '0');
            }
        };

        const updateAboutStory = () => {
            aboutTicking = false;

            const rect = aboutStoryTrack.getBoundingClientRect();
            const scrollable = Math.max(rect.height - window.innerHeight, 1);
            const progress = clamp01(-rect.top / scrollable);
            const stepIndex = Math.min(
                Math.floor(progress * aboutStorySteps.length),
                aboutStorySteps.length - 1
            );

            setAboutStep(stepIndex);

            if (aboutStoryProgress) {
                const filled = ((stepIndex + 1) / aboutStorySteps.length) * 100;
                aboutStoryProgress.style.width = filled.toFixed(2) + '%';
            }

            if (hasCrispCloudArt && aboutStoryVisual && aboutStoryImage) {
                // Keep text and SVG edges pixel-sharp. Rotating/scaling a parent
                // makes browsers rasterize the whole scene and blurs small type.
                aboutStoryVisual.style.transform = 'none';
                aboutStoryImage.style.transform = 'none';
            } else if (!prefersReducedMotion.matches && aboutStoryVisual && aboutStoryImage) {
                const wave = Math.sin(progress * Math.PI * 2);
                const turn = -7 + progress * 14;
                const lift = wave * -9;
                const zoom = 0.97 + Math.sin(progress * Math.PI) * 0.055;

                aboutStoryVisual.style.transform =
                    'translate3d(0,' + lift.toFixed(2) + 'px,0) ' +
                    'rotateX(' + (wave * 1.8).toFixed(2) + 'deg) ' +
                    'rotateY(' + turn.toFixed(2) + 'deg)';
                aboutStoryImage.style.transform =
                    'translateZ(' + (18 + progress * 34).toFixed(1) + 'px) ' +
                    'rotateY(' + (-turn * 0.28).toFixed(2) + 'deg) ' +
                    'scale(' + zoom.toFixed(4) + ')';
            }
        };

        const requestAboutUpdate = () => {
            if (!aboutTicking) {
                aboutTicking = true;
                requestAnimationFrame(updateAboutStory);
            }
        };

        window.addEventListener('scroll', requestAboutUpdate, { passive: true });
        window.addEventListener('resize', requestAboutUpdate);
        prefersReducedMotion.addEventListener?.('change', requestAboutUpdate);
        updateAboutStory();
    }

    // ---------- About page: scroll-driven 3D Vision, Mission & Values ----------
    const vmvTabs = Array.from(document.querySelectorAll('[data-vmv-tab]'));
    const vmvPanels = Array.from(document.querySelectorAll('[data-vmv-panel]'));

    if (vmvTabs.length && vmvPanels.length) {
        const vmvReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
        let activeVmvPanel = -1;
        let vmvTicking = false;

        const setActiveVmvPanel = (index) => {
            if (index === activeVmvPanel) return;
            activeVmvPanel = index;
            vmvTabs.forEach((tab) => {
                const isSelected = tab.dataset.vmvTab === vmvPanels[index]?.dataset.vmvPanel;
                tab.classList.toggle('is-active', isSelected);
                tab.setAttribute('aria-pressed', isSelected ? 'true' : 'false');
            });
            vmvPanels.forEach((panel, panelIndex) => {
                panel.classList.toggle('is-active', panelIndex === index);
            });
        };

        const updateVmvScene = () => {
            vmvTicking = false;
            const viewportCenter = window.innerHeight * 0.54;
            let closestIndex = 0;
            let closestDistance = Infinity;

            vmvPanels.forEach((panel, index) => {
                const rect = panel.getBoundingClientRect();
                const panelCenter = rect.top + rect.height * 0.5;
                const distance = Math.abs(panelCenter - viewportCenter);
                if (distance < closestDistance) {
                    closestDistance = distance;
                    closestIndex = index;
                }

                if (!vmvReducedMotion.matches && window.innerWidth > 760) {
                    const travel = Math.max(window.innerHeight * 0.72, 1);
                    const progress = Math.max(-1, Math.min(1, (panelCenter - viewportCenter) / travel));
                    panel.style.setProperty('--vmv-scroll', progress.toFixed(4));
                    panel.style.setProperty('--vmv-abs', Math.abs(progress).toFixed(4));
                } else {
                    panel.style.removeProperty('--vmv-scroll');
                    panel.style.removeProperty('--vmv-abs');
                }
            });

            setActiveVmvPanel(closestIndex);
        };

        const requestVmvUpdate = () => {
            if (!vmvTicking) {
                vmvTicking = true;
                requestAnimationFrame(updateVmvScene);
            }
        };

        vmvTabs.forEach((tab) => {
            tab.addEventListener('click', () => {
                const panel = vmvPanels.find((item) => item.dataset.vmvPanel === tab.dataset.vmvTab);
                panel?.scrollIntoView({
                    behavior: vmvReducedMotion.matches ? 'auto' : 'smooth',
                    block: window.innerWidth > 760 ? 'center' : 'start'
                });
            });
        });

        window.addEventListener('scroll', requestVmvUpdate, { passive: true });
        window.addEventListener('resize', requestVmvUpdate);
        vmvReducedMotion.addEventListener?.('change', requestVmvUpdate);
        updateVmvScene();
    }

    // ---------- About page: interactive Why Choose Us quest ----------
    const whyGameTrack = document.getElementById('whyGameTrack');
    const whyGameStage = whyGameTrack?.querySelector('.why-game-stage');
    const whyGameCards = Array.from(document.querySelectorAll('[data-why-card]'));
    const whyGameNav = Array.from(document.querySelectorAll('[data-why-nav]'));
    const whyGameActions = Array.from(document.querySelectorAll('[data-why-complete]'));
    const whyGameCount = document.getElementById('whyGameCount');
    const whyGameProgress = document.getElementById('whyGameProgress');
    const whyGameScore = document.getElementById('whyGameScore');
    const whyGameToast = document.getElementById('whyGameToast');

    if (whyGameTrack && whyGameCards.length) {
        let activeWhyLevel = -1;
        let unlockedWhyLevel = 0;
        let whyScore = 0;
        const completedWhyLevels = new Set();
        const levelNames = ['Discover', 'Build', 'Grow'];

        const setWhyLevel = (index) => {
            if (index > unlockedWhyLevel || index === activeWhyLevel) return;
            activeWhyLevel = index;

            whyGameCards.forEach((card, cardIndex) => {
                card.classList.toggle('is-active', cardIndex === index);
                card.classList.toggle('is-before', cardIndex < index);
                card.setAttribute('aria-hidden', cardIndex === index ? 'false' : 'true');
            });

            whyGameNav.forEach((button, buttonIndex) => {
                const isActive = buttonIndex === index;
                button.classList.toggle('is-active', isActive);
                button.setAttribute('aria-current', isActive ? 'step' : 'false');
            });

            if (whyGameCount) whyGameCount.textContent = String(index + 1).padStart(2, '0');
        };

        const showWhyReward = (title, message) => {
            if (!whyGameToast) return;
            whyGameToast.querySelector('strong').textContent = title;
            whyGameToast.querySelector('span').textContent = message;
            whyGameToast.classList.remove('is-visible');
            void whyGameToast.offsetWidth;
            whyGameToast.classList.add('is-visible');
        };

        const completeWhyLevel = (index) => {
            if (index !== activeWhyLevel || index > unlockedWhyLevel) return;

            if (completedWhyLevels.has(index)) {
                if (index === whyGameCards.length - 1) {
                    window.location.href = 'contact';
                }
                return;
            }

            completedWhyLevels.add(index);
            whyScore += 100;
            if (whyGameScore) whyGameScore.textContent = String(whyScore).padStart(3, '0');
            if (whyGameProgress) {
                whyGameProgress.style.width = ((completedWhyLevels.size / whyGameCards.length) * 100) + '%';
            }

            const currentNav = whyGameNav[index];
            currentNav.classList.add('is-complete');
            currentNav.querySelector('i').textContent = '✓';
            currentNav.querySelector('b').textContent = 'Done';

            whyGameStage?.classList.remove('is-level-complete');
            void whyGameStage?.offsetWidth;
            whyGameStage?.classList.add('is-level-complete');

            if (index < whyGameCards.length - 1) {
                unlockedWhyLevel = index + 1;
                const nextNav = whyGameNav[unlockedWhyLevel];
                nextNav.disabled = false;
                nextNav.classList.add('is-unlocked');
                nextNav.querySelector('i').textContent = '●';
                nextNav.querySelector('b').textContent = levelNames[unlockedWhyLevel];
                showWhyReward('Level complete!', '+100 XP · Next mission unlocked');
                window.setTimeout(() => setWhyLevel(unlockedWhyLevel), 760);
            } else {
                showWhyReward('Quest complete!', 'You unlocked your growth partner');
                const finalAction = whyGameActions[index];
                finalAction.innerHTML = 'Build with Bhaskar <span>Start project →</span>';
            }

            window.setTimeout(() => whyGameStage?.classList.remove('is-level-complete'), 1100);
        };

        whyGameNav.forEach((button, index) => {
            button.addEventListener('click', () => setWhyLevel(index));
        });

        whyGameActions.forEach((button, index) => {
            button.addEventListener('click', () => completeWhyLevel(index));
        });

        if (whyGameProgress) whyGameProgress.style.width = '0%';
        setWhyLevel(0);
    }

    // ---------- About page: scroll-rotating 3D company models ----------
    const whyChoiceSection = document.querySelector('.why-choice');
    const whyChoiceModels = whyChoiceSection?.querySelectorAll('.why-game-visual');

    if (whyChoiceSection && whyChoiceModels?.length) {
        const reducedChoiceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
        let choiceTicking = false;

        const updateChoiceModels = () => {
            choiceTicking = false;
            if (reducedChoiceMotion.matches) return;

            whyChoiceModels.forEach((model, index) => {
                const rect = model.getBoundingClientRect();
                const centerOffset = (rect.top + rect.height / 2 - window.innerHeight / 2) / window.innerHeight;
                const position = Math.max(-1, Math.min(1, centerOffset));
                const direction = index % 2 === 0 ? 1 : -1;
                const turn = position * 24 * direction;
                const tilt = position * -6;
                const depth = (1 - Math.abs(position)) * 28;

                model.style.setProperty('--model-turn', turn.toFixed(2) + 'deg');
                model.style.setProperty('--model-tilt', tilt.toFixed(2) + 'deg');
                model.style.setProperty('--model-depth', depth.toFixed(2) + 'px');
            });
        };

        const requestChoiceUpdate = () => {
            if (!choiceTicking) {
                choiceTicking = true;
                requestAnimationFrame(updateChoiceModels);
            }
        };

        window.addEventListener('scroll', requestChoiceUpdate, { passive: true });
        window.addEventListener('resize', requestChoiceUpdate);
        reducedChoiceMotion.addEventListener?.('change', requestChoiceUpdate);
        updateChoiceModels();
    }
});
