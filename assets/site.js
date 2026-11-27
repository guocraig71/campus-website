(() => {
  'use strict';
  const root = document.documentElement;
  const controls = [...document.querySelectorAll('[data-set-language]')];
  const key = 'campus-website-language';
  const valid = value => value === 'zh' || value === 'en';
  let saved;
  try { saved = localStorage.getItem(key); } catch (_) { /* Private storage may be unavailable. */ }
  const requested = new URL(location.href).searchParams.get('lang');
  const initial = valid(requested) ? requested : valid(saved) ? saved : navigator.language.toLowerCase().startsWith('zh') ? 'zh' : 'en';
  function applyLanguage(language, updateAddress = false) {
    root.dataset.language = language;
    root.lang = language === 'zh' ? 'zh-Hans' : 'en';
    document.title = document.body.dataset[language === 'zh' ? 'titleZh' : 'titleEn'];
    document.querySelectorAll('[data-label-zh]').forEach(node => node.setAttribute('aria-label', node.dataset[language === 'zh' ? 'labelZh' : 'labelEn']));
    document.querySelectorAll('[data-alt-zh]').forEach(node => node.setAttribute('alt', node.dataset[language === 'zh' ? 'altZh' : 'altEn']));
    controls.forEach(control => {
      control.setAttribute('aria-current', String(control.dataset.setLanguage === language));
    });
    // URL preference also survives a blocked storage API and direct deep-link visits.
    for (const link of document.querySelectorAll('a[href]')) {
      const raw = link.getAttribute('href');
      if (link.hasAttribute('data-set-language') || raw.startsWith('#') || raw.startsWith('mailto:')) continue;
      const url = new URL(raw, location.href);
      if (url.origin !== location.origin) continue;
      url.searchParams.set('lang', language);
      link.href = url.href;
    }
    try { localStorage.setItem(key, language); } catch (_) { /* Keep the current page functional. */ }
    if (updateAddress) {
      const url = new URL(location.href);
      url.searchParams.set('lang', language);
      try { history.replaceState(null, '', url); } catch (_) { /* File previews may restrict history. */ }
    }
  }
  controls.forEach(control => control.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    applyLanguage(control.dataset.setLanguage, true);
  }));
  applyLanguage(initial);
})();

(() => {
  'use strict';
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const scenes = [...document.querySelectorAll('[data-scene]')].map(scene => ({
    scene, screen: scene.querySelector('[data-parallax]'),
    isChapter: scene.classList.contains('showcase-chapter')
  })).filter(({ screen }) => screen);
  if (!scenes.length) return;
  let frame = 0;

  function draw() {
    frame = 0;
    const height = window.innerHeight;
    const compact = window.innerWidth <= 760;
    const offsets = scenes.map(({ scene, isChapter }) => {
      if (!compact && isChapter) return null;
      const travel = compact ? 76 : 145;
      const bounds = scene.getBoundingClientRect();
      const progress = (height / 2 - (bounds.top + bounds.height / 2)) / ((height + bounds.height) / 2);
      return Math.max(-1, Math.min(1, progress)) * travel;
    });
    scenes.forEach((scene, index) => {
      const transform = motion.matches || offsets[index] === null ? '' : `translate3d(0, ${offsets[index].toFixed(2)}px, 0)`;
      if (scene.transform === transform) return;
      scene.screen.style.transform = transform;
      scene.transform = transform;
    });
  }

  function schedule() {
    if (!frame) frame = requestAnimationFrame(draw);
  }

  function configure() {
    window.removeEventListener('scroll', schedule);
    window.removeEventListener('resize', schedule);
    if (!motion.matches) {
      window.addEventListener('scroll', schedule, { passive: true });
      window.addEventListener('resize', schedule, { passive: true });
    }
    schedule();
  }

  motion.addEventListener('change', configure);
  configure();
})();

(() => {
  'use strict';
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const sections = [...document.querySelectorAll('[data-reveal]')];
  if (!sections.length || !('IntersectionObserver' in window) || motion.matches) return;

  function reset(section) {
    section.removeAttribute('data-reveal-active');
    section.setAttribute('data-reveal-pending', '');
  }

  function reveal(section) {
    section.removeAttribute('data-reveal-pending');
    section.setAttribute('data-reveal-active', '');
  }

  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const section = entry.target.closest('[data-reveal]');
      if (section.hasAttribute('data-reveal-hold') || !section.hasAttribute('data-reveal-pending')) continue;
      reveal(section);
    }
  }, { rootMargin: '0px 0px -18% 0px' });

  const resetObserver = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) reset(entry.target);
    }
  });

  for (const section of sections) {
    const heading = section.querySelector('h1, h2');
    const detail = section.querySelector('.assist-copy, h1 + p, h2 + p');
    reset(section);
    observer.observe(heading);
    if (detail) observer.observe(detail);
    resetObserver.observe(section);
    section.addEventListener('campus:reveal', event => {
      if (motion.matches) return;
      if (event.detail) {
        reveal(section);
      } else {
        for (const element of [heading, detail].filter(Boolean)) {
          observer.unobserve(element);
          observer.observe(element);
        }
      }
    });
  }
  motion.addEventListener('change', () => {
    if (!motion.matches) return;
    observer.disconnect();
    resetObserver.disconnect();
    for (const section of sections) {
      section.removeAttribute('data-reveal-pending');
      section.removeAttribute('data-reveal-active');
    }
  });
})();

(() => {
  'use strict';
  const link = document.querySelector('[data-spring-link]');
  if (!link) return;
  const target = document.querySelector(link.hash);
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let frame = 0;

  function cancel() {
    cancelAnimationFrame(frame);
    frame = 0;
    releaseReveal(false);
  }

  function releaseReveal(landed) {
    if (!target.hasAttribute('data-reveal-hold')) return;
    target.removeAttribute('data-reveal-hold');
    target.dispatchEvent(new CustomEvent('campus:reveal', { detail: landed }));
  }

  function finish() {
    if (location.hash !== link.hash) history.pushState(null, '', link.hash);
    target.focus({ preventScroll: true });
    releaseReveal(true);
  }

  window.addEventListener('wheel', cancel, { passive: true });
  window.addEventListener('touchstart', cancel, { passive: true });
  window.addEventListener('keydown', cancel);
  window.addEventListener('popstate', cancel);
  motion.addEventListener('change', () => {
    if (!motion.matches || !frame) return;
    cancel();
    target.scrollIntoView({ behavior: 'instant' });
    finish();
  });

  link.addEventListener('click', event => {
    if (motion.matches || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    cancel();
    if ('IntersectionObserver' in window) {
      target.setAttribute('data-reveal-hold', '');
      target.removeAttribute('data-reveal-active');
      target.setAttribute('data-reveal-pending', '');
    }
    const start = window.scrollY;
    const inset = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
    const destination = Math.max(0, start + target.getBoundingClientRect().top - inset);
    const distance = destination - start;
    const duration = Math.min(1250, 850 + Math.abs(distance) * .26);
    const begin = performance.now();

    function scroll(now) {
      const progress = Math.min(1, (now - begin) / duration);
      // A damped spring accelerates, overshoots slightly, then settles on the anchor.
      const time = progress * 1.2;
      const spring = 1 - Math.exp(-8 * time) * (Math.cos(7 * time) + 8 / 7 * Math.sin(7 * time));
      window.scrollTo({ top: progress === 1 ? destination : start + distance * spring, behavior: 'instant' });
      if (progress < 1) {
        frame = requestAnimationFrame(scroll);
      } else {
        frame = 0;
        finish();
      }
    }

    frame = requestAnimationFrame(scroll);
  });
})();
