/* CHẠM CỬA VIỆT · Phim "Một phút chạm Cửa Việt"
 *
 * Một ngày ở Cửa Việt đi qua trong một phút: máy quay bay trên sa bàn 3D từ rạng đông tới đêm sao, lời dẫn là
 * media/loi-dan-giong-nam.mp3, mỗi lần giọt nắng chạm xuống thì một tấm ảnh thật mở ra.
 *
 * - Mọi hình ảnh đều tính từ một con số: T, giây của lời dẫn (âm là đoạn tên phim). Nhờ vậy tạm dừng, tua, xem lại
 *   đều đúng khung hình.
 * - Máy không có 3D hoặc người xem chọn giảm chuyển động: phim chạy bằng ảnh, giữ nguyên lời dẫn và phụ đề.
 * - Ảnh nào cũng ghi nguồn ngay trên khung hình. Ảnh hiện nay không được giới thiệu như ảnh thời chiến.
 */
const VOICE = 'media/loi-dan-giong-nam.mp3';
const START = -5.2, WAIT_AT = -2.1, VOICE_END = 42.75, END = 43.6;

/* Lời dẫn: [bắt đầu, kết thúc, câu] */
const LINES = [
  [0.3, 2.9, 'Chào bạn đến với Chạm Cửa Việt.'],
  [3.35, 6.7, 'Có những vùng đất ta nhớ bằng một tấm ảnh.'],
  [7.1, 10.5, 'Có những vùng đất ta hiểu hơn qua một câu chuyện.'],
  [10.95, 13.3, 'Cửa Việt trong hành trình này là cửa biển,'],
  [13.4, 15.0, 'là ký ức lịch sử,'],
  [15.1, 18.5, 'là nhịp sống của những con người gắn bó với biển.'],
  [18.95, 21.2, 'Bạn có thể bắt đầu từ một bức ảnh,'],
  [21.3, 22.95, 'thử trả lời một câu hỏi,'],
  [23.05, 25.9, 'rồi viết lại điều khiến mình suy nghĩ.'],
  [26.4, 29.9, 'Năm điểm chạm không chỉ là năm lần dừng lại.'],
  [30.35, 32.8, 'Đó là năm cơ hội để quan sát kỹ hơn,'],
  [32.95, 36.6, 'hỏi nhiều hơn và trân trọng những điều bình dị quanh mình.'],
  [37.05, 39.2, 'Hãy chọn một điểm chạm.'],
  [39.7, 43.4, 'Câu chuyện tiếp theo đang chờ bạn.'],
];

/* Ảnh: mở bằng gợn nước (gon) từ điểm chạm at (tỉ lệ khung hình) hoặc cắt thẳng (cat). move: phóng và trượt nhẹ khi đang chiếu. */
const PHOTOS = [
  {
    src: 'assets/tu-lieu-doan-126/30.webp', in: 3.3, out: 7.7, open: 'gon', at: [0.47, 0.6], origin: '56% 26%', vOrigin: '88% 30%', move: [1.02, 1.12],
    note: 'Nhân dân huyện Gio Linh đưa cán bộ qua sông. Ảnh tư liệu số 30 về Đoàn 126.',
  },
  {
    src: 'assets/tu-lieu-doan-126/211.webp', in: 6.9, out: 11.0, open: 'gon', close: 'gon', at: [0.42, 0.44], to: [0.56, 0.52], origin: '44% 62%', move: [1.2, 1.08],
    note: 'Kể chuyện truyền thống tại Đài chiến thắng Cửa Việt. Ảnh tư liệu số 211 về Đoàn 126.',
  },
  {
    src: 'assets/tu-lieu-62.webp', in: 13.2, out: 14.25, open: 'gon', at: [0.5, 0.56], origin: '46% 78%', move: [1.24, 1.3],
    note: 'Xuồng đổ bộ Hoa Kỳ trên sông Cửa Việt, 1967. Kenneth L. Fuller, U.S. DefenseImagery.',
  },
  {
    src: 'assets/cham-2-tran-cua-viet-1973.jpg', in: 14.25, out: 15.12, open: 'cat', print: true, move: [1, 1.05],
    note: 'Trận Cửa Việt, tháng 1/1973. Thông tấn xã Việt Nam.',
  },
  {
    src: 'assets/cang-ca.webp', in: 15.12, out: 16.75, open: 'cat', origin: '64% 60%', move: [1.12, 1.2],
    note: 'Rạng sáng ở cảng cá Cửa Việt. Thiên Sơn, XANH EWEC.',
  },
  {
    src: 'assets/cua-viet-keo-luoi-rung.jpg', in: 16.75, out: 19.0, open: 'cat', close: 'gon', to: [0.5, 0.56], origin: '50% 58%', move: [1.05, 1.14],
    note: 'Kéo lưới rùng ở biển Cửa Việt. S.H, Báo Quảng Trị.',
  },
];
/* Khi không có sa bàn 3D, các đoạn bay được thay bằng ảnh toàn cảnh. */
const SCENERY = [
  { src: 'assets/bao-chi/xanhx-ruoc-bien.webp', in: -1.9, out: 4.2, open: 'mo', origin: '50% 60%', move: [1.02, 1.12], note: 'Thuyền đánh bắt ruốc gần bờ biển Cửa Việt. Lê Trường, XANH EWEC.' },
  { src: 'assets/cham-1-toan-canh-cua-viet.webp', in: 10.2, out: 14.0, open: 'duoi', origin: '56% 40%', move: [1.02, 1.1], note: 'Cửa sông và khu cảng Cửa Việt. Google Earth.' },
  { src: 'assets/toan-canh-cua-viet.webp', in: 18.2, out: 27.0, open: 'duoi', origin: '44% 60%', move: [1.02, 1.16], note: 'Cửa sông, cầu và khu dân cư ven biển. KTSMAP Bùi Hải Giang, Google Maps.' },
];

