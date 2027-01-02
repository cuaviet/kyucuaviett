/* CHẠM CỬA VIỆT · Biển đèn ký ức
 * Mỗi lời nhắn trên Bảng ký ức chung là một ngọn đèn thuyền câu mực trên biển đêm. Màu đèn theo Chạm được nhắc tới.
 * Chỉ đọc lại những bài community.js đã lọc thông tin riêng và đang hiện trên bảng; tệp này không tự tải hay gửi gì.
 * Trong lớp: mở từ trang cuối bài chiếu, học sinh quét mã viết ở Bước 7, bài vừa đăng sáng lên ngay trên màn hình.
 */
import { escapeHTML as esc, icon, openStage } from './man-lon.js?v=3';

const TINT = ['#c9f6ff', '#7fc4ff', '#7df0ff', '#b9b8ff', '#8ff5d2', '#9fe0ff']; // 0: viết ở trang chủ, 1–5: màu mực của Chạm, pha sáng
const feed = document.getElementById('community-feed');
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

function readBoard() {
  return [...feed?.querySelectorAll(':scope > .community-entry') || []].map(entry => {
    const pick = selector => entry.querySelector(selector)?.textContent.trim() || '';
    const text = pick(':scope > p'), stamp = pick('time'), author = pick('.community-entry-top strong');
    let seed = 2166136261;
    for (const letter of author + text) seed = Math.imul(seed ^ letter.codePointAt(0), 16777619) >>> 0;
    return {
      text, author, seed, key: `${seed}`,
      when: stamp.match(/\d{1,2}\/\d{1,2}\/\d{4}/)?.[0] || stamp,
      cham: Number(pick('.community-touch-tag').match(/[1-5]/)?.[0] || 0),
      depth: .06 + .94 * (seed % 997) / 997, shift: (seed >>> 10) % 100 / 100 - .5, phase: seed % 628 / 100,
    };
  }).filter(light => light.text);
}

/* ---------- Vẽ biển đêm ---------- */
const glows = new Map();
function glow(color) {
  if (!glows.has(color)) {
    const sprite = document.createElement('canvas');
    sprite.width = sprite.height = 128;
    const pen = sprite.getContext('2d'), light = pen.createRadialGradient(64, 64, 0, 64, 64, 64);
    [[0, '#ffffff'], [.06, '#ffffff'], [.15, color + 'e8'], [.34, color + '66'], [.66, color + '1c'], [1, color + '00']].forEach(stop => light.addColorStop(...stop));
    pen.fillStyle = light;
    pen.fillRect(0, 0, 128, 128);
    glows.set(color, sprite);
  }
  return glows.get(color);
}
// Một vệt sáng ngang trên mặt nước, hai đầu tan dần
const glints = new Map();
function glint(color) {
  if (!glints.has(color)) {
    const sprite = document.createElement('canvas');
    sprite.width = 96;
    sprite.height = 8;
    const pen = sprite.getContext('2d'), light = pen.createRadialGradient(48, 4, 0, 48, 4, 48);
    [[0, color], [.35, color + 'b0'], [1, color + '00']].forEach(stop => light.addColorStop(...stop));
    pen.setTransform(1, 0, 0, .083, 0, 3.67);
    pen.fillStyle = light;
    pen.fillRect(0, -44, 96, 96);
    glints.set(color, sprite);
  }
  return glints.get(color);
}
// Thuyền câu mực nhìn ngang: thân, ca bin, cột treo đèn
const MOON = '#d6f2ff';
const BOAT = new Path2D('M-21-3q3 1 7 1h23l12-3-4 9q-1 3-5 3h-25q-4 0-6-3zM-8-10h13v9h-13zM-15-2v-11h1.4v11zM10-3v-16h1.5v16z');

// Trăng tròn có khối: sáng ở giữa, dịu dần ra rìa; các vùng tối đặt theo đúng chỗ của trăng thật nhưng mép thật mềm
const MARIA = [[-.3, -.4, .3, .27, .5], [.14, -.38, .17, .16, .5], [.33, -.13, .22, .18, .55], [.67, -.3, .1, .13, .5], [.56, .07, .13, .18, .4], [.37, .2, .09, .1, .4],
  [-.62, -.08, .24, .38, .5], [-.36, .16, .17, .14, .4], [-.16, .34, .2, .15, .42], [-.52, .4, .12, .12, .45], [-.02, -.74, .36, .06, .3], [-.02, -.1, .14, .1, .26]];
