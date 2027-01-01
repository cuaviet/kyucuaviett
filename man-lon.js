/* CHẠM CỬA VIỆT · Khung toàn màn hình dùng chung (trình chiếu, hộ chiếu ký ức, biển đèn ký ức)
 * Dùng <dialog> nên trình duyệt tự giữ bàn phím trong khung, và sa bàn 3D phía sau tự nghỉ.
 */
const root = document.documentElement;
const ICONS = {
  close: 'M6 6l12 12M18 6L6 18',
  back: 'M15 5l-7 7 7 7',
  next: 'M9 5l7 7-7 7',
  full: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5',
  shrink: 'M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5',
  play: 'M7 5l12 7-12 7z',
  pause: 'M8 5v14M16 5v14',
  print: 'M7 9V4h10v5M7 17H4v-7h16v7h-3M7 14h10v6H7z',
  screen: 'M3 5h18v11H3zM8 20h8M12 16v4',
};
export const icon = name => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[name]}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
// Giữ các cặp từ ghép trên cùng một dòng khi chữ lớn phải xuống dòng ("lịch sử" không bị tách thành "lịch / sử")
const PAIRS = /(Cửa Việt|lịch sử|kể chuyện|người trẻ|làng biển|ký ức|Ký ức|Thạch Hãn|câu hỏi|quê hương|giáo viên|học tập|lớp học|hình ảnh|địa phương|trải nghiệm)/g;
export const glue = text => String(text ?? '').replace(PAIRS, pair => pair.replace(' ', '\u00a0'));
export const escapeHTML = text => String(text ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

export function style(href) {
  return new Promise((done, fail) => {
    if (document.querySelector(`link[href="${href}"]`)) { done(); return; }
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = href;
    link.onload = done;
    link.onerror = () => { link.remove(); fail(new Error(href)); };
    document.head.append(link);
  });
}

// rest: tự giấu nút và con trỏ sau vài giây không động đến (hợp với trình chiếu, không hợp với hộ chiếu)
export function openStage({ className, label, opener, rest = true, onKey, onClose }) {
  const dialog = document.createElement('dialog');
  dialog.className = `man-lon ${className}`;
  dialog.setAttribute('aria-label', label);
  // Trình duyệt không cho phóng to chính thẻ dialog, nên phần được phóng to là khung bên trong.
  dialog.innerHTML = '<div class="man-lon-khung" tabindex="-1"></div>';
  const frame = dialog.firstElementChild;
  document.body.append(dialog);
  root.classList.add('co-man-lon');
  dialog.showModal();
  frame.focus({ preventScroll: true });

  let idle = 0;
  const awake = () => {
    frame.classList.remove('an-nut');
    clearTimeout(idle);
    if (rest) idle = setTimeout(() => {
      // Đang dùng bàn phím trên một nút thì không giấu nút đó đi
      if (!frame.querySelector('.man-lon-nut:focus-visible, .man-lon-nut:hover')) frame.classList.add('an-nut');
    }, 3200);
  };
  for (const type of ['pointermove', 'pointerdown', 'focusin']) frame.addEventListener(type, awake);
  awake();

  const canFull = Boolean(document.fullscreenEnabled && frame.requestFullscreen);
  const stage = {
    dialog, frame, canFull,
    get full() { return document.fullscreenElement === frame; },
    toggleFull() {
      if (!canFull) return;
      (this.full ? document.exitFullscreen() : frame.requestFullscreen({ navigationUI: 'hide' })).catch(() => {});
    },
    close() { dialog.close(); },
  };
  const keys = event => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if ([...document.querySelectorAll('dialog.man-lon')].at(-1) !== dialog) return; // khung khác đang mở đè lên
    if (event.target.matches?.('input, textarea, select') && event.key !== 'Escape') return;
    awake();
    onKey?.(event);
  };
  // Nghe ở document: nút đang chọn có thể biến mất khi lật trang, lúc đó phím không còn đi qua khung này nữa.
  document.addEventListener('keydown', keys);
  dialog.addEventListener('close', () => {
    clearTimeout(idle);
    document.removeEventListener('keydown', keys);
    if (stage.full) document.exitFullscreen().catch(() => {});
    onClose?.();
    dialog.remove();
    if (!document.querySelector('dialog.man-lon')) root.classList.remove('co-man-lon');
    if (opener?.isConnected) opener.focus({ preventScroll: true });
  }, { once: true });
  return stage;
}

/* Sổ hộ chiếu: tên, ngày mở sổ, ngày đóng từng dấu, những dấu đã xem. Chỉ nằm trên trình duyệt này. */
const BOOK = 'cham_cua_viet_ho_chieu_v1';
let shelf = null; // dùng tạm khi trình duyệt không cho lưu
export function passportBook(change) {
  let saved = shelf;
  try { saved = JSON.parse(localStorage.getItem(BOOK)) || shelf; } catch { /* Trình duyệt riêng tư */ }
  const book = {
    name: typeof saved?.name === 'string' ? saved.name.slice(0, 40) : '',
    opened: typeof saved?.opened === 'string' ? saved.opened : '',
    dates: saved?.dates && typeof saved.dates === 'object' ? saved.dates : {},
    seen: Array.isArray(saved?.seen) ? saved.seen : [],
  };
  if (change) {
    change(book);
    shelf = book;
    try { localStorage.setItem(BOOK, JSON.stringify(book)); } catch { /* Vẫn dùng được trong lần mở trang này */ }
  }
  return book;
}

/* In một trang riêng (hộ chiếu, phiếu học tập) mà không kéo theo cả trang web */
export function printPage({ title, body, css, sheets = [], wide = false }) {
  return new Promise(done => {
    const old = document.getElementById('khung-in');
    old?.remove();
    const frame = document.createElement('iframe');
    frame.id = 'khung-in';
    frame.title = title;
    frame.setAttribute('aria-hidden', 'true');
    frame.tabIndex = -1;
    frame.style.cssText = 'position:fixed;left:-300vw;top:0;border:0;width:1123px;height:1123px;opacity:0;pointer-events:none';
    frame.srcdoc = `<!doctype html><html lang="${root.lang || 'vi'}"><head><meta charset="utf-8"><base href="${escapeHTML(document.baseURI.replace(/#.*$/, ''))}">
      <title>${escapeHTML(title)}</title><style>@page{size:A4 ${wide ? 'landscape' : 'portrait'};margin:0}</style>
      ${['in-an.css?v=3', ...sheets].map(href => `<link rel="stylesheet" href="${href}">`).join('')}${css ? `<style>${css}</style>` : ''}</head><body class="${wide ? 'ngang' : 'doc'}">${body}</body></html>`;
    frame.addEventListener('load', async () => {
      const page = frame.contentWindow;
      window.dichTrang?.(page.document.body); // bản in theo đúng ngôn ngữ đang xem (language.js)
      await page.document.fonts?.ready;
      await Promise.all([...page.document.images].map(image => image.decode().catch(() => {})));
      page.focus();
      page.print();
      done();
    }, { once: true });
    document.body.append(frame);
  });
}