/* ...và lúc sa bàn đáng lẽ thắp năm cột mốc thì năm dải ảnh, mỗi Chạm một dải, mở ra lần lượt. */
const STRIPS = [
  ['assets/cham-1-toan-canh-cua-viet.webp', '62% 40%', 'Ảnh: Google Earth'],
  ['assets/tu-lieu-doan-126/211.webp', '46% 50%', 'Ảnh: tư liệu Đoàn 126'],
  ['assets/toan-canh-cua-viet.webp', '52% 60%', 'Ảnh: KTSMAP Bùi Hải Giang, Google Maps'],
  ['assets/cang-ca.webp', '64% 60%', 'Ảnh: Thiên Sơn, XANH EWEC'],
  ['assets/bien-cua-viet.webp', '60% 50%', 'Ảnh: Tùng Đinh và Xuân Hào'],
];

/* Góc máy trên sa bàn. Mỗi mốc: giây, điểm nhìn x-y-z, hướng az, độ cao el, bề ngang khung hình span, giờ trong ngày tod.
   Khung dọc (điện thoại) dùng thêm phần v. */
const SHOTS = [
  { to: 5, keys: [
    { t: -2.6, x: 4.7, y: 0.2, z: 0.25, az: -1.47, el: 0.145, span: 10, tod: -0.13, v: { span: 4.6, el: 0.17 } },
    { t: 4.4, x: 5.5, y: 0.2, z: 0.15, az: -1.35, el: 0.17, span: 6.2, tod: 0.05, v: { span: 3.1, el: 0.19 } },
  ] },
  { to: 14, keys: [
    { t: 10, x: 4.3, y: 0.1, z: 0, az: 0.5, el: 0.5, span: 12, tod: 0.2, v: { span: 6.4 } },
    { t: 14, x: 3.9, y: 0.1, z: -0.4, az: 0.98, el: 0.33, span: 8.4, tod: 0.27, v: { span: 4.6 } },
  ] },
  { to: Infinity, keys: [
    { t: 18, x: 5.35, y: 0.05, z: 5.75, az: 0.86, el: 0.4, span: 5.2, tod: 0.6, v: { span: 3.3 } },
    { t: 20.6, x: 4.6, y: 0.1, z: 4.5, az: 1.05, el: 0.38, span: 7, tod: 0.76, v: { span: 4.2 } },
    { t: 25.4, x: -0.6, y: 0.25, z: -0.25, az: 1.42, el: 0.2, span: 13, tod: 0.985, v: { span: 6.4 } },
    { t: 30, x: 0.3, y: -0.1, z: -0.4, az: 1.06, el: 0.46, span: 22, tod: 1.07, v: { span: 14, az: 1.44, el: 0.56 } },
    { t: 36.4, x: 0.5, y: -0.2, z: -0.2, az: 0.6, el: 0.55, span: 26, tod: 1.3, v: { x: -0.4, z: -1, span: 18, az: 1.5, el: 0.78 } },
    { t: 44, x: 0.5, y: -0.2, z: -0.1, az: 0.36, el: 0.62, span: 27, tod: 1.32, v: { x: -0.1, z: -1.6, span: 15.6, az: 1.5, el: 1.02 } },
    { t: 90, x: 0.5, y: -0.2, z: -0.1, az: 0.02, el: 0.62, span: 27, tod: 1.32, v: { x: -0.1, z: -1.6, span: 15.6, az: 1.36, el: 1.02 } },
  ] },
];
const LIGHT_UP = [26.7, 27.25, 27.8, 28.35, 28.9]; // giây thắp từng cột mốc

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const ramp = (a, b, v) => clamp((v - a) / (b - a), 0, 1);
const soft = (a, b, v) => { const t = ramp(a, b, v); return t * t * (3 - 2 * t); };
const outCubic = t => 1 - (1 - t) ** 3;
const inQuad = t => t * t;
const icon = d => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
const ICONS = {
  play: 'M7 4.5v15l12-7.5z', pause: 'M8 5v14M16 5v14', again: 'M4 12a8 8 0 1 0 2.6-5.9M4 4v5h5',
  sound: 'M4 9.5v5h3.5L12 19V5L7.5 9.5zM15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11', mute: 'M4 9.5v5h3.5L12 19V5L7.5 9.5zM16 9.5l5 5M21 9.5l-5 5',
  full: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5', close: 'M6 6l12 12M18 6 6 18',
};

