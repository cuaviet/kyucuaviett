/* CHẠM CỬA VIỆT — "Bản đồ thật": bản đồ 3D từ dữ liệu Google (ảnh vệ tinh thật phủ địa hình, cùng dữ liệu Google Earth)
 * trong khung "Bản đồ ký ức".
 *
 * Hai cách lấy dữ liệu (điền một trong hai trong ban-do-config.js):
 *  - cesiumIonToken: tài khoản miễn phí Cesium ion → Google Photorealistic 3D Tiles, vẽ bằng CesiumJS (tải từ CDN).
 *  - googleMapsKey: khoá Google Maps Platform → bản đồ 3D của Google (Map3DElement).
 *
 * - 5 Chạm đặt đúng toạ độ (theo stationLocations trong app.js). Bấm ghim để đọc ngay và quay lại đúng góc nhìn.
 *   Bộ lọc chủ đề ẩn/hiện Chạm như bản đồ cũ.
 * - Trang luôn mở "Sa bàn" trước (3D hoặc 2D). Bản đồ thật chỉ được tải khi người xem bấm "Bản đồ thật"
 *   (mỗi lần tải tính một lượt trong hạn mức miễn phí), nên không tốn lượt với người chỉ xem sa bàn.
 * - Chỉ chạy khi có khoá/mã và máy có WebGL2 tăng tốc phần cứng.
 * - Bản đồ mặc định đứng yên: rê/lăn chuột hay vuốt qua chỉ cuộn trang; bấm ghim để mở Chạm, bấm bản đồ để xoay/phóng,
 *   "Xong" (Esc, hoặc rời chuột khỏi bản đồ) để khoá lại.
 * - Không tải được (mã sai, hết lượt, mất mạng): tự quay về sa bàn và báo ngắn.
 * Khi trình chiếu: thêm ?bando=thuc (luôn hiện bản đồ thật, kể cả máy không có card đồ hoạ) hoặc ?bando=saban.
 */
const CONFIG = window.CHAM_CUA_VIET_MAP || {};
const GOOGLE_KEY = String(CONFIG.googleMapsKey || '').trim();
const ION_TOKEN = String(CONFIG.cesiumIonToken || '').trim();
const PROVIDER = GOOGLE_KEY ? 'google' : ION_TOKEN ? 'cesium' : '';
const PREF = 'cham-cua-viet-ban-do';
const root = document.documentElement;
const card = document.querySelector('.map-canvas');
const forced = new URLSearchParams(location.search).get('bando');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const coarse = matchMedia('(hover: none) and (pointer: coarse)').matches;

// CesiumJS tải từ CDN, khoá đúng phiên bản và kiểm tra toàn vẹn tệp
const CESIUM_BASE = 'https://cdn.jsdelivr.net/npm/cesium@1.147.0/Build/Cesium/';
const CESIUM_JS_SRI = 'sha384-MsL9BLNAnIOaKqfaH6xNODs0FmBa4Ol8wwzL5MJ+w3w+63xjOHH0MD8x1uZoKlZg';
const CESIUM_CSS_SRI = 'sha384-ghEeMdcWWzRv/BPeUcX835vcKDGrxvROXisl/Btpv3GeekBUXTSPVcFJpI1Tcrgp';

// Toạ độ thật của 5 Chạm (theo stationLocations trong app.js)
const STATIONS = [
  { id: 1, lat: 16.90845, lng: 107.19598 },   // Cửa sông Thạch Hãn
  { id: 2, lat: 16.90801, lng: 107.18477 },   // Đài Chiến thắng Đặc công Hải quân
  { id: 3, lat: 16.90102, lng: 107.18511 },   // Cầu Cửa Việt
  { id: 4, lat: 16.89841, lng: 107.18789 },   // Cảng cá Cửa Việt
  { id: 5, lat: 16.91299, lng: 107.18657 },   // Bãi biển Cửa Việt
];
const FALLBACK = {
  1: ['Cửa Việt – cửa biển của ký ức', '#1f62f0'], 2: ['Dấu ấn lịch sử Cửa Việt', '#1f62f0'], 3: ['Người kể chuyện Cửa Việt', '#0a8f72'],
  4: ['Nhịp sống làng biển', '#0a8f72'], 5: ['Cửa Việt trong mắt người trẻ', '#0a8fc4'],
};
// Góc nhìn (độ): tilt 0 = nhìn thẳng xuống; heading 0 = nhìn về hướng Bắc.
// Toàn cảnh: nhìn từ phía Nam lên, sông Thạch Hãn chảy ngang ra biển Đông bên phải (giống góc nhìn sa bàn).
// Tâm cụm 5 Chạm. Máy tính (khung rộng): nhìn từ đất liền ra biển (hướng Đông) để chiều Bắc–Nam dài nhất của cụm
// trải ngang khung; điện thoại (khung dọc): nhìn lên hướng Bắc, nghiêng ít để các ghim không dồn vào nhau.
const CENTER = { lat: 16.9057, lng: 107.1880 };
const OVERVIEW = { ...CENTER, lat: 16.9046, range: 2350, tilt: 52, heading: 90 };
const OVERVIEW_NARROW = { ...CENTER, lng: 107.1885, range: 3320, tilt: 42, heading: 0 };
const BOUNDS = { north: 17.0, south: 16.81, east: 107.31, west: 107.07 };
const overviewFor = box => box.parentElement.clientWidth < 600 ? OVERVIEW_NARROW : OVERVIEW;
const openingView = overview => ({ ...overview, range: overview.range * 1.5, tilt: overview.tilt - 12, heading: overview.heading - 16 });

