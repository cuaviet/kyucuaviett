/* CHẠM CỬA VIỆT · Giấy ghi nhận
 * Một tấm ảnh 1700 × 2400 (đúng tỉ lệ khổ A4 dọc): đêm hoa đăng quanh sa bàn, tấm kính ghi tên, dải giấy đóng năm con dấu
 * và con dấu "Người am hiểu Cửa Việt" chạm xuống mặt kính làm lan ra vòng nước vẽ từ tên người đi.
 * Ảnh dựng bằng canvas ngay trên máy người xem. Phần nặng (nền, kính, dấu) vẽ một lần cho mỗi cỡ rồi giữ lại;
 * đổi tên chỉ vẽ lại chữ và vòng nước. Mọi kích thước bên dưới tính theo tấm 1700 × 2400.
 */
export const WIDTH = 1700, HEIGHT = 2400;
const PANE = { x: 90, y: 1232, w: 1520, h: 1058, r: 88 };
const PAPER = { x: 156, y: 1844, w: 1388, h: 292, r: 54 };
const SEAL = { x: 1374, y: 1306, r: 208 };
const LEFT = 186, ROOM = 1328;
const TURNS = [-6, 3, -3, 5, -4], DROPS = [-4, 5, 2, -5, 4];
const SERIF = "'Playfair Display', Georgia, serif", SANS = "'Be Vietnam Pro', Arial, sans-serif";