/* Nội suy trơn qua các mốc (Catmull-Rom theo thời gian không đều): máy quay không khựng ở mỗi mốc. */
const FIELDS = ['x', 'y', 'z', 'az', 'el', 'span', 'tod'];
function track(keys, t, upright, out = {}) {
  const at = (k, f) => (upright && k.v?.[f] !== undefined ? k.v[f] : k[f]);
  let i = 0;
  while (i < keys.length - 2 && t > keys[i + 1].t) i++;
  const a = keys[i], b = keys[i + 1], h = b.t - a.t, u = clamp((t - a.t) / h, 0, 1), u2 = u * u, u3 = u2 * u;
  for (const f of FIELDS) {
    const p = at(a, f), q = at(b, f), slope = (q - p) / h;
    const before = keys[i - 1], after = keys[i + 2];
    // Độ dốc ở mỗi mốc lấy trung bình hai phía, và bằng 0 khi hai phía ngược chiều (không vọt quá mốc)
    const m0 = before ? blend((p - at(before, f)) / (a.t - before.t), slope) : slope;
    const m1 = after ? blend(slope, (at(after, f) - q) / (after.t - b.t)) : slope;
    out[f] = (2 * u3 - 3 * u2 + 1) * p + (u3 - 2 * u2 + u) * h * m0 + (-2 * u3 + 3 * u2) * q + (u3 - u2) * h * m1;
  }
  return out;
}
const blend = (a, b) => (a * b <= 0 ? 0 : 2 * a * b / (a + b));

let current = null;

export function open(options = {}) {
  current?.close();
  current = new Film(options);
  return current;
}

class Film {
  constructor({ opener = null, voice = null } = {}) {
    this.opener = opener;
    this.root = document.documentElement;
    this.calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.time = START;
    this.paused = false;
    this.finished = false;
    this.world = null;
    this.stage = 'cho';           // cho: chờ sa bàn | 3d | anh
    this.waited = 0;
    this.lit = 0;
    this.drops = new Set();
    this.shown = new Map();
    this.hiddenSiblings = [];
    this.voice = voice || new Audio(VOICE);
    this.voice.preload = 'auto';
    this.voiceStarted = false;
    this.silent = false;          // trình duyệt chặn tiếng: phim vẫn chạy bằng đồng hồ riêng
    this.build();
    this.attach();
    this.load();
    this.lastNow = performance.now();
    this.raf = requestAnimationFrame(now => this.tick(now));
  }

  /* ---------------------------------------------------------------- Dựng khung */
  build() {
    const el = document.createElement('div');
    el.className = 'phim';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-label', 'Phim Một phút chạm Cửa Việt');
    el.tabIndex = -1;
    el.innerHTML = `
      <div class="phim-anh-chieu" aria-hidden="true"></div>
      <span class="phim-vong" aria-hidden="true"></span>
      <span class="phim-giot" aria-hidden="true"></span>
      <div class="phim-nhan-diem"></div>
      <div class="phim-man-ten">
        <span class="phim-gon" aria-hidden="true"></span><span class="phim-gon" aria-hidden="true"></span><span class="phim-gon" aria-hidden="true"></span>
      </div>
      <p class="phim-ten">Một phút<br>chạm Cửa Việt</p>
      <p class="phim-cho" role="status"></p>
      <div class="phim-vien phim-vien-tren">
        <button type="button" class="phim-nut" data-phim="close">${icon(ICONS.close)}<span>Đóng phim</span></button>
      </div>
      <div class="phim-vien phim-vien-duoi">
        <p class="phim-nguon"></p>
        <p class="phim-loi"></p>
        <div class="phim-ket" hidden>
          <button type="button" class="phim-nut phim-nut-chinh" data-phim="map">Vào bản đồ ký ức</button>
          <button type="button" class="phim-nut" data-phim="again">${icon(ICONS.again)}<span>Xem lại</span></button>
        </div>
        <div class="phim-dieu-khien">
          <button type="button" class="phim-nut" data-phim="play" aria-label="Tạm dừng">${icon(ICONS.pause)}</button>
          <input type="range" class="phim-tua" min="0" max="${VOICE_END}" step="0.1" value="0" aria-label="Tua phim">
          <button type="button" class="phim-nut" data-phim="sound" aria-label="Tắt tiếng" aria-pressed="false">${icon(ICONS.sound)}</button>
          <button type="button" class="phim-nut" data-phim="full" aria-label="Xem toàn màn hình">${icon(ICONS.full)}</button>
        </div>
      </div>`;
    this.el = el;
    const q = s => el.querySelector(s);
    this.ui = {
      photos: q('.phim-anh-chieu'), ring: q('.phim-vong'), drop: q('.phim-giot'), labels: q('.phim-nhan-diem'), cover: q('.phim-man-ten'),
      ripples: [...el.querySelectorAll('.phim-gon')], title: q('.phim-ten'), wait: q('.phim-cho'), top: q('.phim-vien-tren'), bottom: q('.phim-vien-duoi'),
      note: q('.phim-nguon'), line: q('.phim-loi'), end: q('.phim-ket'), play: q('[data-phim="play"]'), seek: q('.phim-tua'),
      sound: q('[data-phim="sound"]'), full: q('[data-phim="full"]'),
    };
    if (!this.root.requestFullscreen) this.ui.full.hidden = true;
    this.photos = [...PHOTOS];
    this.makePhotos();
  }