const two = n => String(n).padStart(2, '0');
const shortTitle = t => {
  const s = t.replace(/^Cửa Việt\s*[–-]\s*/u, '').replace(/\s+Cửa Việt$/u, '').replace(/^Cửa Việt\s+(?=trong\b)/u, '');
  return (s.charAt(0).toUpperCase() + s.slice(1)).normalize('NFC');
};
function stationInfo(id) {
  const pin = document.querySelector(`#map-pins .map-pin[data-id="${id}"]`);
  return {
    title: pin?.querySelector('.stop-copy strong')?.textContent.trim() || FALLBACK[id][0],
    color: pin?.style.getPropertyValue('--pin-color').trim() || FALLBACK[id][1],
  };
}
const isFiltered = id => Boolean(document.querySelector(`#map-pins .map-pin[data-id="${id}"]`)?.classList.contains('filtered'));
// Bản trước nhớ lựa chọn "Bản đồ thật" trong trình duyệt; nay lần nào cũng mở sa bàn trước nên xoá giá trị cũ
try { localStorage.removeItem(PREF); } catch { /* chế độ riêng tư */ }
function hasWebGL2(allowSoftware) {
  try {
    const gl = document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: !allowSoftware });
    if (!gl) return false;
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return true;
  } catch {
    return false;
  }
}

const CSS = `
.real-map{position:absolute;inset:0;z-index:4;overflow:hidden;border-radius:clamp(24px,1.9vw,44px);background:#0b4f9e;box-shadow:0 30px 46px -26px rgb(2 18 64/.85)}
.real-map::after{content:'';position:absolute;inset:0;z-index:6;border-radius:inherit;pointer-events:none;
  box-shadow:inset 0 2px 0 rgb(248 254 255/.9),inset 0 -2px 0 rgb(170 234 255/.7),inset 0 0 0 1.5px rgb(206 242 255/.6),inset 0 0 0 9px rgb(120 206 255/.2),inset 0 0 26px 6px rgb(40 150 255/.3)}
.real-map[hidden]{display:none!important}
.real-map gmp-map-3d,.real-map-cesium{display:block;width:100%;height:100%}
.real-map-cesium .cesium-viewer,.real-map-cesium .cesium-widget{width:100%;height:100%}
.real-map-cesium .cesium-widget-credits{font-size:10px;line-height:1.3}
.real-map-cesium .cesium-viewer-bottom{margin:0 0 6px clamp(10px,.95vw,24px)}   /* lùi khỏi góc bo để logo không bị cắt */
.real-map img{display:inline;width:auto;height:auto;max-width:none;object-fit:initial}   /* trang đặt img{width:100%}: giữ logo ghi nguồn đúng cỡ */
.real-map-loading{position:absolute;inset:0;z-index:3;display:grid;place-items:center;padding:24px;text-align:center;color:#fff;font-size:15px;font-weight:600;
  background:#0a55a5;transition:opacity .38s cubic-bezier(.22,.75,.25,1),visibility 0s linear .38s;pointer-events:none}
.real-map.is-ready .real-map-loading{opacity:0;visibility:hidden}
.real-map-shield{position:absolute;inset:0;z-index:2;touch-action:pan-y;-webkit-tap-highlight-color:transparent;cursor:default}
.real-map-shield[hidden],.real-map-done[hidden],.real-map-tip[hidden]{display:none!important}
.real-map-shield span,.real-map-tip{position:absolute;left:50%;transform:translateX(-50%);bottom:74px;box-sizing:border-box;width:max-content;max-width:calc(100% - 28px);padding:8px 16px;border-radius:22px;
  background:linear-gradient(180deg,rgb(232 250 255/.34),rgb(150 220 255/.06) 46%,rgb(150 230 255/.24)),rgb(7 70 196/.88);color:#fff;font-size:14px;font-weight:600;line-height:1.35;text-align:center;text-wrap:balance;pointer-events:none;
  box-shadow:inset 0 1.5px 0 rgb(255 255 255/.75),inset 0 0 0 1px rgb(200 240 255/.34),0 14px 24px -12px rgb(2 18 64/.85)}
.real-map-tip{z-index:5;bottom:auto;top:50%;transform:translate(-50%,-50%)}
.real-map-done{position:absolute;z-index:5;left:50%;transform:translateX(-50%);bottom:70px;border:0;border-radius:999px;padding:10px 22px;
  background:linear-gradient(180deg,#e9fcff,#a9f0ff 26%,#5cd6fb 62%,#8cebff);color:#05204b;font:inherit;font-size:14px;font-weight:700;box-shadow:inset 0 1.5px 0 #fff,0 12px 22px -10px rgb(4 34 104/.9)}
.map-mode{position:absolute;z-index:7;top:16px;right:16px;display:flex;align-items:center;gap:8px}
.map-mode-switch{display:flex;gap:2px;padding:6px;border-radius:999px;background:var(--tam-mat);-webkit-backdrop-filter:var(--tam-mo);backdrop-filter:var(--tam-mo);box-shadow:var(--tam-bong)}
.map-mode button{appearance:none;border:0;margin:0;background:transparent;color:#fff;font:inherit;font-size:clamp(13px,.74vw,16px);font-weight:600;line-height:1;
  min-height:38px;padding:0 1.1em;border-radius:999px;display:inline-flex;align-items:center;gap:7px;cursor:pointer;transition:background .2s,color .2s}
.map-mode button svg{width:16px;height:16px;flex:none}
.map-mode-switch button:hover:not(:disabled,[aria-pressed="true"]){background:rgb(210 244 255/.22)}
.map-mode-switch button[aria-pressed="true"]{background:var(--vien-mat);color:var(--muc);box-shadow:var(--vien-bong)}
.map-mode button:disabled{opacity:.45;cursor:not-allowed}
.map-mode button:focus-visible,.real-map-done:focus-visible{outline:3px solid #7de8ff;outline-offset:2px}
.map-mode-home{width:44px;height:44px;padding:0!important;justify-content:center;background:var(--vien-mat)!important;color:var(--muc)!important;
  box-shadow:var(--vien-bong)}
.map-mode-home[hidden]{display:none!important}
.map-mode-note{position:absolute;z-index:7;top:66px;right:16px;max-width:300px;margin:0;padding:9px 13px;border-radius:12px;
  background:#f1fbff;color:#05204b;font-size:13px;line-height:1.5;box-shadow:0 14px 26px -14px rgb(4 20 56/.7)}
.map-mode-note[hidden]{display:none}
/* Đang mở bản đồ thật: tấm kính do cảnh 3D vẽ nằm khuất bên dưới, nên nút dùng kính của trình duyệt */
html.real-map-on .map-mode-switch{background:var(--kinh-mat);-webkit-backdrop-filter:var(--kinh-mo);backdrop-filter:var(--kinh-mo);box-shadow:var(--kinh-vien),0 14px 26px -14px rgb(2 18 64/.85)}
html.real-map-on .map-caption{z-index:6}
html.real-map-on .world-map-tools,html.real-map-on .world-map-hint,html.real-map-on .world-map-switch,html.real-map-on .map-key{display:none!important}
@media (max-width:650px){.map-mode{top:12px;right:12px;gap:6px}.map-mode button{font-size:12px;padding:0 11px;min-height:34px}
  .map-mode-home{width:40px;height:40px}.map-mode-note{top:92px;right:12px;left:12px;max-width:none}}
@media (prefers-reduced-motion:reduce){.real-map-loading{transition:none}}
@media print{.map-mode,.real-map{display:none!important}}
`;
const ICON_GLOBE = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.6" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M3.6 12h16.8M12 3.4c2.4 2.4 3.6 5.3 3.6 8.6s-1.2 6.2-3.6 8.6c-2.4-2.4-3.6-5.3-3.6-8.6S9.6 5.8 12 3.4z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>';
const ICON_CUBE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.8 20 7.3v9.4L12 21.2l-8-4.5V7.3zM4 7.3l8 4.5 8-4.5M12 11.8v9.4" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>';
const ICON_HOME = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 11.2 12 4.5l8 6.7M6.5 9.6V19h11V9.6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';

