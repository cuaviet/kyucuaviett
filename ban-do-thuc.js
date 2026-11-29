/* CHẠM CỬA VIỆT — "Bản đồ thật": bản đồ 3D Google (ảnh vệ tinh thật phủ địa hình, cùng dữ liệu Google Earth)
 * trong khung "Bản đồ ký ức".
 *
 * - 5 Chạm đặt đúng toạ độ (theo stationLocations trong app.js). Bấm một Chạm: máy quay bay tới rồi mở Chạm,
 *   đóng Chạm thì bay về toàn cảnh. Bộ lọc chủ đề ẩn/hiện Chạm như bản đồ cũ.
 * - Nút "Sa bàn" quay về sa bàn minh hoạ (3D hoặc 2D); lựa chọn được nhớ trong trình duyệt.
 * - Chỉ chạy khi có khoá trong ban-do-config.js và máy có WebGL2 tăng tốc phần cứng.
 *   Google Maps chỉ được tải khi người xem cuộn tới gần khung bản đồ (mỗi lần xem trang tính một lượt tải bản đồ).
 * - Không tải được (khoá sai, hết lượt dùng trong ngày, mất mạng): tự quay về sa bàn và báo ngắn.
 * Khi trình chiếu: thêm ?bando=thuc (luôn hiện bản đồ thật, kể cả máy không có card đồ hoạ) hoặc ?bando=saban.
 */
const KEY = String(window.CHAM_CUA_VIET_MAP?.googleMapsKey || '').trim();
const PREF = 'cham-cua-viet-ban-do';
const root = document.documentElement;
const card = document.querySelector('.map-canvas');
const forced = new URLSearchParams(location.search).get('bando');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');

// Toạ độ thật của 5 Chạm (theo stationLocations trong app.js)
const STATIONS = [
  { id: 1, lat: 16.90845, lng: 107.19598 },   // Cửa sông Thạch Hãn
  { id: 2, lat: 16.90801, lng: 107.18477 },   // Đài Chiến thắng Đặc công Hải quân
  { id: 3, lat: 16.90102, lng: 107.18511 },   // Cầu Cửa Việt
  { id: 4, lat: 16.89841, lng: 107.18789 },   // Cảng cá Cửa Việt
  { id: 5, lat: 16.91299, lng: 107.18657 },   // Bãi biển Cửa Việt
];
const FALLBACK = {
  1: ['Cửa Việt – cửa biển của ký ức', '#a65b43'], 2: ['Dấu ấn lịch sử Cửa Việt', '#a65b43'], 3: ['Người kể chuyện Cửa Việt', '#55754c'],
  4: ['Nhịp sống làng biển', '#55754c'], 5: ['Cửa Việt trong mắt người trẻ', '#287e87'],
};
// Toàn cảnh: nhìn từ phía Nam lên, sông Thạch Hãn chảy ngang ra biển Đông bên phải (giống góc nhìn sa bàn)
const CENTER = { lat: 16.9056, lng: 107.1902, altitude: 0 };
const OVERVIEW = { center: CENTER, range: 3400, tilt: 58, heading: 0 };
const START = { center: CENTER, range: 16000, tilt: 10, heading: -35 };
const BOUNDS = { north: 17.0, south: 16.81, east: 107.31, west: 107.07 };

