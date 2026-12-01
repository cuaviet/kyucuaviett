(() => {
  'use strict';

  const cover = document.querySelector('.cover-frame');
  const coverWindow = cover.querySelector('.cover-image');
  const photo = cover.querySelector('.hero-photo');
  const lenses = new WeakMap();
  const stopMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const reduceTransparency = matchMedia('(prefers-reduced-transparency: reduce)');
  let coverSignature;
  let drawJob = null;
  let drawPending = false;
  let motionDepth = 0;
  let ready = false; // phần vẽ nặng chỉ bắt đầu sau khi trang tải xong

  function edgeCanvas(target) {
    if (lenses.has(target)) return lenses.get(target);
    const canvas = document.createElement('canvas');
    canvas.className = 'glass-refraction';
    canvas.setAttribute('aria-hidden', 'true');
    const context = canvas.getContext('2d');
    if (!context) return null;
    target.prepend(canvas);
    target.classList.add('has-glass-refraction');
    const lens = { canvas, context };
    lenses.set(target, lens);
    return lens;
  }

  function rasterize(image, bounds, style) {
    const width = Math.round(bounds.width);
    const height = Math.round(bounds.height);
    if (!width || !height || !image.naturalWidth) return null;

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    if (!context) return null;

    if (style) {
      const scale = Math.max(width / image.naturalWidth, height / image.naturalHeight);
      const imageWidth = image.naturalWidth * scale;
      const imageHeight = image.naturalHeight * scale;
      const [x, y] = style.objectPosition.split(' ').map(value => parseFloat(value) / 100);
      context.filter = style.filter;
      context.drawImage(image, (width - imageWidth) * x, (height - imageHeight) * y, imageWidth, imageHeight);
    } else {
      context.drawImage(image, 0, 0, width, height);
    }
    try {
      return { width, height, pixels: context.getImageData(0, 0, width, height).data };
    } catch (error) {
      if (error.name === 'SecurityError') return null;
      throw error;
    }
  }

  function channel(source, x, y, index) {
    const column = Math.max(0, Math.min(source.width - 1, Math.round(x)));
    const row = Math.max(0, Math.min(source.height - 1, Math.round(y)));
    return source.pixels[(row * source.width + column) * 4 + index];
  }

  function paintEdge(target, targetBounds, shapeBounds, radii, sourceBounds, source, depth, strength) {
    if (!source || targetBounds.width < 2 || targetBounds.height < 2) return;
    const lens = edgeCanvas(target);
    if (!lens) return;

    const { canvas, context } = lens;
    const width = canvas.width = Math.round(targetBounds.width);
    const height = canvas.height = Math.round(targetBounds.height);
    const result = context.createImageData(width, height);
    const offsetX = targetBounds.left - shapeBounds.left;
    const offsetY = targetBounds.top - shapeBounds.top;
    const sourceX = targetBounds.left - sourceBounds.left;
    const sourceY = targetBounds.top - sourceBounds.top;
    const scaleX = source.width / sourceBounds.width;
    const scaleY = source.height / sourceBounds.height;
    const maxRadius = Math.max(...radii);
    // Cột đầu tiên của dải sát mép phải; dùng để nhảy qua phần giữa trong suốt.
    const rightBand = Math.floor(shapeBounds.width - depth - offsetX - .5);

    for (let row = 0; row < height; row++) {
      const y = row + offsetY + .5;
      const onTop = y < shapeBounds.height / 2;
      const vertical = onTop ? y : shapeBounds.height - y;
      // Hàng nằm xa các góc bo: chỉ hai dải rộng `depth` sát mép trái/phải có điểm ảnh cần vẽ.
      const edgeOnly = vertical > maxRadius + depth;
      for (let column = 0; column < width; column++) {
        const x = column + offsetX + .5;
        const onLeft = x < shapeBounds.width / 2;
        const horizontal = onLeft ? x : shapeBounds.width - x;
        if (edgeOnly && horizontal >= depth) {
          if (column < rightBand) column = rightBand;
          continue;
        }
        const radius = radii[onTop ? (onLeft ? 0 : 1) : (onLeft ? 3 : 2)];
        if (horizontal > radius + depth || vertical > radius + depth) {
          if (Math.min(horizontal, vertical) >= depth) continue;
        }

        // Find the nearest bevel normal. The flat center is left fully transparent.
        const cornerX = Math.max(0, radius - horizontal);
        const cornerY = Math.max(0, radius - vertical);
        const cornerLength = Math.hypot(cornerX, cornerY);
        const curved = cornerX > 0 && cornerY > 0;
        const normalX = (onLeft ? 1 : -1) * (curved ? cornerX / cornerLength : Number(horizontal <= vertical));
        const normalY = (onTop ? 1 : -1) * (curved ? cornerY / cornerLength : Number(vertical < horizontal));
        const distance = curved ? radius - cornerLength : Math.min(horizontal, vertical);
        if (distance < 0 || distance >= depth) continue;

        const amount = 1 - distance / depth;
        const bend = strength * amount ** 1.7;
        const fringe = 1.9 * amount;
        const px = (column + sourceX) * scaleX;
        const py = (row + sourceY) * scaleY;
        const pixel = (row * width + column) * 4;

        // The colour channels bend by slightly different amounts near the edge.
        result.data[pixel] = channel(source, px + normalX * (bend + fringe), py + normalY * (bend + fringe), 0);
        result.data[pixel + 1] = channel(source, px + normalX * bend, py + normalY * bend, 1);
        result.data[pixel + 2] = channel(source, px + normalX * (bend - fringe), py + normalY * (bend - fringe), 2);
        result.data[pixel + 3] = Math.round(240 * Math.min(1, amount * 2));
      }
    }

    context.putImageData(result, 0, 0);
  }

  function draw() {
    if (reduceTransparency.matches) return;

    if (photo.complete && photo.naturalWidth) {
      const bounds = coverWindow.getBoundingClientRect();
      // Ảnh đầu trang không cần dựng lại khi đang ở ngoài màn hình.
      // Giữ yêu cầu để vẽ khi người xem quay lại ảnh.
      if (bounds.bottom <= 0 || bounds.top >= window.innerHeight) {
        drawPending = true;
        return;
      }
      const shape = cover.getBoundingClientRect();
      const style = getComputedStyle(cover);
      const keys = ['borderTopLeftRadius', 'borderTopRightRadius', 'borderBottomRightRadius', 'borderBottomLeftRadius'];
      const radii = keys.map(key => parseFloat(style[key]));
      const photoStyle = getComputedStyle(photo);
      const signature = [photo.currentSrc, bounds.width, bounds.height, shape.height,
        ...radii, photoStyle.objectPosition, photoStyle.filter].join('|');
      if (coverSignature !== signature) {
        coverSignature = signature;
        paintEdge(coverWindow, bounds, shape, radii, bounds, rasterize(photo, bounds, photoStyle), 16, 19);
      }
    }
  }

  function busy() {
    return motionDepth > 0 || document.documentElement.classList.contains('is-scrolling')
      || Boolean(document.querySelector('dialog[open]'));
  }

  function cancelDraw() {
    if (drawJob === null) return;
    if ('requestIdleCallback' in window) cancelIdleCallback(drawJob);
    else clearTimeout(drawJob);
    drawJob = null;
  }

  function schedule() {
    drawPending = true;
    if (!ready || drawJob !== null || busy() || reduceTransparency.matches) return;
    const run = () => {
      drawJob = null;
      if (busy() || reduceTransparency.matches || !drawPending) return;
      drawPending = false;
      draw();
    };
    // getImageData và khúc xạ từng điểm ảnh không chạy trong khung hình
    // mở hộp thoại / cuộn trang; chỉ dựng khi luồng chính đã rảnh.
    drawJob = 'requestIdleCallback' in window
      ? requestIdleCallback(run, { timeout: 1200 })
      : setTimeout(run, 80);
  }

  document.addEventListener('lg:scrollstart', () => { motionDepth++; cancelDraw(); });
  document.addEventListener('lg:scrollend', () => {
    motionDepth = Math.max(0, motionDepth - 1);
    if (!motionDepth && drawPending) schedule();
  });
  new MutationObserver(() => {
    if (busy()) cancelDraw();
    else if (drawPending) schedule();
  }).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['open'] });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting) && drawPending) schedule();
    }).observe(coverWindow);
  }

  if ('ResizeObserver' in window) {
    const resize = new ResizeObserver(schedule);
    resize.observe(coverWindow);
  } else {
    window.addEventListener('resize', schedule);
  }
  photo.addEventListener('load', schedule);
  reduceTransparency.addEventListener('change', schedule);
  // Gắn lớp kính cho ảnh đầu trang ngay từ đầu (CSS dựa vào lớp này để tắt hiệu ứng ảnh chạy vào),
  // còn phần tính toán điểm ảnh nặng thì chờ trang tải xong và trình duyệt rảnh,
  // để không làm chậm lúc ảnh đầu trang hiện ra trên điện thoại.
  if (!reduceTransparency.matches) edgeCanvas(coverWindow);
  const start = () => { ready = true; schedule(); };
  if (document.readyState === 'complete') start();
  else window.addEventListener('load', start, { once: true });

  // A single rounded lens travels between the existing controls.
  for (const nav of document.querySelectorAll('.desktop-nav, .mobile-bottom')) {
    const indicator = document.createElement('span');
    indicator.className = 'glass-nav-indicator';
    indicator.setAttribute('aria-hidden', 'true');
    nav.prepend(indicator);

    function moveTo(control) {
      if (!control || !control.offsetWidth) {
        indicator.classList.remove('is-visible');
        return;
      }
      indicator.style.setProperty('--glass-nav-x', control.offsetLeft + 'px');
      indicator.style.setProperty('--glass-nav-y', control.offsetTop + 'px');
      indicator.style.setProperty('--glass-nav-width', control.offsetWidth + 'px');
      indicator.style.setProperty('--glass-nav-height', control.offsetHeight + 'px');
      indicator.classList.add('is-visible');
    }

    function current() {
      return nav.querySelector('a.is-current')
        || (location.hash ? [...nav.querySelectorAll('a')].find(a => a.hash === location.hash) : null);
    }

    function onPoint(event) {
      const control = event.target.closest('a, button');
      if (control?.parentElement === nav) moveTo(control);
    }

    nav.addEventListener('focusin', onPoint);
    nav.addEventListener('click', onPoint);
    nav.addEventListener('pointerover', event => {
      if (event.pointerType === 'mouse' && !stopMotion.matches) onPoint(event);
    });
    nav.addEventListener('pointerleave', () => moveTo(current()));
    window.addEventListener('hashchange', () => moveTo(current()));
    document.addEventListener('cv:navchange', () => moveTo(current()));
    if ('ResizeObserver' in window) new ResizeObserver(() => moveTo(current())).observe(nav);
    else window.addEventListener('resize', () => moveTo(current()));
    moveTo(current());
  }
})();
