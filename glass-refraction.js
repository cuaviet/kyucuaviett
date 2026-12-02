(() => {
  'use strict';

  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const reduceTransparency = matchMedia('(prefers-reduced-transparency: reduce)');
  const properties = ['x', 'y', 'width', 'height'];
  const navigations = [];
  let frame = 0;

  function updateIndicators() {
    frame = 0;
    const focus = document.activeElement;
    const boxes = navigations.map(({ nav, links, hovered }) => {
      if (reduceTransparency.matches) return null;
      const focused = focus?.parentElement === nav && focus.matches(':focus-visible') ? focus : null;
      const control = focused || (!reduceMotion.matches && hovered)
        || nav.querySelector('a.is-current') || links.find(link => link.hash === location.hash);
      const width = control?.offsetWidth;
      if (!width) return null;
      return [control.offsetLeft, control.offsetTop, width, control.offsetHeight];
    });

    for (const [index, { indicator }] of navigations.entries()) {
      const box = boxes[index];
      indicator.classList.toggle('is-visible', Boolean(box));
      if (!box) continue;
      const previous = navigations[index].box;
      for (const [i, value] of box.entries()) {
        if (value !== previous?.[i]) indicator.style.setProperty(`--glass-nav-${properties[i]}`, `${value}px`);
      }
      navigations[index].box = box;
    }
  }

  function schedule() {
    if (!frame) frame = requestAnimationFrame(updateIndicators);
  }

  const resize = 'ResizeObserver' in window ? new ResizeObserver(schedule) : null;
  for (const nav of document.querySelectorAll('.desktop-nav, .mobile-bottom')) {
    const indicator = document.createElement('span');
    indicator.className = 'glass-nav-indicator';
    indicator.setAttribute('aria-hidden', 'true');
    nav.prepend(indicator);

    const state = { nav, indicator, links: [...nav.querySelectorAll('a[href^="#"]')], hovered: null, box: null };
    navigations.push(state);
    nav.addEventListener('focusin', schedule);
    nav.addEventListener('focusout', schedule);
    nav.addEventListener('pointerover', event => {
      if (event.pointerType !== 'mouse') return;
      const control = event.target.closest('a, button');
      const hovered = control?.parentElement === nav ? control : null;
      if (state.hovered === hovered) return;
      state.hovered = hovered;
      schedule();
    });
    nav.addEventListener('pointerleave', () => {
      state.hovered = null;
      schedule();
    });
    resize?.observe(nav);
  }

  window.addEventListener('resize', schedule);
  window.addEventListener('hashchange', schedule);
  document.addEventListener('cv:navchange', schedule);
  reduceMotion.addEventListener('change', schedule);
  reduceTransparency.addEventListener('change', schedule);
  document.fonts?.ready.then(schedule);
  updateIndicators();
})();
