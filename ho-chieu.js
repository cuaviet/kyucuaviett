/* CHẠM CỬA VIỆT · Hộ chiếu ký ức
 * Một cuốn sổ mở hai trang: trang tên với hoa văn vòng nước vẽ từ tên người đi, và trang đóng dấu của năm Chạm.
 * Tên, ngày mở sổ và ngày đóng dấu chỉ lưu trên trình duyệt này. Dấu nhận trước khi có sổ thì không ghi ngày.
 * Bản in: một tờ A4 ngang in hai mặt, gấp đôi là thành cuốn sổ nhỏ; đủ năm dấu thì kèm giấy ghi nhận.
 * Đủ năm dấu còn có một tấm giấy ghi nhận dạng ảnh (giay-ghi-nhan.js), dựng ngay trên máy và đổi theo tên đang gõ.
 */
import { escapeHTML as esc, icon, openStage, passportBook, printPage, style } from './man-lon.js?v=3';

const INK = { 1: '#1450c8', 2: '#0678b2', 3: '#5340c9', 4: '#0b8460', 5: '#0a8294', 6: '#0a2f8c' };
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const earned = () => points.filter(point => state.stamps[point.id]).map(point => point.id);
const day = (value, mark = '/') => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : [date.getDate(), date.getMonth() + 1].map(n => String(n).padStart(2, '0')).join(mark) + mark + date.getFullYear();
};

/* ---------- Con dấu ---------- */
let serial = 0;
const letters = 'font-family="\'Be Vietnam Pro\', Arial, sans-serif" font-weight="700" text-anchor="middle" fill="currentColor" stroke="none"';
const words = (x, y, size, text) => `<text x="${x}" y="${y}" font-size="${size}" letter-spacing=".5" ${letters}>${text}</text>`;
function curved(radius, size, text, below = false) {
  const id = `hc-cung-${++serial}`, half = below ? 1.2 : 2;
  const at = angle => `${(100 + radius * Math.sin(angle)).toFixed(1)} ${(100 - radius * Math.cos(angle)).toFixed(1)}`;
  const d = below ? `M${at(Math.PI + half)}A${radius} ${radius} 0 0 0 ${at(Math.PI - half)}` : `M${at(-half)}A${radius} ${radius} 0 1 1 ${at(half)}`;
  return `<path id="${id}" d="${d}" fill="none" stroke="none"/><text font-size="${size}" letter-spacing=".8" ${letters}><textPath href="#${id}" startOffset="50%">${text}</textPath></text>`;
}
function wavyCircle(radius, swing, count) {
  let d = '';
  for (let i = 0; i < 240; i++) {
    const angle = i / 120 * Math.PI, r = radius + swing * Math.cos(count * angle);
    d += `${i ? 'L' : 'M'}${(100 + r * Math.sin(angle)).toFixed(1)} ${(100 - r * Math.cos(angle)).toFixed(1)}`;
  }
  return d + 'z';
}
const star = (x, y, r) => 'M' + Array.from({ length: 10 }, (_, i) => {
  const angle = i / 5 * Math.PI, size = i % 2 ? r * .42 : r;
  return `${(x + size * Math.sin(angle)).toFixed(1)} ${(y - size * Math.cos(angle)).toFixed(1)}`;
}).join('L') + 'z';
const solid = 'fill="currentColor" stroke="none"', drawn = 'fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"';

