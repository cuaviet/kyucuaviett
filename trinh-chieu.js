/* CHẠM CỬA VIỆT · Trình chiếu cho lớp học
 *
 * Mỗi Chạm là một bài khoảng chín trang: ảnh lớn, câu hỏi, mốc thời gian, lời kể, thảo luận có đồng hồ, mã QR.
 * Chữ, câu hỏi và chú thích ảnh lấy thẳng từ dữ liệu đang có của trang (points, questionBanks, photoCatalog),
 * nên sửa nội dung ở đó thì bài chiếu đổi theo. Ở đây chỉ có thứ tự trang, câu gợi mở của giáo viên và ảnh nền:
 * nen = tệp ảnh, at = điểm giữ lại khi cắt ảnh, len = đẩy ảnh lên.
 *
 * Bàn phím (dùng được với bút trình chiếu): phím cách, mũi tên, PageUp/PageDown · A–E chọn đáp án · B tắt sáng màn
 * · F toàn màn hình · Esc thoát.
 */
import { escapeHTML as esc, glue, icon, openStage, printPage } from './man-lon.js?v=3';

const A = 'assets/';
const SONG = `${A}hero/dong-song-mo.webp?v=2`, SONG_GOC = `${A}cham-1-toan-canh-cua-viet.webp`;      // cùng một tấm ảnh; bản đầu được làm tươi màu để chiếu lên màn lớn
const LESSONS = {
  1: [
    { kind: 'bia', photo: SONG },
    { kind: 'hoi', from: ['guess', 1], nen: SONG, song: true },
    { kind: 'anh', photo: `${A}toan-canh-cua-viet.webp`, ask: 'Trong ảnh, đâu là sông và đâu là biển?' },
    { kind: 'doi', ask: 'Điều gì đã đổi, điều gì vẫn còn?', pair: [
      [`${A}tu-lieu-62.webp`, 'Năm 1967'], [`${A}cham-1-toan-canh-cua-viet.webp`, 'Ngày nay']] },
    { kind: 'moc', nen: `${A}cham-3-cau-cua-viet.webp`, at: '50% 72%', title: 'Cửa biển qua các thời', items: [
      ['1558', 'Nguyễn Hoàng vào trấn thủ Thuận Hóa, đi qua Cửa Việt để ngược dòng lên Ái Tử.'],
      ['Thế kỷ XIX', 'Cửa Việt từng mang tên Phó Hội, tấp nập thuyền buôn trong và ngoài nước.'],
      ['1973', 'Trận Cửa Việt diễn ra từ ngày 25 đến ngày 31 tháng 1.'],
      ['2010', 'Cầu Cửa Việt thông xe, nối hai bờ sông Thạch Hãn.']] },
    { kind: 'video' },
    { kind: 'hoi', from: ['memory', 4], nen: `${A}bao-chi/baochinhphu-vu-ca-nam.webp`, at: '50% 60%', len: '-20%' },
    { kind: 'ban', nen: `${A}bien-cua-viet.webp`, at: '88% 50%' },
    { kind: 'ket' },
  ],
  2: [
    { kind: 'bia', photo: `${A}bao-chi/dai-chien-thang-ton-tao-baolaichau.webp`, at: '50% 30%' },
    { kind: 'hoi', from: ['guess', 1], nen: `${A}tu-lieu-62.webp`, at: '50% 100%', len: '-38%' },
    { kind: 'moc', nen: `${A}bao-chi/dai-chien-thang-ton-tao-baolaichau.webp`, at: '50% 30%', title: 'Bảy ngày cuối tháng 1 năm 1973', items: [
      ['Ngày 25/1/1973', 'Cuộc hành quân “Tango City” bắt đầu nhằm tái chiếm cảng Cửa Việt.'],
      ['Ngày 27/1/1973', 'Hiệp định Paris được ký kết; chiến sự tại khu vực Cửa Việt vẫn tiếp diễn.'],
      ['Ngày 31/1/1973', 'Trận phản đột kích kết thúc, cuộc hành quân “Tango City” thất bại.']] },
    { kind: 'anh', photo: `${A}cham-2-tran-cua-viet-1973.jpg`, print: true, ask: 'Người chụp ảnh đang đứng ở đâu? Vì sao bạn nghĩ vậy?' },
    { kind: 'anh', photo: `${A}tu-lieu-doan-126/30.webp`, ask: 'Những ai đang ở trên thuyền? Họ đang làm gì?' },
    { kind: 'video' },
    { kind: 'hoi', from: ['guess', 2], nen: `${A}tu-lieu-doan-126/30.webp`, at: '50% 0%' },
    { kind: 'ban', nen: `${A}cham-4-doi-song/hoc-sinh-dang-huong.webp`, at: '62% 50%' },
    { kind: 'ket' },
  ],
  3: [
    { kind: 'bia', photo: `${A}cham-3-cau-cua-viet.webp`, at: '50% 60%' },
    { kind: 'hoi', from: ['guess', 1], nen: `${A}cham-3-anh-tu-lieu/anh-5.webp`, at: '60% 60%', len: '-20%' },
    { kind: 'anh', photo: `${A}bao-chi/thanhnien-vo-van-dung.webp`, ask: 'Nếu được gặp bác, bạn sẽ hỏi câu gì đầu tiên?' },
    { kind: 'video' },
    { kind: 'doi', ask: 'Hai con thuyền này kể gì về nghề biển?', pair: [
      [`${A}cham-3-wood-cv.webp`, 'Thuyền gỗ'], [`${A}cham-3-steel-cv.webp`, 'Tàu vỏ thép']] },
    { kind: 'muc', nen: `${A}tau-thuyen.webp`, title: 'Bốn nhóm ký ức để đi tìm', items: [
      ['Ký ức chiến tranh', 'Tình đồng đội, sự hy sinh và khát vọng hòa bình.'],
      ['Ký ức nghề biển', 'Kinh nghiệm đi biển và những chuyến ra khơi.'],
      ['Ký ức làng quê', 'Cuộc sống gia đình, quan hệ xóm giềng.'],
      ['Ký ức văn hóa', 'Phong tục, lễ hội cầu ngư, câu hò và dân ca.']] },
    { kind: 'hoi', from: ['memory', 1], nen: `${A}tu-lieu-doan-126/211.webp`, at: '50% 60%', len: '-20%' },
    { kind: 'ban', nen: `${A}cham-3-wood-cv.webp`, at: '30% 50%' },
    { kind: 'ket' },
  ],
  4: [
    { kind: 'bia', photo: `${A}cang-ca.webp`, at: '50% 40%' },
    { kind: 'hoi', from: ['guess', 1], nen: `${A}bao-chi/tuoitre-dong-thuyen-tat-nien.webp`, at: '50% 100%', len: '-22%' },
    { kind: 'chuoi', title: 'Một mẻ cá đi qua tay những ai?', items: [
      [`${A}bao-chi/vov-chuan-bi-ngu-cu.webp`, 'Chuẩn bị', 'Vá lưới, sắp ngư cụ, xem thời tiết.'],
      [`${A}nhip-song-ben-ca.webp`, 'Cập bến', 'Cá được chuyển từ tàu lên bờ.'],
      [`${A}cho-ca.webp`, 'Mua bán', 'Người mua, người bán gặp nhau ngay tại bến.'],
      [`${A}bao-chi/congluan-di-doi-ho-dan.webp`, 'Chế biến', 'Cá hấp chín, phơi khô hoặc làm nước mắm.']] },
    { kind: 'anh', photo: `${A}cua-viet-keo-luoi-rung.jpg`, ask: 'Vì sao cần nhiều người để kéo một tấm lưới?' },
    { kind: 'anh', photo: `${A}bao-chi/tuoitre-cau-ngu-1.webp`, ask: 'Người ta đã chuẩn bị những gì cho lễ cầu ngư?' },
    { kind: 'video' },
    { kind: 'hoi', from: ['memory', 4], nen: `${A}anh-nhom/img-3959.webp`, at: '50% 30%', len: '-16%' },
    { kind: 'ban', nen: `${A}nhip-song-ben-ca.webp`, at: '46% 50%' },
    { kind: 'ket' },
  ],
  5: [
    { kind: 'bia', photo: `${A}cham-2-bien-cua-viet-hien-nay.jpg`, at: '50% 70%' },
    { kind: 'hoi', from: ['guess', 1], nen: `${A}tu-lieu-dia-phuong/Cua_Viet_12.jpg`, at: '50% 70%', len: '-20%' },
    { kind: 'anh', photo: `${A}bien-cua-viet.webp`, ask: 'Nếu chỉ được giữ lại một điều ở đây, bạn giữ điều gì?' },
    { kind: 'video' },
    { kind: 'muc', nen: `${A}anh-nhom/img-3961.webp`, title: 'Chọn một chủ đề cho nhóm của bạn', items: [
      ['Góc nhìn người trẻ', 'Một tấm ảnh bạn tự chụp và lý do bạn chọn nó.'],
      ['Sắc màu nghệ thuật', 'Tranh vẽ, bài thơ hoặc câu hát về Cửa Việt.'],
      ['Điểm hẹn du lịch', 'Một nơi bạn muốn đưa bạn bè đến.'],
      ['Cửa Việt xanh', 'Một việc nhỏ để bãi biển sạch hơn.']] },
    { kind: 'hoi', from: ['guess', 4], nen: `${A}bien-cua-viet.webp`, at: '60% 60%' },
    { kind: 'ban', nen: `${A}cua-viet-keo-luoi-rung.jpg`, at: '90% 50%' },
    { kind: 'ket' },
  ],
};
// Áp phích ở trang chọn bài: khổ đứng nên có bài dùng ảnh khác trang bìa
const POSTERS = {
  1: [SONG, '64% 50%'],
  3: [`${A}bao-chi/thanhnien-vo-van-dung.webp`, '66% 50%'],
  5: [`${A}hero-phi-lao-nen.webp`, '74% 50%'],
};
const mask = '?v=che-mat-toan-bo';
const VIDEOS = {
  1: ['media/cham-1-nghe-nguoi-ke.mp4' + mask, 'media/posters/cham-1-nghe-nguoi-ke.webp' + mask, 'Phỏng vấn ông Võ Linh Quyền'],
  2: ['media/interview-4733.mp4' + mask, 'media/posters/interview-4733.webp' + mask, 'Phỏng vấn mệ Trần Thị Lành (bí danh Trần Thị Quyền)'],
  3: ['media/cham-3-nghe-nguoi-that-ke.mp4' + mask, 'media/posters/cham-3-nghe-nguoi-that-ke.webp' + mask, 'Phỏng vấn ông Võ Văn Dũng'],
  4: ['media/cham-4-phong-van-bac-chien.mp4' + mask, 'media/posters/cham-4-phong-van-bac-chien.webp' + mask, 'Phỏng vấn bác Bùi Đình Chiến'],
  5: ['media/cham-5-phong-van-20261203.mp4', 'media/posters/cham-5-phong-van-20261203.webp', 'Phỏng vấn bạn Phan Thị Diệu Mơ'],
};
// Mã QR tạo sẵn (mức sửa lỗi M, 29×29 ô) cho https://chamcuaviet.site/#cham-N/ky-uc, tức Bước 7 "Ký ức của bạn"
const QR = {
  1: '8u56yn4idlxd6gsspp6gz0pp6hhcv14j9kch8tz2pr00yeio4uamm18d1ny76vq2816g3taz71zwqq1u92bj6dbdxp8iup9f25wzuq5c664b22myg50ght2r8qcttl0161ox8u08yl4ide6q6hel8a6gf3416gt5hr4ijq6z8txffe',
  2: '8tdzsv4ivosh6hdxlp6h1rh96h0oyl4jh3y98tz2pr00smps6licn00bhuk13gl1v47jgyui4sjuoc1zive92zme646tzg2a89a6mk5pup6d5ibt045ljsoy4y4yk700qrdr8tno7w4izxn76hby0k6gxixb6h6wzi4iqrsa8udrkk',
  3: '8tcl8f4ij1oh6h9pwd6h5z6l6h23j14j8ojl8tz2pr00vfuo6lbbss3i4r1t68e6k0572oh63uvmks2ilr3l8g2vjw1408426rld7082ofsl61stjo5pnabm54qcjb017m738ti1y44jjllf6h241g6hbklr6h7ywu4id2qy8u5ot0',
  4: '8uaav34jhp356gcfod6h1rh96gerfh4ijvb58tz2pr00mk1s6cpoaz33yuwh49ejuu5bmlkh31dp8s3d0jif4jl42v5fascy6d7jqy46z9ke4to23802294k2bucxo013ehr8u64pm4jh72w6gcttg6h7wzd6h1did4ibo6i8u4siq',
  5: '8ubpfj4j51z56ggndp6h5z6l6gg5zx4isapt8tz2pr00pd6o6cingr1uxvjl5x3oqu7ew71t66yoek0lh8sn1cd52f47k5qq5d00qi1u5iy66icec405m2t039zfuk00mjof8ubqze4j35eg6gmnsk6gzhkp6h34px4is6cq8u9cv6',
};
export function qrMarkup(cham, className = 'ma-qr') {
  let d = '';
  for (let r = 0; r < 29; r++) {
    const row = parseInt(QR[cham].slice(r * 6, r * 6 + 6), 36).toString(2).padStart(29, '0');
    for (const run of row.matchAll(/1+/g)) d += `M${run.index} ${r}h${run[0].length}v1h-${run[0].length}z`;
  }
  return `<svg class="${className}" viewBox="-3 -3 35 35" role="img" aria-label="Mã QR mở Bước 7 của Chạm ${cham}"><path fill="#fff" stroke="none" d="M-3-3h35v35h-35z"/><path fill="#0b2238" stroke="none" d="${d}" shape-rendering="crispEdges"/></svg>`;
}