if (PROVIDER && card && forced !== 'saban' && hasWebGL2(forced === 'thuc')) init();

function init() {
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.append(style);

  const box = document.createElement('div');
  box.className = 'real-map';
  box.hidden = true;
  box.innerHTML = '<div class="real-map-loading">Đang tải bản đồ thật của Cửa Việt…</div>';
  const bar = document.createElement('div');
  bar.className = 'map-mode';
  bar.innerHTML = `<div class="map-mode-switch" role="group" aria-label="Kiểu bản đồ">
      <button type="button" data-mode="sa-ban" aria-pressed="false" title="Sa bàn minh hoạ">${ICON_CUBE}<span>Sa bàn</span></button>
      <button type="button" data-mode="thuc" aria-pressed="false" title="Ảnh vệ tinh thật (dữ liệu Google), xem 3D">${ICON_GLOBE}<span>Bản đồ thật</span></button>
    </div>
    <button type="button" class="map-mode-home" aria-label="Về toàn cảnh Cửa Việt" title="Về toàn cảnh" hidden>${ICON_HOME}</button>`;
  const note = document.createElement('p');
  note.className = 'map-mode-note';
  note.setAttribute('role', 'status');
  note.hidden = true;
  card.append(box, bar, note);

  const switchButtons = [...bar.querySelectorAll('[data-mode]')];
  const realButton = bar.querySelector('[data-mode="thuc"]');
  const homeButton = bar.querySelector('.map-mode-home');
  // Dòng chú thích dưới bản đồ: sa bàn là minh hoạ, còn bản đồ thật đặt Chạm theo toạ độ thực tế
  const footnote = [...(document.querySelector('.map-footnote span')?.childNodes || [])].find(n => n.nodeType === Node.TEXT_NODE && n.textContent.trim());
  const footnoteText = footnote?.textContent || '';
  // Mặc định mở sa bàn; ?bando=thuc (khi trình chiếu) mở thẳng bản đồ thật
  let mode = forced === 'thuc' ? 'thuc' : 'sa-ban';
  let near = false, seen = false, failed = false, view = null, creating = null, noteTimer = 0;
  const isVisible = () => seen && mode === 'thuc' && !failed;
  const isActive = () => isVisible() && !document.hidden && !document.querySelector('dialog[open]');
  const syncActive = () => view?.setActive(isActive());
  const open = s => clickPin(s.id, realButton);

  function report() {
    document.dispatchEvent(new CustomEvent('cv:mapvisible', { detail: { visible: isVisible() } }));
    syncActive();
  }

  function setMode(next) {
    mode = next;
    const real = mode === 'thuc' && !failed;
    root.classList.toggle('real-map-on', real);
    box.hidden = !real;
    homeButton.hidden = !real;
    if (footnote) footnote.textContent = real ? ' Ảnh vệ tinh và bản đồ 3D © Google; các Chạm đặt theo toạ độ thực tế.' : footnoteText;
    for (const b of switchButtons) b.setAttribute('aria-pressed', String(b.dataset.mode === (real ? 'thuc' : 'sa-ban')));
    document.dispatchEvent(new CustomEvent('cv:mapmode', { detail: { real } }));
    report();
    if (real && near) ensureMap();
    if (!real) view?.relax?.();
  }
  for (const b of switchButtons) b.addEventListener('click', () => setMode(b.dataset.mode));
  homeButton.addEventListener('click', () => view?.home());

  function fail(reason) {
    if (failed) return;
    failed = true;
    const why = reason?.message || (reason?.statusCode ? `HTTP ${reason.statusCode} ${reason.response?.message || ''}` : String(reason));
    console.warn('Bản đồ thật chưa tải được, trang dùng sa bàn:', why);
    realButton.disabled = true;
    realButton.title = 'Bản đồ thật tạm thời chưa tải được';
    setMode('sa-ban');
    note.textContent = 'Bản đồ thật tạm thời chưa tải được (có thể đã hết lượt dùng miễn phí). Trang đang hiện sa bàn.';
    note.hidden = false;
    clearTimeout(noteTimer);
    noteTimer = setTimeout(() => { note.hidden = true; }, 9000);
  }

  // Tải khi gần khung nhìn, nghỉ khi khuất hoặc khi người xem đang đọc trong hộp thoại.
  const dialogs = new MutationObserver(syncActive);
  for (const dialog of document.querySelectorAll('dialog')) dialogs.observe(dialog, { attributes: true, attributeFilter: ['open'] });
  document.addEventListener('visibilitychange', syncActive);
  new IntersectionObserver(entries => { seen = entries.some(e => e.isIntersecting); report(); }).observe(card);
  new IntersectionObserver(entries => {
    near = entries.some(e => e.isIntersecting);
    if (near && mode === 'thuc' && !failed) ensureMap();
    if (!near) view?.relax?.();
  }, { rootMargin: '150px 0px' }).observe(card);

  function ensureMap() {
    if (view || creating || failed) return;
    const ctx = { box, fail, isFailed: () => failed, isActive, open };
    creating = (PROVIDER === 'google' ? createGoogleMap(ctx) : createCesiumMap(ctx))
      .then(created => { view = created; report(); })
      .catch(fail);
  }

  setMode(mode);
}