const two = n => String(n).padStart(2, '0');
const shortTitle = t => {
  const s = t.replace(/^Cửa Việt\s*[–-]\s*/u, '').replace(/\s+Cửa Việt$/u, '').replace(/^Cửa Việt\s+(?=trong\b)/u, '');
  return s.charAt(0).toUpperCase() + s.slice(1);
};
function readPref() { try { return localStorage.getItem(PREF); } catch { return null; } }
function writePref(value) { try { localStorage.setItem(PREF, value); } catch { /* chế độ riêng tư */ } }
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
.real-map{position:absolute;inset:0;z-index:4;overflow:hidden;border-radius:inherit;background:#0f3a46}
.real-map[hidden]{display:none!important}
.real-map gmp-map-3d{display:block;width:100%;height:100%}
.real-map-loading{position:absolute;inset:0;display:grid;place-items:center;padding:24px;text-align:center;color:#e7f3f1;font-size:14px;letter-spacing:.2px;
  background:radial-gradient(ellipse at 50% 40%,#1f5d6a,#0f3a46 70%);transition:opacity .8s ease;pointer-events:none}
.real-map.is-ready .real-map-loading{opacity:0}
.map-mode{position:absolute;z-index:7;top:16px;right:16px;display:flex;align-items:center;gap:8px}
.map-mode-switch{display:flex;gap:2px;padding:4px;border-radius:999px;background:rgb(255 255 255/.9);
  box-shadow:0 8px 22px rgb(13 52 62/.18),inset 0 0 0 1px rgb(255 255 255/.75);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px)}
.map-mode button{appearance:none;border:0;margin:0;background:transparent;color:#173d49;font:inherit;font-size:13px;font-weight:600;line-height:1;
  min-height:36px;padding:0 14px;border-radius:999px;display:inline-flex;align-items:center;gap:7px;cursor:pointer;transition:background .2s,color .2s}
.map-mode button svg{width:16px;height:16px;flex:none}
.map-mode-switch button[aria-pressed="true"]{background:#14505c;color:#fff}
.map-mode button:disabled{opacity:.45;cursor:not-allowed}
.map-mode button:focus-visible{outline:2px solid #14505c;outline-offset:2px}
.map-mode-home{width:44px;height:44px;padding:0!important;justify-content:center;background:rgb(255 255 255/.9)!important;
  box-shadow:0 8px 22px rgb(13 52 62/.18),inset 0 0 0 1px rgb(255 255 255/.75)}
.map-mode-home[hidden]{display:none!important}
.map-mode-note{position:absolute;z-index:7;top:66px;right:16px;max-width:300px;margin:0;padding:9px 13px;border-radius:12px;
  background:rgb(255 255 255/.94);color:#173d49;font-size:12px;line-height:1.45;box-shadow:0 8px 22px rgb(13 52 62/.18)}
.map-mode-note[hidden]{display:none}
html.real-map-on .map-caption{z-index:6}
html.real-map-on .world-map-tools,html.real-map-on .world-map-hint,html.real-map-on .world-map-switch,html.real-map-on .map-key{display:none!important}
@media (max-width:650px){.map-mode{top:12px;right:12px;gap:6px}.map-mode button{font-size:12px;padding:0 11px;min-height:34px}
  .map-mode-home{width:40px;height:40px}.map-mode-note{top:58px;right:12px;left:12px;max-width:none}}
@media (prefers-reduced-transparency:reduce){.map-mode-switch,.map-mode-home{-webkit-backdrop-filter:none;backdrop-filter:none;background:#fff!important}}
@media print{.map-mode,.real-map{display:none!important}}
`;
const ICON_GLOBE = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.6" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M3.6 12h16.8M12 3.4c2.4 2.4 3.6 5.3 3.6 8.6s-1.2 6.2-3.6 8.6c-2.4-2.4-3.6-5.3-3.6-8.6S9.6 5.8 12 3.4z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>';
const ICON_CUBE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.8 20 7.3v9.4L12 21.2l-8-4.5V7.3zM4 7.3l8 4.5 8-4.5M12 11.8v9.4" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>';
const ICON_HOME = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 11.2 12 4.5l8 6.7M6.5 9.6V19h11V9.6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';

if (KEY && card && forced !== 'saban' && hasWebGL2(forced === 'thuc')) init();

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
      <button type="button" data-mode="thuc" aria-pressed="false" title="Ảnh vệ tinh thật của Google, xem 3D">${ICON_GLOBE}<span>Bản đồ thật</span></button>
      <button type="button" data-mode="sa-ban" aria-pressed="false" title="Sa bàn minh hoạ">${ICON_CUBE}<span>Sa bàn</span></button>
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
  let mode = forced === 'thuc' ? 'thuc' : readPref() === 'sa-ban' ? 'sa-ban' : 'thuc';
  let near = false, failed = false, map = null, creating = null, noteTimer = 0;

  function setMode(next, remember) {
    mode = next;
    if (remember) writePref(next);
    const real = mode === 'thuc' && !failed;
    root.classList.toggle('real-map-on', real);
    box.hidden = !real;
    homeButton.hidden = !real;
    if (footnote) footnote.textContent = real ? ' Ảnh vệ tinh và bản đồ 3D © Google; các Chạm đặt theo toạ độ thực tế.' : footnoteText;
    for (const b of switchButtons) b.setAttribute('aria-pressed', String(b.dataset.mode === (real ? 'thuc' : 'sa-ban')));
    document.dispatchEvent(new CustomEvent('cv:mapmode', { detail: { real } }));
    if (real && near) ensureMap();
  }
  for (const b of switchButtons) b.addEventListener('click', () => setMode(b.dataset.mode, true));
  homeButton.addEventListener('click', () => map?.flyCameraTo({ endCamera: OVERVIEW, durationMillis: reduceMotion.matches ? 0 : 2200 }));

  function fail(reason) {
    if (failed) return;
    failed = true;
    console.warn('Bản đồ Google chưa tải được, trang dùng sa bàn:', reason?.message || reason);
    realButton.disabled = true;
    realButton.title = 'Bản đồ Google tạm thời chưa tải được';
    setMode('sa-ban', false);
    note.textContent = 'Bản đồ Google tạm thời chưa tải được (có thể đã hết lượt dùng trong ngày). Trang đang hiện sa bàn.';
    note.hidden = false;
    clearTimeout(noteTimer);
    noteTimer = setTimeout(() => { note.hidden = true; }, 9000);
  }

  // Chỉ tải Google Maps khi khung bản đồ sắp hiện ra
  new IntersectionObserver(entries => {
    near = entries.some(e => e.isIntersecting);
    if (near && mode === 'thuc' && !failed) ensureMap();
  }, { rootMargin: '150px 0px' }).observe(card);

  function ensureMap() {
    if (map || creating || failed) return;
    creating = createMap().catch(fail);
  }

  // Google chỉ báo lỗi khoá/hết lượt dùng bằng console.error ("Google Maps JavaScript API error: OverQuotaMapError"…)
  // và hiện ô "Đã xảy ra lỗi" trong bản đồ: bắt lời báo đó để quay về sa bàn thay vì để ô lỗi.
  function watchGoogleErrors() {
    const original = console.error;
    console.error = function (...args) {
      const text = args.map(a => (typeof a === 'string' ? a : a?.message || '')).join(' ');
      const code = /Google Maps JavaScript API error:\s*(\w+)/.exec(text)?.[1];
      if (code) fail(code);
      return original.apply(this, args);
    };
  }

  function loadGoogle() {
    return new Promise((resolve, reject) => {
      if (window.google?.maps?.importLibrary) { resolve(); return; }
      const timer = setTimeout(() => reject(new Error('Hết thời gian chờ Google Maps')), 25000);
      window.__chamCuaVietMapsReady = () => { clearTimeout(timer); resolve(); };
      window.gm_authFailure = () => fail('Khoá Google Maps không dùng được (gm_authFailure)');
      watchGoogleErrors();
      const script = document.createElement('script');
      const params = new URLSearchParams({ key: KEY, v: 'weekly', libraries: 'maps3d,marker', language: 'vi', region: 'VN', loading: 'async', callback: '__chamCuaVietMapsReady' });
      script.src = `https://maps.googleapis.com/maps/api/js?${params}`;
      script.async = true;
      script.onerror = () => { clearTimeout(timer); reject(new Error('Không tải được Google Maps')); };
      document.head.append(script);
    });
  }

  async function createMap() {
    await loadGoogle();
    if (failed) return;
    const maps3d = await google.maps.importLibrary('maps3d');
    let PinElement = null;
    try { ({ PinElement } = await google.maps.importLibrary('marker')); } catch { /* dùng ghim mặc định */ }
    const { Map3DElement, Marker3DInteractiveElement } = maps3d;
    map = new Map3DElement({
      ...(reduceMotion.matches ? OVERVIEW : START),
      mode: maps3d.MapMode?.HYBRID ?? 'HYBRID',
      gestureHandling: maps3d.GestureHandling?.COOPERATIVE ?? 'COOPERATIVE',
      bounds: BOUNDS,
      maxAltitude: 40000,
      description: 'Bản đồ 3D Cửa Việt từ ảnh vệ tinh của Google, có 5 điểm Chạm',
    });
    map.addEventListener('gmp-error', () => fail('Bản đồ 3D không khởi tạo được (gmp-error)'));

    // Bay từ trên cao xuống toàn cảnh khi ảnh đầu tiên đã tải xong
    let introDone = reduceMotion.matches;
    const intro = () => {
      box.classList.add('is-ready');
      if (introDone) return;
      introDone = true;
      map.flyCameraTo({ endCamera: OVERVIEW, durationMillis: 4200 });
    };
    map.addEventListener('gmp-steadychange', event => { if (event.isSteady) intro(); });
    setTimeout(intro, 7000);

    // 5 Chạm
    const pins = document.getElementById('map-pins');
    const markers = new Map();
    for (const s of STATIONS) {
      const pin = pins?.querySelector(`.map-pin[data-id="${s.id}"]`);
      const title = pin?.querySelector('.stop-copy strong')?.textContent.trim() || FALLBACK[s.id][0];
      const color = pin?.style.getPropertyValue('--pin-color').trim() || FALLBACK[s.id][1];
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
      marker.addEventListener('gmp-click', () => openStation(s));
      map.append(marker);
      markers.set(s.id, marker);
    }
    // Bộ lọc chủ đề: Chạm bị lọc trên bản đồ cũ thì cũng ẩn ở đây
    const syncFilters = () => {
      for (const [id, marker] of markers) {
        const hide = pins?.querySelector(`.map-pin[data-id="${id}"]`)?.classList.contains('filtered');
        if (hide && marker.isConnected) marker.remove();
        else if (!hide && !marker.isConnected) map.append(marker);
      }
    };
    if (pins) new MutationObserver(syncFilters).observe(pins, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });

    // Bấm Chạm: bay tới rồi mở; đóng Chạm thì bay về toàn cảnh
    let lastOpen = 0, waiting = null;
    function openStation(s) {
      if (Date.now() - lastOpen < 900) return;
      lastOpen = Date.now();
      if (reduceMotion.matches) { clickPin(s.id); return; }
      if (waiting) waiting();
      let timer = 0;
      const done = () => { map.removeEventListener('gmp-animationend', done); clearTimeout(timer); waiting = null; clickPin(s.id); };
      waiting = () => { map.removeEventListener('gmp-animationend', done); clearTimeout(timer); waiting = null; };
      timer = setTimeout(done, 3000);
      map.addEventListener('gmp-animationend', done);
      map.flyCameraTo({ endCamera: { center: { lat: s.lat, lng: s.lng, altitude: 0 }, range: 720, tilt: 64, heading: map.heading || 0 }, durationMillis: 2300 });
    }
    document.getElementById('experience-dialog')?.addEventListener('close', () => {
      if (!box.hidden && !reduceMotion.matches) map.flyCameraTo({ endCamera: OVERVIEW, durationMillis: 2600 });
    });

    box.append(map);
  }

  setMode(mode, false);
}

// Mở Chạm qua nút Chạm của bản đồ cũ (giữ nguyên mọi chức năng: huy hiệu, hộ chiếu, đánh dấu đã xem…)
function clickPin(id) {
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