const LETTERS = 'ABCDE';
const pointOf = id => points.find(point => point.id === id);
const questionOf = (id, [kind, index]) => questionBanks[id][kind][index];
const credit = path => (typeof photoCatalog === 'object' && photoCatalog[path === SONG ? SONG_GOC : path]) || {};
const picture = (path, alt = '') => `<img src="${path}" alt="${esc(alt || credit(path).caption)}" decoding="async">`;
function source(path) {
  const { caption, label } = credit(path);
  return `<span class="chieu-chu-thich"><span>${esc(caption)}</span> <span>${esc(label)}</span></span>`;
}

/* ------------------------------------------------------------------ Vẽ từng loại trang */
const DRAW = {
  bia(slide, id) {
    const point = pointOf(id);
    return `<div class="chieu-bia-chu"><p class="chieu-so">Chạm ${id}</p><h2>${glue(esc(point.title))}</h2><p>${esc(point.desc)}</p></div>
      ${source(slide.photo)}`;
  },
  hoi(slide, id) {
    const q = questionOf(id, slide.from);
    const right = q.options[q.correct];
    const tidy = text => /^[^.]+\.$/.test(text) ? text.slice(0, -1) : text;   // chữ lớn trên màn chiếu bỏ dấu chấm cuối
    const short = q.options.every(option => option.length < 24);
    return `<div class="chieu-hoi"><h2${q.q.length > 90 ? ' class="dai"' : ''}>${glue(esc(q.q))}</h2>
      <ol class="chieu-dap-an${short ? ' ngan' : ''}">${q.options.map((option, i) => `<li><button type="button" data-chon="${i}" aria-pressed="false"><b>${LETTERS[i]}</b><span>${esc(tidy(option))}</span></button></li>`).join('')}</ol>
      <div class="chieu-hien"><button type="button" class="nut-chinh" data-chieu="next">Hiện đáp án</button>
        <p class="chieu-giai" role="status">${q.explain && q.explain !== right ? esc(q.explain) : ''}</p></div></div>`;
  },
  anh(slide) {
    return `<figure class="chieu-anh ${slide.print ? 'la-ban-in' : ''}" data-original-caption>${picture(slide.photo)}</figure>
      <div class="chieu-chan"><h2>${glue(esc(slide.ask))}</h2>${source(slide.photo)}</div>`;
  },
  doi(slide) {
    return `<div class="chieu-doi">${slide.pair.map(([photo, name]) => `<figure data-original-caption>${picture(photo)}<figcaption><strong>${esc(name)}</strong>${source(photo)}</figcaption></figure>`).join('')}</div>
      <div class="chieu-chan"><h2>${glue(esc(slide.ask))}</h2></div>`;
  },
  moc(slide) {
    return `<div class="chieu-moc"><h2>${glue(esc(slide.title))}</h2><ol style="--so-moc:${slide.items.length}">${slide.items.map(([when, what]) => `<li data-hien><strong>${esc(when)}</strong><p>${esc(what)}</p></li>`).join('')}</ol></div>`;
  },
  muc(slide) {
    return `<div class="chieu-muc"><h2>${glue(esc(slide.title))}</h2><ul>${slide.items.map(([name, text]) => `<li data-hien><strong>${esc(name)}</strong><p>${esc(text)}</p></li>`).join('')}</ul></div>`;
  },
  chuoi(slide) {
    return `<div class="chieu-chuoi"><h2>${glue(esc(slide.title))}</h2><ol>${slide.items.map(([photo, name, text]) => `<li data-hien><figure data-original-caption>${picture(photo)}</figure><strong>${esc(name)}</strong><p>${esc(text)}</p></li>`).join('')}</ol>
      <p class="chieu-chu-thich">${slide.items.map(([photo]) => `<span>${esc(credit(photo).label)}</span>`).join('; ')}</p></div>`;
  },
  video(slide, id) {
    const [src, poster, title] = VIDEOS[id];
    return `<div class="chieu-video"><video controls playsinline preload="none" poster="${poster}" src="${src}" aria-label="${esc(title)}"></video>
      <h2>${esc(title)}</h2><p>Nghe xong, hãy nhắc lại một chi tiết bạn nhớ nhất.</p></div>`;
  },
  ban(slide, id) {
    const ask = pointOf(id).prompt;
    return `<div class="chieu-ban"><h2${ask.length > 90 ? ' class="dai"' : ''}>${glue(esc(ask))}</h2>
      <div class="chieu-dong-ho"><svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="92"/><circle class="chay" cx="100" cy="100" r="92" pathLength="100"/></svg>
        <output class="chieu-gio" role="timer" aria-live="off">3:00</output></div>
      <div class="chieu-chon-gio" role="group" aria-label="Thời gian thảo luận">
        ${[1, 2, 3, 5].map(m => `<button type="button" data-phut="${m}" aria-pressed="${m === 3}">${m} phút</button>`).join('')}</div>
      <button type="button" class="nut-chinh" data-chieu="clock">Bắt đầu</button></div>`;
  },
  ket(slide, id) {
    const next = pointOf(id + 1);
    return `<div class="chieu-ket"><div><h2>Đến lượt bạn viết ký ức</h2>
      <ol><li>Mở máy ảnh trên điện thoại và quét mã.</li><li>Viết điều bạn nhớ nhất sau bài hôm nay.</li><li>Đọc lại, bỏ thông tin riêng rồi mới gửi.</li></ol>
      <div class="chieu-ket-nut"><button type="button" class="nut-chinh" data-mo="bien-den" data-cham="${id}">Mở biển đèn ký ức</button>
      ${next ? `<button type="button" class="nut-phu" data-bai="${next.id}">Sang Chạm ${next.id}: ${esc(next.title)}</button>` : '<button type="button" class="nut-phu" data-chieu="lobby">Chọn bài khác</button>'}</div></div>
      <div class="chieu-qr">${qrMarkup(id)}<p translate="no">chamcuaviet.site</p></div></div>`;
  },
};

