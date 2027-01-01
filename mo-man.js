/* CHẠM CỬA VIỆT · Màn mở đầu (xem mo-man.css)
 * - Cuộn xuống: tấm ảnh biển tách khỏi màn hình thành một khối có bề dày rồi ngả ra sau. Hàng phi lao và tên trang
 *   đứng dậy như sách nổi. Cả khối hạ đúng xuống mặt sa bàn trong khung bản đồ và nhường chỗ cho sa bàn thật.
 *   Tệp này chỉ tính sẵn vị trí của từng lớp ở mỗi mốc cuộn và ghi thành @keyframes; trình duyệt tự chạy theo thanh cuộn,
 *   nên ảnh vẫn mượt cả khi máy đang bận dựng sa bàn.
 * - Chạm hoặc bấm vào ảnh biển: gợn nước lan ra từ đúng chỗ vừa chạm.
 * - Đi bằng phím Tab: cuộn qua hết đoạn chuyển cảnh để nút đang chọn luôn nhìn thấy được.
 */
(() => {
  'use strict';
  const root = document.documentElement;
  const stage = document.querySelector('.mo-man');
  const hero = stage?.querySelector('.hero');
  const frame = hero?.querySelector('.cover-frame');
  const photo = hero?.querySelector('.hero-photo');
  const title = hero?.querySelector('h1');
  if (!stage || !hero || !frame || !photo || !title) return;

  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const canPin = 'ResizeObserver' in window && window.CSS?.supports?.('animation-timeline: scroll()') === true;
  const map = document.querySelector('#memory-map');
  const card = document.querySelector('.map-canvas');
  let from = 0, to = 0, stop = 0, moving = false; // mốc cuộn: ảnh bắt đầu rời chỗ, ảnh tan hẳn, chỗ dừng khi bấm tới bản đồ

  /* ---------------- Ma trận 4×4 theo cột, cùng thứ tự với matrix3d() */
  const mul = (...all) => all.reduce((a, b) => {
    const m = new Array(16);
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) {
      m[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
    }
    return m;
  });
  const move = (x, y, z = 0) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1];
  const size = (x, y = x) => [x, 0, 0, 0, 0, y, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  const turnX = a => [1, 0, 0, 0, 0, Math.cos(a), Math.sin(a), 0, 0, -Math.sin(a), Math.cos(a), 0, 0, 0, 0, 1];
  const turnY = a => [Math.cos(a), 0, -Math.sin(a), 0, 0, 1, 0, 0, Math.sin(a), 0, Math.cos(a), 0, 0, 0, 0, 1];
  const turnZ = a => [Math.cos(a), Math.sin(a), 0, 0, -Math.sin(a), Math.cos(a), 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  const lens = f => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, -1 / f, 0, 0, 0, 1];
  const wallFront = [1, 0, 0, 0, 0, 0, -1, 0, 0, 1, 0, 0, 0, 0, 0, 1];   // mặt đứng phía trước: đi xuống = sâu vào trong
  const wallSide = [0, 0, -1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1];    // mặt đứng bên phải: sang phải = sâu vào trong
  const css = m => `matrix3d(${m.map(v => +v.toPrecision(7)).join()})`;
  const mix = (a, b, t) => a + (b - a) * t;
  const ease = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * t * (t * (t * 6 - 15) + 10); };

  /* ---------------- Góc máy của sa bàn (giống world3d-scene.js: FOV, SHOTS['#memory-map'], ISLAND_BOX, HALF_W, HALF_D, BASE_Y) */
  const HALF_FOV_TAN = Math.tan(15 * Math.PI / 180);
  const SHOT = { target: [.25, -.15, -.15], az: .23, azTall: .075, el: .745, fit: .95 };
  const BOX = [[-13.6, 13.6], [-1.55, .95], [-9.6, 9.6]];
  const LAND = [26, 18], TOP = .12, BASE = -1.05, FOOT = -1.85;
  function sandTable(cardBox, view) {
    const tall = cardBox.width / cardBox.height < .95, turn = tall ? SHOT.azTall : SHOT.az;
    const az = turn - (tall ? Math.PI / 2 : 0), el = SHOT.el, T = SHOT.target;
    const right = [Math.cos(az), 0, -Math.sin(az)];
    const up = [-Math.sin(az) * Math.sin(el), Math.cos(el), -Math.cos(az) * Math.sin(el)];
    const back = [Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)];
    const dot = (a, x, y, z) => a[0] * (x - T[0]) + a[1] * (y - T[1]) + a[2] * (z - T[2]);
    const free = cardBox.height - (view.w < 760 ? 52 : 0);
    const kx = view.h / (cardBox.width * SHOT.fit * HALF_FOV_TAN), ky = view.h / (free * SHOT.fit * HALF_FOV_TAN);
    let dist = 0;
    for (const x of BOX[0]) for (const y of BOX[1]) for (const z of BOX[2]) {
      dist = Math.max(dist, dot(back, x, y, z) + Math.max(Math.abs(dot(right, x, y, z)) * kx, Math.abs(dot(up, x, y, z)) * ky));
    }
    // tâm mặt đất: vị trí trong hệ trục của máy quay, tính bằng đơn vị sa bàn
    return {
      x: dot(right, 0, TOP, 0), y: -dot(up, 0, TOP, 0), depth: dist - dot(back, 0, TOP, 0),
      tilt: Math.PI / 2 - el, turn, land: tall ? [LAND[1], LAND[0]] : LAND,
      ax: cardBox.left + cardBox.width / 2, ay: cardBox.top + free / 2,
    };
  }

  /* ---------------- Các lớp dựng thêm quanh tấm ảnh */
  const layer = (name, parent = frame) => {
    const el = document.createElement('div');
    el.className = name;
    el.setAttribute('aria-hidden', 'true');
    parent.append(el);
    return el;
  };
  const SEA = 'assets/hero/bien-troi-sau-cay.webp', BELOW = 'assets/hero/bien-nhin-xuong.webp';
  const sheet = document.createElement('style');
  let parts = null;
  function build() {
    if (parts) return;
    parts = {
      shadow: layer('mo-khoi mo-bong'), foot: layer('mo-khoi mo-chan'), base: layer('mo-khoi mo-be'),
      baseSide: layer('mo-khoi mo-be-ben'), baseFront: layer('mo-khoi mo-be-truoc'),
      side: layer('mo-khoi mo-dat-ben'), front: layer('mo-khoi mo-dat-truoc'),
      water: layer('mo-bien', stage),              // mặt biển chụp sẵn từ sa bàn: lộ ra ngay khi tấm ảnh nhấc lên, chờ biển sống hiện dần bên trên
      clean: layer('mo-tam-sach'), sheen: layer('mo-khoi mo-nang'), treeShade: layer('mo-cay mo-cay-bong'), tree: layer('mo-cay'),
    };
    document.head.append(sheet);
    // Hàng cây đứng riêng và phần biển trời phía sau nó: tải khi trang đã rảnh. Chưa có thì cây vẫn nằm trên ảnh.
    const fetchLayers = () => {
      if (navigator.connection?.saveData) return;
      const wide = matchMedia('(min-width: 901px)').matches;
      parts.water.style.backgroundImage = `url("${BELOW}")`;
      const trees = `assets/hero/phi-lao-dung-${wide ? 1100 : 640}.webp`, shade = 'assets/hero/phi-lao-bong.webp';
      Promise.all([trees, shade, SEA].map(src => { const img = new Image(); img.src = src; return img.decode(); })).then(() => {
        parts.tree.style.backgroundImage = `url("${trees}")`;
        parts.treeShade.style.backgroundImage = `url("${shade}")`;
        stage.classList.add('du-lop');
        keepReady();
        measure();
      }).catch(() => {});
    };
    const idle = () => ('requestIdleCallback' in window ? requestIdleCallback(fetchLayers, { timeout: 1500 }) : setTimeout(fetchLayers, 300));
    if (document.readyState === 'complete') idle(); else addEventListener('load', idle, { once: true });
  }

  // Ảnh gốc 4000×1800 đang nằm ở đâu trong khung (máy tính đặt bằng left/width; điện thoại dùng bản cắt dọc, xem index.html)
  function photoMap(W, H) {
    if (photo.classList.contains('is-placed')) {
      const s = photo.offsetWidth / 4000;
      return { s, x: photo.offsetLeft, y: H - 1800 * s, crop: [0, 4000] };
    }
    const ratio = (photo.naturalWidth || 4000) / (photo.naturalHeight || 1800);
    const crop = ratio < 1 ? [1848, 1200] : ratio < 2 ? [1056, 2400] : [0, 4000];
    const s = Math.max(W / crop[1], H / 1800);
    return { s, x: (W - crop[1] * s) * (ratio < 2 ? .66 : 1) - crop[0] * s, y: H - 1800 * s, crop };
  }
  const placeIn = el => { let x = 0, y = 0; for (let e = el; e && e !== hero; e = e.offsetParent) { x += e.offsetLeft; y += e.offsetTop; } return [x, y]; };

  const ruler = document.createElement('i');       // đo 100svh thật (điện thoại: chiều cao lúc thanh địa chỉ đang hiện)
  ruler.style.cssText = 'position:absolute;top:0;width:0;height:100svh;visibility:hidden;pointer-events:none';
  const svh = () => { if (!ruler.isConnected) stage.append(ruler); return ruler.offsetHeight || innerHeight; };

  /* ---------------- Dựng @keyframes */
  const STEPS = 30;
  function measure() {
    if (!parts || !card || !root.classList.contains('co-mo-man')) return;
    const W = hero.offsetWidth, H = hero.offsetHeight;
    if (!W || !H) return;
    stage.classList.remove('da-xa');               // đo thì các lớp phải đang hiện; watch() cất lại ngay sau đó
    const vh = svh();
    const over = Math.max(0, H - vh);              // ảnh cao hơn màn hình (điện thoại): phần đã trôi lên trên lúc được ghim
    from = over + 2;
    const canvas = document.querySelector('#world3d canvas');
    const view = { w: canvas?.clientWidth || root.clientWidth, h: canvas?.clientHeight || innerHeight };
    const f = view.h / 2 / HALF_FOV_TAN;
    const c = card.getBoundingClientRect(), box = { left: c.left, top: c.top + scrollY, width: c.width, height: c.height };
    const pad = parseFloat(getComputedStyle(root).scrollPaddingTop) || 0, bar = document.querySelector('.mobile-bottom')?.offsetHeight || 0;
    const topOf = el => el.getBoundingClientRect().top + scrollY - pad;
    // Màn hình đủ cao: dừng ở tiêu đề. Màn hình thấp: dừng xa hơn cho sa bàn lọt trọn vào khung, nhưng ảnh phải tan hẳn
    // từ lúc hàng nút lọc còn nằm dưới thanh đầu trang, để cuộn ngược lên một chút vẫn thấy phần bản đồ sạch sẽ.
    const head = topOf(map);
    const tools = map.querySelector('.map-toolbar') || card, nav = document.querySelector('.nav-wrap')?.getBoundingClientRect().bottom || pad - 12;
    const hidden = Math.max(box.top - pad + 6, tools.getBoundingClientRect().bottom + scrollY - nav + 1);
    stop = Math.round(Math.max(head, Math.min(box.top + box.height + bar + 14 - vh, hidden)));
    // Hàng nút lọc thì hiện trọn hoặc khuất hẳn sau thanh đầu trang, không dừng ở chỗ ló ra một nửa
    if (stop > topOf(tools) + 6 && stop < hidden) stop = Math.round(hidden);
    to = Math.round(Math.max(head, Math.min(stop, topOf(tools) - 14))) - 18;
    const put = (name, value) => { if (stage.style.getPropertyValue(name) !== value) stage.style.setProperty(name, value); };
    put('--mo-cao', `${H}px`);
    put('--mo-toi', `${to}px`);
    put('--mo-dai', `${Math.round(Math.max(vh, to + 40))}px`);
    map.style.setProperty('--mo-neo', `${Math.round(head - stop)}px`);
    const end = sandTable(box, view);
    const k = W / end.land[0];                     // số px của tấm ảnh ứng với một đơn vị sa bàn
    const s1 = f / (k * end.depth), stretch = end.land[1] * k / H;
    const src = photoMap(W, H), at = (x, y) => [src.x + x * src.s, src.y + y * src.s];
    const [treeX, treeY] = at(2100, 360), [rootX, rootY] = at(2985, 1794);
    const [titleX, titleY] = placeIn(title), titleBase = titleY + title.offsetHeight * .93;
    // Màn hình hẹp: tán cây rộng hơn cả tấm ảnh, nên lúc đứng dậy cây nhỏ lại và bước vào trong mép
    const fit = Math.min(1, W * 1.12 / (1750 * src.s)), plant = fit < 1 ? W * .58 : rootX;
    const px = (el, w, h) => { el.style.width = `${w.toFixed(1)}px`; el.style.height = `${h.toFixed(1)}px`; };
    const soil = (TOP - BASE) * k, plinth = (BASE - FOOT) * k, PW = W + k, PH = H * stretch + k, bend = .85 * k;
    px(parts.front, W, soil); px(parts.side, soil, H * stretch);
    px(parts.base, PW, PH); px(parts.foot, PW, PH); px(parts.shadow, 240, 240 * PH / PW); // bóng đổ vẽ nhỏ rồi phóng to: nhòe sẵn mà nhẹ máy
    px(parts.baseFront, PW - bend * 1.1, plinth); px(parts.baseSide, plinth, PH - bend * 1.1);
    for (const el of [parts.base, parts.foot]) el.style.borderRadius = `${bend.toFixed(1)}px`;
    for (const el of [parts.tree, parts.treeShade]) px(el, 1820 * src.s, 1440 * src.s);
    // Tấm ảnh không còn cây (cây đã đứng riêng): gộp lớp phủ tối, miếng vá sau cây và ảnh gốc vào một lớp duy nhất cho nhẹ máy
    if (stage.classList.contains('du-lop')) {
      const veil = getComputedStyle(photo.closest('.cover-image'), '::after').backgroundImage, veils = veil === 'none' ? [] : veil.split(/,\s*(?=linear-gradient|radial-gradient)/);
      const at4 = (x, y, w, h) => [`${x.toFixed(1)}px ${y.toFixed(1)}px`, `${w.toFixed(1)}px ${h.toFixed(1)}px`];
      const [seaAt, seaSize] = at4(treeX, treeY, 1820 * src.s, 1440 * src.s), [picAt, picSize] = at4(src.x + src.crop[0] * src.s, src.y, src.crop[1] * src.s, 1800 * src.s);
      parts.clean.style.backgroundImage = [...veils, `url("${SEA}")`, `url("${photo.currentSrc || photo.src}")`].join();
      parts.clean.style.backgroundPosition = [...veils.map(() => '0 0'), seaAt, picAt].join();
      parts.clean.style.backgroundSize = [...veils.map(() => '100% 100%'), seaSize, picSize].join();
    }
    px(parts.sheen, W * .36, H);

    const rows = { nang: '', tam: '', ten: '', cay: '', bongcay: '', truoc: '', ben: '', be: '', chan: '', betruoc: '', beben: '', bong: '' };
    let light = to;
    for (let i = 0; i <= STEPS; i++) {
      const p = i / STEPS, y = mix(from, to, p);
      const go = ease(.02, .89, p), lean = ease(.03, .85, p), rise = ease(.1, .82, p);
      const swing = Math.sin(Math.PI * ease(0, .89, p));
      const s = Math.pow(s1, go), Sy = mix(1, stretch, ease(.05, .8, p)), z = f - f / s;
      // Khối ảnh lượn quanh chỗ sẽ hạ cánh, chờ khung bản đồ trồi lên tới nơi rồi mới bám theo nó
      const ay = end.ay - to + (to - y) * ease(.56, .9, p);
      const pp = [mix(W / 2, end.ax, go), mix(vh / 2, ay, go)];
      const mid = [mix(W / 2, end.ax + end.x * k * s1, go), mix(H / 2 - over, ay + end.y * k * s1, go) - swing * vh * .05];
      const pose = mul(move(pp[0], pp[1] + over), lens(f), move((mid[0] - pp[0]) / s, (mid[1] - pp[1]) / s, z),
        turnX(end.tilt * lean), turnY(-.2 * swing), turnZ(end.turn * lean + .05 * swing));
      const half = H * Sy / 2, grow = Sy / stretch;
      const flat = mul(pose, size(1, Sy), move(-W / 2, -H / 2));
      const stand = (hx, hy, angle, g = 1, tx = hx) => mul(pose, move(tx - W / 2, (hy - H / 2) * Sy), turnX(-angle), size(g), move(-hx, -hy));
      const up = Math.PI / 2 * rise * (1 + .06 * Math.sin(Math.PI * ease(.55, 1, p)));
      const small = mix(1, fit, rise) * mix(1, .3, ease(.8, .98, p)), stem = mix(rootX, plant, rise);
      const line = (name, m) => { rows[name] += `${+(p * 100).toFixed(3)}%{transform:${css(m)}}`; };
      line('tam', flat);
      line('nang', mul(flat, move(mix(W * .02, W * .62, ease(.08, .84, p)), 0)));
      line('ten', mul(move(-titleX, -titleY), stand(titleX, titleBase, up), move(titleX, titleY)));
      line('cay', mul(stand(rootX, rootY, up, small, stem), move(treeX, treeY)));
      line('bongcay', mul(pose, move(stem - W / 2, (rootY - H / 2) * Sy, 1), [1, 0, 0, 0, .16 * rise, mix(1, .46, rise), 0, 0, 0, 0, 1, 0, 0, 0, 0, 1], size(small), move(-rootX, -rootY), move(treeX, treeY)));
      line('truoc', mul(pose, move(-W / 2, half), wallFront));
      line('ben', mul(pose, move(W / 2, -half), wallSide, size(1, grow)));
      line('be', mul(pose, move(-PW / 2, -PH / 2 * grow, -soil), size(1, grow)));
      line('betruoc', mul(pose, move(-PW / 2 + bend * .55, PH / 2 * grow, -soil), wallFront));
      line('beben', mul(pose, move(PW / 2, (-PH / 2 + bend * .55) * grow, -soil), wallSide, size(1, grow)));
      line('chan', mul(pose, move(-PW / 2, -PH / 2 * grow, -soil - plinth), size(1, grow)));
      line('bong', mul(pose, move(-PW * .48, -PH * .47 * grow, -soil - plinth - k * mix(5, .4, ease(.2, .86, p))), size(PW * .96 / 240, PW * .94 / 240 * grow)));
      // Mép trên của tấm ảnh hạ xuống dưới thanh đầu trang: từ đây thanh đổi sang kiểu nền sáng (home-ui.js)
      const topY = (flat[1] * W / 2 + flat[13]) / (flat[3] * W / 2 + flat[15]) - over;
      if (light === to && topY > 62) light = y;
    }
    const text = Object.entries(rows).map(([name, steps]) => `@keyframes mo-${name}{${steps}}`).join('\n');
    if (sheet.textContent !== text) { sheet.textContent = text; keepReady(); }
    const marks = [Math.round(light), Math.round(from), to].join();
    if (stage.dataset.moc !== marks) {
      stage.dataset.moc = marks;                   // home-ui.js (đổi màu thanh trên) và world3d-scene.js (lúc nào sa bàn mọc lên) đọc ba mốc này
      [stage.dataset.sang, stage.dataset.tu, stage.dataset.toi] = marks.split(',');
      document.dispatchEvent(new Event('cv:moman'));
    }
    watch();
  }

  // Các lớp của khối ảnh được vẽ trước ở độ mờ .01 (mo-man.css). Vẽ xong thì hạ hẳn về 0 cho nhẹ máy lúc người xem còn ở đầu trang.
  let waiting = 0;
  function keepReady() {
    clearTimeout(waiting);
    stage.style.removeProperty('--mo-cho');
    const settle = () => {
      if (scrollY < 2) { if (stage.classList.contains('du-lop')) stage.style.setProperty('--mo-cho', '0'); }
      else waiting = setTimeout(settle, 1500);
    };
    waiting = setTimeout(settle, 2600);
  }

  // Trong lúc chuyển cảnh: tạm tắt kính mờ ở những phần đang bị che, và để chuột bấm xuyên qua lớp ảnh đã rời chỗ.
  function watch() {
    const now = root.classList.contains('co-mo-man') && scrollY > from + 2 && scrollY < to;
    stage.classList.toggle('da-roi', scrollY > mix(from, to, .16));
    stage.classList.toggle('the-da-bay', root.classList.contains('co-mo-man') && scrollY > mix(from, to, .46));
    // Đi xa rồi thì cất hẳn các lớp ảnh: để đó, trình duyệt cứ vẽ lại chúng mỗi lần trang nhích dù không ai nhìn thấy
    stage.classList.toggle('da-xa', root.classList.contains('co-mo-man') && scrollY > to + innerHeight * 1.5);
    if (now === moving) return;
    moving = now;
    stage.classList.toggle('dang-khep', now);
    map?.classList.toggle('dang-khep', now);
  }

  if (canPin && card) {
    const sync = () => {
      root.classList.toggle('co-mo-man', !calm.matches);
      if (!calm.matches) build();
      measure();
    };
    sync();
    let queued = 0;
    const again = () => { queued ||= requestAnimationFrame(() => { queued = 0; measure(); }); };
    const sizes = new ResizeObserver(again);
    for (const el of [hero, card, map]) if (el) sizes.observe(el);
    photo.addEventListener('load', again);
    new MutationObserver(again).observe(photo, { attributes: true, attributeFilter: ['style', 'class'] }); // ảnh được đặt lại theo bề rộng tên trang
    addEventListener('load', again);
    document.fonts?.ready.then(again);
    calm.addEventListener('change', sync);
    addEventListener('scroll', watch, { passive: true });

    // Đi bằng phím Tab: nút vừa chọn không được nằm khuất sau tấm ảnh đang bay.
    // Trình duyệt tự cuộn mượt tới nút đó, nên kiểm lại một lần nữa khi cuộn xong.
    let tabUntil = 0;
    const reveal = () => {
      const target = document.activeElement;
      const start = Math.max(0, from - 2), end = to + 2;
      if (stage.contains(target)) {
        if (scrollY > start + 4) scrollTo({ top: start, behavior: 'instant' });
      } else if (scrollY < end && stage.compareDocumentPosition(target) & Node.DOCUMENT_POSITION_FOLLOWING) {
        scrollTo({ top: end, behavior: 'instant' });
        if (target.getBoundingClientRect().bottom > innerHeight - 20) target.scrollIntoView({ block: 'center', behavior: 'instant' });
      }
    };
    addEventListener('keyup', event => {
      if (event.key !== 'Tab' || calm.matches) return;
      tabUntil = performance.now() + 4000;
      reveal();
    });
    addEventListener('scrollend', () => { if (performance.now() < tabUntil) reveal(); });
    for (const type of ['wheel', 'pointerdown', 'touchstart']) addEventListener(type, () => { tabUntil = 0; }, { passive: true });

    /* Tự trôi: khi bấm tới bản đồ từ đầu trang, và khi người xem dừng tay lúc ảnh còn lơ lửng.
       Chuyển động do cuon-muot.js lo: con lăn sắp hết đà thì trôi tiếp luôn, không đứng lại rồi mới đi.
       Lăn chuột, chạm hay bấm phím thì dừng ngay và trả lại quyền cuộn. */
    const ride = window.cuonMuot;
    let rest = 0, leaving = 0, lastY = scrollY, goingDown = true, held = false;
    for (const type of ['wheel', 'pointerdown', 'touchstart', 'keydown']) addEventListener(type, () => clearTimeout(rest), { passive: true, capture: true });
    document.addEventListener('click', event => {
      if (event.defaultPrevented || event.button || event.ctrlKey || event.metaKey || event.shiftKey || !event.target.closest('a[href="#memory-map"]')) return;
      if (!root.classList.contains('co-mo-man') || scrollY > mix(from, to, .7)) return;
      event.preventDefault();
      // Tới nơi rồi mới ghi địa chỉ, để bàn phím và trình đọc màn hình đi tiếp từ đây
      ride.toi(() => stop, stop / 2000, () => { location.hash = 'memory-map'; });
    });
    // Dừng tay giữa chừng thì cảnh tự diễn nốt: đi xuống thì ảnh hạ cánh hẳn, đi lên thì ảnh trở về đầu trang
    const onward = (y, down) => {
      const p = (y - from) / (to - from);
      if (held || p <= .06 || p >= 1 || !root.classList.contains('co-mo-man')) return null;
      if (performance.now() < Math.max(tabUntil, leaving) || document.hidden || document.querySelector('dialog[open], .phim')) return null;
      if (down) return { to: () => stop, top: stop / 2000 };
      return { to: () => (p > .93 ? to + 2 : 0), top: stop / 1400 };   // gần hết thì chỉ nhích nhẹ: ở lại bản đồ
    };
    ride.tiep((goal, way) => onward(goal, way > 0));
    // Bàn di, màn cảm ứng, bàn phím: chờ trang dừng thật rồi mới diễn nốt. Máy chậm có thể ngắt quãng giữa lúc trình duyệt còn
    // đang cuộn tới phần khác, nên phải đợi báo "cuộn xong"; trình duyệt chưa có báo này thì đợi lâu hơn và xem trang có còn nhích không.
    const hasEnd = 'onscrollend' in window;
    const later = ended => {
      clearTimeout(rest);
      if (ride.dangTroi || ride.dangLan || scrollY <= from || scrollY >= to || (hasEnd && !ended)) return;
      rest = setTimeout(() => {
        const y = scrollY;
        requestAnimationFrame(() => requestAnimationFrame(() => {
          const next = !ride.dangTroi && !ride.dangLan && Math.abs(scrollY - y) < 1 && onward(scrollY, goingDown);
          if (next) ride.toi(next.to, next.top);
        }));
      }, hasEnd ? 120 : 620);
    };
    addEventListener('scrollend', () => later(true));
    document.addEventListener('click', event => {
      if (event.target instanceof Element && event.target.closest('a[href^="#"], [data-action="top"]')) leaving = performance.now() + 2500; // đang đi tới phần khác
    }, true);
    addEventListener('scroll', () => {
      if (scrollY !== lastY) goingDown = scrollY > lastY;
      lastY = scrollY;
      later(false);
    }, { passive: true });
    addEventListener('touchstart', () => { held = true; }, { passive: true });
    for (const type of ['touchend', 'touchcancel']) addEventListener(type, () => { held = false; later(true); }, { passive: true });
  }

  /* Gợn nước theo ngón tay */
  hero.addEventListener('pointerdown', event => {
    if (calm.matches || event.button > 0 || event.target.closest('a, button, figcaption')) return;
    const box = hero.getBoundingClientRect();
    const ring = document.createElement('span');
    ring.className = 'gon';
    ring.setAttribute('aria-hidden', 'true');
    ring.style.left = `${event.clientX - box.left}px`;
    ring.style.top = `${event.clientY - box.top}px`;
    ring.addEventListener('animationend', () => ring.remove());
    hero.append(ring);
    while (hero.querySelectorAll('.gon').length > 4) hero.querySelector('.gon').remove();
  });
})();