function onFiltersChange(callback) {
  const pins = document.getElementById('map-pins');
  if (pins) new MutationObserver(callback).observe(pins, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
}

/* ================================================================ Cesium ion + Google Photorealistic 3D Tiles */
function loadCesium() {
  if (window.Cesium) return Promise.resolve(window.Cesium);
  window.CESIUM_BASE_URL = CESIUM_BASE;
  const css = document.createElement('link');
  css.rel = 'stylesheet';
  css.href = CESIUM_BASE + 'Widgets/widgets.css';
  css.integrity = CESIUM_CSS_SRI;
  css.crossOrigin = 'anonymous';
  document.head.append(css);
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Hết thời gian chờ CesiumJS')), 45000);
    const script = document.createElement('script');
    script.src = CESIUM_BASE + 'Cesium.js';
    script.integrity = CESIUM_JS_SRI;
    script.crossOrigin = 'anonymous';
    script.async = true;
    script.onload = () => { clearTimeout(timer); window.Cesium ? resolve(window.Cesium) : reject(new Error('CesiumJS không khởi tạo được')); };
    script.onerror = () => { clearTimeout(timer); reject(new Error('Không tải được CesiumJS')); };
    document.head.append(script);
  });
}

// Ghim Chạm: vòng tròn màu chủ đề, số Chạm, mũi nhọn chỉ xuống đúng vị trí (vẽ 2x cho màn hình nét)
function pinCanvas(label, color) {
  const c = document.createElement('canvas');
  c.width = 92; c.height = 116;
  const g = c.getContext('2d');
  g.shadowColor = 'rgba(8,30,38,.38)'; g.shadowBlur = 10; g.shadowOffsetY = 3;
  g.beginPath();
  g.moveTo(46, 110); g.lineTo(31, 76); g.lineTo(61, 76); g.closePath();
  g.fillStyle = '#ffffff'; g.fill();
  g.beginPath(); g.arc(46, 44, 36, 0, Math.PI * 2); g.fillStyle = '#ffffff'; g.fill();
  g.shadowColor = 'transparent';
  g.beginPath(); g.arc(46, 44, 30, 0, Math.PI * 2); g.fillStyle = color; g.fill();
  g.fillStyle = '#ffffff';
  g.font = '700 27px "Be Vietnam Pro", system-ui, sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(label, 46, 45);
  return c;
}

