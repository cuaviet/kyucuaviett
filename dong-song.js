/* CHẠM CỬA VIỆT · Dòng sông ký ức (xem dong-song.css)
 * Dời ảnh của từng mốc vào một sân khấu đứng yên, kéo ảnh mới lên đè ảnh cũ khi chữ của mốc đó tới giữa màn hình,
 * đưa nền chữ (bờ sóng) vào khi bắt đầu đọc các mốc, và vẽ khúc sông bên lề: sông rộng dần ra biển,
 * thuyền đứng ở chỗ người xem đang đọc.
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
  const shore = panel.appendChild(document.createElement('i'));
  const canvas = document.createElement('canvas');
  stage.append(panel, canvas);
  section.prepend(stage);
  section.classList.add('co-san-khau');

  const since1972 = scenes.findIndex(scene => /1972/.test(scene.querySelector('.ds-nam')?.textContent || ''));
  let active = -1;
  function show(index) {
    if (index === active) return;
    active = index;
    frames.forEach(({ frame }, i) => {
      frame.classList.toggle('dang-hien', i === index);
      frame.classList.toggle('da-qua', i < index);
      frame.classList.toggle('cho-san', Math.abs(i - index) === 1);
    });
    stage.classList.toggle('co-hoa-dang', since1972 >= 0 && index >= since1972);   // hoa đăng (hieu-ung.js) chỉ thả từ mốc 1972
    // Tải trước ảnh của mốc này và mốc kế tiếp để lúc chuyển không bị trống.
    for (const next of frames.slice(index, index + 2)) for (const img of next.images) img.loading = 'eager';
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
  }

  /* ---------- Dòng sông ---------- */
  const pen = canvas.getContext('2d', { willReadFrequently: true });
  let width = 0, height = 0, ratio = 1, total = 0, start = 0, end = 0, nodes = [], near = false, queued = false, upright = true;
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
    draw();
  }

  function shape(from, to) {
    pen.beginPath();
    for (let y = from; y <= to; y += 9) pen.lineTo(bankX(y) - riverWidth(y) / 2, y);
    for (let y = to; y >= from; y -= 9) pen.lineTo(bankX(y) + riverWidth(y) / 2, y);
    pen.closePath();
  }

  function draw() {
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

    shape(from, to);
    pen.fillStyle = 'rgb(140 172 255 / .36)';
    pen.fill();
    if (boat > from) {
      shape(from, Math.min(to, boat));
      const water = pen.createLinearGradient(0, boat - height * .5, 0, boat);
      water.addColorStop(0, '#0f7fc4');
      water.addColorStop(1, '#35ddd2');
      pen.fillStyle = water;
      pen.fill();
    }

    for (const { y, bridge } of nodes) {
      if (y < view - 40 || y > view + height + 40) continue;
      const x = bankX(y), passed = y <= boat + 4, half = riverWidth(y) / 2;
      pen.strokeStyle = passed ? '#ffc02e' : '#7f95d6';
      pen.lineWidth = 2;
      if (bridge) {
        // Mốc 2010: một nhịp cầu bắc ngang sông, thuyền chui qua phía dưới
        const left = Math.max(1, x - half - width * .16);
        pen.lineWidth = 4;
        pen.beginPath(); pen.moveTo(left, y); pen.lineTo(width, y); pen.stroke();
        pen.lineWidth = 2;
        for (let px = left + 5; px < width; px += Math.max(9, width * .12)) { pen.beginPath(); pen.moveTo(px, y); pen.lineTo(px, y + 9); pen.stroke(); }
        continue;
      }
      pen.beginPath(); pen.moveTo(x, y); pen.lineTo(width, y); pen.stroke();
      pen.beginPath(); pen.arc(x, y, width > 60 ? 8 : 5.5, 0, 7);
      pen.fillStyle = passed ? '#ffc02e' : '#0b1a44';
      pen.fill(); pen.stroke();
    }

    // Con thuyền nhìn từ trên xuống, mũi hướng ra biển
    const x = bankX(boat), angle = Math.atan2(bankX(boat + 6) - bankX(boat - 6), 12), size = width > 60 ? 1.25 : .78;
    pen.save();
    pen.translate(x, boat);
    pen.rotate(-angle);
    pen.scale(size, size);
    pen.strokeStyle = 'rgb(255 255 255 / .75)';
    pen.lineWidth = 1.2;
    for (const side of [-1, 1]) { pen.beginPath(); pen.moveTo(side * 3, -8); pen.quadraticCurveTo(side * 9, -26, side * 15, -40); pen.stroke(); }
    pen.beginPath();
    pen.moveTo(0, 24); pen.quadraticCurveTo(11, 4, 6, -17); pen.lineTo(-6, -17); pen.quadraticCurveTo(-11, 4, 0, 24);
    pen.fillStyle = '#ffc02e'; pen.fill();
    pen.lineWidth = 2; pen.strokeStyle = '#d92d20'; pen.stroke();
    pen.beginPath(); pen.moveTo(-6.5, -4); pen.lineTo(6.5, -4); pen.moveTo(-5.6, 6); pen.lineTo(5.6, 6); pen.stroke();
    pen.restore();
  }

  const queue = () => { if (near && !queued) { queued = true; requestAnimationFrame(draw); } };
  new IntersectionObserver(([entry]) => {
    near = entry.isIntersecting;
    if (!near) return;
    if (active < 0) show(0);
    measure();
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
