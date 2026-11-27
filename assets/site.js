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
    scene, screen: scene.querySelector('[data-parallax]')
  })).filter(({ screen }) => screen);
  if (!scenes.length) return;
  let frame = 0;

  function draw() {
    frame = 0;
    const height = window.innerHeight;
    const travel = window.innerWidth <= 760 ? 25 : 65;
    const offsets = scenes.map(({ scene }) => {
      const bounds = scene.getBoundingClientRect();
      const progress = (height / 2 - (bounds.top + bounds.height / 2)) / ((height + bounds.height) / 2);
      return Math.round(Math.max(-1, Math.min(1, progress)) * travel);
    });
    scenes.forEach(({ screen }, index) => {
      screen.style.transform = motion.matches ? '' : `translate3d(0, ${offsets[index]}px, 0)`;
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
  const targets = [...document.querySelectorAll('[data-reveal]')];
  if (!targets.length || !('IntersectionObserver' in window) || motion.matches) return;

  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.removeAttribute('data-reveal-pending');
      observer.unobserve(entry.target);
    }
  }, { rootMargin: '0px 0px -32px 0px' });

  for (const target of targets) {
    if (target.getBoundingClientRect().top < innerHeight) continue;
    target.setAttribute('data-reveal-pending', '');
    observer.observe(target);
  }
  motion.addEventListener('change', () => {
    if (!motion.matches) return;
    observer.disconnect();
    targets.forEach(target => target.removeAttribute('data-reveal-pending'));
  });
})();