/* ------------------------------------------------------------------ Máy chiếu */
class Projector {
  constructor(opener) {
    this.stage = openStage({
      className: 'may-chieu', label: 'Trình chiếu cho lớp học', opener,
      onKey: event => this.key(event), onClose: () => this.stopClock(),
    });
    this.frame = this.stage.frame;
    this.frame.addEventListener('click', event => this.click(event));
    document.addEventListener('fullscreenchange', this.syncFull = () => {
      const button = this.frame.querySelector('[data-chieu="full"]');
      if (!button) return;
      const on = this.stage.full;
      button.innerHTML = icon(on ? 'shrink' : 'full');
      button.title = on ? 'Thu nhỏ (F)' : 'Toàn màn hình (F)';
      button.setAttribute('aria-label', on ? 'Thu nhỏ' : 'Toàn màn hình');
    });
    this.stage.dialog.addEventListener('close', () => document.removeEventListener('fullscreenchange', this.syncFull));
  }

  /* ---- Trang chọn bài */
  lobby() {
    this.stopClock();
    this.id = 0;
    this.frame.className = 'man-lon-khung chieu-sanh';
    this.frame.innerHTML = `
      <header><h2>Trình chiếu cho lớp học</h2>
        <button type="button" class="man-lon-nut" data-chieu="close" aria-label="Đóng">${icon('close')}</button></header>
      <ul class="chieu-bai">${points.map(point => { const cover = LESSONS[point.id][0], [photo, at] = POSTERS[point.id] || [cover.photo, cover.at || '50% 50%']; return `<li>
        <figure data-original-caption><img src="${photo}" alt="" style="object-position:${at}" decoding="async"></figure>
        <div><p>Chạm ${point.id}, ${LESSONS[point.id].length} trang</p><h3>${glue(esc(point.title))}</h3></div>
        <button type="button" class="nut-chinh" data-bai="${point.id}">${icon('screen')}<span>Chiếu bài này</span></button>
        <button type="button" class="nut-phu" data-phieu="${point.id}">${icon('print')}<span>In phiếu học tập</span></button></li>`; }).join('')}</ul>
      <dl class="chieu-phim"><div><dt>Trang sau</dt><dd><kbd>Phím cách</kbd> hoặc <kbd>→</kbd></dd></div><div><dt>Trang trước</dt><dd><kbd>←</kbd></dd></div>
        <div><dt>Toàn màn hình</dt><dd><kbd>F</kbd></dd></div><div><dt>Tắt sáng màn</dt><dd><kbd>B</kbd></dd></div><div><dt>Thoát</dt><dd><kbd>Esc</kbd></dd></div></dl>`;
    this.frame.querySelector('[data-bai]').focus({ preventScroll: true });
  }