const paintMoon = (pen, x, y, r) => {
  const spot = (cx, cy, rx, ry, colour, strength) => {
    pen.save();
    pen.translate(cx * r, cy * r);
    pen.scale(rx * r * 1.25, ry * r * 1.25);
    const soft = pen.createRadialGradient(0, 0, 0, 0, 0, 1);
    [[0, strength], [.55, strength * .82], [.8, strength * .34], [1, 0]].forEach(([at, alpha]) => soft.addColorStop(at, `rgb(${colour} / ${alpha.toFixed(3)})`));
    pen.fillStyle = soft;
    pen.fillRect(-1, -1, 2, 2);
    pen.restore();
  };
  pen.save();
  pen.translate(x, y);
  pen.beginPath();
  pen.arc(0, 0, r, 0, 7);
  pen.clip();
  const body = pen.createRadialGradient(-r * .18, -r * .2, r * .1, 0, 0, r);
  [[0, '#ffffff'], [.5, '#f3faff'], [.8, '#d8ecfd'], [.94, '#b9d9f7'], [1, '#9cc6f0']].forEach(stop => body.addColorStop(...stop));
  pen.fillStyle = body;
  pen.fillRect(-r, -r, r * 2, r * 2);
  for (const [cx, cy, rx, ry, strength] of MARIA) spot(cx, cy, rx, ry, '98 146 200', strength);
  // Hố Tycho và các tia sáng toả ra từ đó, thêm vài hố nhỏ
  for (let k = 0; k < 11; k++) {
    const turn = k * .571 + .3, far = .5 + (k * .37 % 1) * .62;
    pen.strokeStyle = `rgb(255 255 255 / ${(.16 + (k % 3) * .05).toFixed(2)})`;
    pen.lineWidth = r * .022;
    pen.beginPath();
    pen.moveTo(-.1 * r, .68 * r);
    pen.lineTo((-.1 + Math.cos(turn) * far) * r, (.68 + Math.sin(turn) * far) * r);
    pen.stroke();
  }
  spot(-.1, .68, .09, .08, '255 255 255', .95);
  for (const [cx, cy, size] of [[-.36, -.02, .05], [-.62, -.3, .04], [.1, .52, .04], [.3, .5, .05], [.48, .44, .04], [-.3, .62, .04], [.14, .08, .03], [.7, .3, .04]]) spot(cx, cy, size, size, '255 255 255', .6);
  pen.restore();
};

