/* CHẠM CỬA VIỆT — Thế giới 3D (sa bàn Cửa Việt) mặc định phía sau toàn trang.
 *
 * - Tự kiểm tra WebGL2 tăng tốc phần cứng: máy hỗ trợ thì tự dựng sa bàn 3D ngay sau khi trang vẽ xong.
 * - Máy không hỗ trợ WebGL2 (hoặc thêm ?3d=0): tự lùi về bản đồ 2D ngầm, không lỗi.
 * - Khi trình chiếu có thể thêm ?3d=1 (ép bật kể cả phần mềm) hoặc ?3d=0 (tắt 3D).
 */
const KEY = 'cham-cua-viet-3d';
const root = document.documentElement;
const params = new URLSearchParams(location.search);
const forced = params.get('3d');

// Xóa lựa chọn tắt 3D cũ nếu trình duyệt từng lưu
try { localStorage.removeItem(KEY); } catch { /* chế độ riêng tư */ }

function hasWebGL2() {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2', { failIfMajorPerformanceCaveat: forced !== '1' });
    if (!gl) return false;
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return true;
  } catch {
    return false;
  }
}

const supported = forced !== '0' && 'IntersectionObserver' in window && 'ResizeObserver' in window && hasWebGL2();
let wanted = supported;
let world = null, loading = null;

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

function load() {
  if (world) return Promise.resolve(world);
  if (!loading) {
    loading = whenPageAvailable().then(() => import('./world3d-scene.js?v=20261202-dep'))
      .then(mod => mod.createWorld({
        onFail: error => giveUp(error),
        whenAvailable: whenPageAvailable,
        allowSoftware: forced === '1',
      }))
      .then(created => (world = created));
  }
  return loading;
}

function giveUp(error) {
  console.warn('Không bật được thế giới 3D:', error?.message || error);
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
    const w = await load();
    if (wanted) w.enable();
  } catch (error) {
    giveUp(error);
  }
}

/* Bắt đầu sau khi vẽ phần đầu trang, chờ một nhịp rảnh sau khi cuộn hoặc bấm. */
function scheduleStart() {
  let done = false;
  const events = ['scroll', 'wheel', 'touchstart', 'pointerdown', 'keydown'];
  let timer = 0;
  let idleRequest = 0;
  const enqueue = () => {
    clearTimeout(timer);
    // Sự kiện cuộn/bấm chỉ xếp việc vào lúc rảnh; không khởi tạo WebGL trong
    // chính lượt xử lý cú bấm đang mở Chạm.
    if (done) return;
    if (idleRequest) { cancelIdleCallback(idleRequest); idleRequest = 0; }
    timer = setTimeout(() => {
      if ('requestIdleCallback' in window) idleRequest = requestIdleCallback(go, { timeout: 1200 });
      else go();
    }, 180);
  };
  const go = () => {
    if (done) return;
    idleRequest = 0;
    done = true;
    clearTimeout(timer);
    for (const name of events) removeEventListener(name, enqueue);
    startWorld();
  };
  for (const name of events) addEventListener(name, enqueue, { passive: true });
  enqueue();
}

if (supported) {
  root.classList.add('w3d-supported');
  if (document.readyState === 'complete') scheduleStart();
  else addEventListener('load', scheduleStart, { once: true });
} else {
  root.classList.add('w3d-unsupported', 'w3d-off');
  showFallbackNote();
}