// edge: đường viền ngoài, cũng là khung chờ khi chưa có dấu. art(date): phần còn lại của con dấu.
const SEALS = {
  1: { // Dấu cửa khẩu hình tròn, mỏ neo ở giữa
    edge: '<circle cx="100" cy="100" r="93"/>',
    art: date => `<g ${drawn}><circle cx="100" cy="100" r="86" stroke-width="1.5"/><circle cx="100" cy="100" r="59" stroke-width="2"/>
      <circle cx="100" cy="60" r="5.5" stroke-width="4"/><path stroke-width="5" d="M100 66v42M87 76h26M75 92c3 12 13 17 25 17s22-5 25-17M75 92l-5 8M125 92l5 8"/></g>
      ${curved(66, 15, 'CỬA VIỆT XƯA VÀ NAY')}${words(100, 134, 13.5, date || 'ĐÃ CHẠM')}${curved(79, 13, 'CHẠM 1', true)}`,
  },
  2: { // Dấu chữ nhật, Đài chiến thắng Đặc công Hải quân bên trái
    edge: '<rect x="6" y="36" width="188" height="128" rx="7"/>',
    art: date => `<g ${drawn}><rect x="13" y="43" width="174" height="114" rx="3" stroke-width="1.5"/><path stroke-width="1.5" d="M76 43v114M82 125h99"/>
      <path stroke-width="3" d="M35 139l4-59q1-10 5.5-16 4.5 6 5.5 16l4 59M29 141h31M24 149h41"/>
      <path stroke-width="2.6" d="M44.5 104v18M39.5 108.5h10M37 115.5c1 5 4 7 7.5 7s6.5-2 7.5-7"/></g>
      <path ${solid} d="${star(44.5, 88, 6.5)}"/>
      ${words(131, 72, 17.5, 'DẤU ẤN')}${words(131, 95, 17.5, 'LỊCH SỬ')}${words(131, 116, 14, 'CỬA VIỆT')}${words(131, 146, 14.5, date || 'CHẠM 2')}`,
  },
  3: { // Khung lời nói của người kể chuyện
    edge: '<path d="M42 24h116a34 34 0 0 1 34 34v54a34 34 0 0 1-34 34H88l-33 31 5-31H42a34 34 0 0 1-34-34V58a34 34 0 0 1 34-34z"/>',
    art: date => `<path ${drawn} stroke-width="1.5" d="M43 32h114a27 27 0 0 1 27 27v52a27 27 0 0 1-27 27H43a27 27 0 0 1-27-27V59a27 27 0 0 1 27-27z"/>
      <path ${solid} d="M45 56c-11 6-17 15-17 26 0 8 5 13 11 13s11-4 11-10-4-10-10-10l-2 .3c1-5 5-10 11-13zM72 56c-11 6-17 15-17 26 0 8 5 13 11 13s11-4 11-10-4-10-10-10l-2 .3c1-5 5-10 11-13z"/>
      <path ${drawn} stroke-width="1.5" d="M26 108h148"/>
      ${words(134, 70, 16.5, 'NGƯỜI KỂ')}${words(134, 94, 16.5, 'CHUYỆN')}${words(100, 128, 14.5, date || 'CHẠM 3')}`,
  },
  4: { // Viền sóng, thuyền cá
    edge: `<path d="${wavyCircle(91, 3.4, 26)}"/>`,
    art: date => `<circle cx="100" cy="100" r="83" ${drawn} stroke-width="1.5"/>
      <g ${solid}><path d="M51 103l98-10q-4 27-23 31H75q-17-3-24-21z"/><path fill-rule="evenodd" d="M86 74h27v18l-27 3zM91 79v7h6v-7zM102 79v7h6v-7z"/><path d="M123 53h16l-4 5.5 4 5.5h-16z"/></g>
      <g ${drawn} stroke-width="2.6"><path d="M123 92V53M123 66l23 26M123 66 92 74M73 99V83"/><path d="M48 134q8.7-7 17.4 0t17.4 0 17.4 0 17.4 0 17.4 0 17.4 0M62 144q8.7-7 17.4 0t17.4 0 17.4 0 17.4 0"/></g>
      ${curved(66, 14.5, 'NHỊP SỐNG LÀNG BIỂN')}${curved(78, 13, date || 'CHẠM 4', true)}`,
  },
  5: { // Khung ngắm máy ảnh, con mắt nhìn ra chân trời
    edge: '<path d="M10 58V30q0-8 8-8h28M154 22h28q8 0 8 8v28M190 142v28q0 8-8 8h-28M46 178H18q-8 0-8-8v-28"/>',
    art: date => `<g ${drawn}><path stroke-width="4" d="M42 74q58-54 116 0-58 54-116 0z"/><circle cx="100" cy="74" r="22" stroke-width="3.5"/>
      <path stroke-width="2.6" d="M80 80h40M86 87h28M100 42V30M66 50l-6-10M134 50l6-10"/></g><path ${solid} d="M88 77a12 12 0 0 1 24 0z"/>
      ${words(100, 128, 15.5, 'CỬA VIỆT TRONG')}${words(100, 149, 15.5, 'MẮT NGƯỜI TRẺ')}${words(100, 169, 12.5, date || 'CHẠM 5')}`,
  },
  6: { // Dấu giáp lai, đóng đè lên gáy sổ khi đủ năm Chạm
    edge: `<path d="${wavyCircle(92, 2.6, 44)}"/>`,
    art: () => `<g ${drawn}><circle cx="100" cy="100" r="84" stroke-width="1.5"/><circle cx="100" cy="100" r="57" stroke-width="2"/></g>
      <path ${solid} d="${star(100, 101, 40)}"/>${curved(63.5, 13.6, 'NGƯỜI AM HIỂU CỬA VIỆT')}${curved(77.5, 13, 'ĐỦ 5 CHẠM', true)}`,
  },
};
const seal = (id, date = '') => `<svg class="hc-con-dau" viewBox="0 0 200 200" aria-hidden="true" style="--muc-dau:${INK[id]}"><g ${drawn} stroke-width="4.5">${SEALS[id].edge}</g>${SEALS[id].art(day(date, '.'))}</svg>`;
const slot = id => `<svg viewBox="0 0 200 200" aria-hidden="true"><g ${drawn} stroke-width="2" stroke-dasharray="5 7">${SEALS[id].edge}</g></svg>`;

