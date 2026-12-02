(() => {
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  if (!('IntersectionObserver' in window) || reduceMotion.matches) return;

  const headings = document.querySelectorAll(
    'main .section-heading h2, .editorial-copy h3, .story-copy h2, .passport-copy h2, .about-intro h2, .closing h2'
  );
  const seen = new WeakSet();
  const appear = new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
      const alreadyObserved = seen.has(target);
      seen.add(target);
      if (!isIntersecting) continue;
      appear.unobserve(target);
      if (alreadyObserved && !reduceMotion.matches) target.dataset.revealEntry = '';
    }
  }, { rootMargin: '0px 0px -18px', threshold: .16 });

  headings.forEach(heading => appear.observe(heading));
})();