  /* ---- Mở một bài */
  open(id, at = 0) {
    this.id = id;
    this.slides = LESSONS[id];
    this.picked = {};
    this.minutes = 3;
    this.frame.className = 'man-lon-khung chieu-bai-giang';
    this.frame.innerHTML = `
      <div class="chieu-phong"></div>
      <div class="chieu-trang" aria-live="polite"></div>
      <div class="chieu-den" hidden></div>
      <nav class="chieu-thanh" aria-label="Điều khiển trình chiếu">
        <button type="button" class="man-lon-nut" data-chieu="lobby" title="Chọn bài khác" aria-label="Chọn bài khác">${icon('screen')}</button>
        <button type="button" class="man-lon-nut" data-chieu="prev" title="Trang trước (←)" aria-label="Trang trước">${icon('back')}</button>
        <div class="chieu-vach">${this.slides.map((slide, i) => `<button type="button" data-trang="${i}" aria-label="Trang ${i + 1} trên ${this.slides.length}"></button>`).join('')}</div>
        <button type="button" class="man-lon-nut" data-chieu="next" title="Trang sau (→)" aria-label="Trang sau">${icon('next')}</button>
        ${this.stage.canFull ? `<button type="button" class="man-lon-nut" data-chieu="full" title="Toàn màn hình (F)" aria-label="Toàn màn hình">${icon('full')}</button>` : ''}
        <button type="button" class="man-lon-nut" data-chieu="close" title="Thoát (Esc)" aria-label="Thoát trình chiếu">${icon('close')}</button>
      </nav>`;
    this.page = this.frame.querySelector('.chieu-trang');
    this.room = this.frame.querySelector('.chieu-phong');
    this.syncFull();
    this.show(at);
    this.frame.focus({ preventScroll: true });
    // Tải trước ảnh của cả bài để lật trang không phải chờ
    for (const slide of this.slides) {
      const photos = [slide.photo, slide.nen, ...(slide.pair || []).map(p => p[0]), ...(slide.kind === 'chuoi' ? slide.items.map(p => p[0]) : [])];
      for (const src of photos) if (src) new Image().src = src;
    }
  }

