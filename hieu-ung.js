/* CHẠM CỬA VIỆT · Hiệu ứng toàn trang (xem hieu-ung.css)
 * Cả trang là những tấm kính nổi trên biển: cuộn tới đâu, một giọt kính bung thành tấm tới đó, rồi nội dung nổi lên trong lòng kính.
 *
 * Nguyên tắc:
 *   - Hiệu ứng lúc hiện ra chạy một lần rồi tự dọn sạch. Dừng cuộn ở đâu cũng không còn gì dang dở.
 *   - Nội dung chỉ tạm ẩn khi chắc chắn sẽ được hiện lại. Không có JavaScript, hoặc máy chọn giảm chuyển động, thì trang như cũ.
 *   - Hiệu ứng lặp đi lặp lại chỉ chạy khi phần đó đang nằm trên màn hình.
 *   - Máy không theo kịp thì tự tắt bớt những thứ trang trí (lớp "nhe-may").
 */
(() => {
  'use strict';
  const root = document.documentElement;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  if (!('IntersectionObserver' in window) || !Element.prototype.animate) return;
  const $ = (selector, from = document) => from.querySelector(selector);
  const $$ = (selector, from = document) => [...from.querySelectorAll(selector)];
  const on = () => root.classList.contains('co-hieu-ung');
  const spring = 'cubic-bezier(.2, 1.3, .36, 1)', soft = 'cubic-bezier(.2, .75, .2, 1)';
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
  const make = (name, parent, html = '') => {
    const el = document.createElement('span');
    el.className = name;
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = html;
    parent?.append(el);
    return el;
  };
  const top = () => $('dialog[open]:modal') || document.body; // hộp thoại nằm ở lớp trên cùng, hình trang trí phải đi theo

  root.classList.toggle('co-hieu-ung', !calm.matches);

  const GLASS = '#points, .story-layout, #gallery, .creative-launch, #community-board, .passport-banner, #about, .footer, .journey-editorial, .map-section .filters, .map-section .search';

  /* ================================================================ Hiện ra một lần
     enter(phần tử, kiểu, thứ tự): tạm ẩn, chờ cuộn tới thì chạy hoạt ảnh "vao-<kiểu>" rồi trả phần tử về nguyên trạng. */
  const waiting = new Map(), gated = new WeakSet(); // gated: chờ lệnh riêng (khung bản đồ chờ ảnh đầu trang hạ xuống)
  const finish = el => {
    waiting.delete(el);
    watcher.unobserve(el);
    nearby.unobserve(el);
    el.removeAttribute('data-vao');
    el.classList.remove('da-vao', 'sap-vao');
    el.style.removeProperty('--thu-tu');
  };
  // Báo cho sa bàn nền đi chậm lại trong lúc một cảnh lớn phía trước đang diễn
  const quiet = ms => ms && document.dispatchEvent(new CustomEvent('cv:dang-dien', { detail: ms }));
  const play = el => {
    const then = waiting.get(el);
    if (!waiting.has(el)) return;
    quiet(el.matches('.passport-art, .lop-hoc-man') ? 1900 : el.matches(GLASS) ? 0 : 1100);
    waiting.delete(el);
    watcher.unobserve(el);
    if (typeof then === 'function') {
      el.removeAttribute('data-vao');
      nearby.unobserve(el);
      setTimeout(() => el.classList.remove('sap-vao'), 2600);
      then(el);
      return;
    }
    el.classList.add('da-vao');
    const done = event => { if (event.target === el) { el.removeEventListener('animationend', done); el.removeEventListener('animationcancel', done); finish(el); } };
    el.addEventListener('animationend', done);
    el.addEventListener('animationcancel', done);
  };
  const watcher = new IntersectionObserver(entries => {
    for (const { target, isIntersecting, boundingClientRect: box } of entries) {
      if (isIntersecting) play(target);
      else if (box.bottom < 0) finish(target); // đã nằm phía trên màn hình: hiện luôn, khỏi diễn
    }
  }, { rootMargin: '0px 0px -11% 0px', threshold: .01 });
  const nearby = new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) target.classList.toggle('sap-vao', isIntersecting && waiting.has(target));
  }, { rootMargin: '75% 0px' });
  function enter(target, kind, order = 0, then = null, gate = null) {
    if (!target || !on() || waiting.has(target)) return;
    const box = target.getBoundingClientRect();
    if (box.top < innerHeight * .9 && box.bottom > 0 && !gate) return; // đang trên màn hình sẵn thì để yên
    target.dataset.vao = kind;
    target.style.setProperty('--thu-tu', order);
    waiting.set(target, then);
    gate ? gated.add(target) : watcher.observe(target);
    nearby.observe(target);
  }
  // Dừng cuộn rồi mà có phần đã lộ ra nhưng chưa tới ngưỡng: cho hiện luôn, không để chỗ trống trên màn hình
  let settling = 0;
  addEventListener('scroll', () => {
    clearTimeout(settling);
    settling = setTimeout(() => {
      for (const el of [...waiting.keys()]) {
        if (gated.has(el)) continue;
        const box = el.getBoundingClientRect();
        if (box.width && box.top < innerHeight - 24 && box.bottom > 0) play(el);
      }
    }, 420);
  }, { passive: true, capture: true }); // capture: nghe cả cuộn bên trong hộp thoại Chạm
  const showAll = () => { for (const el of [...waiting.keys()]) finish(el); };
  // Bàn phím đi tới phần còn đang ẩn thì hiện ngay
  document.addEventListener('focusin', event => {
    const hidden = event.target.closest?.('[data-vao]');
    if (hidden) finish(hidden);
  });
  addEventListener('beforeprint', showAll);

  /* ================================================================ Giọt kính bung thành tấm
     Tấm kính do cảnh 3D vẽ (world3d-kinh.js nghe "cv:kinh-bung"): giọt nở ngang, dài ra, hơi quá đà rồi lắng lại.
     Máy dùng kính của trình duyệt thì chính khung nở ra. Nội dung bên trong nổi lên ngay sau đó. */
  const born = new WeakMap();
  const afterGlass = el => { const pane = el.closest(GLASS); return pane && born.has(pane) ? Math.max(0, 430 - (performance.now() - born.get(pane))) : 0; };
  function burst(pane) {
    born.set(pane, performance.now());
    pane.dispatchEvent(new Event('cv:kinh-bung', { bubbles: true }));
    if (root.classList.contains('kinh-that')) return;
    pane.animate(finePointer.matches
      ? [{ opacity: 0, transform: 'scale(.3, .14)' }, { opacity: 1, offset: .22 }, { transform: 'scale(1.014, .985)', offset: .66 }, { transform: 'none' }]
      : [{ opacity: 0, transform: 'translate3d(0, 70px, 0) scale(.93)' }, { opacity: 1, offset: .5 }, { transform: 'none' }],
    { duration: 900, easing: 'cubic-bezier(.2, .8, .24, 1)' });
  }
  const rise = (parts, { delay = 360, step = 85, time = 860 } = {}) => [...parts].filter(part => part && !waiting.has(part)).forEach((part, i) => part.animate([
    { opacity: 0, transform: 'perspective(1100px) translate3d(0, 58px, -180px) rotateX(18deg)' }, { opacity: 1, transform: 'none' },
  ], { duration: time, delay: delay + i * step, easing: soft, fill: 'backwards' }));
  // Khung chỉ có chữ và nút: kính bung, rồi từng phần nổi lên
  for (const [pane, parts] of [
    ['#points', '.points-collapse > *, .result-count'],
    ['#gallery', '.section-intro'],
    ['#community-board', '.community-heading > p, .community-list-header'],
    ['.passport-banner', '.passport-copy > *'],
    ['#about', '.about-intro > p, .project-tag'],
    ['.footer', '.footer-top > *, .footer-bottom > *'],
  ]) enter($(pane), 'cho', 0, el => { burst(el); rise($$(parts, el)); });

  /* ================================================================ Tiêu đề đứng dậy như trang sách nổi
     Bản tách từng chữ chỉ là bản sao trong lúc diễn. Chữ gốc vẫn nằm trong tiêu đề (tạm giấu), nên đổi ngôn ngữ
     đúng lúc đang diễn thì language.js vẫn dịch được; diễn xong thì bỏ bản sao. */
  function standUp(heading, { step = 75, time = 980 } = {}) {
    if (!on()) return;
    const copy = heading.cloneNode(true), words = [], wait = afterGlass(heading);
    const walk = document.createTreeWalker(copy, NodeFilter.SHOW_TEXT), texts = [];
    while (walk.nextNode()) texts.push(walk.currentNode);
    for (const text of texts) {
      const parts = document.createDocumentFragment();
      for (const piece of text.data.split(/(\s+)/)) {
        if (!piece) continue;
        if (/^\s+$/.test(piece)) { parts.append(piece); continue; }
        const word = document.createElement('span');
        word.className = 'chu-dung';
        word.textContent = piece;
        words.push(word);
        parts.append(word);
      }
      text.replaceWith(parts);
    }
    if (!words.length) return;
    const keep = document.createElement('span'), wrap = document.createElement('span');
    keep.hidden = true;
    keep.append(...heading.childNodes);
    wrap.setAttribute('translate', 'no');
    wrap.append(...copy.childNodes);
    heading.replaceChildren(keep, wrap);
    let last = null;
    words.forEach((word, i) => {
      last = word.animate([
        { transform: 'perspective(620px) rotateX(89deg) scaleY(1.25)', opacity: 0 },
        { opacity: 1, offset: .25 },
        { transform: 'perspective(620px) rotateX(-17deg)', offset: .62 },
        { transform: 'perspective(620px) rotateX(6deg)', offset: .82 },
        { transform: 'none', opacity: 1 },
      ], { duration: time, delay: 50 + wait + i * step, easing: 'ease-out', fill: 'backwards' });
    });
    const back = () => { if (wrap.isConnected) heading.replaceChildren(...keep.childNodes); };
    last.finished.then(back, back);
  }
  for (const heading of $$('main h2')) if (!heading.closest('#memory-map')) enter(heading, 'cho', 0, standUp);

  /* ================================================================ Gợn nước ở mọi chỗ chạm */
  let lastRing = 0;
  addEventListener('pointerdown', event => {
    if (!on() || event.button > 0 || performance.now() - lastRing < 90) return;
    const target = event.target instanceof Element ? event.target : null;
    if (!target || target.closest('.hero, input, textarea, select, iframe, .chieu, .phim')) return;
    lastRing = performance.now();
    const host = top(), pressed = target.closest('button, a, summary, label, [role="button"]');
    const drop = make('gon-cham', host);
    drop.style.left = `${event.clientX}px`;
    drop.style.top = `${event.clientY}px`;
    const waves = [0, 1].map(i => make('gon-vong', drop).animate(
      [{ transform: 'scale(.08)', opacity: .95 }, { transform: `scale(${pressed ? 1.15 - i * .3 : .9 - i * .25})`, opacity: 0 }],
      { duration: 760 + i * 240, delay: i * 90, easing: 'cubic-bezier(.16, .6, .35, 1)', fill: 'both' }));
    if (pressed && !root.classList.contains('nhe-may')) {
      for (let i = 0; i < 7; i++) {
        const angle = (i / 7 + Math.random() * .1) * Math.PI * 2, far = 34 + Math.random() * 34;
        make('gon-giot', drop).animate([
          { transform: 'translate(-50%, -50%) scale(1)', opacity: 1 },
          { transform: `translate(calc(-50% + ${(Math.cos(angle) * far).toFixed(0)}px), calc(-50% + ${(Math.sin(angle) * far - 16).toFixed(0)}px)) scale(.9)`, opacity: 1, offset: .45 },
          { transform: `translate(calc(-50% + ${(Math.cos(angle) * far * 1.25).toFixed(0)}px), calc(-50% + ${(Math.sin(angle) * far + 30).toFixed(0)}px)) scale(.2)`, opacity: 0 },
        ], { duration: 620 + Math.random() * 180, easing: 'ease-out', fill: 'both' });
      }
    }
    waves[1].finished.then(() => drop.remove(), () => drop.remove());
  }, { passive: true });

  /* ================================================================ Thẻ nghiêng theo chuột, ánh sáng lướt trên mặt thẻ */
  const TILT = '.gallery-card, .creation-options button, .point-card, .editorial-image, .station-monument, .community-entry, .lop-hoc-man, .about-accordions details, .story-visual, .passport-art';
  let tilted = null, tiltFrame = 0, tiltEvent = null;
  const untilt = () => {
    if (!tilted) return;
    tilted.classList.remove('dang-nghieng');
    for (const name of ['--nx', '--ny']) tilted.style.removeProperty(name);
    tilted = null;
  };
  addEventListener('pointermove', event => {
    if (!finePointer.matches || !on()) return;
    tiltEvent = event;
    tiltFrame ||= requestAnimationFrame(() => {
      tiltFrame = 0;
      const card = tiltEvent.target instanceof Element ? tiltEvent.target.closest(TILT) : null;
      if (card !== tilted) untilt();
      if (!card || card.dataset.vao) return;
      const box = card.getBoundingClientRect();
      tilted = card;
      card.classList.add('dang-nghieng');
      card.style.setProperty('--nx', (((tiltEvent.clientX - box.left) / box.width) * 2 - 1).toFixed(3));
      card.style.setProperty('--ny', (((tiltEvent.clientY - box.top) / box.height) * 2 - 1).toFixed(3));
    });
  }, { passive: true });
  document.addEventListener('pointerleave', untilt);
  addEventListener('scroll', untilt, { passive: true });

  /* Nút lớn bị chuột hút nhẹ */
  const PULL = '.btn, .lop-hoc-mo, .ds-tieng, .audio-play, .hero-play, .to-top';
  let pulled = null;
  const release = () => { if (pulled) { pulled.style.translate = ''; pulled = null; } };
  addEventListener('pointermove', event => {
    if (!finePointer.matches || !on()) return;
    const button = event.target instanceof Element ? event.target.closest(PULL) : null;
    if (button !== pulled) release();
    if (!button || button.disabled) return;
    const box = button.getBoundingClientRect();
    pulled = button;
    button.style.translate = `${((event.clientX - box.left - box.width / 2) * .16).toFixed(1)}px ${((event.clientY - box.top - box.height / 2) * .26).toFixed(1)}px`;
  }, { passive: true });

  /* ================================================================ Thuyền chạy trên vạch tiến trình ở thanh đầu trang */
  const BOAT = '<svg viewBox="0 0 44 30"><path d="M22 2v17" stroke="#0a4196" stroke-width="1.6"/><path d="M23.4 3.2c7 3.6 9.6 9 9.9 14.6h-9.9z" fill="#ffffff" stroke="#8fd3f8" stroke-width=".7"/><path d="M20.6 6.4c-5 2.9-7 7-7.3 11.4h7.3z" fill="#7de8ff" stroke="#2aa4f4" stroke-width=".7"/><path d="M4 20h36c-2.6 5.4-6.4 8-11 8H15c-5 0-8.8-2.6-11-8z" fill="#f4fdff" stroke="none"/><path d="M6.7 23.8h30.6c-2.3 2.8-5 4.2-8.3 4.2H15c-3.4 0-6.2-1.4-8.3-4.2z" fill="#2f8ff0" stroke="none"/><path d="M4 20h36l-.9 1.9H5z" fill="#0b5fd6" stroke="none"/></svg>';
  const bar = $('.site-header');
  if (bar) {
    const track = make('tt-thuyen', document.body, `<b><i>${BOAT}</i></b>`);
    const place = () => {
      const box = bar.getBoundingClientRect(), curve = Math.min(box.height / 2, 34);
      track.style.cssText = `left:${(box.left + curve).toFixed(0)}px;width:${(box.width - curve * 2 + 44).toFixed(0)}px;top:${(box.height + (parseFloat(getComputedStyle(bar).top) || 0)).toFixed(0)}px`;
    };
    place();
    new ResizeObserver(place).observe(bar);
  }

  /* ================================================================ Dải sóng ba lớp ở chỗ hai phần gặp nhau */
  const loops = new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) target.classList.toggle('dang-xem', isIntersecting);
  }, { rootMargin: '60px 0px' });
  function waveBand(where, place, kind) {
    if (!where) return;
    const band = document.createElement('div');
    band.className = `dai-song ${kind}`;
    band.setAttribute('aria-hidden', 'true');
    band.innerHTML = `<i></i><b>${BOAT}</b><i></i><i></i>`;
    where[place](band);
    loops.observe(band);
  }
  waveBand($('#dong-song'), 'append', 'mep-tren'); // phần này có ảnh ghim sẵn bên trong nên dải sóng nằm trong nó
  waveBand($('#dong-song'), 'append', 'mep-duoi');
  waveBand($('#lop-hoc'), 'before', 'mep-noi');
  waveBand($('#lop-hoc'), 'after', 'mep-noi nguoc');

  /* ================================================================ Hoa đăng: thả trên dòng sông từ mốc 1972, và bay lên ở phần kết */
  const LANTERN = '<svg viewBox="0 0 64 46"><path d="M32 3c-9 10-9 24 0 34 9-10 9-24 0-34z" fill="#f0478c"/><path d="M16 8c-3 13 3 25 15 30 1-13-5-24-15-30zm32 0c3 13-3 25-15 30-1-13 5-24 15-30z" fill="#ff5a9a"/><path d="M32 9c-3.4 5-3.4 9.6 0 13 3.4-3.4 3.4-8 0-13z" fill="#fff6d2"/><path d="M1 21c4 13 16 20 31 19C27 29 15 21 1 21zm62 0c-4 13-16 20-31 19 5-11 17-19 31-19z" fill="#ff6a9c"/><path d="M10 15c-1 13 8 23 22 25-1-12-9-22-22-25zm44 0c1 13-8 23-22 25 1-12 9-22 22-25z" fill="#ff8490"/><path d="M32 18c-9 7-9 17 0 23 9-6 9-16 0-23z" fill="#ff9f78"/><path d="M32 26c-5.5 5-5.5 10.5 0 15 5.5-4.5 5.5-10 0-15z" fill="#ffd684"/></svg>';
  const random = (from, to) => from + Math.random() * (to - from);
  function lanterns(host, count, kind) {
    if (!host) return null;
    const field = document.createElement('div');
    field.className = `hoa-dang ${kind}`;
    field.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < count; i++) {
      const near = (i + 1) / count, light = make('den', field, LANTERN);
      const side = kind === 'den-bay' ? (i % 2 ? random(74, 95) : random(1, 22)) : random(-6, 96); // phần kết: chừa giữa cho sa bàn và chữ
      light.style.cssText = `--x:${side.toFixed(1)}%;--gan:${near.toFixed(2)};--lau:${random(26, 44).toFixed(1)}s;--tre:${random(-40, 0).toFixed(1)}s;--lac:${random(3.4, 5.6).toFixed(1)}s;--lech:${random(-60, 60).toFixed(0)}px`;
    }
    host.append(field);
    loops.observe(field);
    return field;
  }
  const river = $('.ds-san-khau');
  lanterns(river, 11, 'den-song');
  lanterns($('.closing'), 12, 'den-bay');

  /* ================================================================ Đầu trang: hải âu bay, từng cơn gió lay rặng phi lao và hai tấm bưu ảnh */
  const hero = $('.hero.hero-v2');
  if (hero) {
    const sky = document.createElement('div');
    sky.className = 'hai-au';
    sky.setAttribute('aria-hidden', 'true');
    // Một nhịp vỗ cánh là một dải 12 hình cạnh nhau: cánh trong nâng trước, chóp cánh theo sau một nhịp
    const BEATS = 12, rad = Math.PI / 180;
    const wings = Array.from({ length: BEATS }, (_, n) => {
      const phase = n / BEATS * 2 * Math.PI, inner = (16 + 30 * Math.sin(phase)) * rad, outer = (-16 + 36 * Math.sin(phase - 1)) * rad;
      const rise = 2.4 * Math.sin(phase + 2.6), y = 20 - rise, half = side => {
        const ex = 24 + side * 9.5 * Math.cos(inner), ey = y - 9.5 * Math.sin(inner), tx = ex + side * 12.5 * Math.cos(outer), ty = ey - 12.5 * Math.sin(outer);
        return `M${24 + side * .6} ${(y - 1.1).toFixed(1)}Q${((24 + ex) / 2).toFixed(1)} ${(ey - .8).toFixed(1)} ${ex.toFixed(1)} ${(ey - .7).toFixed(1)}T${tx.toFixed(1)} ${ty.toFixed(1)}Q${ex.toFixed(1)} ${(ey + 2.7).toFixed(1)} ${(24 + side * 3).toFixed(1)} ${(y + 1.4).toFixed(1)}Z`;
      };
      return `<g transform="translate(${n * 48})"><path d="${half(-1)}${half(1)}"/><ellipse cx="24" cy="${y.toFixed(1)}" rx="2.3" ry="1.9"/></g>`;
    }).join('');
    const gull = `<i><b><svg viewBox="0 0 ${48 * BEATS} 40" fill="#fff">${wings}</svg></b></i>`;
    for (let i = 0; i < 7; i++) {
      const far = [1, .72, .58, .86, .5, .66, .44][i];
      make('chim', sky, gull).style.cssText = `--y:${[17, 12, 20, 27, 9, 33, 15][i]}%;--to:${far};--lau:${(20 + (1 - far) * 26).toFixed(0)}s;--tre:${(-i * 5.3).toFixed(1)}s;--sa:${[12, 5, 18, 24, 3, 28, 8][i]}vh;--vo:${(.78 + (1 - far) * .5).toFixed(2)}s`;
    }
    hero.append(sky);
    loops.observe(sky);
    const crown = $('.hero-fg', hero), cards = $$('.hero-card', hero);
    const sway = (angle, x = 0, y = 0) => `translate(${x}%, ${y}%) rotate(${angle}deg) translate(${-x}%, ${-y}%)`; // quay quanh gốc cây
    const gust = () => {
      if (on() && !document.hidden && scrollY < 40 && !$('dialog[open]')) {
        const beat = [[0, 0], [.2, 1], [.42, -.5], [.62, .7], [.82, -.25], [1, 0]];
        crown?.animate(beat.map(([offset, k]) => ({ offset, transform: sway(k * .42, 24.6, 39) })), { duration: 4600, easing: 'ease-in-out', composite: 'add' });
        cards.forEach((card, i) => card.animate(beat.map(([offset, k]) => ({ offset, rotate: `${k * (i ? -1.700 : 1.500)}deg` })), { duration: 3900, delay: 180 + i * 140, easing: 'ease-in-out' }));
      }
      setTimeout(gust, 6500 + Math.random() * 4500);
    };
    setTimeout(gust, 4200);
  }

  /* ================================================================ Dòng sông ký ức */
  const scenes = $$('.ds-canh');
  // Số năm lăn như đồng hồ đếm, bắt đầu từ năm của mốc trước. Chữ số nào không đổi thì đứng yên.
  function rollYear(label, before) {
    const year = label.textContent.trim();
    if (!/^\d{4}$/.test(year)) { standUp(label); return; }
    const text = [...label.childNodes], wheel = document.createElement('span');
    wheel.className = 'nam-quay';
    wheel.setAttribute('translate', 'no');
    wheel.setAttribute('aria-hidden', 'true');
    const strips = [...year].map((digit, i) => {
      const slot = make('nam-o', wheel), turns = (+digit - +before[i] + 10) % 10 + (i > 1 ? 10 : 0);
      make('nam-giu', slot).textContent = digit; // giữ đúng bề rộng của chữ số
      const strip = make('nam-dai', slot);
      strip.textContent = Array.from({ length: turns + 1 }, (_, n) => (+before[i] + n) % 10).join('\n');
      return [strip, turns];
    });
    const says = document.createElement('span');
    says.className = 'ds-doc';
    says.textContent = year;
    label.replaceChildren(wheel, says);
    const back = () => { if (wheel.isConnected) label.replaceChildren(...text); };
    requestAnimationFrame(() => requestAnimationFrame(() => {      // chờ dải số vẽ xong rồi mới lăn
      const moves = strips.map(([strip, turns], i) => strip.animate([{ transform: 'none' }, { transform: `translateY(${-100 * turns / (turns + 1)}%)` }],
        { duration: 1150 + i * 170, easing: 'cubic-bezier(.2, .8, .2, 1)', fill: 'both' }));
      Promise.all(moves.map(move => move.finished)).then(back, back);
    }));
  }
  let past = '1470';
  for (const scene of scenes) {
    const words = $('.ds-chu', scene), label = $('.ds-nam', scene), heading = $('h3', scene);
    if (!words) continue;
    const before = past;
    if (/^\d{4}$/.test(label?.textContent.trim() || '')) past = label.textContent.trim();
    enter(words, 'cho', 0, () => {
      [...words.children].forEach((part, i) => {
        if (part === label) { rollYear(label, before); return; }
        if (part === heading) { standUp(heading, { step: 60 }); return; }
        part.animate([
          { opacity: 0, transform: 'perspective(900px) translate3d(0, 46px, -260px) rotateX(26deg)' },
          { opacity: 1, transform: 'none' },
        ], { duration: 820, delay: 260 + i * 90, easing: soft, fill: 'backwards' });
      });
    });
  }

  /* ================================================================ Khung bản đồ: chờ tấm ảnh đầu trang hạ xuống rồi mới bày ra */
  const mapSection = $('#memory-map');
  if (mapSection) {
    const parts = [
      [$('#map-heading'), 'cho', 0, standUp],
      [$('.filters', mapSection), 'cho', 0, burst],
      ...$$('.filter', mapSection).map((chip, i) => [chip, 'thia-lia', i]),
      [$('.search', mapSection), 'cho', 1, bar => { burst(bar); rise(bar.children, { delay: 300 }); }],
      [$('.journey-editorial', mapSection), 'cho', 2, card => {
        burst(card);
        $('.editorial-image', card)?.animate([{ opacity: 0, transform: 'perspective(1300px) translate3d(0, 40px, -300px) rotateX(-40deg)' }, { opacity: 1, transform: 'none' }],
          { duration: 1000, delay: 340, easing: soft, fill: 'backwards' });
        rise($$('.image-source-under, .editorial-copy > p, .editorial-stats > *', card), { delay: 560 });
        $$('.editorial-stats b, .editorial-stats strong', card).forEach(countUp);
        const title = $('h3', card);
        if (title) standUp(title, { step: 90 });
      }],
    ].filter(([el]) => el);
    const stage = $('.mo-man'), flying = () => root.classList.contains('co-mo-man') && stage?.dataset.toi;
    let shown = false;
    const reveal = () => {
      if (shown) return;
      shown = true;
      removeEventListener('scroll', check);
      for (const [el] of parts) play(el);
      for (const bar of $$('.map-mode-switch, .world-map-tod, .world-map-tools', mapSection)) { burst(bar); rise(bar.children, { delay: 320, step: 45, time: 560 }); }
    };
    const check = () => {
      const box = mapSection.getBoundingClientRect();
      if (box.bottom < 0) { shown = true; removeEventListener('scroll', check); for (const [el] of parts) finish(el); return; }
      if (flying() ? scrollY >= stage.dataset.tu * .07 + stage.dataset.toi * .93 : box.top < innerHeight * .7) reveal();
    };
    if (mapSection.getBoundingClientRect().top > innerHeight * .25) {
      for (const [el, kind, order, then] of parts) enter(el, kind, order, then || null, true);
      addEventListener('scroll', check, { passive: true });
      mapSection.addEventListener('focusin', reveal);
    }
  }
  function countUp(label) {
    const node = [...label.childNodes].find(child => child.nodeType === 3 && /\d/.test(child.data));
    const goal = node && parseInt(node.data, 10), width = node?.data.trim().length;
    if (!goal || !on()) return;
    const original = node.data, start = performance.now();
    const step = now => {
      const t = Math.min(1, (now - start) / 1100);
      node.data = t === 1 ? original : String(Math.round(goal * (1 - (1 - t) ** 3))).padStart(width, '0');
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  /* Danh sách 5 chạm: mở ra thì các thẻ xòe như bộ bài */
  const points = $('#points');
  let folded = points?.classList.contains('is-collapsed');
  if (points) new MutationObserver(() => {
    const was = folded;
    folded = points.classList.contains('is-collapsed');
    if (folded || !was || !on()) return;   // lớp khác đổi thì thôi, chỉ xòe lúc danh sách vừa mở
    $$('.point-card', points).forEach((card, i) => card.animate([
      { opacity: 0, transform: `perspective(1200px) translate3d(${(2 - i) * 46}%, -60px, -200px) rotateZ(${(i - 2) * 9}deg) rotateY(${(2 - i) * 22}deg)` },
      { opacity: 1, offset: .3 }, { transform: 'none' },
    ], { duration: 860, delay: i * 85, easing: spring, fill: 'backwards' }));
  }).observe(points, { attributes: true, attributeFilter: ['class'] });

  /* ================================================================ Lắng nghe: kính bung ra, tấm ảnh xoay vào như cánh cửa, lời kể nổi lên */
  enter($('.story-layout'), 'cho', 0, story => {
    burst(story);
    $('.story-visual', story)?.animate([{ opacity: 0, transform: 'perspective(1900px) translate3d(-5%, 0, -380px) rotateY(58deg)' }, { opacity: 1, offset: .35 }, { transform: 'none' }],
      { duration: 1250, delay: 260, easing: soft, fill: 'backwards' });
    rise($$('.story-copy > *', story), { delay: 470 });
    // Vạch sóng âm nhấp nhô mấy nhịp như đang thử tiếng
    $$('.waveform i', story).forEach((bar, i) => bar.animate([{ transform: 'scaleY(.5)' }, { transform: 'scaleY(2.800)' }, { transform: 'scaleY(.5)' }], { duration: 760, delay: 1100 + i * 46, iterations: 4, easing: 'ease-in-out' }));
    $$('.story-shortcuts li, .story-shortcuts a', story).slice(0, 5).forEach((chip, i) => chip.animate(
      [{ opacity: 0, transform: 'perspective(500px) rotateX(-90deg)' }, { opacity: 1, transform: 'none' }], { duration: 620, delay: 1050 + i * 90, easing: spring, fill: 'backwards' }));
  });

  /* ================================================================ Những góc nhìn: bốn tấm ảnh rơi xuống bàn */
  $$('.new-gallery .gallery-card').forEach((card, i) => {
    card.style.setProperty('--xoay', `${[-17, 11, -9, 15][i % 4]}deg`);
    enter(card, 'roi-xuong', i);
  });

  /* ================================================================ Góc sáng tạo: ba phiến kính màu lần lượt dựng lên, đồ vật 3D nảy ra */
  enter($('.creative-launch'), 'cho', 0, tray => {
    burst(tray);
    rise($$(':scope > div:first-child > p', tray));
    $$('.creation-options button', tray).forEach((card, i) => {
      card.animate([
        { opacity: 0, transform: 'perspective(1300px) translate3d(0, 130px, -420px) rotateX(-58deg)' }, { opacity: 1, offset: .3 },
        { transform: 'perspective(1300px) rotateX(9deg)', offset: .68 }, { transform: 'none' },
      ], { duration: 1050, delay: 380 + i * 150, easing: 'ease-out', fill: 'backwards' });
      $('.ve-vat', card)?.animate([
        { opacity: 0, transform: 'translate3d(0, 46%, 0) rotate(38deg) scale(.3)' }, { opacity: 1, offset: .3 },
        { transform: 'translate3d(0, -7%, 0) rotate(-9deg) scale(1.1)', offset: .62 }, { transform: 'rotate(3deg) scale(.98)', offset: .82 }, { transform: 'none' },
      ], { duration: 1150, delay: 880 + i * 150, easing: 'ease-out', fill: 'backwards' });
    });
  });

  /* ================================================================ Bảng ký ức: tờ giấy viết thư và các mẩu giấy treo đung đưa */
  enter($('.community-form'), 'treo', 0);
  const feed = $('#community-feed');
  if (feed) {
    let order = 0;
    const hang = () => {
      for (const note of feed.children) if (!note.dataset.daTreo) {
        note.dataset.daTreo = '';
        enter(note, 'treo', order++ % 5);
      }
    };
    new MutationObserver(hang).observe(feed, { childList: true });
    hang();
  }

  /* ================================================================ Hộ chiếu: cuốn sổ có bề dày thật, bay vào, mở ra, đóng đủ 5 dấu rồi khép lại */
  const art = $('.passport-art'), cover = art && $('.passport-book', art);
  if (cover) {
    const book = document.createElement('div');
    book.className = 'so-3d';
    const width = cover.offsetWidth || 214, height = cover.offsetHeight || 305;
    book.style.cssText = `--rong:${width}px;--cao:${height}px`;
    book.innerHTML = `<div class="so-sau"></div><div class="so-ruot"><i></i><i></i><i></i></div><div class="so-trang">${$$('#mini-stamps svg').map(svg => `<b>${svg.outerHTML}</b>`).join('')}</div><div class="so-bia"><div class="so-bia-trong"><svg><use href="#i-compass"/></svg></div></div>`;
    cover.before(book);
    $('.so-bia', book).prepend(cover);
    art.classList.add('co-so-3d');
    // Cỡ sổ theo khung: lúc khép cao khoảng bốn phần năm khung, lúc mở thì hai trang vừa bề ngang
    let wide = 1;
    new ResizeObserver(([{ contentRect: box }]) => {
      if (!box.width) return;
      book.style.setProperty('--so-to', Math.min(1.75, box.height * .8 / height, box.width * .6 / width).toFixed(3));
      wide = Math.min(1.7, box.height * .84 / height, box.width * .44 / width);
    }).observe(art);
    enter(art, 'giu-nen', 0, () => {
      art.classList.add('dang-dien');
      const size = `scale3d(${wide}, ${wide}, ${Math.min(1, wide)})`;      // khung nhỏ thì bề dày cũng nhỏ theo, trang không nghiêng quá đà
      const open = `translate3d(0, 0, 0) rotateX(20deg) rotateY(-5deg) rotateZ(-3deg) ${size} translateX(42%)`;
      const end = () => art.classList.remove('dang-dien');
      const spin = book.animate([
        // Bay vào từ dưới khung (khung cắt phần ngoài). Không dùng độ mờ: độ mờ ép khối 3D thành tấm phẳng, chữ trên bìa sẽ hiện ngược
        { transform: `translate3d(-70%, 210%, -500px) rotateX(50deg) rotateY(-420deg) rotateZ(0deg) ${size} translateX(0%)`, easing: 'cubic-bezier(.2, .7, .3, 1)' },
        { transform: `translate3d(0, 0, 0) rotateX(14deg) rotateY(-24deg) rotateZ(-4deg) ${size} translateX(0%)`, offset: .31 }, { transform: open, offset: .45 },
        { transform: open, offset: .87 }, { transform: 'var(--so-dung)' },
      ], { duration: 5200, easing: 'ease-in-out', fill: 'backwards' });
      $('.so-bia', book).animate([
        { transform: 'translateZ(11px) rotateY(0deg)', offset: 0 }, { transform: 'translateZ(11px) rotateY(0deg)', offset: .31 }, { transform: 'translateZ(11px) rotateY(-158deg)', offset: .47 },
        { transform: 'translateZ(11px) rotateY(-158deg)', offset: .85 }, { transform: 'translateZ(11px) rotateY(0deg)' },
      ], { duration: 5200, easing: 'ease-in-out', fill: 'backwards' });
      $$('.so-trang b', book).forEach((stamp, i) => stamp.animate([
        { opacity: 0, transform: 'translateZ(260px) scale(2.6) rotate(-30deg)' }, { opacity: 1, transform: 'translateZ(0) scale(.9) rotate(var(--nghieng, -9deg))', offset: .7 }, { opacity: 1, transform: 'rotate(var(--nghieng, -9deg))' },
      ], { duration: 340, delay: 2420 + i * 200, easing: 'ease-in', fill: 'backwards' }));
      const seal = $('.paper-stamp', art);
      seal?.animate([{ opacity: 0, scale: 2.4, rotate: '-50deg' }, { opacity: 1, scale: .9, rotate: '4deg', offset: .75 }, { scale: 1, rotate: '0deg' }], { duration: 460, delay: 4700, easing: 'ease-in', fill: 'backwards' });
      // Sổ khép lại thì tấm giấy ghi nhận trượt ra từ phía sau
      $('.giay-mau', art)?.animate([
        { opacity: 0, translate: '52% -50%', rotate: '3deg' }, { opacity: 1, offset: .2 }, { translate: '-6% -51%', rotate: '-12deg', offset: .76 }, { translate: '0 -50%', rotate: '-9deg' },
      ], { duration: 1150, delay: 4450, easing: 'cubic-bezier(.3, .6, .3, 1)', fill: 'backwards' });
      spin.finished.then(end, end);
    });
    $$('#mini-stamps > *').forEach((stamp, i) => enter(stamp, 'dong-dau', i));
  }

  /* ================================================================ Lớp học: đèn chiếu bật, màn hạ xuống, học sinh nhô lên */
  const room = $('#lop-hoc');
  if (room) {
    const beam = make('den-chieu', room);
    enter($('.lop-hoc-man', room), 'cho', 0, screen => {
      screen.classList.add('dang-ha');
      const drop = screen.animate([
        { opacity: 0, transform: 'perspective(1500px) rotateX(-96deg)' }, { opacity: 1, offset: .14 },
        { transform: 'perspective(1500px) rotateX(17deg)', offset: .58 }, { transform: 'perspective(1500px) rotateX(-6deg)', offset: .8 }, { transform: 'none' },
      ], { duration: 1350, easing: 'ease-out' });
      beam.classList.add('bat');
      const answers = () => {
        screen.classList.remove('dang-ha');
        $$('.lop-hoc-dap-an button', screen).forEach((answer, i) => answer.animate(
          [{ opacity: 0, transform: 'perspective(600px) rotateX(90deg) translateY(30px)' }, { opacity: 1, transform: 'none' }], { duration: 560, delay: i * 90, easing: spring, fill: 'backwards' }));
      };
      drop.finished.then(answers, answers);
    });
    enter($('.lop-hoc-bong', room), 'cho', 0, () => $$('.hang-xa, .hang-gan', room).forEach((row, i) => row.animate(
      [{ transform: 'translateY(112%)' }, { transform: 'translateY(-5%)', offset: .68 }, { transform: 'none' }],
      { duration: 1150, delay: 260 + i * 300, easing: 'ease-out', fill: 'backwards' })));
    // Trả lời đúng: cả lớp tung giấy màu
    $('.lop-hoc-dap-an', room)?.addEventListener('click', event => {
      if (event.target.closest('[data-dung]')) setTimeout(() => confetti(event.clientX || innerWidth / 2, event.clientY || innerHeight / 2, 130), 120);
    });
  }

  /* ================================================================ Về dự án: các câu hỏi kéo ra như ngăn tủ, ảnh treo đung đưa */
  $$('.about-accordions details').forEach((drawer, i) => enter(drawer, 'ngan-keo', i));
  enter($('.station-monument'), 'treo', 1);
  enter($('.closing .btn'), 'bat-len', 3);

  /* ================================================================ Giấy màu: trả lời đúng, nhận huy hiệu */
  function confetti(x, y, count = 100) {
    if (!on()) return;
    const host = top(), canvas = document.createElement('canvas'), pen = canvas.getContext('2d');
    canvas.className = 'giay-mau';
    canvas.setAttribute('aria-hidden', 'true');
    canvas.width = innerWidth;
    canvas.height = innerHeight;
    host.append(canvas);
    const colours = ['#ffffff', '#7de8ff', '#2aa4f4', '#0b5fd6', '#12cfc4', '#c9f6ff'];
    const bits = Array.from({ length: count }, () => {
      const angle = -Math.PI / 2 + (Math.random() - .5) * 2.1, speed = 420 + Math.random() * 720;
      return { x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, w: 6 + Math.random() * 8, h: 9 + Math.random() * 9, turn: Math.random() * 6, spin: 4 + Math.random() * 9, tip: Math.random() * 6, colour: colours[Math.floor(Math.random() * colours.length)] };
    });
    let last = performance.now(), age = 0;
    const draw = now => {
      const dt = Math.min(.04, (now - last) / 1000);
      last = now;
      age += dt;
      pen.clearRect(0, 0, canvas.width, canvas.height);
      pen.globalAlpha = Math.min(1, Math.max(0, (2.9 - age) / .7));
      for (const bit of bits) {
        bit.vx *= 1 - 1.5 * dt;
        bit.vy += (1150 - bit.vy * 2.1) * dt;
        bit.x += bit.vx * dt;
        bit.y += bit.vy * dt;
        bit.turn += bit.spin * dt;
        bit.tip += bit.spin * .7 * dt;
        pen.setTransform(Math.cos(bit.tip) * Math.cos(bit.turn), Math.sin(bit.tip) * Math.cos(bit.turn), -Math.sin(bit.tip), Math.cos(bit.tip), bit.x, bit.y);
        pen.fillStyle = bit.colour;
        pen.fillRect(-bit.w / 2, -bit.h / 2, bit.w, bit.h);
      }
      pen.setTransform(1, 0, 0, 1, 0, 0);
      if (age < 2.9) requestAnimationFrame(draw); else canvas.remove();
    };
    requestAnimationFrame(draw);
  }
  document.addEventListener('cv:huy-hieu', () => confetti(innerWidth / 2, innerHeight * .55, 150));

  /* ================================================================ Trong từng Chạm: nội dung dựng dần khi cuộn xuống, trả lời đúng thì có giấy màu */
  $('#experience-content')?.addEventListener('station-rendered', () => {
    const body = $('#experience-content .step-body[data-step-motion]');
    if (!body || !on()) return;
    requestAnimationFrame(() => [...body.children].forEach((part, i) => enter(part, 'bat-len', i % 3)));
  });
  document.addEventListener('click', event => {
    const option = event.target instanceof Element ? event.target.closest('.quiz-option') : null;
    if (!option || !on()) return;
    const { action, q, value, answer } = option.dataset;
    setTimeout(() => { // app.js vẽ lại các câu hỏi sau mỗi lần trả lời nên phải tìm lại nút vừa bấm
      const now = $(action === 'bank-answer' ? `.quiz-option[data-q="${q}"][data-value="${value}"]` : `.quiz-option[data-answer="${answer}"]`, $('#experience-content'));
      if (!now) return;
      const box = now.getBoundingClientRect();
      if (now.classList.contains('correct')) {
        confetti(box.left + box.width * .3, box.top, 54);
        now.animate([{ transform: 'perspective(700px) rotateX(0)' }, { transform: 'perspective(700px) translateZ(46px) rotateX(18deg)', offset: .35 }, { transform: 'perspective(700px) rotateX(-7deg)', offset: .7 }, { transform: 'none' }], { duration: 620, easing: 'ease-out' });
      } else {
        now.animate([0, -9, 8, -6, 4, 0].map(x => ({ transform: `translateX(${x}px)` })), { duration: 420, easing: 'ease-in-out' });
      }
    }, 50);
  });

  /* ================================================================ Máy không theo kịp thì tắt bớt phần trang trí */
  let frames = 0, slow = 0, previous = 0, measuring = 0;
  addEventListener('scroll', () => {
    if (measuring || root.classList.contains('nhe-may') || document.hidden) return;
    const until = performance.now() + 700;
    previous = 0;
    const tick = now => {
      if (previous) { const gap = now - previous; if (gap < 250) { frames++; if (gap > 30) slow++; } }
      previous = now;
      if (now < until) { measuring = requestAnimationFrame(tick); return; }
      measuring = 0;
      if (frames < 150) return;
      if (slow / frames > .55) root.classList.add('nhe-may');
      frames = slow = 0;
    };
    measuring = requestAnimationFrame(tick);
  }, { passive: true });

  calm.addEventListener('change', () => {
    root.classList.toggle('co-hieu-ung', !calm.matches);
    if (calm.matches) { showAll(); untilt(); release(); }
  });
})();
