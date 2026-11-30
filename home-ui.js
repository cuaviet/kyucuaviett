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
    const links = [...nav.querySelectorAll('a[href^="#"]')];
    const items = links.map(link => ({ link, sec: document.getElementById(link.getAttribute('href').slice(1)) })).filter(x => x.sec);
    return { links, items };
  });

  if (hero && topBar) {
    let ticking = false;
    const update = () => {
      ticking = false;
      // Read geometry once, before changing classes/styles. Alternating layout
      // reads and writes here used to force several layouts per scroll frame.
      const y = window.scrollY, vh = window.innerHeight;
      const heroHeight = hero.offsetHeight;
      const limit = hero.offsetTop + heroHeight - topBar.offsetHeight - 24;
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - vh);
      const footerRect = toTopBtn && footerEl ? footerEl.getBoundingClientRect() : null;
      const mapRect = toTopBtn && mapCanvasEl && window.innerWidth <= 700 ? mapCanvasEl.getBoundingClientRect() : null;
      const sectionTops = new Map();
      for (const group of navGroups) for (const { sec } of group.items) {
        if (!sectionTops.has(sec)) sectionTops.set(sec, sec.getBoundingClientRect().top);
      }
      const onHero = y < limit;
      document.body.classList.toggle('on-hero', onHero);
      // Đã cuộn khỏi mép trên: thanh trên cùng thành tấm kính tối (chữ ảnh đầu trang không đè lên logo)
      document.body.classList.toggle('hero-scrolled', onHero && y > 6);

      if (progressBar) {
        const pct = Math.min(1, Math.max(0, y / maxScroll));
        progressBar.style.setProperty('--scroll-progress', pct.toFixed(4));
      }

      if (hero.classList.contains('hero-v2')) {
        const heroSpan = Math.max(240, heroHeight * 0.85);
        const hp = Math.min(1, Math.max(0, y / heroSpan));
        hero.style.setProperty('--hero-scroll', hp.toFixed(4));
      }

      if (toTopBtn) {
        let avoid = false;
        if (footerRect && footerRect.top < vh - 12) avoid = true;
        if (!avoid && mapRect && mapRect.bottom > vh - 130 && mapRect.bottom < vh + 20) avoid = true;
        toTopBtn.classList.toggle('is-avoiding', avoid);
      }

      if (navGroups.length) {
        const probeY = vh * 0.42;
        let navChanged = false;
        for (const group of navGroups) {
          let currentId = '';
          if (!onHero) {
            const passed = group.items
              .filter(({ sec }) => sectionTops.get(sec) <= probeY)
              .sort((a, b) => sectionTops.get(a.sec) - sectionTops.get(b.sec));
            if (passed.length) currentId = passed[passed.length - 1].sec.id;
            else if (group.items[0] && sectionTops.get(group.items[0].sec) < vh) currentId = group.items[0].sec.id;
          }
          for (const link of group.links) {
            const match = Boolean(!onHero && currentId && link.getAttribute('href') === `#${currentId}`);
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
    update();
  }

  /* 1c. Việc đặt rặng phi lao (máy tính) đã chuyển vào đoạn script nhỏ ngay sau phần đầu trang
         trong index.html, để chạy trước lần vẽ đầu tiên và trang không bị nhảy bố cục (CLS). */
  const photo = document.querySelector('.hero-v2 .hero-photo');
  const trees = document.querySelector('.hero-v2 .hero-fg');
  const title = document.getElementById('hero-heading');

  /* 1d. Di chuột ở đầu trang: các lớp ảnh trượt theo với độ lệch khác nhau (chiều sâu),
         thẻ kính nghiêng theo con trỏ. Chỉ bật trên máy có chuột. */
  const canHover = window.matchMedia('(hover: hover) and (pointer: fine)');
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (hero && photo && trees && title) {
    const content = hero.querySelector('.hero-content');
    const side = hero.querySelector('.hero-side');
    const cards = [...hero.querySelectorAll('.hero-card')];
    let tx = 0, ty = 0, x = 0, y = 0, frame = 0, moving = false;

    const apply = () => {
      x += (tx - x) * 0.1;
      y += (ty - y) * 0.1;
      photo.style.transform = `translate3d(${(x * -18).toFixed(2)}px, ${(y * -8).toFixed(2)}px, 0) scale(1.05)`;
      trees.style.transform = `translate3d(${(x * -46).toFixed(2)}px, ${(y * -12).toFixed(2)}px, 0) scale(1.05)`;
      if (content) content.style.transform = `translate3d(${(x * 14).toFixed(2)}px, ${(y * 7).toFixed(2)}px, 0)`;
      if (side) side.style.transform = `translate3d(${(x * 20).toFixed(2)}px, ${(y * 9).toFixed(2)}px, 0)`;
      if (Math.abs(tx - x) > 0.001 || Math.abs(ty - y) > 0.001) {
        frame = requestAnimationFrame(apply);
      } else {
        frame = 0;
        if (moving) { moving = false; document.dispatchEvent(new Event('lg:scrollend')); }
      }
    };
    const kick = () => {
      if (!moving) { moving = true; document.dispatchEvent(new Event('lg:scrollstart')); }
      if (!frame) frame = requestAnimationFrame(apply);
    };

    // Máy rất yếu (2 nhân CPU trở xuống) chỉ giữ hiệu ứng nghiêng thẻ, không trượt ảnh.
    const lowPower = (navigator.hardwareConcurrency || 8) <= 2;
    hero.addEventListener('pointermove', event => {
      if (lowPower || !canHover.matches || calm.matches || event.pointerType !== 'mouse') return;
      const r = hero.getBoundingClientRect();
      tx = ((event.clientX - r.left) / r.width - 0.5) * 2;
      ty = ((event.clientY - r.top) / r.height - 0.5) * 2;
      kick();
    }, { passive: true });
    hero.addEventListener('pointerleave', () => { tx = 0; ty = 0; kick(); });

    for (const card of cards) {
      card.addEventListener('pointermove', event => {
        if (!canHover.matches || calm.matches || event.pointerType !== 'mouse') return;
        const r = card.getBoundingClientRect();
        const px = (event.clientX - r.left) / r.width - 0.5;
        const py = (event.clientY - r.top) / r.height - 0.5;
        card.style.setProperty('--tilt-x', (py * -12).toFixed(2) + 'deg');
        card.style.setProperty('--tilt-y', (px * 14).toFixed(2) + 'deg');
      }, { passive: true });
      card.addEventListener('pointerleave', () => {
        card.style.removeProperty('--tilt-x');
        card.style.removeProperty('--tilt-y');
      });
    }
  }

  /* 1e. Nghiêng 3D nhẹ cho sổ Hộ chiếu và đếm số khi cuộn tới phần giới thiệu */
  const passportBanner = document.querySelector('.passport-banner');
  const passportBook = passportBanner?.querySelector('.passport-book');
  if (passportBanner && passportBook && canHover.matches && !calm.matches) {
    passportBanner.addEventListener('pointermove', event => {
      if (event.pointerType !== 'mouse') return;
      const r = passportBanner.getBoundingClientRect();
      const px = (event.clientX - r.left) / r.width - 0.5;
      const py = (event.clientY - r.top) / r.height - 0.5;
      passportBook.style.setProperty('--book-rx', (py * -9).toFixed(2) + 'deg');
      passportBook.style.setProperty('--book-ry', (px * 12).toFixed(2) + 'deg');
    }, { passive: true });
    passportBanner.addEventListener('pointerleave', () => {
      passportBook.style.removeProperty('--book-rx');
      passportBook.style.removeProperty('--book-ry');
    });
  }

  const statsBox = document.querySelector('.editorial-stats');
  if (statsBox && 'IntersectionObserver' in window && !calm.matches) {
    const nums = [...statsBox.querySelectorAll('b')].map(el => ({
      el,
      target: parseInt(el.textContent.trim(), 10) || 0,
      pad: el.textContent.trim().length,
    })).filter(x => x.target > 0);
    if (nums.length) {
      const obs = new IntersectionObserver(entries => {
        if (!entries.some(e => e.isIntersecting)) return;
        obs.disconnect();
        const start = performance.now(), dur = 620;
        const step = now => {
          const t = Math.min(1, (now - start) / dur);
          const ease = 1 - Math.pow(1 - t, 3);
          for (const item of nums) {
            const val = Math.round(item.target * ease);
            item.el.textContent = String(val).padStart(item.pad, '0');
          }
          if (t < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      }, { threshold: 0.4 });
      obs.observe(statsBox);
    }
  }

  /* 1f. Lực hút nam châm nhẹ cho các nút hành động chính trên máy có chuột */
  if (canHover.matches && !calm.matches) {
    for (const btn of document.querySelectorAll('.hero.hero-v2 .hero-cta, .passport-cta .btn-primary, .closing .btn')) {
      btn.addEventListener('pointermove', event => {
        if (event.pointerType !== 'mouse') return;
        const r = btn.getBoundingClientRect();
        const dx = ((event.clientX - r.left) / r.width - 0.5) * 10;
        const dy = ((event.clientY - r.top) / r.height - 0.5) * 6;
        btn.style.setProperty('--mag-x', dx.toFixed(2) + 'px');
        btn.style.setProperty('--mag-y', dy.toFixed(2) + 'px');
      }, { passive: true });
      btn.addEventListener('pointerleave', () => {
        btn.style.removeProperty('--mag-x');
        btn.style.removeProperty('--mag-y');
      });
    }
  }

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
    if (!open) section.scrollIntoView({ block: 'start', behavior: 'smooth' });
  });

  // Nút "Hành trình" ở thanh dưới và mọi liên kết tới #points sẽ mở sẵn danh sách.
  document.addEventListener('click', event => {
    if (event.target.closest('a[href="#points"]')) setList(true);
  }, true);
  window.addEventListener('hashchange', () => {
    if (location.hash === '#points') setList(true);
  });
  if (location.hash === '#points') setList(true);
})();
