/* CHẠM CỬA VIỆT · Cửa vào các phần mới
 * Mỗi phần là một tệp riêng, chỉ tải khi người xem bấm mở:
 *   [data-mo="phim"]          phim-mot-phut.js   Phim "Một phút chạm Cửa Việt"
 *   [data-mo="tieng-song"]    tieng-song.js      Tiếng sóng
 *   [data-mo="trinh-chieu"]   trinh-chieu.js     Trình chiếu cho lớp học (thêm data-cham="2" để mở thẳng một bài)
 *   [data-mo="bien-den"]      bien-den.js        Biển đèn ký ức, và dải đèn trong Bảng ký ức chung
 *   openPassport()            ho-chieu.js        Hộ chiếu ký ức (thay cho bản chữ trong app.js; lỗi tải thì vẫn mở bản cũ)
 * Mở thẳng bài chiếu bằng địa chỉ: chamcuaviet.site/?trinh-chieu=2
 */
import { icon, passportBook, style } from './man-lon.js?v=3';

const doors = {
  async 'trinh-chieu'(button) {
    const [show] = await Promise.all([import('./trinh-chieu.js?v=4'), style('man-lon.css?v=3'), style('trinh-chieu.css?v=3')]);
    if (typeof stopNarration === 'function') stopNarration();
    if (typeof pauseStationVideos === 'function') pauseStationVideos();
    show.open({ opener: button, cham: button?.dataset.cham });
  },
  async 'bien-den'(button) {
    const [sea] = await Promise.all([import('./bien-den.js?v=3'), style('man-lon.css?v=3'), style('bien-den.css?v=3')]);
    sea.open({ opener: button, cham: button?.dataset.cham });
  },
  async phim(button) {
    // Mở khóa tiếng ngay trong lượt bấm: Safari chỉ cho phát khi còn trong cử chỉ của người xem.
    // Đoạn đầu tệp lời dẫn là khoảng lặng nên không nghe thấy gì.
    const voice = new Audio('media/loi-dan-giong-nam.mp3');
    voice.play().then(() => { voice.pause(); voice.currentTime = 0; }, () => {});
    const [film] = await Promise.all([import('./phim-mot-phut.js?v=2'), style('phim-mot-phut.css?v=4')]);
    film.open({ opener: button, voice });
  },
  async 'tieng-song'(button) {
    const sea = await import('./tieng-song.js?v=2');
    const on = !sea.isPlaying();
    on ? await sea.play() : sea.stop();
    for (const other of document.querySelectorAll('[data-mo="tieng-song"]')) {
      other.setAttribute('aria-pressed', String(on));
      const label = other.querySelector('span');
      if (label) label.textContent = on ? 'Tắt tiếng sóng' : 'Bật tiếng sóng'; // language.js tự dịch
    }
  },
};

// Rê chuột hoặc chạm vào nút phim: tải trước mã phim và thư viện 3D để bấm là chiếu
document.querySelectorAll('[data-mo="phim"]').forEach(button => {
  for (const type of ['pointerenter', 'focus', 'touchstart']) {
    button.addEventListener(type, () => {
      import('./phim-mot-phut.js?v=2').catch(() => {});
      style('phim-mot-phut.css?v=4').catch(() => {});
      if (document.querySelector('link[data-three]')) return;
      const preload = document.createElement('link');
      preload.rel = 'modulepreload';
      preload.dataset.three = '';
      preload.href = new URL('./vendor/three/three.module.min.js', import.meta.url);
      document.head.append(preload);
    }, { once: true, passive: true });
  }
});

document.addEventListener('click', async event => {
  const opener = event.target.closest('[data-mo]');
  const open = opener && doors[opener.dataset.mo];
  if (!open) return;
  event.preventDefault();
  if (opener.getAttribute('aria-busy') === 'true') return;
  opener.setAttribute('aria-busy', 'true');
  try {
    await open(opener);
  } catch (error) {
    console.warn('Không mở được phần này:', error?.message || error);
    window.toast?.('Chưa mở được phần này. Kiểm tra mạng rồi bấm lại.');
  } finally {
    opener.removeAttribute('aria-busy');
  }
});