class Sea {
  constructor(canvas, { horizon, spread }) {
    Object.assign(this, { canvas, horizon, spread, pen: canvas.getContext('2d', { alpha: false }), lights: [], current: -1, camera: 0, target: 0, rings: [], floor: Infinity });
  }
  size() {
    const { clientWidth: w, clientHeight: h } = this.canvas;
    if (!w || !h) return false;
    const scale = Math.min(devicePixelRatio || 1, 1.6, Math.sqrt(2.1e6 / (w * h)));
    if (w === this.w && h === this.h && scale === this.scale) return true;
    Object.assign(this, { w, h, scale });
    this.canvas.width = Math.round(w * scale);
    this.canvas.height = Math.round(h * scale);
    this.back = this.paintBack();
    return true;
  }
  paintBack() {
    const back = document.createElement('canvas'), { w, h, scale } = this, line = Math.round(h * this.horizon);
    back.width = this.canvas.width;
    back.height = this.canvas.height;
    const pen = back.getContext('2d');
    pen.scale(scale, scale);
    const sky = pen.createLinearGradient(0, 0, 0, line);
    [[0, '#04164e'], [.55, '#0c419f'], [1, '#48a0ee']].forEach(stop => sky.addColorStop(...stop));
    pen.fillStyle = sky;
    pen.fillRect(0, 0, w, line);
    const water = pen.createLinearGradient(0, line, 0, h);
    [[0, '#2a86dc'], [.14, '#0f54b4'], [.5, '#08307e'], [1, '#051b56']].forEach(stop => water.addColorStop(...stop));
    pen.fillStyle = water;
    pen.fillRect(0, line, w, h - line);
    let seed = 7;
    const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    for (let i = 0; i < w * line / 1900; i++) {
      const x = random() * w, y = random() ** 1.3 * line * .95, big = random() ** 7;
      pen.fillStyle = `rgb(${random() > .78 ? '178 232 255' : '232 246 255'} / ${(.25 + random() ** 2 * .75).toFixed(2)})`;
      pen.beginPath();
      pen.arc(x, y, .35 + random() * .5 + big * 1.1, 0, 7);
      pen.fill();
      if (big > .74) pen.drawImage(glow('#9fc2ff'), x - big * 9, y - big * 9, big * 18, big * 18);
    }
    // Trăng, và phía trái là bờ Cửa Việt với những đốm đèn nhà
    const moon = this.moon = { x: w * .8, y: line * (w < 700 ? .66 : .46), r: Math.min(line * .15, h * .045 + 8) }, halo = pen.createRadialGradient(moon.x, moon.y, moon.r, moon.x, moon.y, moon.r * 8);
    [[0, 'rgb(224 246 255 / .74)'], [.06, 'rgb(190 230 255 / .46)'], [.25, 'rgb(150 214 255 / .22)'], [.55, 'rgb(120 194 255 / .08)'], [1, 'rgb(110 180 255 / 0)']].forEach(stop => halo.addColorStop(...stop));
    pen.fillStyle = halo;
    pen.fillRect(0, 0, w, line);
    paintMoon(pen, moon.x, moon.y, moon.r);
    pen.fillStyle = '#082a78';
    pen.beginPath();
    pen.moveTo(0, line);
    for (let x = 0; x <= w * .46; x += 14) pen.lineTo(x, line - (1 - x / (w * .46)) * h * .012 - random() * h * .004 - .5);
    pen.lineTo(w * .46, line);
    pen.fill();
    for (let i = 0; i < w / 42; i++) {
      const x = random() ** 1.4 * w * .44, warm = random() > .25 ? '255 206 110' : '255 255 255', near = .45 + random() * .5;
      pen.fillStyle = `rgb(${warm} / ${near.toFixed(2)})`;
      pen.fillRect(x, line - 2.4, 1.8, 1.8);
      pen.fillStyle = `rgb(${warm} / ${(near * .26).toFixed(2)})`;
      pen.fillRect(x, line + 1, 1.8, 2 + random() * h * .009);
    }
    for (let i = 0; i < 220; i++) { // gợn nước mảnh, càng gần càng dài
      const near = random() ** 1.6, y = line + 2 + near * (h - line);
      pen.fillStyle = `rgb(140 200 255 / ${(.05 + random() * .07).toFixed(3)})`;
      pen.fillRect(random() * w - 40, y, 20 + near * 150 * random(), .7 + near);
    }
    return back;
  }
  spot(light, i) {
    const { w, h } = this, unit = this.spread ? Math.max(.36, Math.min(.8, Math.sqrt(w * h / (this.lights.length * 9500)))) : Math.min(1.25, h / 900 + .12);
    const x = this.spread ? (i + .5 + light.shift * .7) / this.lights.length * w
      : w / 2 + (i + light.shift * .5 - this.camera) * Math.max(84, Math.min(190, w * .115)) * (.62 + .38 * light.depth);
    return { x, y: h * this.horizon + 3 + h * (this.spread ? .27 : .13) * light.depth ** 1.6, size: (.5 + light.depth) * unit };
  }
  draw(time) {
    if (!this.size()) return;
    const { pen, w, h, scale } = this;
    pen.setTransform(1, 0, 0, 1, 0, 0);
    pen.globalCompositeOperation = 'source-over';
    pen.globalAlpha = 1;
    pen.drawImage(this.back, 0, 0);
    // Đường trăng lấp lánh trên mặt nước
    pen.setTransform(scale, 0, 0, scale, this.moon.x * scale, Math.round(h * this.horizon) * scale);
    pen.globalCompositeOperation = 'lighter';
    for (let k = 0, down = 2, deep = h * (1 - this.horizon) * .92; down < deep; k++, down += 3 + down * .03) {
      const far = down / deep, wave = Math.sin(time * 1.5 + k * 1.9), drift = Math.sin(time * .7 + k * 2.3), width = (this.moon.r * 1.3 + down * .3) * (.6 + .4 * wave), thick = 2.2 + down * .02;
      pen.globalAlpha = .62 * (1 - far) ** 1.1 * (.7 + .3 * drift);
      pen.drawImage(glint(MOON), -width / 2 + drift * (2 + down * .06), down - thick / 2, width, thick);
    }
    const order = this.lights.map((light, i) => ({ light, i, ...this.spot(light, i) })).filter(p => p.x > -90 && p.x < w + 90).sort((a, b) => a.y - b.y);
    this.seen = order;
    for (const { light, i, x, y, size } of order) {
      const here = i === this.current, fade = this.dim && light.cham !== this.dim ? .16 : 1;
      const born = light.born ? Math.min(1, (time - light.born) / 1.4) : 1;
      const flicker = (.86 + .14 * Math.sin(time * (1.3 + light.shift) + light.phase * 7)) * fade * born;
      pen.setTransform(scale, 0, 0, scale, x * scale, y * scale);
      pen.globalCompositeOperation = 'lighter';
      // Vệt đèn trên mặt nước: đèn đang đọc rọi dài gần tới dòng chữ rồi tan
      const deep = here ? Math.min(210, (this.floor - y) / size - 6) : 62, step = here ? 3.4 : 3.8;
      for (let k = 0, down = 8; down < deep; k++, down += step + down * .035) {
        const far = down / deep, wave = Math.sin(time * 1.9 + k * 1.7 + light.phase), drift = Math.sin(time * .8 + k * 2.6 + light.phase * 3);
        const width = (13 + down * (here ? .5 : .42)) * size * (.66 + .34 * wave), thick = (2.6 + down * .028) * size;
        pen.globalAlpha = (here ? .74 : .5) * (1 - far) ** 1.3 * (.72 + .28 * drift) * flicker;
        pen.drawImage(glint(TINT[light.cham]), -width / 2 + drift * size * (1.5 + down * .03), down * size - thick / 2, width, thick);
      }
      const reach = (here ? 150 : 74) * size;
      pen.globalAlpha = (here ? 1 : .82) * flicker;
      pen.drawImage(glow(TINT[light.cham]), -reach / 2, -13 * size - reach / 2, reach, reach);
      pen.globalCompositeOperation = 'source-over';
      pen.globalAlpha = Math.min(1, .55 + fade) * born;
      pen.fillStyle = '#04123f';
      pen.scale(size, size);
      pen.fill(BOAT);
      pen.fillStyle = '#fff';
      pen.globalAlpha = flicker;
      pen.fillRect(-15.3, -14.5, 2, 2);
      pen.fillRect(9.7, -20, 2.2, 2.2);
      pen.fillRect(-5, -8, 7, 2.6);
    }
    pen.globalCompositeOperation = 'lighter';
    this.rings = this.rings.filter(ring => time - ring.at < 1.6);
    for (const ring of this.rings) {
      const spot = order.find(p => p.light.key === ring.key), age = (time - ring.at) / 1.6;
      if (!spot || age < 0) continue;
      pen.setTransform(scale, 0, 0, scale, spot.x * scale, (spot.y + 6 * spot.size) * scale);
      pen.globalAlpha = (1 - age) ** 1.5 * .8;
      pen.strokeStyle = TINT[spot.light.cham];
      pen.lineWidth = 1.5;
      pen.beginPath();
      pen.ellipse(0, 0, 14 + 150 * age ** .7 * spot.size, 3 + 24 * age ** .7 * spot.size, 0, 0, Math.PI * 2);
      pen.stroke();
    }
    pen.globalAlpha = 1;
  }
}