  makePhotos() {
    this.ui.photos.replaceChildren(...this.photos.map(photo => {
      const frame = document.createElement('figure');
      frame.className = `phim-anh${photo.print ? ' la-ban-in' : ''}`;
      frame.dataset.originalCaption = '';                // phim tự ghi nguồn, photo-credits.js không thêm nữa
      const img = document.createElement('img');
      img.alt = '';
      img.decoding = 'async';
      img.src = photo.src;
      frame.append(img);
      photo.frame = frame;
      photo.img = img;
      return frame;
    }));
    this.shown.clear();
    this.measured = false;
  }

  attach() {
    // Mọi thứ khác của trang đứng yên, không nhận chuột và bàn phím trong lúc chiếu
    for (const node of document.body.children) {
      if (node.id === 'world3d' || node.inert || node.tagName === 'SCRIPT') continue;
      node.inert = true;
      this.hiddenSiblings.push(node);
    }
    this.scrollY = scrollY;
    document.body.append(this.el);
    this.el.focus({ preventScroll: true });
    this.entering = this.el.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: this.calm ? 0 : 320, easing: 'ease-out' });
    const hidePage = () => { if (!this.closing) this.root.classList.add('dang-chieu-phim'); };
    this.entering ? this.entering.finished.then(hidePage, hidePage) : hidePage();

    this.on(this.el, 'click', event => this.click(event));
    this.on(this.el, 'pointermove', () => this.stir());
    this.on(this.el, 'pointerdown', () => this.stir());
    this.on(document, 'keydown', event => this.key(event));
    this.on(document, 'visibilitychange', () => { if (document.hidden && !this.finished) this.pause(true); });
    this.on(window, 'resize', () => { this.measured = false; });
    this.on(this.ui.seek, 'input', () => this.seek(Number(this.ui.seek.value)));
    this.on(this.el, 'wheel', event => event.preventDefault(), { passive: false });
    this.on(this.el, 'touchmove', event => { if (event.target !== this.ui.seek) event.preventDefault(); }, { passive: false });
    this.stir();
  }

  on(target, type, listener, options) {
    (this.listeners ??= []).push([target, type, listener, options]);
    target.addEventListener(type, listener, options);
  }

  async load() {
    import('./tieng-song.js?v=2').then(sea => {
      this.sea = sea;
      this.seaWasOn = sea.isPlaying();
      if (!this.closing && !this.muted) sea.play(0.3).catch(() => {});
    }, () => {});
    if (this.calm || !window.moSaBan3D) { this.usePhotos(); return; }
    try {
      this.world = await window.moSaBan3D();
    } catch { this.world = null; }
    if (this.closing) return;
    if (!this.world) { if (this.stage === 'cho') this.usePhotos(); return; }
    if (this.stage !== 'cho') return;                    // đã chiếu bằng ảnh vì chờ quá lâu
    this.stage = '3d';
    this.makeLabels(this.world.marks);
    this.script = { shot: () => this.cameraShot(), drawn: locate => this.placeLabels(locate), tuned: false };
    this.world.film(this.script);
  }

  usePhotos() {
    this.stage = 'anh';
    this.el.classList.add('bang-anh');
    this.photos = [...SCENERY.map(p => ({ ...p })), ...PHOTOS.map(p => (this.calm ? { ...p, open: p.open === 'gon' ? 'mo' : p.open, close: undefined } : p))]
      .sort((a, b) => a.in - b.in);
    this.makePhotos();
    this.makeLabels((typeof points === 'undefined' ? [] : points).map(p => ({ id: p.id, title: p.title, short: p.title })));
    this.strips = this.labels.slice(0, STRIPS.length).map(({ button }, i) => {
      const strip = document.createElement('figure'), img = new Image(), credit = document.createElement('figcaption');
      strip.className = 'phim-dai';
      strip.dataset.originalCaption = '';
      img.alt = '';
      [img.src, img.style.objectPosition, credit.textContent] = STRIPS[i];
      button.before(strip);
      strip.append(img, button, credit);
      return { strip, img };
    });
  }

  makeLabels(marks) {
    this.labels = marks.map(mark => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'phim-nhan';
      button.dataset.id = String(mark.id);
      button.setAttribute('aria-label', `Mở Chạm ${String(mark.id).padStart(2, '0')}: ${mark.title}`);
      const number = document.createElement('b'), name = document.createElement('span');
      number.textContent = mark.id;
      name.textContent = mark.short;
      button.append(number, name);
      return { id: mark.id, button };
    });
    this.ui.labels.replaceChildren(...this.labels.map(label => label.button));
  }

  /* ---------------------------------------------------------------- Đồng hồ phim */
  tick(now) {
    this.raf = requestAnimationFrame(next => this.tick(next));
    const dt = Math.min(0.1, Math.max(0, now - this.lastNow) / 1000);
    this.lastNow = now;
    if (!this.paused) this.advance(dt);
    this.paint();
    if (!this.paused && !this.finished && now > this.quietAt) this.el.classList.add('an-nut');
  }

  advance(dt) {
    // Tên phim ở lại cho tới khi sa bàn dựng xong và đã chọn được độ nét vừa sức máy
    const tuning = this.stage === '3d' && !this.script.tuned;
    if ((this.stage === 'cho' || tuning) && this.time < 0 && this.time + dt >= WAIT_AT) {
      this.waited += dt;
      if (this.waited > 0.9) this.text(this.ui.wait, 'Đang dựng sa bàn Cửa Việt…');
      if (this.waited > 12 && !tuning) this.usePhotos();
      if (!tuning || this.waited < 14) return;
    }
    this.text(this.ui.wait, '');
    if (this.time < 0 && this.time + dt >= 0) this.startVoice(0);
    if (this.voiceStarted && !this.silent && this.time < VOICE_END - 0.3) {
      const { voice } = this;
      if (voice.readyState < 3 && (this.starved = (this.starved || 0) + dt) < 5) return;   // chờ tải tiếng
      const gap = voice.currentTime - (this.time + dt);
      this.time += dt + (Math.abs(gap) > 0.2 ? gap : gap * 0.1);
    } else {
      this.time += dt;
    }
    if (!this.finished && this.time >= END) this.finish();
  }

  startVoice(from) {
    this.voiceStarted = true;
    this.voice.currentTime = Math.max(0, from);
    this.voice.play().then(() => { this.silent = false; this.showSound(); }, error => {
      if (this.closing || this.paused || error?.name === 'AbortError') return;
      this.silent = true;
      this.showSound();
    });
    this.sea?.play(0.13).catch(() => {});
  }

  pause(state = !this.paused) {
    if (this.finished) return;
    this.paused = state;
    if (state) this.voice.pause();
    else if (this.voiceStarted && !this.silent && this.time < VOICE_END - 0.3) this.startVoice(this.time);
    this.el.classList.toggle('dang-dung', state);
    this.ui.play.innerHTML = icon(state ? ICONS.play : ICONS.pause);
    this.ui.play.setAttribute('aria-label', state ? 'Xem tiếp' : 'Tạm dừng');
    this.stir();
  }

  seek(time) {
    if (this.stage === 'cho') return;
    this.time = clamp(time, 0, VOICE_END);
    this.drops.clear();
    this.finished = false;
    this.ui.end.hidden = true;
    this.el.classList.remove('da-het');
    this.starved = 0;
    if (this.paused) { this.voice.currentTime = Math.min(this.time, VOICE_END - 0.4); this.voiceStarted = true; }
    else if (this.time < VOICE_END - 0.4) this.startVoice(this.time);
    this.stir();
  }

  finish() {
    this.finished = true;
    this.el.classList.add('da-het');
    this.el.classList.remove('an-nut');
    this.ui.end.hidden = false;
    this.sea?.play(0.24).catch(() => {});
  }

  /* ---------------------------------------------------------------- Một khung hình */
  measure() {
    this.measured = true;
    this.w = this.el.clientWidth;
    this.h = this.el.clientHeight;
    this.upright = this.w / this.h < 0.8;
    const top = this.ui.top.offsetHeight, bottom = this.ui.bottom.offsetHeight;
    this.viewTop = top;
    this.viewBottom = this.h - bottom;
    this.viewMid = (top + this.h - bottom) / 2;
    this.el.style.setProperty('--tren', `${top}px`);
    this.el.style.setProperty('--duoi', `${bottom}px`);
    for (const { img, origin, vOrigin } of this.photos) {
      if (origin) img.style.objectPosition = img.style.transformOrigin = this.upright ? vOrigin || origin : origin;
    }
  }

  cameraShot() {
    if (this.covered) return null;
    const t = this.time, shot = SHOTS.find(s => t < s.to) || SHOTS[SHOTS.length - 1];
    const out = track(shot.keys, t, this.upright, this.camera ??= {});
    out.ay = this.viewMid / this.h;
    out.band = [this.viewTop, this.viewBottom];           // phần sau hai viền đen khỏi phải vẽ
    // Trăng nằm trong phần trời còn thấy được giữa hai viền (tọa độ -1..1)
    out.moon = [this.upright ? 0.56 : t < 10 ? 0.34 : 0.74, 1 - 2 * lerp(this.viewTop, this.viewBottom, this.upright ? 0.09 : 0.13) / this.h];
    // Từng cột mốc bật lên, vọt quá một chút rồi đứng yên
    out.marks = t < LIGHT_UP[0] ? null : LIGHT_UP.map(at => {
      const u = ramp(at, at + 0.55, t);
      return u <= 0 ? 0 : 1 + 2.4 * (u - 1) ** 3 + 1.4 * (u - 1) ** 2;
    });
    return out;
  }

  // Vị trí trên màn hình của một điểm cho theo tỉ lệ phần hình (giữa hai viền)
  spot([x, y]) { return [x * this.w, lerp(this.viewTop, this.viewBottom, y)]; }
  // Vòng cắt ảnh tính trong khung ảnh, thấp hơn màn hình đúng bằng viền trên
  circle(x, y, r) { return `circle(${r.toFixed(1)}px at ${x.toFixed(1)}px ${(y - this.viewTop).toFixed(1)}px)`; }

  paint() {
    if (!this.measured) this.measure();
    const t = this.time;
    this.paintTitle(t);

    let covered = false, note = '', iris = null, falling = null;
    for (const photo of this.photos) {
      const on = t >= photo.in && t < photo.out;
      this.show(photo.frame, on);
      if (photo.open === 'gon' && t > photo.in - 0.42 && t < photo.in) falling = [photo.at, ramp(photo.in - 0.42, photo.in, t)];
      if (!on) continue;
      const life = ramp(photo.in, photo.out, t);
      const scale = this.calm ? 1.02 : lerp(photo.move[0], photo.move[1], life);
      this.style(photo.img, 'transform', `scale(${scale.toFixed(4)})`);
      let clip = '', opacity = 1, full = true;
      if (photo.open === 'gon' && t < photo.in + 0.95) {
        const u = outCubic(ramp(photo.in, photo.in + 0.95, t)) ** 1.25, [x, y] = this.spot(photo.at);
        const r = this.reach(x, y) * u;
        clip = this.circle(x, y, r);
        iris = [x, y, r, 1 - ramp(0.55, 1, u)];
        full = false;
      } else if (photo.open === 'mo' && t < photo.in + 0.8) {
        opacity = soft(photo.in, photo.in + 0.8, t);
        full = false;
      }
      if (photo.close === 'gon' && t > photo.out - 0.85) {
        const u = 1 - soft(photo.out - 0.85, photo.out, t), [x, y] = this.spot(photo.to);
        const r = this.reach(x, y) * u;
        clip = this.circle(x, y, r);
        iris = [x, y, r, ramp(0, 0.12, u) * (1 - ramp(0.6, 1, u))];
        full = false;
      }
      this.style(photo.frame, 'clipPath', clip);
      this.style(photo.frame, 'opacity', opacity.toFixed(3));
      if (full) covered = true;
      if (t > photo.in + (photo.open === 'cat' ? 0.08 : 0.7) && t < photo.out - (photo.close ? 0.8 : 0.02)) note = photo.note;
    }
    this.covered = covered;
    this.strips?.forEach(({ strip, img }, i) => {
      const at = LIGHT_UP[i], open = outCubic(ramp(at, at + 0.9, t));
      this.show(strip, open > 0);
      if (this.calm) this.style(strip, 'opacity', open.toFixed(3));
      else {
        this.style(strip, 'clipPath', open < 1 ? `inset(${((1 - open) * 100).toFixed(2)}% 0 0)` : '');
        this.style(img, 'transform', `scale(${lerp(1.04, 1.16, ramp(at, END, t)).toFixed(4)})`);
      }
    });
    this.text(this.ui.note, note);

    const { ring, drop } = this.ui;
    this.show(ring, Boolean(iris) && iris[3] > 0.01);
    if (iris) {
      this.style(ring, 'transform', `translate(${iris[0].toFixed(1)}px, ${iris[1].toFixed(1)}px) scale(${Math.max(0.001, iris[2] / 500).toFixed(4)})`);
      this.style(ring, 'opacity', iris[3].toFixed(3));
    }
    this.show(drop, Boolean(falling));
    if (falling) {
      const [x, y] = this.spot(falling[0]);
      this.style(drop, 'transform', `translate(${x.toFixed(1)}px, ${lerp(this.viewTop - 30, y, inQuad(falling[1])).toFixed(1)}px)`);
    }

    const line = LINES.find(([from, to]) => t >= from && t < to);
    this.text(this.ui.line, this.finished ? 'Chọn một điểm chạm để bắt đầu.' : line ? line[2] : '');

    // Tiếng giọt nước: lúc ảnh mở ra và khi từng cột mốc sáng lên
    if (!this.paused && !this.finished) {
      this.photos.forEach((photo, i) => { if (photo.open === 'gon') this.ring(`p${i}`, photo.in, 520); });
      LIGHT_UP.forEach((at, i) => this.ring(`m${i}`, at, [523, 587, 698, 784, 880][i]));
      this.ring('mo', START + 0.95, 470);
    }
    if (this.stage === 'anh') this.listLabels(t);
    if (document.activeElement !== this.ui.seek || !this.paused) {
      const value = clamp(t, 0, VOICE_END);
      if (Math.abs(value - (this.seekShown ?? -1)) > 0.2) {
        this.seekShown = value;
        this.ui.seek.value = String(value);
        this.ui.seek.style.setProperty('--da-xem', `${(value / VOICE_END * 100).toFixed(2)}%`);
        this.ui.seek.setAttribute('aria-valuetext', `Giây ${Math.round(value)} trên ${Math.round(VOICE_END)}`);
      }
    }
  }

  paintTitle(t) {
    const { cover, title, ripples, drop } = this.ui;
    const dark = 1 - soft(WAIT_AT + 0.1, WAIT_AT + 1.7, t);
    this.show(cover, dark > 0.004);
    this.style(cover, 'opacity', dark.toFixed(3));
    const inAt = START + 0.95, shown = soft(inAt + 0.1, inAt + 1.15, t), gone = soft(-0.75, 0.05, t);
    this.show(title, t < 0.05);
    if (t < 0.05) {
      // Tên phim hiện theo vòng gợn nước, từ giữa ra
      this.style(title, 'clipPath', shown < 1 ? `circle(${(shown * 90).toFixed(1)}% at 50% 40%)` : '');
      this.style(title, 'opacity', (1 - gone).toFixed(3));
    }
    if (t < WAIT_AT + 1.7) {
      const fall = ramp(START + 0.35, inAt, t), y = lerp(-30, this.h * 0.36, inQuad(fall));
      const falling = fall > 0 && fall < 1 && !this.calm;
      this.style(drop, 'transform', `translate(${(this.w / 2).toFixed(1)}px, ${y.toFixed(1)}px)`);
      this.show(drop, falling);
      this.dropBusy = falling;
      ripples.forEach((ripple, i) => {
        const u = ramp(inAt + i * 0.34, inAt + 2.6 + i * 0.34, t);
        this.show(ripple, u > 0 && u < 1 && !this.calm);
        this.style(ripple, 'transform', `translate(-50%, -50%) scale(${(0.04 + outCubic(u) * 0.96).toFixed(4)})`);
        this.style(ripple, 'opacity', ((1 - u) * 0.8).toFixed(3));
      });
    }
  }

  placeLabels(locate) {
    if (!this.labels) return;
    const visible = this.time > 37.1 && !this.covered;
    if (visible !== this.labelsShown) {
      this.labelsShown = visible;
      this.labels.forEach((label, i) => {
        label.button.classList.toggle('hien', visible);
        label.button.style.transitionDelay = visible ? `${i * 0.12}s` : '0s';
      });
    }
    if (!visible) return;
    const edge = 14, placed = [];
    for (const label of this.labels) {
      const { x, y } = locate(label.id);
      label.w ??= label.button.offsetWidth; label.hgt ??= label.button.offsetHeight;
      label.x = clamp(x, edge + label.w / 2, this.w - edge - label.w / 2);
      label.y = y;
    }
    // Nhãn thấp đứng yên, nhãn nào đè lên thì nhích lên trên
    for (const label of [...this.labels].sort((a, b) => b.y - a.y)) {
      let y = clamp(label.y - 8, this.viewTop + label.hgt + 6, this.viewBottom - 6);
      for (const other of placed) {
        if (Math.abs(other.x - label.x) < (other.w + label.w) / 2 + 6 && Math.abs(other.py - y) < label.hgt + 5) y = other.py - label.hgt - 5;
      }
      label.py = y;
      placed.push(label);
      this.style(label.button, 'transform', `translate(-50%, -100%) translate(${label.x.toFixed(1)}px, ${y.toFixed(1)}px)`);
    }
  }

  // Bản chiếu bằng ảnh: tên điểm chạm hiện khi dải ảnh của nó vừa mở xong
  listLabels(t) {
    this.labels?.forEach((label, i) => {
      const visible = t > LIGHT_UP[i] + 0.7;
      if (label.shown === visible) return;
      label.shown = visible;
      label.button.classList.toggle('hien', visible);
    });
  }

  ring(key, at, pitch) {
    if (this.drops.has(key) || this.time < at || this.time > at + 0.3) return;
    this.drops.add(key);
    if (!this.muted) this.sea?.drop?.(pitch);
  }

  // Bán kính vừa đủ phủ kín phần hình tính từ điểm chạm
  reach(x, y) { return Math.hypot(Math.max(x, this.w - x), Math.max(y - this.viewTop, this.viewBottom - y)) + 4; }

  /* Chỉ chạm vào DOM khi giá trị thật sự đổi */
  style(node, name, value) {
    let known = this.shown.get(node);
    if (!known) this.shown.set(node, known = {});
    if (known[name] === value) return;
    known[name] = value;
    node.style[name] = value;
  }
  show(node, visible) { this.style(node, 'visibility', visible ? 'visible' : 'hidden'); }
  text(node, value) { if (node.dataset.chu !== value) { node.dataset.chu = value; node.textContent = value; } }

  /* ---------------------------------------------------------------- Điều khiển */
  stir() {
    this.quietAt = performance.now() + 2600;
    this.el.classList.remove('an-nut');
  }

  click(event) {
    const label = event.target.closest('.phim-nhan');
    if (label) { this.close(() => window.openPoint?.(Number(label.dataset.id), 0, this.opener)); return; }
    const act = event.target.closest('[data-phim]')?.dataset.phim;
    if (act === 'close') this.close();
    else if (act === 'play') this.pause();
    else if (act === 'again') this.seek(0);
    else if (act === 'sound') this.toggleSound();
    else if (act === 'full') this.toggleFullscreen();
    else if (act === 'map') this.close(() => document.getElementById('memory-map')?.scrollIntoView({ behavior: this.calm ? 'auto' : 'smooth' }));
  }

  key(event) {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const onControl = event.target.closest?.('button, input');
    if (event.key === 'Escape') this.close();
    else if ((event.key === ' ' && !onControl) || event.key === 'k') this.pause();
    else if (event.key === 'm') this.toggleSound();
    else if (event.key === 'f') this.toggleFullscreen();
    else if (event.key === 'ArrowRight' && event.target !== this.ui.seek) this.seek(this.time + 5);
    else if (event.key === 'ArrowLeft' && event.target !== this.ui.seek) this.seek(this.time - 5);
    else { this.stir(); return; }
    event.preventDefault();
    event.stopPropagation();
    this.stir();
  }

  toggleSound() {
    if (this.silent) {                                   // lần bấm này là lượt cho phép phát tiếng
      this.silent = false;
      this.muted = false;
      if (!this.paused && this.time < VOICE_END - 0.4) this.startVoice(Math.max(0, this.time));
    } else {
      this.muted = !this.muted;
    }
    this.voice.muted = Boolean(this.muted);
    this.muted ? this.sea?.stop() : this.sea?.play(0.13).catch(() => {});
    this.showSound();
  }
  showSound() {
    const off = Boolean(this.muted || this.silent);
    this.ui.sound.innerHTML = icon(off ? ICONS.mute : ICONS.sound);
    this.ui.sound.setAttribute('aria-label', off ? 'Bật tiếng' : 'Tắt tiếng');
    this.ui.sound.setAttribute('aria-pressed', String(off));
  }

  // Cả trang vào toàn màn hình (không riêng khung phim), vì sa bàn nằm ngoài khung phim
  async toggleFullscreen() {
    try {
      if (document.fullscreenElement) { await document.exitFullscreen(); this.wentFull = false; }
      else { await this.root.requestFullscreen(); this.wentFull = true; }
    } catch { /* trình duyệt không cho: xem trong khung thường */ }
    this.measured = false;
  }

  async close(then) {
    if (this.closing) return;
    this.closing = true;
    cancelAnimationFrame(this.raf);
    this.voice.pause();
    if (this.sea) this.seaWasOn ? this.sea.play().catch(() => {}) : this.sea.stop();
    if (this.wentFull && document.fullscreenElement) document.exitFullscreen().catch(() => {});
    for (const [target, type, listener, options] of this.listeners) target.removeEventListener(type, listener, options);
    const fade = (from, to, ms) => this.el.animate?.([{ opacity: from }, { opacity: to }], { duration: this.calm ? 0 : ms, fill: 'forwards' }).finished.catch(() => {});
    // Tối dần, trả lại trang phía sau, rồi mới mở màn
    this.el.classList.add('dang-dong');
    await new Promise(done => setTimeout(done, this.calm ? 0 : 260));
    this.world?.film(null);
    this.root.classList.remove('dang-chieu-phim');
    for (const node of this.hiddenSiblings) node.inert = false;
    if (Math.abs(scrollY - this.scrollY) > 2) scrollTo({ top: this.scrollY, behavior: 'instant' });
    this.opener?.focus?.({ preventScroll: true });
    then?.();
    await fade(1, 0, 300);
    this.el.remove();
    if (current === this) current = null;
  }
}