  show(index, end = false) {
    this.stopClock();
    const way = index < this.index ? -1 : 1;
    this.index = index;
    const slide = this.slides[index];
    this.page.querySelector('video')?.pause();
    this.page.className = `chieu-trang trang-${slide.kind}`;
    this.page.innerHTML = DRAW[slide.kind](slide, this.id) + this.backdrop(slide);
    for (const img of this.page.querySelectorAll('.chieu-anh:not(.la-ban-in) img')) {       // khung ôm vừa ảnh (trinh-chieu.css)
      const fit = () => img.naturalHeight && img.style.setProperty('--tl', (img.naturalWidth / img.naturalHeight).toFixed(4));
      if (img.complete) fit(); else img.addEventListener('load', fit, { once: true });
    }
    // Hiện dần từng ý: trang mốc và danh sách bắt đầu với ý đầu tiên
    this.parts = [...this.page.querySelectorAll('[data-hien]')];
    this.steps = slide.kind === 'hoi' ? 1 : Math.max(0, this.parts.length - 1);
    this.step = 0;
    if (end) this.step = this.steps;
    this.reveal(false);
    const ticks = [...this.frame.querySelectorAll('.chieu-vach button')];
    ticks.forEach((tick, i) => {
      tick.classList.toggle('da-qua', i < index);
      i === index ? tick.setAttribute('aria-current', 'true') : tick.removeAttribute('aria-current');
    });
    this.frame.querySelector('[data-chieu="prev"]').disabled = index === 0 && !this.step;
    this.turn(way);
  }