// Tên Chạm trong viên kính bo tròn, cùng kiểu với nhãn trên sa bàn (vẽ 2x). Quanh viên kính chừa 12 điểm cho bóng đổ
const NAME_AIR = 12;
function nameCanvas(text) {
  const c = document.createElement('canvas'), g = c.getContext('2d'), font = '600 27px "Be Vietnam Pro", system-ui, sans-serif';
  g.font = font;
  const w = Math.ceil(g.measureText(text).width) + 54, h = 62, top = NAME_AIR, left = NAME_AIR;
  c.width = w + NAME_AIR * 2; c.height = h + NAME_AIR * 2;
  const pill = inset => {
    const r = h / 2 - inset;
    g.beginPath();
    g.arc(left + h / 2, top + h / 2, r, Math.PI / 2, Math.PI * 1.5);
    g.arc(left + w - h / 2, top + h / 2, r, -Math.PI / 2, Math.PI / 2);
    g.closePath();
  };
  const shade = stops => { const s = g.createLinearGradient(0, top, 0, top + h); stops.forEach(([at, color]) => s.addColorStop(at, color)); return s; };
  g.shadowColor = 'rgba(2,18,64,.55)'; g.shadowBlur = 10; g.shadowOffsetY = 4;
  pill(0); g.fillStyle = shade([[0, '#4f9cf6'], [0.4, '#1261dc'], [1, '#0a4cc2']]); g.fill();
  g.shadowColor = 'transparent';
  pill(1.5); g.lineWidth = 3; g.strokeStyle = shade([[0, 'rgba(244,253,255,.95)'], [0.5, 'rgba(190,235,255,.34)'], [1, 'rgba(176,234,255,.8)']]); g.stroke();
  g.font = font; g.textBaseline = 'middle'; g.fillStyle = '#ffffff';
  g.fillText(text, left + 27, top + h / 2 + 1.5);
  return c;
}