/* ---------- Dải đèn trên trang chủ ---------- */
export function band(section) {
  const layout = section.querySelector('.community-layout');
  if (!layout || !feed || section.querySelector('.bien-den-dai')) return;
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'bien-den-dai';
  button.dataset.mo = 'bien-den';
  button.hidden = true;
  button.innerHTML = '<canvas aria-hidden="true"></canvas><span class="bien-den-chu"><b>Biển đèn ký ức</b> <span></span></span>';
  layout.before(button);
  const sea = new Sea(button.firstElementChild, { horizon: .27, spread: true });
  let visible = false, timer = 0;
  const paint = () => sea.draw(performance.now() / 1000);
  const run = () => {
    clearInterval(timer);
    if (visible && !button.hidden && !document.hidden && !document.querySelector('dialog[open]')) {
      paint();
      if (!calm()) timer = setInterval(() => { if (!document.hidden && !document.querySelector('dialog[open]')) paint(); }, 90);
    }
  };
  const refresh = () => {
    sea.lights = readBoard();
    button.hidden = !sea.lights.length;
    button.querySelector('.bien-den-chu > span').textContent = `${sea.lights.length} ký ức đang sáng. Mở toàn màn hình để đọc.`;
    run();
  };
  new MutationObserver(refresh).observe(feed, { childList: true });
  new IntersectionObserver(entries => { visible = entries.at(-1).isIntersecting; run(); }).observe(button);
  new ResizeObserver(() => { if (visible) paint(); }).observe(button);
  document.addEventListener('visibilitychange', run);
  refresh();
}