  /* Trang mới xoay vào như mặt kế của khối hộp, đáp án bật lên lần lượt (chỉ khi hieu-ung.js đang bật) */
  turn(way) {
    if (!document.documentElement.classList.contains('co-hieu-ung')) return;
    this.page.style.transformOrigin = way > 0 ? '0 50%' : '100% 50%';
    this.page.animate([
      { opacity: 0, transform: `perspective(1900px) translateX(${way * 38}%) rotateY(${way * 58}deg)` }, { opacity: 1, offset: .4 }, { transform: 'none' },
    ], { duration: 820, easing: 'cubic-bezier(.2, .8, .2, 1)' });
    this.page.querySelectorAll('.chieu-dap-an button').forEach((answer, i) => answer.animate([
      { opacity: 0, transform: 'perspective(700px) rotateX(88deg)' }, { opacity: 1, transform: 'perspective(700px) rotateX(-12deg)', offset: .7 }, { transform: 'none' },
    ], { duration: 560, delay: 360 + i * 110, easing: 'ease-out', fill: 'backwards' }));
  }

  /* Ảnh nền nằm ở lớp riêng dưới trang: hai trang liền nhau dùng chung ảnh thì ảnh đứng yên, chỉ chữ đổi.
     Trả về dòng ghi nguồn ảnh cho trang đang vẽ (trang bìa đã có chú thích đầy đủ). */
  backdrop(slide) {
    const cover = this.slides[0];
    const path = slide.nen || (['bia', 'ket'].includes(slide.kind) ? cover.photo : '');
    const at = slide.at || (path === cover.photo && cover.at) || '50% 50%';
    this.room.className = `chieu-phong phong-${slide.kind}`;
    const key = path + at + slide.len + (slide.kind === 'ban');
    if (this.room.dataset.anh !== key) {
      this.room.dataset.anh = key;
      const old = [...this.room.children];
      setTimeout(() => old.forEach(figure => figure.remove()), 700);
      if (path) {
        const figure = document.createElement('figure');
        figure.dataset.originalCaption = '';
        figure.style.setProperty('--tam', at);
        figure.style.setProperty('--len', slide.len || '0');          // đẩy ảnh lên để chủ thể không khuất sau câu hỏi
        // Trang câu hỏi về cửa sông vẽ thêm dòng chảy, mượn hình ở phần lớp học của trang chủ
        const river = this.slides.some(s => s.song && s.nen === path) && document.querySelector('.dong-chay');
        figure.innerHTML = river
          ? `<div class="anh-khit">${picture(path)}${river.outerHTML}<span class="vong-cua-bien"></span><span class="ten-nuoc ten-cua">Cửa Việt</span><span class="ten-nuoc ten-bien">Biển</span></div>`
          : picture(path);
        this.room.append(figure);
      }
    }
    return path && slide.kind !== 'bia' ? `<p class="chieu-chu-thich chieu-nguon">${esc(credit(path).label)}</p>` : '';
  }