async function createCesiumMap({ box, fail, isFailed, isActive, open }) {
  const C = await loadCesium();
  if (isFailed()) return null;
  C.Ion.defaultAccessToken = ION_TOKEN;
  const holder = document.createElement('div');
  holder.className = 'real-map-cesium';
  box.append(holder);
  const viewer = new C.Viewer(holder, {
    globe: false, baseLayerPicker: false, geocoder: false, homeButton: false, sceneModePicker: false, navigationHelpButton: false,
    animation: false, timeline: false, fullscreenButton: false, infoBox: false, selectionIndicator: false,
    requestRenderMode: true, maximumRenderTimeChange: Infinity, useBrowserRecommendedResolution: false, msaaSamples: coarse ? 1 : 2,
  });
  viewer.resolutionScale = Math.min(1, (coarse ? 1.7 : 1.35) / (window.devicePixelRatio || 1));
  viewer.scene.fog.enabled = true;   // ô ảnh ở xa tải thô hơn, đỡ nặng
  viewer.cesiumWidget.showErrorPanel = (title, message, error) => fail(`${title} ${error?.message || message || ''}`);
  box.__viewer = viewer;   // để kiểm thử tự động tìm vị trí ghim trên màn hình
  const scene = viewer.scene;
  const controller = scene.screenSpaceCameraController;
  controller.minimumZoomDistance = 120;
  controller.maximumZoomDistance = 40000;

  const tileset = await C.createGooglePhotorealistic3DTileset({ onlyUsingWithGoogleGeocoder: true }, {
    cacheBytes: (coarse ? 192 : 512) * 1024 * 1024,
    maximumCacheOverflowBytes: (coarse ? 96 : 256) * 1024 * 1024,
    maximumScreenSpaceError: coarse ? 22 : 16,
    dynamicScreenSpaceError: true,
  });
  if (isFailed()) { viewer.destroy(); return null; }
  // Ảnh vệ tinh vốn hơi tối và xám: nâng sáng, thêm màu, cho vùng nước sẫm ngả xanh. Chỉ đổi lớp ảnh, ghim và tên giữ nguyên.
  tileset.customShader = new C.CustomShader({
    lightingModel: C.LightingModel.UNLIT,
    fragmentShaderText: `void fragmentMain(FragmentInput fsInput, inout czm_modelMaterial material) {
      vec3 c = pow(max(material.diffuse, vec3(0.0)), vec3(0.85)) * 1.13;
      float grey = dot(c, vec3(0.2126, 0.7152, 0.0722));
      c = mix(vec3(grey), c, 1.34);
      c += vec3(-0.006, 0.018, 0.07) * (1.0 - smoothstep(0.0, 0.12, grey));
      float sea = clamp((c.b - max(c.r, c.g)) * 4.0, 0.0, 1.0);   // biển xa xanh tím ngả về xanh ngọc
      c *= mix(vec3(1.0), vec3(0.3, 1.5, 1.04), sea);
      material.diffuse = clamp(c, 0.0, 1.0);
    }`,
  });
  scene.primitives.add(tileset);
  let loadedTiles = 0, failedTiles = 0;
  tileset.tileLoad.addEventListener(() => { loadedTiles++; });
  tileset.tileFailed.addEventListener(() => {
    failedTiles++;
    if (!loadedTiles && failedTiles > 6) fail('Không tải được dữ liệu 3D (có thể đã hết lượt trong tháng)');
  });

  // Máy quay: nhìn vào một điểm theo hướng, độ nghiêng (0 = nhìn thẳng xuống) và khoảng cách
  const toRad = C.Math.toRadians;
  const sphereAt = (lat, lng) => new C.BoundingSphere(C.Cartesian3.fromDegrees(lng, lat, 0), 1);
  const offset = (heading, tilt, range) => new C.HeadingPitchRange(toRad(heading), toRad(tilt - 90), range);
  const flyTo = (p, seconds) => viewer.camera.flyToBoundingSphere(sphereAt(p.lat, p.lng), {
    offset: offset(p.heading, p.tilt, p.range), duration: reduceMotion.matches || !isActive() ? 0 : seconds,
  });
  // Khung hẹp (điện thoại): lùi xa hơn và lệch tâm sang Đông để tên Chạm (nằm bên phải ghim) không bị cắt mép
  const overview = () => overviewFor(box);
  flyTo(reduceMotion.matches ? overview() : openingView(overview()), 0);

  // Mở góc nhìn toàn cảnh khi lớp ảnh đầu tiên đã tải xong.
  let introDone = false;
  const intro = () => {
    if (introDone) return;
    introDone = true;
    box.classList.add('is-ready');
    flyTo(overview(), 1.25);
  };
  tileset.initialTilesLoaded.addEventListener(intro);
  setTimeout(intro, 8000);

  // 5 Chạm. Ghim đặt ở độ cao cố định đo từ mặt đất 3D (không bám động theo ô ảnh: khi bay gần rồi bay xa,
  // ô ảnh tải lại làm ghim bám sai độ cao và biến mất)
  const pins = [], names = [], nameWidth = [];
  for (const s of STATIONS) {
    const { title, color } = stationInfo(s.id), name = nameCanvas(shortTitle(title));
    nameWidth.push(name.width / 2 - NAME_AIR);
    names.push(viewer.entities.add({
      id: `cham-${s.id}-ten`,
      position: C.Cartesian3.fromDegrees(s.lng, s.lat, 0),
      billboard: { image: name, scale: 0.5, disableDepthTestDistance: Number.POSITIVE_INFINITY },
    }));
    pins.push(viewer.entities.add({
      id: `cham-${s.id}`,
      name: `Chạm ${two(s.id)}: ${title}`,
      position: C.Cartesian3.fromDegrees(s.lng, s.lat, 0),
      billboard: {
        image: pinCanvas(two(s.id), color), scale: 0.5, verticalOrigin: C.VerticalOrigin.BOTTOM,
        disableDepthTestDistance: Number.POSITIVE_INFINITY,
      },
    }));
  }
  // Đo lại độ cao mặt đất tại 5 Chạm mỗi khi các ô ảnh của góc nhìn hiện tại đã tải xong (rẻ: 5 lần đo)
  const measured = new Map();
  const placePins = () => {
    if (!scene.sampleHeightSupported) return;
    let moved = false;
    STATIONS.forEach((s, i) => {
      let h;
      try { h = scene.sampleHeight(C.Cartographic.fromDegrees(s.lng, s.lat), [...pins, ...names]); } catch { h = undefined; }
      if (!Number.isFinite(h) || Math.abs(h - (measured.get(s.id) ?? Infinity)) < 0.5) return;
      measured.set(s.id, h);
      pins[i].position = names[i].position = C.Cartesian3.fromDegrees(s.lng, s.lat, h);
      moved = true;
    });
    if (moved) scene.requestRender();
  };
  tileset.allTilesLoaded.addEventListener(() => setTimeout(() => { placePins(); arrangeLabels(); }, 0));   // đo ngoài vòng vẽ

  // Tên Chạm: ưu tiên bên phải ghim; không vừa khung thì bên trái; vẫn chồng tên khác thì xuống dưới ghim
  const toWindow = (C.SceneTransforms.worldToWindowCoordinates || C.SceneTransforms.wgs84ToWindowCoordinates).bind(C.SceneTransforms);
  const SPOTS = {
    right: { h: 'LEFT', v: 'CENTER', off: [12, -36], box: (x, y, w) => [x + 18, y - 52, x + 18 + w, y - 20] },
    left: { h: 'RIGHT', v: 'CENTER', off: [-12, -36], box: (x, y, w) => [x - 18 - w, y - 52, x - 18, y - 20] },
    below: { h: 'CENTER', v: 'TOP', off: [0, -2], box: (x, y, w) => [x - w / 2, y + 4, x + w / 2, y + 35] },
    belowLeft: { h: 'RIGHT', v: 'TOP', off: [22, -2], box: (x, y, w) => [x + 16 - w, y + 4, x + 16, y + 35] },
    belowRight: { h: 'LEFT', v: 'TOP', off: [-22, -2], box: (x, y, w) => [x - 16, y + 4, x - 16 + w, y + 35] },
  };
  const ORDER = ['right', 'left', 'below', 'belowLeft', 'belowRight'];
  function arrangeLabels() {
    const W = scene.canvas.clientWidth, H = scene.canvas.clientHeight, now = C.JulianDate.now();
    const placed = [], items = [];
    for (const [i, e] of pins.entries()) {
      if (!e.show) continue;
      const pos = toWindow(scene, e.position.getValue(now));
      if (!pos) continue;
      items.push({ e, sign: names[i].billboard, x: pos.x, y: pos.y, w: nameWidth[i] });
      placed.push([pos.x - 14, pos.y - 58, pos.x + 14, pos.y]);   // chính các ghim
    }
    const hits = b => placed.some(o => b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1]);
    let changed = false;
    for (const it of items.sort((a, b) => a.x - b.x)) {
      const fits = b => b[0] >= 4 && b[2] <= W - 4 && b[1] >= 0 && b[3] <= H;
      const choice = ORDER.find(k => { const b = SPOTS[k].box(it.x, it.y, it.w); return fits(b) && !hits(b); })
        || ORDER.find(k => fits(SPOTS[k].box(it.x, it.y, it.w))) || 'right';
      placed.push(SPOTS[choice].box(it.x, it.y, it.w));
      if (it.e.__spot === choice) continue;
      it.e.__spot = choice;
      const sp = SPOTS[choice];
      it.sign.horizontalOrigin = C.HorizontalOrigin[sp.h];
      it.sign.verticalOrigin = C.VerticalOrigin[sp.v];
      it.sign.pixelOffset = new C.Cartesian2(sp.off[0], sp.off[1]);
      changed = true;
    }
    if (changed) scene.requestRender();
  }
  viewer.camera.moveEnd.addEventListener(arrangeLabels);
  const syncFilters = () => {
    STATIONS.forEach((s, i) => { pins[i].show = names[i].show = !isFiltered(s.id); });
    scene.requestRender();
  };
  onFiltersChange(syncFilters);
  syncFilters();

  // Tìm Chạm dưới con trỏ theo vị trí chiếu của ghim và tên trên màn hình. Nhanh hơn đọc lại từ card đồ hoạ,
  // và không bỏ lỡ cú bấm đầu tiên ngay sau khi đổi bộ lọc.
  const stationAt = (x, y, slack = 3) => {
    const now = C.JulianDate.now();
    let best = null, nearest = Infinity;
    pins.forEach((pin, i) => {
      const p = pin.show && toWindow(scene, pin.position.getValue(now));
      if (!p) return;
      const [left, top, right, bottom] = SPOTS[pin.__spot || 'right'].box(p.x, p.y, nameWidth[i]);
      const onPin = Math.abs(x - p.x) <= 18 + slack && y >= p.y - 55 - slack && y <= p.y + slack;
      const onName = x >= left - slack && x <= right + slack && y >= top - slack && y <= bottom + slack;
      if (!onPin && !onName) return;
      const away = onPin ? Math.hypot(x - p.x, y - p.y + 36) : 18 + Math.abs(y - (top + bottom) / 2);
      if (away < nearest) { nearest = away; best = STATIONS[i]; }
    });
    return best;
  };
  const handler = new C.ScreenSpaceEventHandler(scene.canvas);
  handler.setInputAction(e => {
    if (!introDone) return;
    const s = stationAt(e.position.x, e.position.y, coarse ? 12 : 3);
    if (s) open(s);
  }, C.ScreenSpaceEventType.LEFT_CLICK);
  // Bản đồ không trôi tiếp sau khi thả chuột/ngón tay (đỡ cảm giác "dính")
  controller.inertiaSpin = 0; controller.inertiaTranslate = 0; controller.inertiaZoom = 0;

  // Mặc định bản đồ "khoá": rê chuột, lăn chuột, vuốt qua bản đồ đều chỉ cuộn trang như bình thường; bấm ghim để mở Chạm.
  // Bấm vào chỗ khác trên bản đồ để mở khoá (xoay, kéo, phóng to); "Xong", phím Esc hoặc rời chuột khỏi bản đồ để khoá lại.
  const shield = document.createElement('div');
  shield.className = 'real-map-shield';
  shield.innerHTML = `<span>${coarse ? 'Chạm ghim để mở · chạm bản đồ để xoay, phóng to' : 'Bấm ghim để mở Chạm · bấm vào bản đồ để xoay, phóng to'}</span>`;
  const doneButton = document.createElement('button');
  doneButton.type = 'button';
  doneButton.className = 'real-map-done';
  doneButton.textContent = coarse ? 'Xong' : 'Xong (Esc)';
  doneButton.hidden = true;
  box.append(shield, doneButton);
  const lock = () => { shield.hidden = false; doneButton.hidden = true; };
  const unlock = () => { shield.hidden = true; doneButton.hidden = false; };
  const pointAt = e => { const r = scene.canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  shield.addEventListener('click', e => {
    if (!introDone) return;
    const s = stationAt(...pointAt(e), coarse ? 14 : 4);
    if (s) open(s); else unlock();
  });
  if (!coarse) {
    let frame = 0, last = null;
    shield.addEventListener('pointermove', e => {
      if (!introDone || e.pointerType !== 'mouse') return;
      last = e;
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        shield.style.cursor = last && stationAt(...pointAt(last), 4) ? 'pointer' : '';
      });
    }, { passive: true });
    shield.addEventListener('pointerleave', () => { last = null; shield.style.cursor = ''; });
    box.addEventListener('mouseleave', lock);
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && !doneButton.hidden) lock(); });
  }
  doneButton.addEventListener('click', lock);

  return {
    home: () => flyTo(overview(), 0.95),
    relax: lock,
    setActive: on => {
      if (viewer.useDefaultRenderLoop === on) return;
      viewer.useDefaultRenderLoop = on;
      if (on) scene.requestRender();
      else viewer.camera.cancelFlight();
    },
  };
}