// Mực đóng dấu: lỗ chỗ vài hạt chưa ăn mực, mép hơi lem
document.body.insertAdjacentHTML('beforeend', `<svg width="0" height="0" aria-hidden="true" style="position:absolute"><filter id="hc-muc" x="-4%" y="-4%" width="108%" height="108%">
  <feTurbulence type="fractalNoise" baseFrequency=".62" numOctaves="3" seed="4" result="hat"/>
  <feColorMatrix in="hat" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -4.5 3.72" result="lo"/>
  <feComposite in="SourceGraphic" in2="lo" operator="in" result="muc"/>
  <feTurbulence type="fractalNoise" baseFrequency=".05" numOctaves="2" seed="9" result="lem"/>
  <feDisplacementMap in="muc" in2="lem" scale="1.8"/></filter></svg>`);

/* ---------- Hoa văn vòng nước: mỗi Chạm một vòng, số cánh và độ xoắn tính từ tên ---------- */
function waterRings(name, fine = 1) { // fine: số điểm vẽ nhiều gấp mấy lần, dùng khi phóng to
  let seed = 2166136261;
  for (const letter of name.trim().toLowerCase() || 'cửa việt') seed = Math.imul(seed ^ letter.codePointAt(0), 16777619);
  const random = () => {
    seed = seed + 0x6d2b79f5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
  const rings = points.map((point, i) => {
    const middle = 27 + i * 16, lobes = 6 + i * 4 + Math.floor(random() * 5);
    const swing = 5.6 + random() * 2, twist = .12 + random() * .4, turn = random() * Math.PI * 2;
    if (!state.stamps[point.id]) return `<circle r="${middle}" fill="none" stroke="#4a6d9c" stroke-width=".7" stroke-dasharray="2.5 3.5"/>`;
    let d = '';
    for (let strand = 0; strand < 6; strand++) {
      for (let k = 0, count = lobes * 12 * fine; k < count; k++) {
        const angle = k / count * Math.PI * 2, w = lobes * angle + strand / 3 * Math.PI;
        const r = middle + swing * (Math.sin(w) + twist * Math.sin(2 * w + turn));
        d += `${k ? 'L' : 'M'}${(r * Math.cos(angle)).toFixed(fine)} ${(r * Math.sin(angle)).toFixed(fine)}`;
      }
      d += 'z';
    }
    return `<path data-vong="${point.id}" d="${d}" fill="none" stroke="${INK[point.id]}" stroke-width=".62"/>`;
  });
  return `<svg viewBox="-104 -104 208 208" aria-hidden="true">${rings.reverse().join('')}<path fill="#35b4f6" stroke="none" d="M0-14C5-7 9.5-2.5 9.5 3.5a9.5 9.5 0 0 1-19 0C-9.5-2.5-5-7 0-14z"/></svg>`;
}

/* ---------- Giấy in chìm và dòng mã ở chân trang ---------- */
let paperURL = '';
function paper() {
  if (paperURL) return paperURL;
  let d = '';
  for (let row = -1; row < 47; row++) {
    for (let k = 0; k <= 48; k++) {
      const x = k / 48 * 100, y = row * 3.1 + (2.2 + 1.7 * Math.sin(row * .31)) * Math.sin(x * .115 + row * .37) + 1.6 * Math.sin(x * .05 - row * .22);
      d += `${k ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`;
    }
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 142" preserveAspectRatio="none"><linearGradient id="g" x2="1" y2="1"><stop stop-color="#0a7fc4"/><stop offset=".55" stop-color="#36c9e8"/><stop offset="1" stop-color="#0a7fc4"/></linearGradient><path d="${d}" fill="none" stroke="url(#g)" stroke-width=".2" opacity=".46"/></svg>`;
  return paperURL = `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}
function machineLines(book) {
  const plain = book.name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'D').toUpperCase().replace(/[^A-Z0-9]+/g, '<').replace(/^<|<$/g, '');
  const fill = text => (text + '<'.repeat(36)).slice(0, 36);
  return [`HCKU<CUAVIET<<${plain}`, `5CHAM<<${points.map(point => state.stamps[point.id] ? point.id : '<').join('')}<<${day(book.opened, '')}`].map(line => esc(fill(line))).join('<br>');
}

/* ---------- Hai trang sổ (dùng chung cho màn hình và bản in) ---------- */
function namePage(book, forPrint) {
  return `<div class="hc-ruot">
    <div class="hc-vong">${waterRings(book.name)}</div>
    <p class="hc-chu-thich">Mỗi Chạm thêm một vòng nước. Hoa văn đổi theo tên bạn.</p>
    ${forPrint ? `<div class="hc-ten"><p>Tên hoặc biệt danh</p><p class="hc-ten-in">${esc(book.name)}</p></div>`
      : `<div class="hc-ten"><label for="hc-o-ten">Tên hoặc biệt danh</label><input id="hc-o-ten" type="text" maxlength="40" autocomplete="off" spellcheck="false" enterkeyhint="done" value="${esc(book.name)}" placeholder="Viết tên bạn"></div>`}
    <dl><div><dt>Ngày mở sổ</dt><dd>${day(book.opened)}</dd></div><div><dt>Huy hiệu</dt><dd>${earned().length} trên 5</dd></div></dl>
    <p class="hc-ma" aria-hidden="true" translate="no">${machineLines(book)}</p></div>`;
}
const SPOTS = { 1: [27, 26, -9], 2: [73, 27, 5], 3: [28, 54, 4], 4: [73, 56, -7], 5: [62, 84, 6] };
function stampPage(book, forPrint) {
  const place = id => `--x:${SPOTS[id][0]}%;--y:${SPOTS[id][1]}%;--r:${SPOTS[id][2]}deg`;
  const complete = earned().length === 5;
  return `<p class="hc-luat">Hoàn thành 8 bước của mỗi Chạm để nhận một huy hiệu, đóng thành dấu trên trang này.</p>
    <ol class="hc-dau">${points.map(({ id, title }) => {
      const has = Boolean(state.stamps[id]), seen = new Set(state.visited[id]).size;
      const inside = has ? seal(id, book.dates[id]) : `${slot(id)}<span><b>Chạm ${id}</b><small>${seen ? `Đã mở ${seen} trong 8 bước` : 'Chưa mở'}</small></span>`;
      return `<li class="${has ? 'hc-co-dau' : 'hc-cho-dau'}" data-dau="${id}" style="${place(id)}">${forPrint ? `<div>${inside}</div>`
        : `<button type="button" data-action="open-point" data-id="${id}" aria-label="${title}, ${has ? 'đã nhận huy hiệu' : 'chưa nhận huy hiệu'}">${inside}</button>`}</li>`;
    }).join('')}</ol>
    <div class="hc-giap-lai ${complete ? 'hc-co-dau' : 'hc-cho-dau'}" data-dau="6" role="img" aria-label="${complete ? 'Dấu giáp lai: Người am hiểu Cửa Việt' : 'Chỗ cho dấu giáp lai, đóng khi đủ 5 huy hiệu'}">${complete ? seal(6) : `${slot(6)}<svg class="hc-sao" viewBox="0 0 200 200" aria-hidden="true"><path d="${star(100, 101, 34)}" ${drawn} stroke-width="2"/></svg>`}</div>`;
}

/* ---------- Giấy ghi nhận dạng ảnh: chỉ dựng khi đã đủ năm dấu ---------- */
const CARD = 'Giay-ghi-nhan-Cham-Cua-Viet.jpg';
let painter;
const certificate = () => painter ??= import('./giay-ghi-nhan.js?v=1').then(({ prepare }) => prepare({
  ink: document.getElementById('hc-muc').outerHTML,
  seals: Object.keys(SEALS).map(id => ({ color: INK[id], art: `<g ${drawn} stroke-width="4.5">${SEALS[id].edge}</g>${SEALS[id].art(day(passportBook().dates[id], '.'))}` })),
})).catch(error => { painter = undefined; throw error; });
const finished = book => points.map(point => book.dates[point.id]).filter(Boolean).sort().at(-1);
function certificateWords(book) {
  const last = finished(book), rows = document.createElement('div');
  rows.innerHTML = ['Giấy ghi nhận', 'Hành trình năm Chạm Cửa Việt của', last ? `Hoàn thành ngày ${day(last)}` : 'Đã hoàn thành cả năm Chạm',
    'Ghi nhận trải nghiệm cá nhân trên chamcuaviet.site, không phải chứng chỉ học tập chính thức.'].map(text => `<p>${text}</p>`).join('');
  window.dichTrang?.(rows);
  const [title, lead, date, note] = [...rows.children].map(row => row.textContent);
  return { title, lead, date, note, name: book.name, rings: [...waterRings(book.name, 3).matchAll(/data-vong="\d" d="([^"]+)"/g)].map(([, ring]) => ring) };
}
async function certificateFile() {
  const draw = await certificate(), canvas = document.createElement('canvas');
  draw(canvas, 1, certificateWords(passportBook()), false);
  const photo = await new Promise(done => canvas.toBlob(done, 'image/jpeg', .93));
  canvas.width = canvas.height = 0; // trả bộ nhớ ngay cho điện thoại yếu
  return new File([photo], CARD, { type: 'image/jpeg' });
}
export async function saveCertificate() {
  const url = URL.createObjectURL(await certificateFile()), link = document.createElement('a');
  link.href = url;
  link.download = CARD;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
// Nút chia sẻ chỉ hiện trên máy cảm ứng có bảng chia sẻ nhận được ảnh (Zalo, Messenger…)
const canShare = () => {
  try { return matchMedia('(pointer: coarse)').matches && navigator.canShare({ files: [new File(['0'], CARD, { type: 'image/jpeg' })] }); } catch { return false; }
};
const certificateSection = book => `<section class="hc-giay" aria-labelledby="hc-giay-ten">
    <div class="hc-giay-khung"><div class="hc-giay-to"><canvas width="850" height="1200" role="img" aria-label="Giấy ghi nhận"></canvas></div></div>
    <div class="hc-giay-chu">
      <h3 id="hc-giay-ten" tabindex="-1">Giấy ghi nhận của bạn</h3>
      <p>Bạn đã đi hết năm Chạm. Tấm giấy mang đủ năm con dấu trong hộ chiếu, còn vòng nước trên mặt kính vẽ từ tên bạn.</p>
      <label for="hc-o-giay">Tên trên giấy</label>
      <input id="hc-o-giay" type="text" maxlength="40" autocomplete="off" spellcheck="false" enterkeyhint="done" value="${esc(book.name)}" placeholder="Viết tên bạn">
      <div class="hc-giay-nut">
        <button type="button" class="nut-chinh" data-hc="save-card">Tải giấy ghi nhận (.jpg)</button>
        ${canShare() ? '<button type="button" class="nut-phu" data-hc="share-card">Chia sẻ</button>' : ''}
      </div>
      <p class="hc-giay-tin" role="status"></p>
      <p class="hc-giay-rieng">Tấm giấy dựng ngay trên máy bạn, tên không gửi đi đâu.</p>
    </div>
  </section>`;
// Vẽ bản xem trước, đổi theo tên đang gõ, nghiêng nhẹ theo con trỏ. Trả về hàm gọi lại mỗi khi tên đổi.
function showCertificate(section, frame) {
  const sheet = section.querySelector('.hc-giay-to'), canvas = section.querySelector('canvas'), news = section.querySelector('.hc-giay-tin');
  let draw, waiting = 0;
  const scale = () => Math.min(1, Math.max(.45, Math.ceil(sheet.clientWidth * Math.max(1, devicePixelRatio) * 1.25 / 17) / 100));
  const paint = () => {
    cancelAnimationFrame(waiting);
    waiting = requestAnimationFrame(() => { if (draw && sheet.isConnected) draw(canvas, scale(), certificateWords(passportBook())); });
  };
  const near = new IntersectionObserver(entries => {
    if (!entries.some(entry => entry.isIntersecting)) return;
    near.disconnect();
    certificate().then(ready => {
      draw = ready;
      paint();
      const shown = new IntersectionObserver(seen => {
        if (!seen.some(entry => entry.isIntersecting)) return;
        shown.disconnect();
        sheet.classList.add('hc-giay-hien');
      }, { root: frame, threshold: .35 });
      shown.observe(sheet);
    }, () => {
      section.classList.add('hc-giay-loi');
      news.textContent = 'Chưa dựng được giấy ghi nhận. Bạn tải lại trang rồi thử lại.';
    });
  }, { root: frame, rootMargin: '500px' });
  near.observe(section);
  if (!calm() && matchMedia('(hover: hover)').matches) {
    const tilt = (x, y) => { sheet.style.setProperty('--nx', x.toFixed(3)); sheet.style.setProperty('--ny', y.toFixed(3)); };
    sheet.parentElement.addEventListener('pointermove', event => {
      const box = sheet.parentElement.getBoundingClientRect();
      tilt((event.clientX - box.left) / box.width * 2 - 1, (event.clientY - box.top) / box.height * 2 - 1);
    });
    sheet.parentElement.addEventListener('pointerleave', () => tilt(0, 0));
  }
  return paint;
}

/* ---------- Mở sổ ---------- */
let openedBefore = false;
export function open({ opener } = {}) {
  let book = passportBook(saved => { saved.opened ||= new Date().toISOString(); });
  const have = earned(), count = have.length, complete = count === 5;
  const fresh = [...have, ...(complete ? [6] : [])].filter(id => !book.seen.includes(id));
  const notes = points.filter(point => state.notes[point.id]);
  const stage = openStage({ className: 'ho-chieu', label: 'Hộ chiếu ký ức của bạn', opener, rest: false,
    onClose: () => document.removeEventListener('cv:station-open', close) });
  const { frame } = stage, close = () => stage.close();
  document.addEventListener('cv:station-open', close); // bấm vào một dấu hoặc "Tiếp tục hành trình"
  frame.classList.add('hc-ban');
  frame.style.setProperty('--giay-chim', paper());
  frame.innerHTML = `
    <header class="hc-dau-trang"><h2>Hộ chiếu ký ức</h2><button type="button" class="man-lon-nut" data-hc="close" aria-label="Đóng hộ chiếu">${icon('close')}</button></header>
    <div class="hc-so">
      <section class="hc-trang hc-trai" aria-label="Trang tên">${namePage(book)}</section>
      <section class="hc-trang hc-phai" aria-label="Trang đóng dấu">${stampPage(book)}</section>
    </div>
    <div class="hc-viec">
      ${complete ? '<button type="button" class="nut-chinh" data-hc="see-card">Xem giấy ghi nhận</button>' : '<button type="button" class="nut-chinh" data-action="continue">Tiếp tục hành trình</button>'}
      <button type="button" class="nut-phu" data-hc="print">${icon('print')}<span>${complete ? 'In hộ chiếu và giấy ghi nhận' : 'In hộ chiếu'}</span></button>
      <button type="button" class="nut-phu" data-action="download">Tải nhật ký (.txt)</button>
      ${complete ? '<button type="button" class="nut-phu" data-action="continue">Khám phá lại</button>' : ''}
      <p class="hc-tin" role="status"></p>
    </div>
    ${complete ? certificateSection(book) : ''}
    <div class="hc-duoi">
      ${notes.length ? `<section><h3>Cảm nhận đã lưu</h3><ul>${notes.map(({ id, title }) => `<li><strong>Chạm ${id}: ${title}</strong><p translate="no">${esc(state.notes[id].text)}</p><small>${day(state.notes[id].at)}</small></li>`).join('')}</ul></section>` : ''}
      <p>Bản in một tờ A4 hai mặt, lật theo cạnh ngắn rồi gấp đôi là thành cuốn sổ nhỏ.</p>
      <p>Tên, huy hiệu và cảm nhận chỉ lưu trên trình duyệt này. Muốn chia sẻ, bạn viết ở Bước 7 của mỗi Chạm.</p>
    </div>`;

  const fields = [...frame.querySelectorAll('#hc-o-ten, #hc-o-giay')], news = frame.querySelector('.hc-tin');
  const card = frame.querySelector('.hc-giay'), repaint = card && showCertificate(card, frame);
  for (const field of fields) {
    field.addEventListener('input', () => {
      book = passportBook(saved => { saved.name = field.value.slice(0, 40); });
      for (const other of fields) if (other !== field) other.value = field.value;
      frame.querySelector('.hc-vong').innerHTML = waterRings(book.name);
      frame.querySelector('.hc-ma').innerHTML = machineLines(book);
      repaint?.();
    });
    field.addEventListener('keydown', event => { if (event.key === 'Enter') field.blur(); });
  }
  const tell = text => { card.querySelector('.hc-giay-tin').textContent = text; };
  frame.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.dataset.hc === 'close') stage.close();
    if (button.dataset.hc === 'print') print(book);
    if (button.dataset.hc === 'see-card') {
      card.scrollIntoView({ behavior: calm() ? 'auto' : 'smooth', block: card.offsetHeight > frame.clientHeight ? 'start' : 'center' });
      card.querySelector('h3').focus({ preventScroll: true });
    }
    if (button.dataset.hc === 'save-card') saveCertificate().then(() => tell('Đã tải giấy ghi nhận về máy.'), () => tell('Chưa dựng được giấy ghi nhận. Bạn tải lại trang rồi thử lại.'));
    if (button.dataset.hc === 'share-card') certificateFile().then(file => navigator.share({ files: [file] })).catch(error => {
      if (error.name !== 'AbortError') tell('Chưa chia sẻ được. Bạn tải ảnh về máy rồi gửi nhé.');
    });
    // Lời báo của trang nằm dưới cuốn sổ nên không thấy được: nhắc lại ngay dưới các nút
    if (button.dataset.action === 'download') setTimeout(() => { news.textContent = document.getElementById('toast').textContent; }, 60);
  });

  passportBook(saved => { saved.seen = [...have, ...(complete ? [6] : [])]; });
  if (calm()) return;
  const sheet = frame.querySelector('.hc-so'), stamps = fresh.map(id => sheet.querySelector(`[data-dau="${id}"]`));
  stamps.forEach(stamp => stamp.classList.add('hc-sap-dong'));
  fresh.forEach(id => sheet.querySelector(`[data-vong="${id}"]`)?.classList.add('hc-sap-lan'));
  const press = () => stamps.forEach((stamp, i) => setTimeout(() => {
    stamp.classList.replace('hc-sap-dong', 'hc-dang-dong');
    sheet.querySelector(`[data-vong="${fresh[i]}"]`)?.classList.replace('hc-sap-lan', 'hc-dang-lan');
    if (document.querySelector('[data-mo="tieng-song"][aria-pressed="true"]')) import('./tieng-song.js?v=2').then(sea => sea.drop(.5 + i * .12, .5)).catch(() => {});
  }, 160 + i * 420));
  if (openedBefore || !matchMedia('(min-width: 761px)').matches) { press(); return; }
  openedBefore = true;
  const cover = document.createElement('div');
  cover.className = 'hc-bia';
  cover.setAttribute('aria-hidden', 'true');
  cover.innerHTML = `<div class="hc-bia-truoc"><svg viewBox="0 0 48 48"><g ${drawn} stroke-width="1.8"><circle cx="24" cy="24" r="20"/><path d="M31 15l-4.5 11.5L17 33l4.5-11.5z"/></g></svg><p>HỘ CHIẾU<br>KÝ ỨC</p><span>CỬA VIỆT</span></div><div class="hc-bia-sau"></div>`;
  sheet.append(cover);
  sheet.classList.add('hc-dang-mo');
  let waiting = true;
  const opened = () => {
    if (!waiting) return;
    waiting = false;
    cover.remove();
    sheet.classList.replace('hc-dang-mo', 'hc-vua-mo');
    press();
  };
  cover.addEventListener('animationend', event => { if (event.target === cover) opened(); });
  setTimeout(opened, 1700); // phòng khi hiệu ứng không chạy (thẻ trình duyệt bị ẩn)
}

/* ---------- Bản in ---------- */
const HOME_QR = 'jw3gfa7jnlel2sdeiy59el00ta67ghjvfy700ykgchbx344cvyh25yh53bgv215cxep9n6hgv33bypkdavcom02s5yjv80ha7wnneklioekkhveiq3ja63avjwaq1'; // https://chamcuaviet.site/, mức sửa lỗi M, 25×25 ô
function homeQR() {
  let d = '';
  for (let r = 0; r < 25; r++) {
    const row = parseInt(HOME_QR.slice(r * 5, r * 5 + 5), 36).toString(2).padStart(25, '0');
    for (const bar of row.matchAll(/1+/g)) d += `M${bar.index} ${r}h${bar[0].length}v1h-${bar[0].length}z`;
  }
  return `<svg class="hc-qr" viewBox="0 0 25 25"><path d="${d}" fill="#0b2238" shape-rendering="crispEdges"/></svg>`;
}
function print(book) {
  const name = esc(book.name.trim()), complete = earned().length === 5, last = finished(book);
  printPage({
    title: 'Hộ chiếu ký ức Cửa Việt', wide: true, sheets: ['ho-chieu.css?v=6'], css: `:root{--giay-chim:${paper()}}`,
    body: `<section class="trang hc-in-ngoai">
        <div class="hc-in-lung">${homeQR()}<p>chamcuaviet.site</p><p>Quét mã để đi tiếp năm Chạm. Đi hết 8 bước của một Chạm thì được đóng một dấu.</p></div>
        <div class="hc-in-bia"><svg viewBox="0 0 48 48"><g ${drawn} stroke-width="1.4"><circle cx="24" cy="24" r="20"/><path d="M31 15l-4.5 11.5L17 33l4.5-11.5z"/></g></svg><h1>Hộ chiếu ký ức</h1><p>Cửa Việt, Quảng Trị</p><p class="hc-in-ten">${name}</p></div>
      </section>
      <section class="trang hc-in-trong"><div class="hc-so"><div class="hc-trang hc-trai">${namePage(book, true)}</div><div class="hc-trang hc-phai">${stampPage(book, true)}</div></div></section>
      ${complete ? `<section class="trang hc-ghi-nhan"><div class="hc-gn-vong">${waterRings(book.name)}</div>
        <h1>Giấy ghi nhận</h1><p>Hành trình năm Chạm Cửa Việt của</p><p class="hc-gn-ten">${name || '&nbsp;'}</p>
        <p>${last ? `Hoàn thành ngày ${day(last)}` : 'Đã hoàn thành cả năm Chạm'}</p>
        <div class="hc-gn-dau">${points.map(({ id }) => seal(id, book.dates[id])).join('')}</div>
        <div class="hc-gn-chinh">${seal(6)}</div>
        <small>Ghi nhận trải nghiệm cá nhân trên chamcuaviet.site, không phải chứng chỉ học tập chính thức.</small></section>` : ''}`,
  });
}

/* ---------- Lúc vừa nhận huy hiệu ở Bước 8: đóng dấu ngay trong Chạm ---------- */
export async function award(id, justNow) {
  const host = document.getElementById('stamp-award');
  if (!host || !state.stamps[id]) return;
  await style('ho-chieu.css?v=6');
  if (!host.isConnected) return;
  const count = earned().length;
  host.innerHTML = `<div class="hc-nhan ${justNow && !calm() ? 'hc-nhan-moi' : ''}"><div class="hc-nhan-giay">${seal(id, passportBook().dates[id])}</div>
    <div><strong>Đã nhận huy hiệu Chạm&nbsp;0${id}</strong>
    <p>${count === 5 ? 'Bạn đã có đủ 5 huy hiệu. Mở hộ chiếu để nhận giấy ghi nhận.' : `Dấu đã đóng vào hộ chiếu. Bạn có ${count} trên 5 huy hiệu.`}</p>
    <button type="button" class="btn btn-outline" data-action="passport">Mở Hộ chiếu ký ức</button></div></div>`;
}
