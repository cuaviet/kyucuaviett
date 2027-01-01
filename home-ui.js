/* Giao diện trang chủ:
 * 1. Nút "Nguồn ảnh" ở góc ảnh đầu trang (điện thoại): bấm để xem/ẩn chú thích ảnh.
 * 2. Danh sách 5 chạm thu gọn thành một dòng; tự mở khi đi tới #points.
 */
(() => {
  'use strict';

  /* 1. Nguồn ảnh đầu trang */
  const frame = document.querySelector('.hero .cover-frame');
  const creditButton = frame?.querySelector('.hero-credit-toggle');
  if (frame && creditButton) {
    const setCredit = open => {
      frame.classList.toggle('credit-open', open);
      creditButton.setAttribute('aria-expanded', String(open));
    };
    creditButton.addEventListener('click', event => {
      event.stopPropagation();
      setCredit(!frame.classList.contains('credit-open'));
    });
    document.addEventListener('click', event => {
      if (frame.classList.contains('credit-open') && !event.target.closest('#hero-credit')) setCredit(false);
    });
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && frame.classList.contains('credit-open')) {
        setCredit(false);
        creditButton.focus();
      }
    });
  }

  /* 1b. Thanh trên cùng trong suốt khi đang ở ảnh đầu trang + thanh tiến trình đọc + né nút Về đầu trang */
  const hero = document.querySelector('.hero');
  const stage = hero?.closest('.mo-man');
  const topBar = document.querySelector('.site-header');
  const toTopBtn = document.querySelector('.to-top');
  const footerEl = document.querySelector('.footer');
  const mapCanvasEl = document.querySelector('.map-canvas');
  let progressBar = null;
  if (topBar && !topBar.querySelector('.scroll-progress')) {
    progressBar = document.createElement('span');
    progressBar.className = 'scroll-progress';
    progressBar.setAttribute('aria-hidden', 'true');
    topBar.append(progressBar);
  }
  const navGroups = [...document.querySelectorAll('.desktop-nav, .mobile-bottom')].map(nav => {
    return [...nav.querySelectorAll('a[href^="#"]')].map(link => ({
      link,
      section: document.getElementById(link.hash.slice(1))
    }));
  });

  if (hero && topBar) {
    let ticking = false;
    let lastProgress = '';
    let lastY = window.scrollY, wentUp = false;
    const sections = [...new Set(navGroups.flat().map(item => item.section).filter(Boolean))];
    const update = () => {
      ticking = false;
      // Read geometry once, before changing classes/styles. Alternating layout
      // reads and writes here used to force several layouts per scroll frame.
      const y = window.scrollY, vh = window.innerHeight;
      const heroHeight = hero.offsetHeight;
      // Màn mở đầu (mo-man.js) ghim ảnh lại: thanh trên đổi sang nền sáng khi mép ảnh đã ngả xuống dưới thanh.
      const pinned = stage && document.documentElement.classList.contains('co-mo-man');
      const limit = pinned ? +stage.dataset.sang || heroHeight - vh * .6
        : hero.offsetTop + heroHeight - topBar.offsetHeight - 24;
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - vh);
      const footerRect = toTopBtn && footerEl ? footerEl.getBoundingClientRect() : null;
      const mapRect = toTopBtn && mapCanvasEl && window.innerWidth <= 700 ? mapCanvasEl.getBoundingClientRect() : null;
      const onHero = y < limit;
      const sectionTops = new Map();
      if (!onHero) {
        for (const section of sections) sectionTops.set(section, section.getBoundingClientRect().top);
      }
      document.body.classList.toggle('on-hero', onHero);
      // Đã cuộn khỏi mép trên: thanh trên cùng thành tấm kính tối (chữ ảnh đầu trang không đè lên logo)
      document.body.classList.toggle('hero-scrolled', onHero && y > 6);

      const progress = Math.min(1, Math.max(0, y / maxScroll)).toFixed(4);
      if (progressBar && progress !== lastProgress) {
        lastProgress = progress;
        progressBar.style.setProperty('--scroll-progress', progress);
      }

      if (Math.abs(y - lastY) > 3) { wentUp = y < lastY; lastY = y; }
      if (toTopBtn) {
        // Màn hình không có lề trống hai bên: đang đọc xuống thì cất nút đi cho khỏi che chữ, cuộn ngược lên mới hiện
        let avoid = window.innerWidth <= 1500 && !wentUp;
        if (footerRect && footerRect.top < vh - 12) avoid = true;
        if (!avoid && mapRect && mapRect.bottom > vh - 130 && mapRect.bottom < vh + 20) avoid = true;
        toTopBtn.classList.toggle('is-avoiding', avoid);
      }

      if (navGroups.length) {
        const probeY = vh * 0.42;
        let navChanged = false;
        for (const group of navGroups) {
          let current;
          let closest = -Infinity;
          for (const { link, section } of group) {
            const top = sectionTops.get(section);
            if (top <= probeY && top > closest) {
              current = link;
              closest = top;
            }
          }
          if (!current && sectionTops.get(group[0]?.section) < vh) current = group[0].link;
          for (const { link } of group) {
            const match = link === current;
            if (link.classList.contains('is-current') !== match) {
              link.classList.toggle('is-current', match);
              navChanged = true;
            }
          }
        }
        if (navChanged) document.dispatchEvent(new Event('cv:navchange'));
      }
    };
    const schedule = () => {
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
    };
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    window.addEventListener('pageshow', schedule);
    if ('ResizeObserver' in window) new ResizeObserver(schedule).observe(document.body);
    update();
  }

  /* Các lớp ảnh dịch nhẹ theo chuột. Nội dung và vùng bấm giữ nguyên vị trí. */
  const fineMotion = matchMedia('(min-width: 901px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
  const relativePointer = ({ clientX, clientY }, element) => {
    const box = element.getBoundingClientRect();
    const clamp = value => Math.max(-1, Math.min(1, value));
    return {
      x: clamp(2 * ((clientX - box.left) / Math.max(1, box.width)) - 1),
      y: clamp(2 * ((clientY - box.top) / Math.max(1, box.height)) - 1)
    };
  };

  const postcards = hero?.querySelector('.hero-side'), trees = frame?.querySelector('.cover-trees');
  if (hero && frame && (navigator.hardwareConcurrency || 8) > 2) {
    let pointer = null;
    let targetX = 0;
    let targetY = 0;
    let x = 0;
    let y = 0;
    let depthFrame = 0;
    let previousTime = null;

    function stopFrame() {
      if (previousTime === null) return;
      previousTime = null;
    }

    function paint(now) {
      depthFrame = 0;
      if (pointer) {
        const offset = relativePointer(pointer, hero);
        targetX = offset.x;
        targetY = offset.y;
        pointer = null;
      }

      const blend = 1 - Math.exp(-Math.min(40, now - (previousTime ?? now - 16)) / 72);
      previousTime = now;
      x += (targetX - x) * blend;
      y += (targetY - y) * blend;

      const settled = Math.abs(targetX - x) + Math.abs(targetY - y) < .01;
      if (settled) {
        x = targetX;
        y = targetY;
      }

      // Biển trời ở xa nên đứng yên; rặng phi lao ở gần thì trôi, bưu ảnh và la bàn ở gần người xem hơn nữa.
      // Chỉ báo cho đúng các lớp di chuyển: báo cho cả khung thì trình duyệt phải tô lại mọi tấm ảnh bên trong, kể cả tấm đang ẩn.
      trees?.style.setProperty('--hero-depth-x', x.toFixed(3));
      trees?.style.setProperty('--hero-depth-y', y.toFixed(3));
      postcards?.style.setProperty('--drift-x', x.toFixed(3));
      postcards?.style.setProperty('--drift-y', y.toFixed(3));
      hero.classList.toggle('has-pointer-depth', x !== 0 || y !== 0);
      if (settled) stopFrame();
      else depthFrame = requestAnimationFrame(paint);
    }

    function clearDepth() {
      cancelAnimationFrame(depthFrame);
      depthFrame = 0;
      pointer = null;
      x = y = targetX = targetY = 0;
      hero.classList.remove('has-pointer-depth');
      postcards?.style.removeProperty('--drift-x');
      postcards?.style.removeProperty('--drift-y');
      stopFrame();
    }

    hero.addEventListener('pointermove', event => {
      if (!fineMotion.matches || event.pointerType !== 'mouse') return;
      pointer = event;
      if (!depthFrame) depthFrame = requestAnimationFrame(paint);
    }, { passive: true });

    hero.addEventListener('pointerleave', () => {
      pointer = null;
      targetX = targetY = 0;
      if (!depthFrame && (x !== 0 || y !== 0)) depthFrame = requestAnimationFrame(paint);
    });
    fineMotion.addEventListener('change', clearDepth);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) clearDepth();
    });
  }

  function tilt(surface, artwork, property, pitch, yaw) {
    let frame = 0;
    let pointer;

    function reset() {
      cancelAnimationFrame(frame);
      frame = 0;
      artwork.style.removeProperty(property + '-x');
      artwork.style.removeProperty(property + '-y');
    }

    surface.addEventListener('pointermove', event => {
      if (!fineMotion.matches || event.pointerType !== 'mouse') return;
      pointer = event;
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const offset = relativePointer(pointer, surface);
        artwork.style.setProperty(property + '-x', (-offset.y * pitch).toFixed(2) + 'deg');
        artwork.style.setProperty(property + '-y', (offset.x * yaw).toFixed(2) + 'deg');
      });
    }, { passive: true });
    surface.addEventListener('pointerleave', reset);
    fineMotion.addEventListener('change', reset);
  }

  for (const card of document.querySelectorAll('.hero-card')) {
    tilt(card, card, '--tilt', 5, 7);
  }
  for (const card of document.querySelectorAll('.gallery-card')) {
    const button = card.querySelector('button');
    if (button) tilt(card, button, '--gallery-tilt', 5, 7);
  }
  const storyVisual = document.querySelector('.story-visual');
  const storyPhoto = storyVisual?.querySelector('img');
  if (storyPhoto) tilt(storyVisual, storyPhoto, '--story-tilt', 4, 5);

  const passportBanner = document.querySelector('.passport-banner');
  const passportBook = passportBanner?.querySelector('.passport-book');
  if (passportBook) tilt(passportBanner, passportBook, '--book-tilt', 3.5, 5);

  /* 2. Danh sách 5 chạm */
  const section = document.getElementById('points');
  const toggle = section?.querySelector('.points-toggle');
  if (!section || !toggle) return;
  const label = toggle.querySelector('.points-toggle-label');

  function setList(open) {
    section.classList.toggle('is-collapsed', !open);
    toggle.setAttribute('aria-expanded', String(open));
    if (label) label.textContent = open ? 'Thu gọn danh sách' : 'Xem danh sách 5 chạm';
  }

  toggle.addEventListener('click', () => {
    const open = section.classList.contains('is-collapsed');
    setList(open);
    if (!open) section.scrollIntoView({ block: 'start' });
  });

  // Nút "Hành trình" ở thanh dưới và mọi liên kết tới #points sẽ mở sẵn danh sách.
  document.addEventListener('click', event => {
    if (event.target.closest('a[href="#points"]')) setList(true);
  }, true);
  window.addEventListener('hashchange', () => {
    if (location.hash === '#points') setList(true);
  });
  document.addEventListener('cv:mapfallback', () => setList(true));
  if (location.hash === '#points' || !section.classList.contains('is-collapsed')) setList(true);
})();
