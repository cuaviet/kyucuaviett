/* CHẠM CỬA VIỆT · Kính lỏng
 *
 * Các tấm kính lớn nằm trên biển do cảnh 3D vẽ (world3d-kinh.js). Những mảnh kính còn lại nằm trên ảnh hoặc nổi trên cùng:
 * thanh đầu trang, hai tấm bưu ảnh, nhãn trên ảnh. Trình duyệt tự vẽ các mảnh này bằng backdrop-filter.
 * Chrome, Edge, Cốc Cốc cho backdrop-filter dùng bộ lọc SVG, nên mép kính bẻ cong được ảnh thật phía sau:
 * dải mép kéo cong vào trong, hệt mép một miếng kính dày. Bộ lọc chỉ có một bước bẻ cong, phần làm nhòe để blur() lo:
 * thêm bước nào là card đồ hoạ phải vẽ lại cả tấm kính bước ấy, mà đầu trang thì hình nào cũng có chim và nước chuyển động.
 * Trình duyệt khác không có lớp "kinh-long", vẫn dùng kính mờ bình thường (--kinh-mo).
 */
(() => {
  'use strict';
  const chromium = navigator.userAgentData?.brands?.some(({ brand }) => brand === 'Chromium');
  const fits = matchMedia('(min-width: 901px) and (pointer: fine) and (prefers-reduced-transparency: no-preference) and (prefers-contrast: no-preference)');
  if (!chromium || !fits.matches || !('ResizeObserver' in window)) return;

  // edge: bề rộng dải cong; pull: độ dời lớn nhất; after: làm nhòe rồi chỉnh sáng và màu sau khi bẻ
  const PIECES = [
    ['.site-header', { edge: 20, pull: 26, after: 'blur(6px) saturate(1.8) brightness(.6)' }],
    ['.hero-v2 .hero-card', { edge: 28, pull: 44, after: 'blur(2.5px) saturate(1.5) brightness(1.16)' }],
    ['.hero-v2 .hero-play', { edge: 20, pull: 26, after: 'blur(2px) saturate(1.6) brightness(.72)' }],
    ['.story-visual .story-label', { edge: 22, pull: 30, after: 'blur(4px) saturate(1.6) brightness(.64)' }],
  ];
  const NS = 'http://www.w3.org/2000/svg';
  const root = document.documentElement, maps = new Map();
  const defs = document.createElementNS(NS, 'svg');
  defs.setAttribute('aria-hidden', 'true');
  defs.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
  const canvas = document.createElement('canvas'), pen = canvas.getContext('2d', { willReadFrequently: true });
  if (!pen) return;
  let made = 0;

  // Bản đồ của một miếng kính bo góc: chỗ nào kéo ảnh đi đâu (đỏ: ngang, lục: dọc). Vẽ nhỏ lại THIN lần rồi để trình duyệt phóng lên:
  // hình nào nó cũng phải gửi nguyên tấm bản đồ này sang card đồ hoạ, nên tấm càng nhỏ trang càng mượt.
  const THIN = 4;
  function draw(w, h, r, edge) {
    const columns = Math.ceil(w / THIN), rows = Math.ceil(h / THIN);
    canvas.width = columns;
    canvas.height = rows;
    const shift = pen.createImageData(columns, rows);
    const ix = w / 2 - r, iy = h / 2 - r;
    for (let y = 0, i = 0; y < rows; y++) {
      const py = (y + 0.5) / rows * h - h / 2, qy = Math.abs(py) - iy;
      for (let x = 0; x < columns; x++, i += 4) {
        const px = (x + 0.5) / columns * w - w / 2, qx = Math.abs(px) - ix;
        let nx = 0, ny = 0, depth;
        if (qx > 0 && qy > 0) {
          const far = Math.hypot(qx, qy) || 1;
          depth = r - far; nx = qx / far; ny = qy / far;
        } else if (qx > qy) { depth = r - qx; nx = 1; } else { depth = r - qy; ny = 1; }
        const t = Math.max(0, 1 - Math.max(0, depth) / edge);      // 1 ở mép, 0 khi vào trong
        const bend = t * t * (0.35 + 0.65 * t);
        shift.data[i] = 127.5 - Math.sign(px) * nx * bend * 127;
        shift.data[i + 1] = 127.5 - Math.sign(py) * ny * bend * 127;
        shift.data[i + 2] = 127;
        shift.data[i + 3] = 255;
      }
    }
    pen.putImageData(shift, 0, 0);
    return canvas.toDataURL();
  }
  function filterFor(w, h, r, look) {
    const key = [w, h, r, look.edge, look.pull].join();
    if (maps.has(key)) return maps.get(key);
    const id = `kinh-long-${++made}`, shift = draw(w, h, r, look.edge), box = `x="0" y="0" width="${w}" height="${h}"`;
    defs.insertAdjacentHTML('beforeend', `<filter id="${id}" filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" ${box} color-interpolation-filters="sRGB">
      <feImage href="${shift}" ${box} preserveAspectRatio="none" result="keo"/>
      <feDisplacementMap in="SourceGraphic" in2="keo" scale="${look.pull * 2}" xChannelSelector="R" yChannelSelector="G"/></filter>`);
    maps.set(key, id);
    return id;
  }

  const looks = new WeakMap(), sizes = new WeakMap();
  const fit = new ResizeObserver(entries => {
    for (const { target } of entries) {
      const w = target.offsetWidth, h = target.offsetHeight;
      if (w < 8 || h < 8 || sizes.get(target) === `${w},${h}`) continue;
      sizes.set(target, `${w},${h}`);
      const look = looks.get(target), r = Math.min(parseFloat(getComputedStyle(target).borderTopLeftRadius) || 0, w / 2, h / 2);
      target.style.setProperty('--kinh-mo', `url(#${filterFor(w, h, r, look)}) ${look.after}`);
    }
  });
  document.body.append(defs);
  root.classList.add('kinh-long');
  for (const [selector, look] of PIECES) {
    for (const piece of document.querySelectorAll(selector)) { looks.set(piece, look); fit.observe(piece); }
  }
})();