// Câu hỏi thử trên trang chủ: sai thì biết con sông ấy ra biển ở đâu, đúng thì dòng sông trên ảnh sáng lên và cả lớp giơ tay
document.querySelector('.lop-hoc-dap-an')?.addEventListener('click', event => {
  const pick = event.target.closest('[data-thu]'), room = event.currentTarget.closest('.lop-hoc');
  if (!pick || room.classList.contains('da-dung')) return;
  const right = 'dung' in pick.dataset;
  pick.classList.add(right ? 'la-dung' : 'la-sai');
  room.classList.toggle('da-dung', right);
  room.querySelector('.lop-hoc-ket').textContent = pick.dataset.thu;
  if (right) for (const button of event.currentTarget.children) button.setAttribute('aria-disabled', 'true');
});

// Trong từng Chạm: giáo viên mở bài chiếu của đúng Chạm đang xem
const station = document.getElementById('experience-content');
station?.addEventListener('station-rendered', () => {
  const bar = station.querySelector('.station-dialog-actions');
  const id = station.querySelector('.experience-head')?.dataset.point;
  if (!bar || !id || bar.querySelector('.nut-trinh-chieu')) return;
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'icon-btn nut-trinh-chieu';
  button.dataset.mo = 'trinh-chieu';
  button.dataset.cham = id;
  button.title = 'Trình chiếu cho cả lớp';
  button.setAttribute('aria-label', 'Trình chiếu Chạm này cho cả lớp');
  button.innerHTML = icon('screen');
  bar.prepend(button);
});

// Dải đèn trên Bảng ký ức chung: chỉ tải khi người xem cuộn gần tới
const board = document.getElementById('community-board');
// Riêng kiểu dáng của nó thì tải lúc trang đang yên: thêm kiểu dáng giữa lúc đang cuộn là cả trang phải tính lại, khựng một nhịp
if (board) {
  const early = () => {
    if (performance.now() - lastScroll < 900) setTimeout(early, 700);
    else Promise.all([style('man-lon.css?v=3'), style('bien-den.css?v=3')]).catch(() => {});
  };
  const settle = () => setTimeout(early, 1500);
  document.readyState === 'complete' ? settle() : addEventListener('load', settle, { once: true });
}
if (board) new IntersectionObserver((entries, watcher) => {
  if (!entries.some(entry => entry.isIntersecting)) return;
  watcher.disconnect();
  Promise.all([import('./bien-den.js?v=3'), style('man-lon.css?v=3'), style('bien-den.css?v=3')]).then(([sea]) => sea.band(board)).catch(() => {});
}, { rootMargin: '700px 0px' }).observe(board);

