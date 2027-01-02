/* CHẠM CỬA VIỆT · Dòng sông ký ức (xem dong-song.css)
 * Dời ảnh của từng mốc vào một sân khấu đứng yên, kéo ảnh mới lên đè ảnh cũ khi chữ của mốc đó tới giữa màn hình,
 * đưa nền chữ (bờ sóng) vào khi bắt đầu đọc các mốc, và vẽ khúc sông bên lề: sông rộng dần ra biển,
 * thuyền đứng ở chỗ người xem đang đọc. Nền chữ là mặt sông có nước chảy (mat-song.js, chỉ tải khi sắp tới phần này).
 */
(() => {
  'use strict';
  const section = document.getElementById('dong-song');
  if (!section || !('IntersectionObserver' in window)) return;
  const flow = section.querySelector('.ds-noi');
  const scenes = [...section.querySelectorAll('.ds-canh')];
  const className = { toan: 'ds-toan', doc: 'ds-doc-anh', nho: 'ds-nho-anh', so: 'ds-so', 'khung-giay': 'ds-khung-giay' };

  /* ---------- Sân khấu ---------- */
  const stage = document.createElement('div');
  stage.className = 'ds-san-khau';
  stage.setAttribute('aria-hidden', 'true');
  const frames = scenes.map(scene => {
    const figure = scene.querySelector('figure');
    const frame = document.createElement('figure');
    frame.dataset.originalCaption = '';
    frame.className = `ds-anh ${className[scene.dataset.khung] || ''}`;
    const images = [...figure.querySelectorAll('img')];
    images.reverse().forEach(img => {
      // Mô tả ảnh ở lại cạnh chữ để trình đọc màn hình đọc đúng mốc
      const says = document.createElement('span');
      says.className = 'ds-doc';
      says.textContent = img.alt;
      figure.prepend(says);
      img.alt = '';
      frame.prepend(img);
    });
    if (scene.dataset.tam) frame.dataset.tam = scene.dataset.tam;
    if (scene.classList.contains('ds-cuoi')) frame.classList.add('ds-cuoi-anh');
    for (const name of scene.dataset.khung === 'nho' ? ['ds-ban-in', 'ds-trong'] : ['ds-trong']) {
      const box = document.createElement('div');
      box.className = name;
      box.append(...frame.childNodes);
      frame.append(box);
    }
    stage.append(frame);
    return { frame, images };
  });
  const panel = document.createElement('div');
  panel.className = 'ds-nen';
  const shore = document.createElement('i');

  /* Nền chữ là tấm kính mờ: sau nó thấy chính tấm ảnh bên cạnh, nhoè và ngả xanh. Mỗi ảnh chỉ làm một lần, ở cỡ rất nhỏ
     rồi kéo giãn cho mịn. Ảnh được lật gương để màu ở bờ kính khớp với màu ở mép ảnh. */
  const mix = (a, b, t) => a + (b - a) * t;
  async function glaze(scene) {
    if (scene.glazing) return;
    scene.glazing = true;
    const img = scene.images[0], W = 36, H = 46;
    try {
      await img.decode();
      const { naturalWidth: w, naturalHeight: h } = img, cut = Math.min(w, h * W / H);
      const tiny = await createImageBitmap(img, 0, 0, cut, h, { resizeWidth: W, resizeHeight: H, resizeQuality: 'medium' });
      const small = document.createElement('canvas'), pen = small.getContext('2d', { willReadFrequently: true });
      small.width = W; small.height = H;
      pen.translate(W, 0); pen.scale(-1, 1);
      pen.drawImage(tiny, 0, 0);
      const data = pen.getImageData(0, 0, W, H), px = data.data;
      let light = Float32Array.from({ length: W * H }, (_, i) => (px[i * 4] * .2126 + px[i * 4 + 1] * .7152 + px[i * 4 + 2] * .0722) / 255);
      for (let pass = 0; pass < 2; pass++) for (const [step, span, lines, jump] of [[1, W, H, W], [W, H, W, 1]]) {
        const out = new Float32Array(light.length);
        for (let line = 0; line < lines; line++) for (let i = 0; i < span; i++) {
          let sum = 0, n = 0;
          for (let k = Math.max(0, i - 3); k <= Math.min(span - 1, i + 3); k++) { sum += light[line * jump + k * step]; n++; }
          out[line * jump + i * step] = sum / n;
        }
        light = out;
      }
      light.forEach((v, i) => {
        const t = Math.min(1, Math.max(0, (v - .08) / .72)), s = t * t * (3 - 2 * t);
        px[i * 4] = mix(4, 20, s); px[i * 4 + 1] = mix(31, 96, s); px[i * 4 + 2] = mix(108, 196, s); px[i * 4 + 3] = 255;
      });
      pen.putImageData(data, 0, 0);
      const pane = document.createElement('canvas'), brush = pane.getContext('2d');
      pane.width = W * 6; pane.height = H * 6;
      brush.imageSmoothingQuality = 'high';
      brush.drawImage(small, 0, 0, pane.width, pane.height);
      scene.glass = pane;
      water?.photo(frames.indexOf(scene), pane);
      pane.classList.toggle('dang-hien', frames.indexOf(scene) === active);
      shore.before(pane);
      if (scene.frame.classList.contains('ds-nho-anh')) scene.frame.querySelector('.ds-trong').prepend(backdrop(img));
    } catch { /* không đọc được ảnh: nền chữ giữ dải màu xanh trong dong-song.css */ }
  }
  /* Ảnh in nhỏ: sau nó là chính tấm ảnh ấy phóng lớn, nhoè và ngả xanh. Vẽ ở cỡ nhỏ rồi kéo giãn nên tự nhoè, không cần bộ lọc. */
  function backdrop(img) {
    const W = 104, H = 82, w = img.naturalWidth, h = img.naturalHeight * .84;      // bỏ dòng chú thích in dưới ảnh báo
    const cut = Math.min(w, h * W / H), tall = Math.min(h, w * H / W);
    const tiny = document.createElement('canvas'), pen = tiny.getContext('2d', { willReadFrequently: true });
    tiny.width = W; tiny.height = H;
    pen.imageSmoothingQuality = 'high';
    pen.drawImage(img, (w - cut) * .3, (h - tall) * .5, cut, tall, 0, 0, W, H);
    const data = pen.getImageData(0, 0, W, H), px = data.data;
    for (let i = 0; i < px.length; i += 4) {
      const v = (px[i] * .2126 + px[i + 1] * .7152 + px[i + 2] * .0722) / 255, s = Math.min(1, Math.max(0, (v - .1) / .8)) ** 1.15;
      px[i] = mix(3, 38, s); px[i + 1] = mix(26, 138, s); px[i + 2] = mix(92, 236, s);
    }
    pen.putImageData(data, 0, 0);
    const wash = (fill, ...stops) => { stops.forEach((color, i) => fill.addColorStop(i / (stops.length - 1), color)); pen.fillStyle = fill; pen.fillRect(0, 0, W, H); };
    wash(pen.createLinearGradient(0, 0, 0, H), 'rgb(4 44 128 / .5)', 'rgb(4 44 128 / .06)', 'rgb(3 26 88 / .78)');
    wash(pen.createRadialGradient(W * .7, H * .16, 0, W * .7, H * .16, W * .62), 'rgb(150 226 255 / .5)', 'rgb(90 190 255 / .12)', 'rgb(90 190 255 / 0)');
    const big = document.createElement('canvas'), brush = big.getContext('2d');
    big.width = W * 7; big.height = H * 7;
    brush.imageSmoothingQuality = 'high';
    brush.drawImage(tiny, 0, 0, big.width, big.height);
    return big;
  }
  panel.append(shore);
  const canvas = document.createElement('canvas'), boatMark = document.createElement('span');
  boatMark.className = 'ds-thuyen';
  boatMark.innerHTML = '<span><b></b><i></i></span>';           // vệt nước rẽ sau lái, rồi tới thuyền
  // Mốc 2010: cây cầu bắc ngang luồng lạch, thuyền chui qua dưới gầm
  const bridgeMark = document.createElement('span');
  bridgeMark.className = 'ds-cau-nho';
  stage.append(panel, canvas, boatMark, bridgeMark);
  section.prepend(stage);
  section.classList.add('co-san-khau');

  const since1972 = scenes.findIndex(scene => /1972/.test(scene.querySelector('.ds-nam')?.textContent || ''));
  let active = -1, water = null;
  function show(index) {
    if (index === active) return;
    active = index;
    water?.show(index);
    frames.forEach(({ frame, glass }, i) => {
      glass?.classList.toggle('dang-hien', i === index);
      frame.classList.toggle('dang-hien', i === index);
      frame.classList.toggle('da-qua', i < index);
      frame.classList.toggle('cho-san', Math.abs(i - index) === 1);
    });
    stage.classList.toggle('co-hoa-dang', since1972 >= 0 && (index === since1972 || index === since1972 + 1));   // hoa đăng (hieu-ung.js) chỉ thả ở hai mốc tưởng nhớ 1972 và 1973
    // Tải trước ảnh của mốc này và mốc kế tiếp để lúc chuyển không bị trống.
    for (const next of frames.slice(index, index + 2)) { for (const img of next.images) img.loading = 'eager'; glaze(next); }
  }
  const line = new IntersectionObserver(entries => {
    for (const entry of entries) if (entry.isIntersecting) show(scenes.indexOf(entry.target));
  }, { rootMargin: '-62% 0px -37% 0px' });
  scenes.forEach(scene => line.observe(scene));
  // Lời mở và lời kết: ảnh tràn kín màn hình. Tám mốc ở giữa: nền chữ trượt vào, mép là bờ sóng.
  const reading = new IntersectionObserver(entries => {
    for (const entry of entries) if (entry.isIntersecting) section.classList.toggle('dang-doc', !entry.target.matches('.ds-mo, .ds-cuoi'));
  }, { rootMargin: '-44% 0px -55% 0px' });
  for (const part of [section.querySelector('.ds-mo'), ...scenes]) if (part) reading.observe(part);

  /* ---------- So hai cách qua sông ---------- */
  const slider = section.querySelector('.ds-keo input');
  const splitFrame = stage.querySelector('.ds-so');
  if (slider && splitFrame) {
    const split = () => {
      splitFrame.style.setProperty('--cat', slider.value);
      slider.style.setProperty('--cat', slider.value);
      slider.setAttribute('aria-valuetext', `${slider.value}%`);
    };
    slider.addEventListener('input', split);
    split();
    // Kéo thẳng trên ảnh cũng được: vạch giữa hai ảnh đi theo chuột hay ngón tay
    const handle = document.createElement('b');
    handle.className = 'ds-tay-keo';
    splitFrame.querySelector('.ds-trong').append(handle);
    const follow = event => {
      const box = splitFrame.getBoundingClientRect();
      slider.value = Math.round((event.clientX - box.left) / box.width * 100);
      split();
    };
    let grip = null;                                                // ngón tay phải đi ngang mới là kéo, đi dọc là cuộn trang
    splitFrame.addEventListener('pointerdown', event => {
      if (event.button) return;
      splitFrame.setPointerCapture(event.pointerId);
      grip = { x: event.clientX, y: event.clientY, on: event.pointerType === 'mouse' };
      if (grip.on) follow(event);
    });
    splitFrame.addEventListener('pointermove', event => {
      if (!grip || !splitFrame.hasPointerCapture(event.pointerId)) return;
      const across = Math.abs(event.clientX - grip.x);
      grip.on ||= across > 8 && across > Math.abs(event.clientY - grip.y);
      if (grip.on) follow(event);
    });
    splitFrame.addEventListener('click', follow);                   // chạm một cái vào ảnh: vạch nhảy tới đó
  }

  /* ---------- Dòng sông ---------- */
  const pen = canvas.getContext('2d', { willReadFrequently: true });
  let width = 0, height = 0, ratio = 1, total = 0, start = 0, end = 0, nodes = [], near = false, queued = false, upright = true;
  let heading = 1, seenTop = 0, back = 0, resting = 0;            // thuyền đang xuôi (1) hay ngược (-1)
  const mouthAt = y => Math.max(0, Math.min(1, (y - end + 620) / 620));
  const bankX = y => width * (.5 + (1 - mouthAt(y)) * (.27 * Math.sin(y / 330) + .11 * Math.sin(y / 141 + 1.3)));
  const riverWidth = y => {
    const t = Math.min(1, Math.max(0, (y - start) / (end - start)));
    return width * (.02 + .15 * t ** 1.4 + .78 * mouthAt(y) ** 2.4);
  };

  function measure() {
    const box = section.getBoundingClientRect();
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    ratio = Math.min(2, devicePixelRatio || 1);
    upright = innerWidth > 760;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    total = box.height;
    const middle = el => { const r = el.getBoundingClientRect(); return r.top + r.height / 2 - box.top; };
    start = middle(section.querySelector('h2')) - 60;
    end = total + 40;
    nodes = [...section.querySelectorAll('.ds-nam')].map(el => ({ y: middle(el), bridge: !!el.closest('.ds-cau') }));
    water?.measure();
    draw();
  }

  function shape(from, to, grow = 0) {                            // grow: nới hai bờ ra để vẽ quầng sáng, gần biển thì thôi nới
    const half = y => riverWidth(y) / 2 + grow * (1 - mouthAt(y));
    pen.beginPath();
    for (let y = from; y <= to; y += 9) pen.lineTo(bankX(y) - half(y), y);
    for (let y = to; y >= from; y -= 9) pen.lineTo(bankX(y) + half(y), y);
    pen.closePath();
  }
  const fade = (x0, y0, x1, y1, ...stops) => { const fill = pen.createLinearGradient(x0, y0, x1, y1); stops.forEach((color, i) => fill.addColorStop(i / (stops.length - 1), color)); return fill; };
  const ball = (x, y, r, ...stops) => { const fill = pen.createRadialGradient(x - r * .34, y - r * .4, r * .08, x, y, r); stops.forEach((color, i) => fill.addColorStop(i / (stops.length - 1), color)); return fill; };

  function draw(now = performance.now()) {
    queued = false;
    if (!width || !height) return;
    const top = -section.getBoundingClientRect().top;         // toạ độ của mép trên màn hình trong phần này
    const view = Math.min(Math.max(top, 0), total - height);  // sân khấu dính ở mép trên khi đang đọc
    const from = Math.max(start, view - 20), to = Math.min(end, view + height + 20);
    pen.setTransform(ratio, 0, 0, ratio, 0, 0);
    pen.clearRect(0, 0, width, height);
    if (to <= from) return;
    pen.translate(0, -view);
    const drift = view * .3 % (upright ? 480 : 360);
    shore.style.transform = upright ? `translate3d(0, ${drift.toFixed(1)}px, 0)` : `translate3d(${drift.toFixed(1)}px, 0, 0)`;
    const boat = Math.min(end - 30, Math.max(start + 8, view + height * .54));
    // Cuộn ngược lên một quãng thì thuyền quay đầu
    const step = top - seenTop;
    seenTop = top;
    back = step * heading < 0 ? back + Math.abs(step) : 0;
    if (back > 70) { heading = -heading; back = 0; boatMark.classList.toggle('di-nguoc', heading < 0); }
    water?.sail(now, view + panel.offsetTop, canvas.offsetLeft, width, end, boat, heading);

    // Luồng lạch là một ống kính: quãng đã đi đầy ánh sáng, quãng chưa tới còn trong
    shape(from, to, 1.5);
    pen.fillStyle = 'rgb(190 236 255 / .24)';
    pen.fill();
    pen.strokeStyle = 'rgb(214 245 255 / .5)';
    pen.lineWidth = 1;
    pen.stroke();
    if (boat > from) {
      const low = Math.min(to, boat);
      for (const [grow, glow] of [[13, .07], [8, .11], [4, .2]]) { shape(from, low, grow); pen.fillStyle = `rgb(96 220 255 / ${glow})`; pen.fill(); }
      shape(from, low);
      pen.fillStyle = fade(0, boat - height * .55, 0, boat, '#1f9bf2', '#56d2ff', '#d2fcff');
      pen.fill();
    }

    for (const node of nodes) {
      const { y, bridge } = node, x = bankX(y), passed = y <= boat + 4, half = riverWidth(y) / 2;
      if (passed && node.passed === false) water?.ripple(canvas.offsetLeft + x, y - view - panel.offsetTop);      // thuyền vừa tới mốc: một vòng sóng lan ra
      node.passed = passed;
      if (bridge) bridgeMark.hidden = y < view - 60 || y > view + height + 60;
      if (y < view - 60 || y > view + height + 60) continue;
      pen.strokeStyle = passed ? '#e9fcff' : '#9cc8f2';
      pen.lineWidth = 2;
      if (bridge) {
        const left = Math.max(1, x - half - width * .2);
        bridgeMark.style.width = `${(width - left).toFixed(0)}px`;
        bridgeMark.style.transform = `translate3d(${(canvas.offsetLeft + left).toFixed(1)}px, ${(y - view).toFixed(1)}px, 0)`;
        continue;
      }
      // Mỗi mốc là một giọt kính bên luồng lạch; thuyền đi qua thì giọt sáng lên
      const r = width > 60 ? 10 : 6.5;
      pen.strokeStyle = fade(x, 0, width, 0, passed ? 'rgb(233 252 255 / .95)' : 'rgb(200 232 255 / .75)', passed ? 'rgb(170 240 255 / .25)' : 'rgb(200 232 255 / .1)');
      pen.beginPath(); pen.moveTo(x + r, y); pen.lineTo(width, y); pen.stroke();
      if (passed) {
        const halo = pen.createRadialGradient(x, y, r * .6, x, y, r * 3);
        halo.addColorStop(0, 'rgb(120 232 255 / .6)'); halo.addColorStop(1, 'rgb(120 232 255 / 0)');
        pen.fillStyle = halo;
        pen.beginPath(); pen.arc(x, y, r * 3, 0, 7); pen.fill();
      }
      pen.beginPath(); pen.arc(x, y, r, 0, 7);
      pen.fillStyle = passed ? ball(x, y, r, '#ffffff', '#c8f7ff', '#4cc4f6', '#1683df') : ball(x, y, r, 'rgb(255 255 255 / .95)', 'rgb(128 196 250 / .75)', '#1a62c4', '#0c4ba8');
      pen.fill();
      pen.strokeStyle = 'rgb(240 253 255 / .9)';
      pen.lineWidth = 1.5;
      pen.stroke();
    }

    // Con thuyền nhìn từ trên xuống, mũi hướng ra biển
    const x = bankX(boat), angle = Math.atan2(bankX(boat + 6) - bankX(boat - 6), 12);
    boatMark.style.transform = `translate3d(${(canvas.offsetLeft + x).toFixed(1)}px, ${(boat - view).toFixed(1)}px, 0) rotate(${(-angle).toFixed(3)}rad)`;
  }

  /* Mặt sông có nước chảy. Máy yếu, giảm chuyển động, tiết kiệm dữ liệu: nền chữ giữ nguyên tấm kính tĩnh. */
  let poured = false;
  async function pour() {
    if (poured || matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('nhe-may') || navigator.connection?.saveData) return;
    poured = true;
    try {
      const { createRiver } = await import('./mat-song.js?v=1');
      water = createRiver({ panel, under: shore, touch: section, columns() {
        if (innerWidth <= 760) return [1e5, 1e5];       // điện thoại: chữ nằm trong thẻ riêng
        const words = section.querySelector('.ds-canh .ds-chu').getBoundingClientRect(), from = stage.getBoundingClientRect().left;
        return [words.left - from, words.right - from];
      } });
      if (!water) return;
      frames.forEach((scene, i) => { if (scene.glass) water.photo(i, scene.glass); });
      if (active >= 0) water.show(active);
      new IntersectionObserver(entries => water.run(entries.at(-1).isIntersecting)).observe(panel);      // có khi hai tin tới cùng lúc: chỉ tin cuối là đúng
      draw();
    } catch (error) { console.warn('Mặt nước dòng sông:', error?.message || error); }
  }

  const queue = () => {
    if (!near) return;
    if (!resting) boatMark.classList.add('dang-chay');
    clearTimeout(resting);
    resting = setTimeout(() => { resting = 0; boatMark.classList.remove('dang-chay'); }, 190);
    if (!queued) { queued = true; requestAnimationFrame(draw); }
  };
  new IntersectionObserver(entries => {
    near = entries.at(-1).isIntersecting;
    if (!near) return;
    if (active < 0) show(0);
    measure();
    pour();
  }, { rootMargin: '90% 0px' }).observe(section);
  addEventListener('scroll', queue, { passive: true });
  let resizing = 0;
  new ResizeObserver(() => { cancelAnimationFrame(resizing); resizing = requestAnimationFrame(() => { if (near) measure(); }); }).observe(flow);
  addEventListener('resize', () => { if (near) measure(); });

  /* Thanh trên cùng đổi sang nền tối khi nằm trên phần nền tối: dòng sông và lớp học */
  const under = new Set();
  const bar = new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) isIntersecting ? under.add(target) : under.delete(target);
    document.body.classList.toggle('tren-anh-toi', under.size > 0);
  }, { rootMargin: '-34px 0px -90% 0px' });
  for (const part of [section, document.getElementById('lop-hoc')]) if (part) bar.observe(part);

  /* Bảng ký ức chung chưa mở được (mất mạng): mở Bước 7 để viết và giữ riêng trên máy. */
  section.querySelector('a[href="#community-board"]')?.addEventListener('click', event => {
    if (!document.getElementById('community-board')?.hidden || typeof window.openPoint !== 'function') return;
    event.preventDefault();
    window.openPoint(5, 6);
  });
})();