/* ---------- Toàn màn hình ---------- */
export async function open({ opener, cham } = {}) {
  const lesson = Number(cham) || 0;
  const qr = lesson ? (await import('./trinh-chieu.js?v=6')).qrMarkup(lesson, 'bd-ma') : '';
  let all = readBoard(), lights = [], filter = 0, index = 0, playing = false, turn = 0, frameId = 0, last = 0, asked = 0;
  const stage = openStage({ className: 'bien-den', label: 'Biển đèn ký ức', opener, onKey, onClose });
  const { frame } = stage;
  frame.classList.add('bd-khung');
  frame.innerHTML = `<canvas aria-hidden="true"></canvas>
    <header class="bd-dau"><h2>Biển đèn ký ức</h2>
      <div class="bd-loc" role="group" aria-label="Lọc theo Chạm">${[0, 1, 2, 3, 4, 5].map(id => `<button type="button" data-loc="${id}" style="--den:${TINT[id]}">${id ? `Chạm ${id}` : 'Tất cả'}</button>`).join('')}</div>
      <div class="bd-goc">${stage.canFull ? `<button type="button" class="man-lon-nut" data-bd="full" title="Toàn màn hình (F)" aria-label="Toàn màn hình">${icon('full')}</button>` : ''}
        <button type="button" class="man-lon-nut" data-bd="close" title="Đóng (Esc)" aria-label="Đóng biển đèn">${icon('close')}</button></div></header>
    <figure class="bd-loi" aria-live="polite"></figure>
    ${qr ? `<div class="bd-quet">${qr}<p>Quét mã, viết ở Bước 7. Ký ức của bạn sẽ sáng lên ở đây.</p></div>` : ''}
    <p class="bd-tin" role="status"></p>
    <footer class="bd-thanh">
      <button type="button" class="man-lon-nut" data-bd="prev" title="Ký ức trước (←)" aria-label="Ký ức trước">${icon('back')}</button>
      <button type="button" class="nut-phu bd-doc" data-bd="play" aria-pressed="false">${icon('play')}<span>Đọc lần lượt</span></button>
      <button type="button" class="man-lon-nut" data-bd="next" title="Ký ức sau (→)" aria-label="Ký ức sau">${icon('next')}</button>
      <p class="bd-dem"></p>
      <button type="button" class="nut-chinh" data-bd="write">Viết ký ức của bạn</button>
    </footer>`;
  const canvas = frame.firstElementChild, words = frame.querySelector('.bd-loi'), news = frame.querySelector('.bd-tin');
  const sea = new Sea(canvas, { horizon: .3, spread: false });
  const seconds = () => performance.now() / 1000;

  function loop(now) {
    frameId = requestAnimationFrame(loop);
    if (now - last < 31) return; // 30 hình mỗi giây là đủ êm và nhẹ máy
    const step = Math.min(.1, (now - last) / 1000);
    last = now;
    sea.camera += (sea.target - sea.camera) * (1 - Math.exp(-step * 4.2));
    sea.draw(now / 1000);
  }
  const still = () => { sea.camera = sea.target; sea.draw(seconds()); };
  if (calm()) new ResizeObserver(still).observe(canvas); else frameId = requestAnimationFrame(loop);

  function show(next, { ring = true } = {}) {
    clearTimeout(turn);
    const total = lights.length;
    frame.classList.toggle('bd-trong', !total);
    frame.querySelector('.bd-dem').textContent = total ? `${(next + total) % total + 1} trên ${total}` : '';
    for (const name of ['prev', 'next', 'play']) frame.querySelector(`[data-bd="${name}"]`).disabled = total < 2;
    if (!total) {
      sea.current = -1;
      const waiting = document.getElementById('community-feed-status')?.textContent.trim();
      words.innerHTML = `<p class="bd-cho">${all.length ? `Chưa có ký ức nào ở Chạm ${filter}.` : document.querySelector('#community-feed .community-empty') || !waiting ? 'Chưa có ngọn đèn nào. Ký ức đầu tiên đang chờ bạn viết.' : esc(waiting)}</p>`;
      if (calm()) still();
      return;
    }
    index = (next + total) % total;
    const light = lights[index];
    sea.current = index;
    sea.target = index + light.shift * .5;
    if (ring && !calm()) sea.rings.push({ key: light.key, at: seconds() + .35 });
    words.classList.remove('bd-hien');
    words.innerHTML = `<blockquote translate="no"><p>${esc(light.text)}</p></blockquote>
      <figcaption style="--den:${TINT[light.cham]}"><strong${light.author === 'Người tham gia ẩn danh' ? '' : ' translate="no"'}>${esc(light.author)}</strong>${light.cham ? ` <span>Chạm ${light.cham}</span>` : ''} <time>${esc(light.when)}</time></figcaption>`;
    fit();
    void words.offsetWidth;
    words.classList.add('bd-hien');
    if (calm()) still();
    if (index >= total - 3) older();
    if (playing) {
      const time = 4200 + light.text.length * 58;
      frame.style.setProperty('--giay', `${time}ms`);
      turn = setTimeout(() => show(index + 1), time);
      const button = frame.querySelector('.bd-doc');
      button.classList.remove('bd-chay');
      void button.offsetWidth;
      button.classList.add('bd-chay');
    }
  }
  // Lời ngắn thì chữ thật lớn, lời dài thì nhỏ dần cho vừa một màn hình
  function fit() {
    const quote = words.querySelector('blockquote');
    if (!quote) return;
    const length = quote.textContent.trim().length;
    words.classList.toggle('bd-dai', length > 230);
    let size = length < 70 ? 2.5 : length < 140 ? 2.05 : length < 230 ? 1.7 : length < 400 ? 1.4 : 1.2;
    do quote.style.fontSize = `${size}em`; while (words.scrollHeight > words.clientHeight + 1 && (size *= .94) > .88);
    sea.floor = words.offsetTop + quote.offsetTop - 12;
  }
  const resized = new ResizeObserver(fit);
  resized.observe(frame);

  function older() {
    const more = document.getElementById('community-more');
    if (!more || more.hidden || more.disabled || asked === all.length) return;
    asked = all.length;
    more.click();
  }
  function choose(id) {
    filter = id;
    lights = sea.lights = all.filter(light => !id || light.cham === id);
    sea.camera = sea.target = 0;
    for (const button of frame.querySelectorAll('[data-loc]')) {
      const own = Number(button.dataset.loc);
      button.setAttribute('aria-pressed', String(own === id));
      button.disabled = own !== id && own !== 0 && !all.some(light => light.cham === own);
    }
    show(0);
  }
  function play(on) {
    playing = on;
    const button = frame.querySelector('.bd-doc');
    button.setAttribute('aria-pressed', String(on));
    button.innerHTML = `${icon(on ? 'pause' : 'play')}<span>${on ? 'Dừng đọc' : 'Đọc lần lượt'}</span>`;
    button.classList.remove('bd-chay');
    words.setAttribute('aria-live', on ? 'off' : 'polite');
    clearTimeout(turn);
    if (on) show(index);
  }
  // Bảng có bài mới (hoặc vừa tải thêm bài cũ): giữ nguyên bài đang đọc, đèn mới sáng dần lên
  const board = new MutationObserver(() => {
    const known = new Set(all.map(light => light.key)), first = !all.length, reading = lights[index]?.key, top = all[0]?.key;
    all = readBoard();
    const cut = first ? 0 : all.findIndex(light => light.key === top);
    const arrived = all.filter((light, i) => !known.has(light.key) && (first || i < cut));
    for (const light of arrived) light.born = seconds() + (first ? Math.random() * 1.6 : 0);
    if (first) { choose(filter); return; }
    lights = sea.lights = all.filter(light => !filter || light.cham === filter);
    for (const button of frame.querySelectorAll('[data-loc]')) button.disabled = Number(button.dataset.loc) !== 0 && !all.some(light => light.cham === Number(button.dataset.loc));
    const seenNew = arrived.filter(light => lights.includes(light));
    const kept = lights.findIndex(light => light.key === reading);
    if (seenNew.length) {
      news.textContent = seenNew.length === 1 ? 'Một ký ức mới vừa sáng lên.' : `${seenNew.length} ký ức mới vừa sáng lên.`;
      setTimeout(() => { news.textContent = ''; }, 6000);
      sea.camera += lights.indexOf(seenNew[0]) + 1;
      show(lights.indexOf(seenNew[0])); // đang ở lớp thì ai cũng muốn thấy bài vừa gửi
    } else if (kept >= 0) {
      sea.camera += kept - index;
      index = sea.current = kept;
      sea.target = kept + lights[kept].shift * .5;
      frame.querySelector('.bd-dem').textContent = `${kept + 1} trên ${lights.length}`;
      if (calm()) still();
    } else show(Math.min(index, Math.max(0, lights.length - 1)));
  });
  if (feed) board.observe(feed, { childList: true });

  frame.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (button?.dataset.loc) choose(Number(button.dataset.loc));
    else if (button) act(button.dataset.bd);
  });
  canvas.addEventListener('click', event => {
    const near = (sea.seen || []).map(p => ({ i: p.i, d: Math.hypot(p.x - event.offsetX, (p.y - 8 - event.offsetY) * .8) })).sort((a, b) => a.d - b.d)[0];
    if (near && near.d < 46) show(near.i);
  });
  let from = null;
  frame.addEventListener('pointerdown', event => { from = event.pointerType === 'touch' ? [event.clientX, event.clientY] : null; });
  frame.addEventListener('pointerup', event => {
    if (!from) return;
    const dx = event.clientX - from[0], dy = event.clientY - from[1];
    from = null;
    if (Math.abs(dx) > 56 && Math.abs(dx) > Math.abs(dy) * 1.6 && lights.length > 1) show(index + (dx < 0 ? 1 : -1));
  });
  function act(name) {
    if (name === 'prev') show(index - 1);
    else if (name === 'next') show(index + 1);
    else if (name === 'play') play(!playing);
    else if (name === 'full') stage.toggleFull();
    else if (name === 'close') stage.close();
    else if (name === 'write') {
      stage.dialog.addEventListener('close', () => {
        const field = document.getElementById('community-message');
        field?.scrollIntoView({ block: 'center' });
        field?.focus({ preventScroll: true });
      }, { once: true });
      document.querySelectorAll('dialog[open]').forEach(dialog => dialog.close()); // kể cả bài chiếu đang mở phía dưới
    }
  }
  function onKey(event) {
    const name = { ArrowRight: 'next', ArrowDown: 'next', PageDown: 'next', ArrowLeft: 'prev', ArrowUp: 'prev', PageUp: 'prev' }[event.key];
    if (name && lights.length > 1) { event.preventDefault(); act(name); }
    else if (event.key === 'Home' && lights.length) { event.preventDefault(); show(0); }
    else if (event.key === 'End' && lights.length) { event.preventDefault(); show(lights.length - 1); }
    else if (event.key === ' ' && !event.target.closest?.('button') && lights.length > 1) { event.preventDefault(); play(!playing); }
    else if (/^f$/i.test(event.key)) stage.toggleFull();
  }
  function onClose() {
    cancelAnimationFrame(frameId);
    clearTimeout(turn);
    board.disconnect();
    resized.disconnect();
  }
  choose(all.some(light => light.cham === lesson) ? lesson : 0);
}