// Bấm tới một phần, hoặc mở thẳng địa chỉ có #: bảng ký ức tải xong giữa chừng sẽ dài ra và đẩy phần đó đi.
// Giữ cho trang dừng đúng chỗ trong ít giây đầu; người xem tự cuộn, bấm gì hay kéo thanh cuộn thì thôi ngay.
let goal = null, goalUntil = 0, landed = false, lastScroll = 0;
const aim = hash => {
  goal = hash.length > 1 ? document.getElementById(hash.slice(1)) : null;
  goalUntil = performance.now() + 12000;
  landed = false;
};
// Còn phải cuộn bao nhiêu nữa mới tới đích (đã trừ thanh trên cùng, không vượt quá đầu và cuối trang)
const toGoal = () => {
  const page = document.documentElement;
  const gap = (parseFloat(getComputedStyle(page).scrollPaddingTop) || 0) + (parseFloat(getComputedStyle(goal).scrollMarginTop) || 0);
  const y = scrollY + goal.getBoundingClientRect().top - gap;
  return Math.max(0, Math.min(y, page.scrollHeight - innerHeight)) - scrollY;
};
const keepAim = () => {
  if (!goal || performance.now() > goalUntil || Math.abs(toGoal()) <= 4) return;
  landed = false;
  goal.scrollIntoView({ block: 'start', behavior: performance.now() - lastScroll < 200 ? 'auto' : 'instant' });
};
for (const type of ['wheel', 'touchstart', 'pointerdown', 'keydown']) {
  addEventListener(type, () => { goal = null; }, { capture: true, passive: true });
}
addEventListener('scroll', () => {
  lastScroll = performance.now();
  if (!goal) return;
  if (lastScroll > goalUntil) goal = null;
  else if (Math.abs(toGoal()) <= 4) landed = true;
  else if (landed) goal = null; // đã tới đích mà trang còn bị kéo đi: người xem muốn sang chỗ khác
}, { passive: true });
document.addEventListener('click', event => {
  const link = event.target.closest('a[href^="#"]');
  if (!link || event.defaultPrevented) return;
  aim(link.hash);
  lastScroll = performance.now();
});
if (performance.getEntriesByType('navigation')[0]?.type === 'navigate') aim(location.hash);
new ResizeObserver(() => { keepAim(); requestAnimationFrame(keepAim); }).observe(document.body);

// Hộ chiếu: cuốn sổ mới thay cho hộp chữ cũ, ngày đóng dấu ghi ngay lúc nhận huy hiệu
const loadPassport = () => Promise.all([import('./ho-chieu.js?v=3'), style('man-lon.css?v=3'), style('ho-chieu.css?v=3')]).then(([book]) => book);
const { openPassport: plainPassport, awardStamp: giveStamp, showStampAward: plainAward } = window;
window.openPassport = async () => {
  const opener = document.activeElement;
  try {
    const book = await loadPassport();
    if (experience.open) closeDialog(experience);
    if (typeof stopNarration === 'function') stopNarration();
    book.open({ opener });
  } catch (error) {
    console.warn('Không tải được cuốn sổ, mở bản chữ:', error?.message || error);
    plainPassport();
  }
};
window.awardStamp = id => {
  const justNow = giveStamp(id);
  if (justNow) passportBook(book => { book.dates[id] = new Date().toISOString(); });
  return justNow;
};
window.showStampAward = (id, justNow) => {
  plainAward(id, justNow);
  if (justNow) document.dispatchEvent(new Event('cv:huy-hieu')); // hieu-ung.js tung giấy màu
  if (state.stamps[id]) loadPassport().then(book => book.award(id, justNow)).catch(() => {});
};

// Thẻ để mở từ lâu, lúc quay lại mà web đã có bản mới thì tự tải lại, để không ai xem nhầm bản cũ.
// Không làm gì khi đang mở hộp thoại, đang nghe, hoặc còn chữ đang gõ dở.
let checkedAt = Date.now();
document.addEventListener('visibilitychange', async () => {
  if (document.hidden || Date.now() - checkedAt < 120000) return;
  checkedAt = Date.now();
  try {
    const answer = await fetch(location.pathname, { method: 'HEAD', cache: 'no-cache' });
    const newer = Date.parse(answer.headers.get('last-modified')) - Date.parse(document.lastModified) > 5000;
    const busy = document.querySelector('dialog[open], .phim, .audio-card.playing')
      || [...document.querySelectorAll('textarea, input[type="text"], input[type="search"]')].some(field => field.value.trim());
    if (answer.ok && newer && !busy) location.reload();
  } catch { /* mất mạng: cứ để nguyên trang đang xem */ }
});

const lesson = new URLSearchParams(location.search).get('trinh-chieu');
if (lesson !== null) doors['trinh-chieu']({ dataset: { cham: lesson } }).catch(error => console.warn('Không mở được trình chiếu:', error));
