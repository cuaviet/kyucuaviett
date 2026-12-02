/* Liquid Glass 2 — hiệu ứng động cho kính:
 * 1. Đo chiều cao thanh trên cùng để ảnh đầu trang tràn ra phía sau nó.
 * 2. Vệt sáng trên kính chạy theo con trỏ / ngón tay.
 * 3. Khúc xạ ở mép kính (chỉ trình duyệt nhân Chromium: Chrome, Edge, Cốc Cốc...).
 *    Trình duyệt khác tự dùng kính mờ thường, không lỗi.
 */
(() => {
  'use strict';

  const root = document.documentElement;
  const header = document.querySelector('.site-header');
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const reduceTransparency = matchMedia('(prefers-reduced-transparency: reduce)');
  let headerHeight = -1;

  /* 1. Chiều cao thanh trên cùng */
  function syncHeader() {
    if (!header) return;
    const style = getComputedStyle(header);
    const height = header.offsetHeight + parseFloat(style.marginTop) + parseFloat(style.marginBottom);
    const nextHeight = Math.round(height);
    if (nextHeight === headerHeight) return;
    headerHeight = nextHeight;
    root.style.setProperty('--lg-header-h', nextHeight + 'px');
  }
  syncHeader();
  if (header && 'ResizeObserver' in window) {
    let headerRaf = 0;
    new ResizeObserver(() => {
      if (headerRaf) return;
      headerRaf = requestAnimationFrame(() => { headerRaf = 0; syncHeader(); });
    }).observe(header);
  } else window.addEventListener('resize', syncHeader);

  /* 1b. Đánh dấu lúc đang cuộn để tạm tắt hiệu ứng nặng */
  let scrollTimer = 0;
  let motionDepth = 0;
  let dialogOpen = Boolean(document.querySelector('dialog[open]'));
  let refreshLenses = () => {};
  const effectsBusy = () => document.hidden || dialogOpen || motionDepth > 0
    || Boolean(scrollTimer) || reduceTransparency.matches;
  let effectsPaused = effectsBusy();

  function syncEffects() {
    const next = effectsBusy();
    if (next === effectsPaused) return;
    effectsPaused = next;
    if (next) clearSheen();
    refreshLenses();
  }

  // Cuộn trang, rê ảnh và điều khiển sa bàn có thể diễn ra cùng lúc.
  // Chỉ bật lại khúc xạ khi tất cả thao tác đã kết thúc.
  document.addEventListener('lg:scrollstart', () => {
    motionDepth++;
    syncEffects();
  });
  document.addEventListener('lg:scrollend', () => {
    motionDepth = Math.max(0, motionDepth - 1);
    syncEffects();
  });
  new MutationObserver(records => {
    if (!records.some(record => record.target.localName === 'dialog')) return;
    dialogOpen = Boolean(document.querySelector('dialog[open]'));
    syncEffects();
  }).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['open'] });
  document.addEventListener('visibilitychange', syncEffects);
  reduceTransparency.addEventListener('change', syncEffects);
  window.addEventListener('scroll', () => {
    if (!scrollTimer) {
      root.classList.add('is-scrolling');
      document.dispatchEvent(new Event('lg:scrollstart'));
    }
    clearTimeout(scrollTimer);
    scrollTimer = setTimeout(() => {
      scrollTimer = 0;
      root.classList.remove('is-scrolling');
      document.dispatchEvent(new Event('lg:scrollend'));
    }, 160);
  }, { passive: true });

  /* 2. Vệt sáng theo con trỏ */
  const SHINE = [
    '.site-header', '.mobile-bottom', '.hero-card', '.hero-play-icon', '.btn', '.filter', '.icon-btn',
    '.btn-passport', '.point-card', '.gallery-card button', '.creation-options button',
    '.journey-editorial', '.audio-card', '.about-accordions details', '.search',
    '.story-shortcuts a', '.community-form'
  ].join(',');
  let pending = null;
  let frame = 0;
  let highlighted = null;

  function resetHighlight() {
    if (!highlighted) return;
    highlighted.style.removeProperty('--lg-x');
    highlighted.style.removeProperty('--lg-y');
    highlighted = null;
  }

  function clearSheen() {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    pending = null;
    resetHighlight();
  }

  function paintSheen() {
    frame = 0;
    if (!pending || effectsPaused) return;
    const { target, x, y } = pending;
    pending = null;
    const el = target.closest(SHINE);
    const box = el?.getBoundingClientRect();
    const visible = box?.width > 0 && box.height > 0;
    if (el !== highlighted || !visible) resetHighlight();
    if (!visible) return;
    highlighted = el;
    el.style.setProperty('--lg-x', ((x - box.left) / box.width * 100).toFixed(1) + '%');
    el.style.setProperty('--lg-y', ((y - box.top) / box.height * 100).toFixed(1) + '%');
  }

  function track(event, target = event.target) {
    if (reduceMotion.matches || effectsPaused || !(target instanceof Element)) return;
    pending = { target, x: event.clientX, y: event.clientY };
    if (!frame) frame = requestAnimationFrame(paintSheen);
  }

  document.addEventListener('pointermove', event => {
    if (event.pointerType === 'mouse') track(event);
  }, { passive: true });
  document.addEventListener('pointerdown', track, { passive: true });
  document.addEventListener('pointerout', event => {
    if (event.relatedTarget instanceof Element && event.pointerType === 'mouse') track(event, event.relatedTarget);
    else clearSheen();
  }, { passive: true });
  document.addEventListener('pointercancel', clearSheen, { passive: true });
  reduceMotion.addEventListener('change', clearSheen);

  /* 3. Khúc xạ mép kính (Chromium) */
  const brands = navigator.userAgentData?.brands || [];
  const isChromium = brands.some(item => /Chromium|Google Chrome|Microsoft Edge/.test(item.brand));
  if (!isChromium || !('ResizeObserver' in window)) return;

  // [bộ chọn, độ rộng mép cong (px), độ bẻ cong]
  const LENSES = [
    ['.site-header', 24, 56],
    ['.hero-actions .btn', 20, 44],
    ['.hero-play-icon', 14, 30],
    ['.hero-card', 22, 46],
    ['.btn-passport', 16, 34],
    ['.mobile-bottom', 24, 52]
  ];

  const SVG = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('width', '0');
  svg.setAttribute('height', '0');
  svg.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden;pointer-events:none';
  document.body.append(svg);

  const lenses = new Map();
  let uid = 0;

  // Bản đồ dịch chuyển: R/G = hướng pháp tuyến của mép kính, mạnh dần ra phía viền.
  function displacementMap(width, height, radius, bezel) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d');
    if (!context) return null;
    const image = context.createImageData(width, height);
    const data = image.data;
    const halfW = width / 2;
    const halfH = height / 2;
    const r = Math.min(radius, halfW, halfH);

    for (let y = 0; y < height; y++) {
      const dy = y + .5 - halfH;
      const qy = Math.abs(dy) - (halfH - r);
      for (let x = 0; x < width; x++) {
        const i = (y * width + x) * 4;
        data[i + 3] = 255;
        const dx = x + .5 - halfW;
        const qx = Math.abs(dx) - (halfW - r);
        let nx = 0;
        let ny = 0;
        let inside;
        if (qx > 0 && qy > 0) {
          const length = Math.hypot(qx, qy);
          inside = r - length;
          nx = qx / length;
          ny = qy / length;
        } else if (qx > qy) {
          inside = r - qx;
          nx = 1;
        } else {
          inside = r - qy;
          ny = 1;
        }
        if (inside >= bezel || inside < 0) {
          data[i] = 128;
          data[i + 1] = 128;
          data[i + 2] = 128;
          continue;
        }
        // Mặt cắt cong như giọt nước: bẻ mạnh sát mép, mượt dần vào giữa.
        const t = 1 - inside / bezel;
        const strength = Math.pow(t, 1.6);
        data[i] = 128 + Math.sign(dx) * nx * strength * 127;
        data[i + 1] = 128 + Math.sign(dy) * ny * strength * 127;
        data[i + 2] = 128;
      }
    }
    context.putImageData(image, 0, 0);
    return canvas.toDataURL();
  }

  function applyLens(el, lens) {
    const active = Boolean(!effectsPaused && lens.visible && lens.signature);
    if (active === lens.active) return;
    lens.active = active;
    if (active) el.style.setProperty('--lg-refract', `url(#${lens.filter.id})`);
    else el.style.removeProperty('--lg-refract');
  }

  function buildLens(el, lens) {
    const width = el.offsetWidth;
    const height = el.offsetHeight;
    if (width < 8 || height < 8) return;
    const radius = Math.min(parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0, width / 2, height / 2);
    const bezel = Math.min(lens.bezel, width / 2, height / 2);
    const signature = [width, height, radius, bezel].join('x');
    if (lens.signature === signature) return;

    const existing = [...lenses.values()].find(item => item.signature === signature);
    const source = existing?.source || displacementMap(width, height, radius, bezel);
    if (!source) return;

    if (!lens.filter) {
      const filter = document.createElementNS(SVG, 'filter');
      filter.id = 'lg-lens-' + (++uid);
      filter.setAttribute('filterUnits', 'userSpaceOnUse');
      filter.setAttribute('primitiveUnits', 'userSpaceOnUse');
      filter.setAttribute('color-interpolation-filters', 'sRGB');
      const map = document.createElementNS(SVG, 'feImage');
      map.setAttribute('result', 'map');
      map.setAttribute('preserveAspectRatio', 'none');
      const shift = document.createElementNS(SVG, 'feDisplacementMap');
      shift.setAttribute('in', 'SourceGraphic');
      shift.setAttribute('in2', 'map');
      shift.setAttribute('xChannelSelector', 'R');
      shift.setAttribute('yChannelSelector', 'G');
      shift.setAttribute('scale', lens.scale);
      filter.append(map, shift);
      svg.append(filter);
      lens.filter = filter;
      lens.map = map;
    }

    lens.signature = signature;
    lens.source = source;
    for (const [name, value] of [['x', 0], ['y', 0], ['width', width], ['height', height]]) {
      lens.filter.setAttribute(name, value);
      lens.map.setAttribute(name, value);
    }
    lens.map.setAttribute('href', source);
    applyLens(el, lens);
  }

  let lensJob = null;
  const queuedLenses = new Set();
  function cancelBuild() {
    if (lensJob === null) return;
    if ('requestIdleCallback' in window) cancelIdleCallback(lensJob);
    else clearTimeout(lensJob);
    lensJob = null;
  }
  function scheduleBuild() {
    if (lensJob !== null || effectsPaused || !queuedLenses.size) return;
    const run = () => {
      lensJob = null;
      if (effectsPaused) return;
      // Mỗi lượt rảnh dựng một tấm kính, tránh dồn nhiều vòng lặp điểm ảnh
      // và mã hóa PNG vào cùng một tác vụ dài.
      const el = queuedLenses.values().next().value;
      queuedLenses.delete(el);
      const lens = lenses.get(el);
      if (lens?.visible && el.isConnected) buildLens(el, lens);
      scheduleBuild();
    };
    lensJob = 'requestIdleCallback' in window
      ? requestIdleCallback(run, { timeout: 1200 })
      : setTimeout(run, 80);
  }
  const resize = new ResizeObserver(entries => {
    for (const { target } of entries) {
      if (lenses.get(target)?.visible) queuedLenses.add(target);
    }
    scheduleBuild();
  });
  const intersection = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
      const lens = lenses.get(target);
      if (!lens) continue;
      lens.visible = isIntersecting;
      if (isIntersecting) queuedLenses.add(target);
      else queuedLenses.delete(target);
      applyLens(target, lens);
    }
    scheduleBuild();
  }) : null;

  function attach() {
    for (const [selector, bezel, scale] of LENSES) {
      for (const el of document.querySelectorAll(selector)) {
        if (lenses.has(el)) continue;
        lenses.set(el, { bezel, scale, visible: !intersection, active: false });
        if (intersection) intersection.observe(el);
        else queuedLenses.add(el);
        resize.observe(el);
      }
    }
    scheduleBuild();
  }

  // Giữ bản đồ khúc xạ đã dựng để dùng lại; yêu cầu đổi kích thước vẫn
  // nằm trong hàng chờ khi đang cuộn hoặc mở hộp thoại.
  refreshLenses = () => {
    if (effectsPaused) cancelBuild();
    for (const [el, lens] of lenses) applyLens(el, lens);
    scheduleBuild();
  };

  if (document.readyState === 'complete') attach();
  else window.addEventListener('load', attach, { once: true });
})();
