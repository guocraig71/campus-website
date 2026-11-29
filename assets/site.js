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
  const compact = matchMedia('(max-width: 760px)');
  const scenes = [...document.querySelectorAll('[data-scene]')].map(scene => ({
    scene, screen: scene.querySelector('[data-parallax]'),
    isChapter: scene.classList.contains('showcase-chapter')
  })).filter(({ screen }) => screen);
  if (!scenes.length) return;

  const nativeTimeline = typeof ViewTimeline === 'function';
  let frame = 0;
  let viewportHeight = 0;
  let needsMeasure = true;

  function travel(scene) {
    return compact.matches ? 76 : (scene.isChapter ? 225 : 145);
  }

  function draw() {
    frame = 0;
    const y = window.scrollY;
    if (needsMeasure) {
      viewportHeight = window.innerHeight;
      for (const item of scenes) {
        const bounds = item.scene.getBoundingClientRect();
        item.center = y + bounds.top + bounds.height / 2;
        item.range = (viewportHeight + bounds.height) / 2;
      }
      needsMeasure = false;
    }
    for (const item of scenes) {
      const progress = (y + viewportHeight / 2 - item.center) / item.range;
      const offset = Math.max(-1, Math.min(1, progress)) * travel(item);
      const transform = `translate3d(0, ${offset.toFixed(2)}px, 0)`;
      if (item.transform === transform) continue;
      item.screen.style.transform = transform;
      item.transform = transform;
    }
  }

  function schedule() {
    if (!frame) frame = requestAnimationFrame(draw);
  }

  function invalidate() {
    needsMeasure = true;
    schedule();
  }

  const layout = typeof ResizeObserver === 'function' ? new ResizeObserver(invalidate) : null;

  function configure() {
    window.removeEventListener('scroll', schedule);
    window.removeEventListener('resize', invalidate);
    layout?.disconnect();
    cancelAnimationFrame(frame);
    frame = 0;
    for (const item of scenes) {
      item.motion?.cancel();
      item.screen.style.transform = '';
      item.transform = '';
    }
    if (motion.matches) return;

    if (nativeTimeline) {
      for (const item of scenes) {
        const offset = travel(item);
        item.motion = item.screen.animate(
          [{ transform: `translate3d(0, -${offset}px, 0)` }, { transform: `translate3d(0, ${offset}px, 0)` }],
          { timeline: new ViewTimeline({ subject: item.scene, inset: '0px' }), fill: 'both' }
        );
      }
    } else {
      window.addEventListener('scroll', schedule, { passive: true });
      window.addEventListener('resize', invalidate, { passive: true });
      for (const item of scenes) layout?.observe(item.scene);
      layout?.observe(document.body);
      invalidate();
    }
  }

  compact.addEventListener('change', configure);
  motion.addEventListener('change', configure);
  configure();
})();

(() => {
  'use strict';
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const sections = [...document.querySelectorAll('[data-reveal]')];
  if (!sections.length || !('IntersectionObserver' in window) || motion.matches) return;

  function reveal(section) {
    if (!section.hasAttribute('data-reveal-pending')) return;
    section.removeAttribute('data-reveal-pending');
    section.setAttribute('data-reveal-active', '');
    for (const element of section.querySelectorAll('h1, h2, .assist-copy, h1 + p, h2 + p')) {
      observer.unobserve(element);
    }
  }

  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const section = entry.target.closest('[data-reveal]');
      if (section.hasAttribute('data-reveal-hold') || !section.hasAttribute('data-reveal-pending')) continue;
      reveal(section);
    }
  }, { rootMargin: '0px 0px -18% 0px' });

  for (const section of sections) {
    const heading = section.querySelector('h1, h2');
    const detail = section.querySelector('.assist-copy, h1 + p, h2 + p');
    section.setAttribute('data-reveal-pending', '');
    observer.observe(heading);
    if (detail) observer.observe(detail);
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
    if (target.hasAttribute('data-reveal-pending')) {
      target.setAttribute('data-reveal-hold', '');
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