/* ================================================================ Khoá Google Maps Platform (Map3DElement) */
// Google chỉ báo lỗi khoá/hết lượt bằng console.error ("Google Maps JavaScript API error: OverQuotaMapError"…)
// và hiện ô "Đã xảy ra lỗi" trong bản đồ: bắt lời báo đó để quay về sa bàn thay vì để ô lỗi.
function watchGoogleErrors(fail) {
  const original = console.error;
  console.error = function (...args) {
    const text = args.map(a => (typeof a === 'string' ? a : a?.message || '')).join(' ');
    const code = /Google Maps JavaScript API error:\s*(\w+)/.exec(text)?.[1];
    if (code) fail(code);
    return original.apply(this, args);
  };
}
function loadGoogle(fail) {
  return new Promise((resolve, reject) => {
    if (window.google?.maps?.importLibrary) { resolve(); return; }
    const timer = setTimeout(() => reject(new Error('Hết thời gian chờ Google Maps')), 25000);
    window.__chamCuaVietMapsReady = () => { clearTimeout(timer); resolve(); };
    window.gm_authFailure = () => fail('Khoá Google Maps không dùng được (gm_authFailure)');
    watchGoogleErrors(fail);
    const script = document.createElement('script');
    const params = new URLSearchParams({ key: GOOGLE_KEY, v: 'weekly', libraries: 'maps3d,marker', language: 'vi', region: 'VN', loading: 'async', callback: '__chamCuaVietMapsReady' });
    script.src = `https://maps.googleapis.com/maps/api/js?${params}`;
    script.async = true;
    script.onerror = () => { clearTimeout(timer); reject(new Error('Không tải được Google Maps')); };
    document.head.append(script);
  });
}
async function createGoogleMap({ box, fail, isFailed, isActive, open }) {
  await loadGoogle(fail);
  if (isFailed()) return null;
  const maps3d = await google.maps.importLibrary('maps3d');
  let PinElement = null;
  try { ({ PinElement } = await google.maps.importLibrary('marker')); } catch { /* dùng ghim mặc định */ }
  const { Map3DElement, Marker3DInteractiveElement } = maps3d;
  const camera = p => ({ center: { lat: p.lat, lng: p.lng, altitude: 0 }, range: p.range, tilt: p.tilt, heading: p.heading });
  const overview = () => overviewFor(box);
  const map = new Map3DElement({
    ...camera(reduceMotion.matches ? overview() : openingView(overview())),
    mode: maps3d.MapMode?.HYBRID ?? 'HYBRID',
    gestureHandling: maps3d.GestureHandling?.COOPERATIVE ?? 'COOPERATIVE',
    bounds: BOUNDS,
    maxAltitude: 40000,
    description: 'Bản đồ 3D Cửa Việt từ ảnh vệ tinh của Google, có 5 điểm Chạm',
  });
  map.addEventListener('gmp-error', () => fail('Bản đồ 3D không khởi tạo được (gmp-error)'));
  const flyTo = (p, ms) => {
    if (reduceMotion.matches || !isActive()) {
      map.stopCameraAnimation?.();
      Object.assign(map, camera(p));
    } else map.flyCameraTo({ endCamera: camera(p), durationMillis: ms });
  };

  let introDone = false;
  const intro = () => {
    if (introDone) return;
    introDone = true;
    box.classList.add('is-ready');
    flyTo(overview(), 1250);
  };
  map.addEventListener('gmp-steadychange', event => { if (event.isSteady) intro(); });
  setTimeout(intro, 7000);

  const markers = new Map();
  for (const s of STATIONS) {
    const { title, color } = stationInfo(s.id);
    const marker = new Marker3DInteractiveElement({
      position: { lat: s.lat, lng: s.lng, altitude: 55 },
      altitudeMode: 'RELATIVE_TO_GROUND',
      extruded: true,
      label: `${two(s.id)} · ${shortTitle(title)}`,
    });
    if (PinElement) {
      try {
        const glyph = new PinElement({ background: color, borderColor: '#ffffff', glyphColor: '#ffffff', glyph: two(s.id), scale: 1.35 });
        const template = document.createElement('template');
        template.content.append(glyph.element || glyph);
        marker.append(template);
      } catch { /* giữ ghim mặc định */ }
    }
    marker.addEventListener('gmp-click', () => { if (introDone) open(s); });
    map.append(marker);
    markers.set(s.id, marker);
  }
  const syncFilters = () => {
    for (const [id, marker] of markers) {
      const hide = isFiltered(id);
      if (hide && marker.isConnected) marker.remove();
      else if (!hide && !marker.isConnected) map.append(marker);
    }
  };
  onFiltersChange(syncFilters);
  box.append(map);
  return {
    home: () => flyTo({ ...overview(), heading: map.heading || 0 }, 950),
    setActive: on => { if (!on) map.stopCameraAnimation?.(); },
  };
}

function clickPin(id, opener) {
  if (typeof window.openPoint === 'function') { window.openPoint(id, 0, opener); return; }
  const pin = document.querySelector(`#map-pins .map-pin[data-id="${id}"]`);
  if (pin && !pin.disabled) { pin.click(); return; }
  const temp = document.createElement('button');
  temp.dataset.action = 'open-point';
  temp.dataset.id = String(id);
  temp.hidden = true;
  document.body.append(temp);
  temp.click();
  temp.remove();
}