  reveal(moving = true) {
    this.parts.forEach((part, i) => part.classList.toggle('da-hien', i <= this.step));
    this.page.classList.toggle('co-buoc', this.steps > 0 && this.step < this.steps);
    const slide = this.slides[this.index], newest = this.parts[this.step];
    if (moving && newest && this.page.scrollHeight > this.page.clientHeight + 4) {
      // Màn hình dọc: mốc vừa hiện trôi vào giữa màn hình, không nằm khuất sau thanh điều khiển
      const a = newest.getBoundingClientRect(), b = this.page.getBoundingClientRect();
      this.page.scrollBy({ top: a.top + a.height / 2 - b.top - b.height * .46, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    }
    if (slide.kind !== 'hoi') return;
    const open = this.step > 0, q = questionOf(this.id, slide.from), pick = this.picked[this.index];
    this.page.classList.toggle('da-mo', open);
    this.room.classList.toggle('da-mo', open);
    this.room.classList.toggle('co-song', !!slide.song);
    this.page.classList.toggle('vua-mo', open && moving);
    this.page.querySelectorAll('[data-chon]').forEach((button, i) => {
      button.setAttribute('aria-pressed', String(i === pick));
      button.classList.toggle('la-dung', open && i === q.correct);
      button.classList.toggle('la-sai', open && i === pick && i !== q.correct);
      button.disabled = open;
    });
  }

  next() {
    if (this.step < this.steps) { this.step++; this.reveal(); this.frame.querySelector('[data-chieu="prev"]').disabled = false; return; }
    if (this.index < this.slides.length - 1) this.show(this.index + 1);
  }
  prev() {
    if (this.step > 0) { this.step--; this.reveal(); return; }
    if (this.index > 0) this.show(this.index - 1, true);
  }
  pick(i) {
    if (this.slides[this.index].kind !== 'hoi' || this.step) return;
    if (i >= questionOf(this.id, this.slides[this.index].from).options.length) return;
    this.picked[this.index] = this.picked[this.index] === i ? undefined : i;
    this.reveal();
  }

  /* ---- Đồng hồ thảo luận */
  stopClock() {
    cancelAnimationFrame(this.tick);
    this.running = false;
    this.left = 0;
  }
  setClock(minutes) {
    this.stopClock();
    this.minutes = minutes;
    this.page.querySelectorAll('[data-phut]').forEach(b => b.setAttribute('aria-pressed', String(Number(b.dataset.phut) === minutes)));
    this.paintClock(minutes * 60);
    this.page.classList.remove('het-gio');
    this.page.querySelector('[data-chieu="clock"]').textContent = 'Bắt đầu';
  }
  paintClock(seconds) {
    const whole = Math.ceil(seconds);
    const text = `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
    const output = this.page.querySelector('.chieu-gio');
    if (output.textContent !== text) output.textContent = text;
    this.page.querySelector('.chay').style.strokeDashoffset = 100 - seconds / (this.minutes * 60) * 100;
  }
  async clock() {
    const button = this.page.querySelector('[data-chieu="clock"]');
    if (!button) return;
    if (this.running) {                                   // tạm dừng, giữ số giây còn lại
      cancelAnimationFrame(this.tick);
      this.running = false;
      button.textContent = 'Tiếp tục';
      return;
    }
    const total = this.left || this.minutes * 60;
    const end = performance.now() + total * 1000;
    this.running = true;
    this.page.classList.remove('het-gio');
    button.textContent = 'Tạm dừng';
    // Chuông báo là giọt nước của tieng-song.js; mở sẵn trong lượt bấm để trình duyệt cho phát tiếng
    const sea = import('./tieng-song.js?v=2').then(async module => {
      const own = !module.isPlaying();
      if (own) await module.play(0);
      return { drop: module.drop, rest: () => own && module.stop() };
    }).catch(() => null);
    const run = () => {
      if (!this.running) return;
      this.left = Math.max(0, (end - performance.now()) / 1000);
      this.paintClock(this.left);
      if (this.left > 0) { this.tick = requestAnimationFrame(run); return; }
      this.running = false;
      this.page.classList.add('het-gio');
      button.textContent = 'Làm lại';
      const output = this.page.querySelector('.chieu-gio');
      output.setAttribute('aria-live', 'assertive');
      output.textContent = 'Hết giờ';
      sea.then(module => {
        if (!module) return;
        [0, 420, 840].forEach((wait, i) => setTimeout(() => module.drop(520 + i * 130, .22), wait));
        setTimeout(module.rest, 3000);
      });
    };
    run();
  }

  /* ---- Bấm và gõ phím */
  click(event) {
    const button = event.target.closest('button');
    if (!button) {
      // Bấm vào khoảng trống của trang chiếu cũng là sang trang; ảnh, video và chữ đang bôi đen thì không
      if (this.id && event.target.closest('.chieu-trang') && !event.target.closest('video, a') && !String(getSelection())) this.next();
      if (event.target.closest('.chieu-den')) this.dark(false);
      return;
    }
    const { chieu, bai, phieu, trang, chon, phut } = button.dataset;
    // Bấm bằng chuột xong thì trả bàn phím về trang chiếu, để phím cách luôn là "trang sau"
    if (event.detail && this.id && !phieu) this.frame.focus({ preventScroll: true });
    if (bai) this.open(Number(bai));
    else if (phieu) worksheet(Number(phieu));
    else if (trang) this.show(Number(trang));
    else if (chon) this.pick(Number(chon));
    else if (phut) this.setClock(Number(phut));
    else if (chieu === 'next') this.next();
    else if (chieu === 'prev') this.prev();
    else if (chieu === 'clock') this.clock();
    else if (chieu === 'full') this.stage.toggleFull();
    else if (chieu === 'lobby') this.lobby();
    else if (chieu === 'close') this.stage.close();
  }
  dark(on) { this.frame.querySelector('.chieu-den').hidden = !on; }
  key(event) {
    if (!this.id) return;
    const { key } = event, onButton = event.target.matches?.('button, video');
    const shade = this.frame.querySelector('.chieu-den');
    if (!shade.hidden && key !== 'Escape') { event.preventDefault(); this.dark(false); return; }
    if (key === 'Escape' && !shade.hidden) { event.preventDefault(); this.dark(false); return; }
    if ((key === ' ' || key === 'Enter') && onButton) return;           // để nút đang chọn tự nhận phím
    const letter = LETTERS.indexOf(key.toUpperCase());
    if (['ArrowRight', 'ArrowDown', 'PageDown', ' ', 'Enter'].includes(key)) this.next();
    else if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'].includes(key)) this.prev();
    else if (key === 'Home') this.show(0);
    else if (key === 'End') this.show(this.slides.length - 1);
    else if (key === 'f' || key === 'F') this.stage.toggleFull();
    else if (key === '.' || ((key === 'b' || key === 'B') && this.slides[this.index].kind !== 'hoi')) this.dark(true);
    else if (/^[1-5]$/.test(key)) this.pick(Number(key) - 1);
    else if (key.length === 1 && letter >= 0) this.pick(letter);
    else return;
    event.preventDefault();
  }
}

/* ------------------------------------------------------------------ Phiếu học tập (in A4) */
function worksheet(id) {
  const point = pointOf(id), bank = questionBanks[id].memory, photo = LESSONS[id].find(s => s.kind === 'anh');
  const lines = n => '<i class="dong-ke"></i>'.repeat(n);
  const choice = (q, i, answer) => `<li><p>${esc(q.q)}</p><ol class="lua-chon">${q.options.map((o, k) => `<li class="${answer && k === q.correct ? 'dung' : ''}">${esc(o)}</li>`).join('')}</ol></li>`;
  const body = `
    <section class="trang phieu">
      <header><div><h1>${esc(point.title)}</h1><p>Phiếu học tập Chạm ${id}</p></div>${qrMarkup(id)}</header>
      <p class="ten">Họ và tên: <i></i> Lớp: <i class="ngan"></i></p>
      <h2>1. Quan sát</h2>
      <div class="quan-sat"><figure><img src="${photo.photo}" alt=""><figcaption>${esc(credit(photo.photo).label)}</figcaption></figure><div><p>${esc(photo.ask)}</p>${lines(5)}</div></div>
      <h2>2. Chọn câu trả lời đúng</h2>
      <ol class="cau-hoi">${bank.map((q, i) => choice(q, i)).join('')}</ol>
      <h2>3. Viết</h2><p>${esc(point.prompt)}</p>${lines(5)}
      <footer>Quét mã để mở Bước 7 của Chạm ${id} trên điện thoại. <span translate="no">chamcuaviet.site</span></footer>
    </section>
    <section class="trang phieu">
      <header><div><h1>Đáp án</h1><p>${esc(point.title)}. Trang dành cho giáo viên</p></div></header>
      <ol class="cau-hoi">${bank.map((q, i) => choice(q, i, true)).join('')}</ol>
    </section>`;
  return printPage({ title: `Phiếu học tập Chạm ${id}`, body });
}

let current = null;
export function open({ opener, cham } = {}) {
  if (current?.stage.dialog.isConnected) current.stage.close();
  current = new Projector(opener);
  const id = Number(cham);
  LESSONS[id] ? current.open(id) : current.lobby();
  return current;
}
