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
  if (document.documentElement.hasAttribute('data-open-features')) {
    const features = document.getElementById('features');
    features.scrollIntoView({ behavior: 'instant' });
    features.focus({ preventScroll: true });
  }

  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const sections = document.querySelectorAll('[data-reveal]');
  if (!sections.length || !('IntersectionObserver' in window) || motion.matches) return;

  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      observer.unobserve(entry.target);
      entry.target.setAttribute('data-reveal-running', '');
      entry.target.removeAttribute('data-reveal-pending');
    }
  }, { rootMargin: '0px 0px -36px 0px' });

  for (const section of sections) {
    const content = section.querySelector('.showcase-copy') || section;
    content.setAttribute('data-reveal-pending', '');
    content.addEventListener('animationend', () => {
      content.removeAttribute('data-reveal-running');
    }, { once: true });
    observer.observe(content);
  }

  motion.addEventListener('change', () => {
    if (!motion.matches) return;
    observer.disconnect();
    document.querySelectorAll('[data-reveal-pending], [data-reveal-running]').forEach(element => {
      element.removeAttribute('data-reveal-pending');
      element.removeAttribute('data-reveal-running');
    });
  });
})();
