/* CHẠM CỬA VIỆT — Thế giới 3D (sa bàn Cửa Việt) mặc định phía sau toàn trang.
 *
 * - Tự kiểm tra WebGL2 tăng tốc phần cứng: máy hỗ trợ thì dựng trước sa bàn khi cuộn gần đến bản đồ.
 * - Máy không hỗ trợ WebGL2 (hoặc thêm ?3d=0): tự lùi về bản đồ 2D ngầm, không lỗi.
 * - Khi trình chiếu có thể thêm ?3d=1 (ép bật kể cả phần mềm) hoặc ?3d=0 (tắt 3D).
 */
const KEY = 'cham-cua-viet-3d';
const root = document.documentElement;
const params = new URLSearchParams(location.search);
const forced = params.get('3d');

// Xóa lựa chọn tắt 3D cũ nếu trình duyệt từng lưu
try { localStorage.removeItem(KEY); } catch { /* chế độ riêng tư */ }

let gpu = '';   // tên card đồ họa, để sa bàn chọn mức chi tiết vừa sức máy
function hasWebGL2() {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2', { failIfMajorPerformanceCaveat: forced !== '1' });
    if (!gl) return false;
    gpu = String(gl.getParameter(gl.RENDERER) || '');
    if (/^WebKit/i.test(gpu)) {
      const info = gl.getExtension('WEBGL_debug_renderer_info');
      if (info) gpu = String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL) || '');
    }
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return true;
  } catch {
    return false;
  }
}

const supported = forced !== '0' && 'IntersectionObserver' in window && 'ResizeObserver' in window && hasWebGL2();
let wanted = supported;
let world = null;
const map = document.querySelector('.map-canvas');
let preview, pinObserver;

// Nội dung Chạm cần phản hồi ngay; chỉ dựng/biên dịch sa bàn khi hộp thoại đã đóng.
function whenPageAvailable() {
  const available = () => !document.hidden && !document.querySelector('dialog[open]');
  if (available()) return Promise.resolve();
  return new Promise(resolve => {
    const check = () => {
      if (!available()) return;
      observer.disconnect();
      document.removeEventListener('visibilitychange', check);
      resolve();
    };
    const observer = new MutationObserver(check);
    observer.observe(document.body, { subtree: true, attributes: true, attributeFilter: ['open'] });
    document.addEventListener('visibilitychange', check);
    check();
  });
}

function showFallbackNote() {
  const note = document.querySelector('.map-fallback-note');
  if (note) note.hidden = false;
  const pins = document.getElementById('map-pins');
  if (pins) {
    pins.hidden = false;
    pins.removeAttribute('aria-hidden');
  }
  document.getElementById('points')?.classList.remove('is-collapsed');
  document.dispatchEvent(new Event('cv:mapfallback'));
}

// Hai góc chụp nhẹ của chính sa bàn. Dùng chung bộ lọc và thao tác mở Chạm với bản đồ 2D.
function showPreview() {
  const pins = document.getElementById('map-pins');
  if (!map || !pins) return;
  preview = document.createElement('div');
  preview.className = 'map-preview';
  preview.innerHTML = '<div class="preview-model"></div><span class="preview-status" role="status"><span>Đang tải</span> 3D…</span>';
  const model = preview.firstElementChild;
  const sync = () => {
    const buttons = [];
    for (const pin of pins.querySelectorAll('.map-pin:not(:disabled)')) {
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.action = 'open-point';
      button.dataset.id = pin.dataset.id;
      button.setAttribute('aria-label', pin.getAttribute('aria-label'));
      button.setAttribute('aria-haspopup', 'dialog');
      button.setAttribute('aria-controls', 'experience-dialog');
      button.title = pin.querySelector('strong').textContent;
      button.textContent = pin.dataset.id.padStart(2, '0');
      buttons.push(button);
    }
    model.replaceChildren(...buttons);
  };
  sync();
  pinObserver = new MutationObserver(sync);
  pinObserver.observe(pins, { childList: true });
  map.append(preview);
}

function hidePreview(fade = true) {
  if (!preview) return;
  const layer = preview;
  preview = null;
  pinObserver.disconnect();
  if (layer.contains(document.activeElement)) {
    const id = document.activeElement.dataset.id;
    document.querySelector(`.world-chip.is-shown[data-id="${id}"]`)?.focus({ preventScroll: true });
  }
  layer.inert = true;
  if (fade && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    layer.classList.add('is-ready');
    setTimeout(() => layer.remove(), 300);
  } else layer.remove();
}

function giveUp(error) {
  console.warn('Không bật được thế giới 3D:', error?.message || error);
  hidePreview(false);
  world?.disable();
  world = null;
  wanted = false;
  root.classList.remove('world-3d', 'w3d-supported');
  root.classList.add('w3d-unsupported', 'w3d-off');
  showFallbackNote();
}

async function startWorld() {
  if (!wanted) return;
  try {
    showPreview();
    // Tải thư viện cùng lúc với mã dựng cảnh, không chờ ảnh đầu trang.
    const preload = document.createElement('link');
    preload.rel = 'modulepreload';
    preload.href = new URL('./vendor/three/three.module.min.js', import.meta.url);
    document.head.append(preload);
    const mod = await import('./world3d-scene.js?v=20270102-doc-cham');
    await whenPageAvailable();
    world = await mod.createWorld({
      onFail: giveUp,
      onReady: hidePreview,
      whenAvailable: whenPageAvailable,
      allowSoftware: forced === '1',
      gpu,
      debug: params.has('xem-loi'),   // báo lỗi shader lúc dò lỗi trên máy mình
    });
    await whenPageAvailable();
    if (wanted) world.enable();
  } catch (error) {
    giveUp(error);
  }
}

let starting = null, approach = null;
const start = () => (starting ??= startWorld());
// Phim "Một phút chạm Cửa Việt" (phim-mot-phut.js) cần sa bàn trước khi người xem cuộn tới bản đồ.
window.moSaBan3D = async () => {
  if (!supported || !map) return null;
  approach?.disconnect();
  await start();
  return world;
};

if (supported && map) {
  root.classList.add('w3d-supported');
  const ahead = Math.max(560, innerHeight);
  approach = new IntersectionObserver(entries => {
    const entry = entries.at(-1);
    // Kể cả khi mở liên kết thẳng tới một mục sau bản đồ.
    if (!entry.isIntersecting && entry.boundingClientRect.top > 0) return;
    approach.disconnect();
    start();
  }, { rootMargin: `${ahead}px 0px` });
  approach.observe(map);
} else {
  root.classList.add('w3d-unsupported', 'w3d-off');
  showFallbackNote();
}
