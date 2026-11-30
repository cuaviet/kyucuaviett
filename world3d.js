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
    const gl = canvas.getContext('webgl2');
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

function showFallbackNote() {
  const note = document.querySelector('.map-fallback-note');
  if (note) note.hidden = false;
  document.getElementById('points')?.classList.remove('is-collapsed');
}

function load() {
  if (world) return Promise.resolve(world);
  if (!loading) {
    loading = import('./world3d-scene.js?v=16')
      .then(mod => mod.createWorld({
        onFail: error => giveUp(error),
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

/* Tải ngay khi trình duyệt rảnh sau khi vẽ xong phần đầu trang, hoặc ngay lập tức khi có tương tác */
function scheduleStart() {
  let done = false;
  const events = ['scroll', 'wheel', 'touchstart', 'pointerdown', 'keydown'];
  let timer = 0;
  const go = () => {
    if (done) return;
    done = true;
    clearTimeout(timer);
    for (const name of events) removeEventListener(name, go);
    startWorld();
  };
  for (const name of events) addEventListener(name, go, { passive: true });
  if (scrollY > 20 || (location.hash && location.hash !== '#home')) {
    go();
    return;
  }
  if ('requestIdleCallback' in window) requestIdleCallback(go, { timeout: 600 });
  else timer = setTimeout(go, 150);
}

if (supported) {
  root.classList.add('w3d-supported');
  if (document.readyState === 'complete') scheduleStart();
  else addEventListener('load', scheduleStart, { once: true });
} else {
  root.classList.add('w3d-unsupported', 'w3d-off');
  showFallbackNote();
}