const here = path => new URL(path, import.meta.url).href;
async function picture(src) {
  const image = new Image();
  image.src = src;
  await image.decode();
  return image;
}
async function dataURL(src) {
  const response = await fetch(src);
  if (!response.ok) throw new Error(src);
  const blob = await response.blob();
  return new Promise((done, fail) => {
    const reader = new FileReader();
    reader.onload = () => done(reader.result);
    reader.onerror = () => fail(reader.error);
    reader.readAsDataURL(blob);
  });
}
/* Sáu con dấu nằm trên một dải SVG. Ảnh SVG không đọc được phông của trang nên phông chữ phải gói kèm bên trong. */
async function stampSheet(seals, ink) {
  const font = await dataURL(here('assets/be-vietnam-700.woff2'));
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${seals.length * 440}" height="440" viewBox="0 0 ${seals.length * 200} 200"><style>@font-face{font-family:'Be Vietnam Pro';font-weight:700;src:url(${font})}</style>${ink}${seals
    .map(({ color, art }, i) => `<g transform="translate(${i * 200})" color="${color}" filter="url(#hc-muc)">${art}</g>`).join('')}</svg>`;
  const sheet = await picture(`data:image/svg+xml,${encodeURIComponent(svg)}`);
  // Safari nạp phông bên trong SVG chậm hơn ảnh một nhịp: vẽ nháp một lần rồi chờ
  const draft = document.createElement('canvas');
  draft.width = draft.height = 8;
  draft.getContext('2d').drawImage(sheet, 0, 0, 8, 8);
  await new Promise(done => setTimeout(done, 90));
  return sheet;
}

function rounded(pen, { x, y, w, h, r }, inset = 0) {
  const left = x + inset, top = y + inset, right = x + w - inset, bottom = y + h - inset, bend = Math.max(0, r - inset);
  pen.moveTo(left + bend, top);
  pen.arcTo(right, top, right, bottom, bend);
  pen.arcTo(right, bottom, left, bottom, bend);
  pen.arcTo(left, bottom, left, top, bend);
  pen.arcTo(left, top, right, top, bend);
  pen.closePath();
}
function ramp(pen, [x0, y0, x1, y1], ...stops) {
  const paint = pen.createLinearGradient(x0, y0, x1, y1);
  for (const [at, color] of stops) paint.addColorStop(at, color);
  return paint;
}
// Nền nhòe: thu nhỏ từng nấc rồi phóng lại, chạy được cả trên trình duyệt không có bộ lọc blur cho canvas
function blurred(scene) {
  let from = scene, width = WIDTH, height = HEIGHT;
  for (const step of [4, 3, 2.4]) {
    width = Math.round(width / step); height = Math.round(height / step);
    const small = document.createElement('canvas');
    small.width = width; small.height = height;
    const pen = small.getContext('2d');
    pen.imageSmoothingQuality = 'high';
    pen.drawImage(from, 0, 0, width, height);
    from = small;
  }
  return from;
}

/* ---------- Nền, tấm kính, dải giấy, con dấu: không đổi theo tên ---------- */
function paintBase(pen, scene, sheet) {
  pen.imageSmoothingQuality = 'high';
  pen.drawImage(scene, 0, 0, WIDTH, HEIGHT);
  pen.fillStyle = ramp(pen, [0, 1180, 0, HEIGHT], [0, 'rgb(3 18 66 / 0)'], [1, 'rgb(3 18 66 / .5)']);
  pen.fillRect(0, 1180, WIDTH, HEIGHT - 1180);

  // Tên trang, góc trời bên trái
  pen.save();
  pen.translate(104, 62);
  pen.beginPath(); pen.arc(38, 38, 38, 0, Math.PI * 2);
  pen.fillStyle = ramp(pen, [0, 0, 76, 76], [0, 'rgb(236 252 255 / .5)'], [.5, 'rgb(150 214 255 / .2)'], [1, 'rgb(190 240 255 / .42)']);
  pen.fill();
  pen.lineWidth = 2; pen.strokeStyle = 'rgb(255 255 255 / .8)'; pen.stroke();
  pen.translate(15, 15); pen.scale(1.44, 1.44);
  pen.lineWidth = 2.4; pen.lineCap = pen.lineJoin = 'round'; pen.strokeStyle = '#ffffff';
  pen.stroke(new Path2D('M3 13c5-8 10 8 15 0s8-2 11 0M3 22c5-8 10 8 15 0s8-2 11 0'));
  pen.restore();
  pen.fillStyle = '#ffffff';
  pen.font = `600 52px ${SERIF}`;
  pen.textBaseline = 'alphabetic';
  pen.fillText('Chạm Cửa Việt', 204, 117);

  // Bóng tấm kính đổ xuống mặt nước
  const pane = new Path2D(), middle = { x: PANE.x + PANE.w / 2, y: PANE.y + PANE.h / 2 };
  rounded(pane, PANE);
  const outside = new Path2D();
  outside.rect(0, 0, WIDTH, HEIGHT);
  rounded(outside, PANE);
  const scale = pen.getTransform().a;   // bóng của canvas không co giãn theo cỡ vẽ, phải tự nhân
  const shadow = (color, blur, drop) => { pen.shadowColor = color; pen.shadowBlur = blur * scale; pen.shadowOffsetY = drop * scale; };
  pen.save();
  pen.clip(outside, 'evenodd');
  shadow('rgb(1 8 44 / .78)', 90, 46);
  pen.fillStyle = '#04153f';
  pen.fill(pane);
  pen.restore();

  // Mặt kính: nền nhòe phóng nhẹ, phủ xanh, mép soi ngược cảnh bên ngoài
  pen.save();
  pen.clip(pane);
  const about = (sx, sy, draw) => { pen.save(); pen.translate(middle.x, middle.y); pen.scale(sx, sy); pen.translate(-middle.x, -middle.y); draw(); pen.restore(); };
  const soft = blurred(scene);
  pen.fillStyle = ramp(pen, [PANE.x, PANE.y, PANE.x + PANE.w * .7, PANE.y + PANE.h], [0, '#1a66d6'], [.42, '#0b40a8'], [1, '#062a80']);
  pen.fill(pane);
  pen.globalCompositeOperation = 'screen';   // đèn hoa đăng sáng xuyên qua kính, không bị xỉn khi phủ xanh
  pen.globalAlpha = .56;
  about(1.05, 1.05, () => pen.drawImage(soft, 0, 0, WIDTH, HEIGHT));
  pen.globalCompositeOperation = 'source-over';
  pen.globalAlpha = 1;
  const edge = new Path2D();
  rounded(edge, PANE);
  rounded(edge, PANE, 30);
  pen.save();
  pen.clip(edge, 'evenodd');
  pen.globalAlpha = .8;
  about(.93, .89, () => pen.drawImage(scene, 0, 0, WIDTH, HEIGHT));
  pen.globalAlpha = 1;
  pen.fillStyle = 'rgb(20 110 226 / .26)';
  pen.fill(edge, 'evenodd');
  pen.restore();
  const inner = new Path2D();
  rounded(inner, PANE, 30);
  pen.lineWidth = 3;
  pen.strokeStyle = ramp(pen, [PANE.x, PANE.y, PANE.x + PANE.w, PANE.y + PANE.h], [0, 'rgb(255 255 255 / .1)'], [.5, 'rgb(190 236 255 / .34)'], [1, 'rgb(255 255 255 / .14)']);
  pen.stroke(inner);
  // Vệt sáng xiên của mặt kính
  pen.fillStyle = ramp(pen, [PANE.x, PANE.y, PANE.x + 620, PANE.y + 560], [0, 'rgb(255 255 255 / .34)'], [.42, 'rgb(220 246 255 / .1)'], [.43, 'rgb(220 246 255 / .035)'], [1, 'rgb(255 255 255 / 0)']);
  pen.fill(pane);
  pen.restore();
  const rim = new Path2D();
  rounded(rim, PANE, 2);
  pen.lineWidth = 4;
  pen.strokeStyle = ramp(pen, [PANE.x, PANE.y, PANE.x + PANE.w, PANE.y + PANE.h], [0, 'rgb(255 255 255 / .98)'], [.3, 'rgb(210 244 255 / .42)'], [.68, 'rgb(190 236 255 / .34)'], [1, 'rgb(236 252 255 / .92)']);
  pen.stroke(rim);

  // Dải giấy hộ chiếu in chìm đường sóng
  const paper = new Path2D();
  rounded(paper, PAPER);
  pen.save();
  shadow('rgb(2 14 60 / .6)', 46, 24);
  pen.fillStyle = ramp(pen, [PAPER.x, PAPER.y, PAPER.x + PAPER.w, PAPER.y + PAPER.h], [0, '#e9f6ff'], [.55, '#f4fcff'], [1, '#e2f8f4']);
  pen.fill(paper);
  pen.restore();
  pen.save();
  pen.clip(paper);
  pen.lineWidth = 1.5;
  pen.strokeStyle = ramp(pen, [PAPER.x, 0, PAPER.x + PAPER.w, 0], [0, 'rgb(10 127 196 / .3)'], [.55, 'rgb(40 190 226 / .36)'], [1, 'rgb(10 127 196 / .3)']);
  pen.beginPath();
  for (let row = -2; row < 24; row++) {
    for (let x = 0; x <= PAPER.w; x += 12) {
      const y = PAPER.y + row * 14 + (9 + 7 * Math.sin(row * .31)) * Math.sin(x * .0085 + row * .37) + 6 * Math.sin(x * .0038 - row * .22);
      pen[x ? 'lineTo' : 'moveTo'](PAPER.x + x, y);
    }
  }
  pen.stroke();
  pen.restore();
  const lip = new Path2D();
  rounded(lip, PAPER, 1.5);
  pen.lineWidth = 3; pen.strokeStyle = '#ffffff'; pen.stroke(lip);

  const stamp = (i, x, y, size, turn) => {
    const cell = sheet.naturalHeight;
    pen.save();
    pen.translate(x, y);
    pen.rotate(turn * Math.PI / 180);
    pen.drawImage(sheet, i * cell, 0, cell, cell, -size / 2, -size / 2, size, size);
    pen.restore();
  };
  TURNS.forEach((turn, i) => stamp(i, PAPER.x + 148 + i * 273, PAPER.y + PAPER.h / 2 + DROPS[i], 262, turn));

  // Đồng kính lớn mang con dấu "Người am hiểu Cửa Việt"
  const { x, y, r } = SEAL;
  pen.save();
  shadow('rgb(1 8 44 / .72)', 64, 30);
  pen.beginPath(); pen.arc(x, y, r, 0, Math.PI * 2);
  pen.fillStyle = ramp(pen, [x - r, y - r, x + r, y + r], [0, '#ffffff'], [.5, '#e6f6ff'], [1, '#bfe6fb']);
  pen.fill();
  pen.restore();
  pen.save();
  pen.beginPath(); pen.arc(x, y, r, 0, Math.PI * 2); pen.clip();
  const lift = pen.createRadialGradient(x - r * .1, y + r * .25, r * .5, x, y, r);
  lift.addColorStop(0, 'rgb(64 170 240 / 0)'); lift.addColorStop(.82, 'rgb(64 170 240 / .1)'); lift.addColorStop(1, 'rgb(22 112 214 / .42)');
  pen.fillStyle = lift;
  pen.fillRect(x - r, y - r, r * 2, r * 2);
  pen.restore();
  stamp(5, x, y, r * 1.86, 10);
  pen.beginPath(); pen.ellipse(x - r * .12, y - r * .62, r * .62, r * .26, -.16, 0, Math.PI * 2);
  pen.fillStyle = ramp(pen, [x, y - r * .9, x, y - r * .36], [0, 'rgb(255 255 255 / .55)'], [1, 'rgb(255 255 255 / 0)']);
  pen.fill();
  pen.lineWidth = 5;
  pen.strokeStyle = ramp(pen, [x - r, y - r, x + r, y + r], [0, '#ffffff'], [.5, 'rgb(255 255 255 / .6)'], [1, '#ffffff']);
  pen.beginPath(); pen.arc(x, y, r - 2.5, 0, Math.PI * 2); pen.stroke();
}

/* ---------- Chữ và vòng nước: vẽ lại mỗi khi đổi tên ---------- */
function paintName(pen, { title, lead, name, date, note, rings }) {
  // Con dấu chạm xuống mặt kính, vòng nước lan ra và tắt dần
  const pane = new Path2D(), around = new Path2D();
  rounded(pane, PANE, 6);
  around.rect(0, 0, WIDTH, HEIGHT);
  around.moveTo(SEAL.x + SEAL.r, SEAL.y);
  around.arc(SEAL.x, SEAL.y, SEAL.r, 0, Math.PI * 2);
  rounded(around, PAPER);
  pen.save();
  pen.clip(pane);
  pen.clip(around, 'evenodd');
  pen.translate(SEAL.x, SEAL.y);
  pen.scale(10.4, 10.4);
  const fade = pen.createRadialGradient(0, 0, 18, 0, 0, 104);
  fade.addColorStop(0, 'rgb(214 246 255 / .62)'); fade.addColorStop(.35, 'rgb(190 238 255 / .36)'); fade.addColorStop(1, 'rgb(170 230 255 / .05)');
  pen.strokeStyle = fade;
  pen.lineWidth = .15;
  for (const ring of rings) pen.stroke(new Path2D(ring));
  pen.restore();

  const scale = pen.getTransform().a;
  pen.textBaseline = 'alphabetic';
  pen.shadowColor = 'rgb(2 18 78 / .55)'; pen.shadowBlur = 16 * scale; pen.shadowOffsetY = 4 * scale;
  pen.fillStyle = '#ffffff';
  pen.font = `600 128px ${SERIF}`;
  pen.fillText(title, LEFT - 4, 1412);
  pen.font = `500 41px ${SANS}`;
  pen.fillStyle = '#dcf2ff';
  pen.fillText(lead, LEFT, 1491);

  // Tên: một dòng khi vừa, tên dài thì chia hai dòng ở khoảng trắng cân nhất
  const face = size => `italic 600 ${size}px ${SERIF}`, wide = (text, size) => { pen.font = face(size); return pen.measureText(text).width; };
  const person = name.trim().replace(/\s+/g, ' ');
  pen.fillStyle = '#ffffff';
  if (!person) {
    pen.fillStyle = 'rgb(232 249 255 / .8)';
    pen.fillRect(LEFT, 1694, ROOM, 3);
  } else {
    let size = Math.min(140, 140 * ROOM / wide(person, 140)), rows = [person];
    if (size < 96 && person.includes(' ')) {
      const gaps = [...person.matchAll(/ /g)].map(({ index }) => [person.slice(0, index), person.slice(index + 1)]);
      const longest = pair => Math.max(...pair.map(row => wide(row, 100)));
      rows = gaps.reduce((best, pair) => longest(pair) < longest(best) ? pair : best);
      size = Math.min(88, 100 * ROOM / longest(rows));
    }
    pen.font = face(size);
    if (rows.length === 1) pen.fillText(person, LEFT - size * .02, 1674);
    else rows.forEach((row, i) => pen.fillText(row, LEFT - size * .02, 1690 + (i - 1) * size * 1.14));
  }
  pen.font = `500 38px ${SANS}`;
  pen.fillStyle = '#dcf2ff';
  pen.fillText(date, LEFT, 1786);
  pen.shadowColor = 'transparent';

  // Dòng lưu ý nhỏ ở chân tấm kính, co lại cho vừa một dòng
  pen.font = `500 27px ${SANS}`;
  const long = pen.measureText(note).width;
  if (long > ROOM) pen.font = `500 ${27 * ROOM / long}px ${SANS}`;
  pen.fillStyle = '#cbe9ff';
  pen.fillText(note, LEFT, 2214);
}

/* seals: sáu con dấu { color, art }; ink: bộ lọc mực. Trả về hàm vẽ vào một canvas theo cỡ tùy chọn. */
export async function prepare({ seals, ink }) {
  const sample = 'Giấy ghi nhận ớ';
  const [scene, sheet] = await Promise.all([
    picture(here('assets/giay-ghi-nhan-nen.webp?v=1')),
    stampSheet(seals, ink),
    ...[`600 52px ${SERIF}`, `italic 600 52px ${SERIF}`, `500 27px ${SANS}`].map(font => document.fonts.load(font, sample)),
  ]);
  const ready = new Map();
  return function draw(canvas, scale, words, keep = true) {
    let base = ready.get(scale);
    if (!base) {
      base = document.createElement('canvas');
      base.width = Math.round(WIDTH * scale); base.height = Math.round(HEIGHT * scale);
      const pen = base.getContext('2d');
      pen.scale(base.width / WIDTH, base.height / HEIGHT);
      paintBase(pen, scene, sheet);
      if (keep) { ready.clear(); ready.set(scale, base); }
    }
    canvas.width = base.width; canvas.height = base.height;
    const pen = canvas.getContext('2d');
    pen.drawImage(base, 0, 0);
    pen.scale(base.width / WIDTH, base.height / HEIGHT);
    paintName(pen, words);
  };
}
