/* CHẠM CỬA VIỆT — Sa bàn 3D Cửa Việt: thế giới 3D phía sau toàn trang.
 *
 * - Mọi hình khối được dựng bằng mã, không tải mô hình ngoài. Vị trí và tỉ lệ mang tính minh họa.
 * - Sa bàn đúc trong một khối kính biển (có đôi mắt thuyền khắc trên mạn) nổi giữa biển rộng tới chân trời.
 * - Các khung nội dung nổi trên cảnh là những tấm kính vẽ ngay trong cảnh (world3d-kinh.js).
 * - Lần đầu cuộn tới "Bản đồ ký ức": sa bàn được dựng lên trước mắt người xem (đất trồi lên, nước dâng,
 *   cây và nhà mọc lan ra từ cửa biển, cột mốc Chạm rơi xuống).
 * - "Một ngày ở Cửa Việt": cuộn từ đầu tới cuối trang là đi từ sáng sớm, qua trưa, giờ xanh, tới đêm thả hoa đăng.
 *   Máy quay bay quanh sa bàn theo từng phần của trang.
 * - Nhãn của 5 cột mốc là nút HTML; bấm vào thì mở ngay đúng nội dung Chạm
 *   (qua nút Chạm sẵn có của bản đồ 2D, nên mọi chức năng cũ giữ nguyên).
 * - Tệp này do world3d.js nạp khi cần. Màu, ánh sáng nằm ở world3d-mau.js; bức vẽ mặt đất ở world3d-dat.js;
 *   three.js được lưu sẵn trong vendor/three (không dùng CDN).
 */
import * as THREE from './vendor/three/three.module.min.js';
import { applyHour, bakeLight, cloudMaterial, cloudShadowMaterial, createLook, createNoise, groundMaterial, resinMaterial, seaMaterial, skyMaterial, solid, waterMaterial } from './world3d-mau.js?v=5';
import { paintGround } from './world3d-dat.js?v=1';
import { createGlass } from './world3d-kinh.js?v=3';

/* ------------------------------------------------------------------ Tiện ích */
const PI = Math.PI;
const FOV = 30;
const HALF_FOV_TAN = Math.tan(FOV * PI / 360);
const INTRO_MS = 950;
const CHIP_CARD_WIDTH = 210;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const wrapAngle = a => { a %= 2 * PI; if (a > PI) a -= 2 * PI; if (a < -PI) a += 2 * PI; return a; };
const two = n => String(n).padStart(2, '0');
const yieldToBrowser = () => globalThis.scheduler?.yield
  ? globalThis.scheduler.yield()
  : new Promise(resolve => setTimeout(resolve, 0));

function makeRandom(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function hash2(i, j) {
  let h = (Math.imul(i, 374761393) + Math.imul(j, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function vnoise(x, z) {
  const i = Math.floor(x), j = Math.floor(z), fx = x - i, fz = z - j;
  const u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
  const a = hash2(i, j), b = hash2(i + 1, j), c = hash2(i, j + 1), d = hash2(i + 1, j + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const fbm = (x, z) => vnoise(x, z) * 0.55 + vnoise(x * 2.03 + 7.1, z * 2.03 - 3.3) * 0.3
  + vnoise(x * 4.1 - 2.2, z * 4.1 + 9.4) * 0.15;

/* Gắn một màu cho mọi đỉnh của hình (để gộp nhiều hình thành một lần vẽ) */
function paint(geometry, color) {
  const g = geometry.index ? geometry.toNonIndexed() : geometry;
  if (g !== geometry) geometry.dispose();
  const c = new THREE.Color(color), n = g.attributes.position.count, arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return g;
}
function merge(list) {
  let count = 0;
  for (const g of list) count += g.attributes.position.count;
  const pos = new Float32Array(count * 3), col = new Float32Array(count * 3);
  let o = 0;
  for (const g of list) {
    pos.set(g.attributes.position.array, o * 3);
    col.set(g.attributes.color.array, o * 3);
    o += g.attributes.position.count;
    g.dispose();
  }
  const m = new THREE.BufferGeometry();
  m.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  m.setAttribute('color', new THREE.BufferAttribute(col, 3));
  m.computeVertexNormals();
  return m;
}
/* Như merge, nhưng giữ nguyên hướng mặt đã có: tán lá, mây trông mềm chứ không vỡ thành ô */
function mergeSoft(list) {
  let count = 0;
  for (const g of list) count += g.attributes.position.count;
  const m = new THREE.BufferGeometry();
  for (const name of ['position', 'normal', 'color']) {
    const out = new Float32Array(count * 3);
    let o = 0;
    for (const g of list) { out.set(g.attributes[name].array, o); o += g.attributes[name].array.length; }
    m.setAttribute(name, new THREE.BufferAttribute(out, 3));
  }
  for (const g of list) g.dispose();
  return m;
}
/* Tô màu chuyển từ thấp lên cao: chân tối, ngọn sáng */
function shadeUp(geometry, low, high, y0, y1) {
  const g = geometry.index ? geometry.toNonIndexed() : geometry;
  const p = g.attributes.position, a = new THREE.Color(low), b = new THREE.Color(high), c = new THREE.Color(), arr = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    c.copy(a).lerp(b, smooth(y0, y1, p.getY(i)));
    arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return g;
}
/* Hình từ danh sách tam giác [x,y,z,...] và một màu */
function triangles(points, color) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  return paint(g, color);
}
function densify(points, step) {
  const out = [];
  for (let i = 0; i < points.length - 1; i++) {
    const [x0, z0] = points[i], [x1, z1] = points[i + 1];
    const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / step));
    for (let k = 0; k < n; k++) out.push([lerp(x0, x1, k / n), lerp(z0, z1, k / n)]);
  }
  out.push(points[points.length - 1]);
  return out;
}
function canvasTexture(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
/* Vân sáng tính từng điểm ảnh: alpha(u, v) từ 0 đến 1, màu do vật liệu quyết định */
function pixelTexture(w, h, alpha) {
  return canvasTexture(w, h, ctx => {
    const image = ctx.createImageData(w, h), data = image.data;
    for (let y = 0, o = 0; y < h; y++) {
      for (let x = 0; x < w; x++, o += 4) {
        data[o] = data[o + 1] = data[o + 2] = 255;
        data[o + 3] = 255 * alpha((x + 0.5) / w, (y + 0.5) / h);
      }
    }
    ctx.putImageData(image, 0, 0);
  });
}
/* Lưới ô vuông để tìm nhanh vật ở gần một điểm */
function spatialGrid(cell) {
  const map = new Map();
  const key = (i, j) => i * 4096 + j;
  return {
    add(x, z, r = 0) {
      const k = key(Math.floor(x / cell), Math.floor(z / cell));
      if (!map.has(k)) map.set(k, []);
      map.get(k).push(x, z, r);
    },
    near(x, z, fn) {
      const ci = Math.floor(x / cell), cj = Math.floor(z / cell);
      for (let i = ci - 1; i <= ci + 1; i++) {
        for (let j = cj - 1; j <= cj + 1; j++) {
          const list = map.get(key(i, j));
          if (list) for (let k = 0; k < list.length; k += 3) fn(list[k], list[k + 1], list[k + 2]);
        }
      }
    },
    clear(x, z, d) {
      let ok = true;
      this.near(x, z, (px, pz) => { if ((px - x) ** 2 + (pz - z) ** 2 < d * d) ok = false; });
      return ok;
    },
  };
}

/* ------------------------------------------------------------------ Địa hình (minh họa) */
// Trục x: Tây → Đông (biển ở phía Đông). Trục z: Bắc → Nam. Mặt nước ở y = 0.
const HALF_W = 13, HALF_D = 9, BASE_Y = -1.05;
const coastX = z => 5 + 0.45 * Math.sin(z * 0.42 + 0.6) + 0.22 * Math.sin(z * 1.13 + 1.7);
const riverZ = x => { const s = smooth(-1, 5, x); return 1.1 * Math.sin((x + 13) * 0.23 + 0.4) * (1 - s) + 0.3 * s; };
const riverHalf = x => 0.5 * (1.5 + 0.3 * Math.sin(x * 0.45) + 1.7 * smooth(-3, 5.5, x));
const MOUTH_X = coastX(0.3);
const SPIT = { x: MOUTH_X - 0.35, z: riverZ(MOUTH_X) - 0.95, rx: 0.7, rz: 0.95, top: 0.15 };  // doi cát bờ Bắc
const ISLET = { x: 2.35, z: riverZ(2.35) + 0.42, rx: 0.8, rz: 0.27, top: 0.09 };           // cồn cát giữa cửa sông
const MON = { x: -1.4, z: -4.6 };    // đài tưởng niệm (minh họa) — lùi về phía Tây cho 5 cột mốc Chạm cách xa nhau
const BRIDGE_X = -4.2;                // cầu Cửa Việt (minh họa)
// Doi cát: mặt phẳng thoải, mép uốn lượn chứ không tròn vo
const bump = (x, z, b) => {
  const u = (x - b.x) / b.rx, v = (z - b.z) / b.rz, r = Math.hypot(u, v) * (0.82 + 0.42 * vnoise(Math.atan2(v, u) * 1.3 + b.x * 3, 4.2));
  return b.top - (b.top + 0.1) * smooth(0.25, 1.05, r) - 0.5 * Math.max(0, r - 1);
};

function heightAt(x, z) {
  const cx = coastX(z), toCoast = cx - x;
  let land = 0.3 + 0.17 * fbm(x * 0.3 + 3.7, z * 0.3 - 1.2);
  const dune = smooth(0.7, 1.7, toCoast) * (1 - smooth(2.6, 4.4, toCoast));
  land += dune * (0.12 + 0.16 * vnoise(x * 1.15 + 4.1, z * 1.15 - 0.7));
  land = lerp(0.07, land, smooth(-0.1, 1.5, toCoast));
  let h = toCoast >= 0 ? land : lerp(land, -0.66, smooth(0, 3.4, -toCoast));
  const mask = 1 - smooth(cx + 0.2, cx + 1.8, x);          // sông tan vào biển ngoài cửa
  if (mask > 0) {
    const rz = riverZ(x), rh = riverHalf(x), d = Math.abs(z - rz);
    const bed = -0.44 + 0.16 * Math.min(1, (d / rh) ** 2);
    let bank = smooth(rh * 0.72, rh * 1.2 + 0.3, d);
    // Hai bến cảng ở bờ Bắc: bờ dựng đứng, sân bê tông phẳng
    const yard = z < rz ? smooth(-1.8, -1.5, x) * (1 - smooth(0.7, 1, x)) + smooth(1.15, 1.45, x) * (1 - smooth(4.35, 4.65, x)) : 0;
    if (yard > 0) {
      bank = lerp(bank, smooth(rh * 0.92, rh * 0.99, d), yard);
    }
    const flat = z < rz ? smooth(-1.8, -1.5, x) * (1 - smooth(4.35, 4.65, x)) : 0;
    h = lerp(h, 0.165, flat * (1 - smooth(rh + 0.75, rh + 1.5, d)));
    h = lerp(h, lerp(Math.min(bed, h), h, bank), mask);
  }
  return Math.max(h, bump(x, z, SPIT), bump(x, z, ISLET));
}
const nearRiver = (x, z, pad) => Math.abs(z - riverZ(x)) < riverHalf(x) * 1.2 + pad;
const inPort = (x, z) => x > -1.7 && x < 4.8 && z > -2.8 && z < -0.6;

const col = hex => new THREE.Color(hex);

/* ------------------------------------------------------------------ Đường (minh họa) */
const ROADS = [
  [[-4.45, -9.2], [-4.3, -7.0], [-4.05, -5.0], [-4.15, -3.2], 'bridge-north'],
  ['bridge-south', [-4.1, 3.6], [-3.9, 5.6], [-4.3, 9.2]],
  [[-4.08, -4.7], [-2.0, -4.9], [0.2, -4.55], [1.25, -4.1], [2.3, -3.05], [2.95, -2.45]],
  [[1.25, -4.1], [2.5, -5.05], [3.3, -5.75]],
  [[-4.15, -3.2], [-7.0, -2.6], [-10.0, -2.75], [-13.2, -2.45]],
  [[-4.08, 4.3], [-1.8, 4.6], [0.6, 4.25], [2.2, 3.6], [3.15, 4.55]],
];

/* ------------------------------------------------------------------ Cảnh quay theo từng phần trang */
// az: góc nhìn quanh sa bàn (0 = nhìn từ phía Nam, dương = từ phía Đông/biển).
// el: độ cao góc nhìn. span: số đơn vị sa bàn trải ngang màn hình. fit: sa bàn chiếm tỉ lệ khung.
// anchor: vị trí điểm nhìn trên màn hình (chữ nằm phía còn lại). tod: giờ trong ngày (0 sáng → 1 hoàng hôn → 1,32 đêm).
const SHOTS = [
  // Đầu trang: sa bàn đã nằm sẵn trong khung bản đồ (phía dưới), nhìn từ trên cao và xoay lệch;
  // cuộn xuống thì sa bàn xoay dần về góc nhìn chuẩn đúng lúc khung bản đồ hiện ra.
  { sel: '#home', inMap: true, target: [0.25, -0.15, -0.15], az: -0.75, el: 1.25, fit: 0.88, tod: 0.14 },
  { sel: '#memory-map', map: true, markers: 1, target: [0.25, -0.35, -0.15], az: 0.23, el: 0.745, fit: 0.95, tod: 0.22, show: 1 },
  { sel: '#points', target: [2.2, 0, 0], az: -0.62, el: 0.52, span: 25, mSpan: 15, anchor: [0.5, 0.56], tod: 0.32 },
  { sel: '#stories', target: [3.1, 0.1, -1.4], az: 0.62, el: 0.42, span: 13, mSpan: 9, anchor: [0.5, 0.5], tod: 0.46 },
  { sel: '#gallery', target: [5.4, 0, 2.4], az: 1.02, el: 0.5, span: 19, mSpan: 12, anchor: [0.5, 0.5], tod: 0.58 },
  { sel: '.creation', target: [-1.2, 0.2, -3.6], az: -0.42, el: 0.5, span: 15, mSpan: 10, anchor: [0.5, 0.5], tod: 0.74 },
  { sel: '#community-board', target: [3.4, 0.2, -4.4], az: 0.95, el: 0.4, span: 15, mSpan: 10, anchor: [0.5, 0.5], tod: 0.86 },
  { sel: '#passport', target: [0.3, -0.2, 0], az: 1.5, el: 0.225, span: 34, mSpan: 20, anchor: [0.5, 0.66], tod: 0.98, show: 1 },
  { sel: '#about', target: [-3.4, 0.4, 3.2], az: 0.5, el: 0.4, span: 13, mSpan: 9, anchor: [0.5, 0.5], tod: 1.14 },
  // Kết: đêm thả hoa đăng, nhìn từ một chiếc thuyền ngoài cửa biển vào
  { sel: '.closing', stage: '.w3d-stage', target: [0.6, -0.25, 0.1], az: 0.72, el: 0.175, fit: 0.96, tod: 1.32, show: 1, lanterns: 1 },
];
// Khi khung bản đồ hiện bản đồ thật (Google 3D) thay cho sa bàn: đầu trang và phần bản đồ dùng góc nhìn rộng làm nền
const REAL_MAP_SHOTS = {
  '#home': { sel: '#home', target: [2.2, 0, 0], az: -0.95, el: 0.62, span: 24, mSpan: 15, anchor: [0.5, 0.6], tod: 0.14 },
  '#memory-map': { sel: '#memory-map', target: [2.2, 0, 0], az: -0.78, el: 0.56, span: 23, mSpan: 15, anchor: [0.5, 0.58], tod: 0.22 },
};
const CAM_KEYS = ['tx', 'ty', 'tz', 'az', 'el', 'dist', 'ax', 'ay', 'tod', 'xanh', 'markers', 'show', 'lanterns'];
const CAM_EPS = { tx: 0.002, ty: 0.002, tz: 0.002, az: 0.0006, el: 0.0006, dist: 0.004, ax: 0.35, ay: 0.35, tod: 0.001, xanh: 0.003, markers: 0.003, show: 0.01, lanterns: 0.01 };
const ISLAND_BOX = [-13.4, 13.4, -1.9, 0.95, -9.4, 9.4];
const ISLAND_CORNERS = [];
for (const x of ISLAND_BOX.slice(0, 2)) {
  for (const y of ISLAND_BOX.slice(2, 4)) {
    for (const z of ISLAND_BOX.slice(4, 6)) ISLAND_CORNERS.push(new THREE.Vector3(x, y, z));
  }
}
const HEAD_Y = 1.32;   // độ cao đầu cột mốc Chạm
const SEA_Y = -1.92;   // mặt biển ngoài: sa bàn nổi trên đó như một chiếc bè
const DECK = 0.3;      // mạn bè nhô ra khỏi mép sa bàn
const DEEP = 0.34;     // nước sâu từ đây trở đi thì không còn thấy đáy

function pickQuality(gpu = '') {
  const dpr = window.devicePixelRatio || 1;
  const coarse = matchMedia('(pointer: coarse)').matches;
  const small = Math.min(screen.width, screen.height) < 820;
  const mobile = coarse || small;
  const mem = navigator.deviceMemory || 4, cores = navigator.hardwareConcurrency || 4;
  const low = mem <= 2 || cores <= 3;
  // Đồ họa liền máy (máy văn phòng, phòng tin học, điện thoại đời cũ) chậm ở khâu tô từng điểm ảnh:
  // vẽ ít điểm ảnh hơn ngay từ đầu, khỏi chờ khựng rồi mới hạ.
  const weak = /\bU?HD Graphics\b|\bGMA\b|Mali-[4T]|Mali-G[35]\d|Adreno \(TM\) [2-5]\d\d|PowerVR|SwiftShader|llvmpipe|Basic Render/i.test(gpu);
  return {
    mobile, low, weak,
    dpr: Math.min(dpr, mobile ? 1.6 : 1.5) * (low ? 0.8 : 1),
    pixelBudget: weak ? (coarse ? 800000 : 1750000) : mobile ? 1250000 : 2600000,
    // Card đồ hoạ điện thoại vẽ theo từng ô nên lọc mịn mép gần như không tốn gì; màn hình máy tính nét cao thì không cần.
    antialias: dpr < 1.5 || (mobile && !/Intel|NVIDIA|GeForce|Radeon|AMD/i.test(gpu)),
    bakeSize: mobile || low ? 1024 : 2048,   // ảnh chụp từ phía mặt trời
    bakeDetail: low ? 30 : mobile ? 40 : 60, // ảnh bóng đổ: số điểm cho một đơn vị sa bàn
    skies: low ? 24 : mobile ? 40 : 64,      // số hướng trời để tính độ thoáng
    picture: low ? 44 : mobile ? 56 : 80,    // bức vẽ mặt đất: số điểm cho một đơn vị sa bàn
    terrainSeg: mobile ? [112, 78] : [156, 108],
    waterSeg: mobile ? [84, 58] : [124, 86],
    trees: low ? 210 : mobile ? 290 : 470,
    roundTrees: low ? 50 : mobile ? 80 : 130,
    houses: low ? 66 : mobile ? 90 : 128,
    townhouses: low ? 8 : mobile ? 12 : 20,
    bushes: low ? 120 : mobile ? 190 : 330,
    clouds: mobile ? 6 : 10,
    lanterns: low ? 30 : mobile ? 46 : 90,
    ambient: !low,
    ambientFps: 30,
  };
}

/* Đồng hồ của card đồ hoạ: vẽ một hình mất bao nhiêu mili giây. Nhịp của trang chỉ cho biết máy đã hụt hơi, đồng hồ này cho
   biết trước là còn dư hay thiếu bao nhiêu. Kết quả về trễ vài hình, không bắt máy phải chờ. */
function createMeter(gl) {
  const ext = gl.getExtension('EXT_disjoint_timer_query_webgl2');
  if (!ext) return null;
  const idle = [], sent = [];
  let open = null;
  return {
    start(note) {
      if (open || sent.length > 5) return;
      const query = idle.pop() || gl.createQuery();
      gl.beginQuery(ext.TIME_ELAPSED_EXT, query);
      open = { query, note };
    },
    stop() {
      if (!open) return;
      gl.endQuery(ext.TIME_ELAPSED_EXT);
      sent.push(open);
      open = null;
    },
    read(take) {
      while (sent.length && gl.getQueryParameter(sent[0].query, gl.QUERY_RESULT_AVAILABLE)) {
        const { query, note } = sent.shift();
        if (!gl.getParameter(ext.GPU_DISJOINT_EXT)) take(gl.getQueryParameter(query, gl.QUERY_RESULT) / 1e6, note);
        idle.push(query);
      }
    },
  };
}

/* ================================================================== Dựng thế giới */
export async function createWorld(opts = {}) {
  // Không dựng cảnh nặng trong lúc người xem đang mở nội dung của một Chạm.
  await opts.whenAvailable?.();
  const Q = pickQuality(opts.gpu);
  const root = document.documentElement;
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const rand = makeRandom(1973);
  const state = { enabled: false, disposed: false };

  /* --- Lớp canvas cố định phía sau trang: trời, biển và sa bàn đều vẽ trong đó --- */
  const host = document.createElement('div');
  host.id = 'world3d';
  host.setAttribute('aria-hidden', 'true');
  // Kính vẽ trong cảnh: cần trang và cảnh nhích cùng một nhịp, nên chỉ dùng với chuột. Điện thoại dùng kiểu kính của trình duyệt.
  const useGlass = !matchMedia('(pointer: coarse), (prefers-reduced-transparency: reduce), (prefers-contrast: more)').matches;
  const canvas = document.createElement('canvas');
  const setup = {
    antialias: Q.antialias && !useGlass,      // có kính thì cảnh vẽ vào mặt riêng và khử răng cưa ở đó (world3d-kinh.js)
    depth: !useGlass,
    alpha: false,
    stencil: false,
    powerPreference: 'default',
    failIfMajorPerformanceCaveat: !opts.allowSoftware,
  };
  // Tự xin khung hình: three.js luôn xin loại có kênh trong suốt, trình duyệt phải ghép thêm cả lớp nền nằm dưới
  const renderer = new THREE.WebGLRenderer({ ...setup, canvas, context: canvas.getContext('webgl2', setup) });
  renderer.setClearColor(0x0786ab, 1);
  // Bật lên khi cần dò lỗi shader. Bình thường để tắt: mỗi shader phải hỏi card đồ hoạ thêm ba lượt, gây khựng lúc cuộn.
  renderer.debug.checkShaderErrors = Boolean(opts.debug);
  renderer.toneMapping = THREE.NeutralToneMapping;   // giữ đúng độ tươi của màu, chỉ dịu lại ở chỗ quá sáng
  renderer.toneMappingExposure = 1;
  canvas.className = 'w3d-canvas';
  if (!reduceMotion.matches) canvas.style.opacity = '0';
  host.append(canvas);
  document.body.prepend(host);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.4, 60000);
  const look = createLook();
  look.grow.value = reduceMotion.matches ? 1 : 0;      // 0 → 1: sa bàn được dựng lên
  look.noise.value = createNoise(Q.mobile ? 128 : 256);
  const island = new THREE.Group();
  scene.add(island);
  const BASE = BASE_Y.toFixed(3);
  const mat = (fx, params) => solid(look, BASE, fx, params);
  const plain = (fx, color, params) => solid(look, BASE, fx, { color, vertexColors: false, ...params });

  const lampWorldMat = plain({ grow: 'late', glow: true }, '#ffdf9a');
  const lampInstMat = plain({ grow: 'instance', glow: true }, '#ffdf9a');
  const glowTex = canvasTexture(128, 128, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(255,255,255,0.95)'); g.addColorStop(0.16, 'rgba(255,255,255,0.6)'); g.addColorStop(0.42, 'rgba(255,255,255,0.18)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  });
  const lightSpots = [];          // vị trí các ngọn đèn (đường, cầu, thuyền) để vẽ quầng sáng lúc tối
  const houseSpots = spatialGrid(0.5);
  const yards = [];               // chỗ đặt nhà, để vẽ sân
  const roadLines = [], quays = [];
  let terrainGeo = null;

  /* ------------------------------------------------ Đế sa bàn: khối kính biển */
  function buildRaft() {
    const ring = (grow, corner = 0.5) => {
      const points = [], hx = HALF_W + grow, hz = HALF_D + grow, r = corner + grow;
      for (const [sx, sz, a0] of [[1, 1, 0], [-1, 1, PI / 2], [-1, -1, PI], [1, -1, PI * 1.5]]) {
        for (let i = 0; i <= 8; i++) {
          const a = a0 + (i / 8) * PI / 2;
          points.push([sx * (hx - r) + Math.cos(a) * r, sz * (hz - r) + Math.sin(a) * r, Math.cos(a), Math.sin(a)]);
        }
      }
      return points;
    };
    const pos = [], nor = [], spot = [];
    // Từng dải của khối kính: cao độ, độ nhô, và chỗ đứng từ mép trên (0) xuống đáy (1) để tô màu
    const band = (y0, g0, y1, g1, v0, v1, lean = 0) => {
      const a = ring(g0), b = ring(g1), n = a.length;
      let along = 0;
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n, next = along + Math.hypot(a[j][0] - a[i][0], a[j][1] - a[i][1]);
        const quad = [[a[i], y0, along, v0], [a[j], y0, next, v0], [b[j], y1, next, v1], [a[i], y0, along, v0], [b[j], y1, next, v1], [b[i], y1, along, v1]];
        for (const [p, y, u, v] of quad) {
          const long = Math.hypot(1, lean);
          pos.push(p[0], y, p[1]); nor.push(p[2] / long, lean / long, p[3] / long); spot.push(u, v);
        }
        along = next;
      }
    };
    // Mặt trên phẳng như gương, gờ vát bắt sáng, thành khối, rồi phần chìm thu vào dưới nước
    band(BASE_Y + 0.03, -0.3, BASE_Y + 0.03, DECK, 0.02, 0.02, 4);
    band(BASE_Y + 0.03, DECK, BASE_Y - 0.04, DECK + 0.09, 0.02, 0.05, 1);
    band(BASE_Y - 0.04, DECK + 0.09, BASE_Y - 0.72, DECK + 0.02, 0.05, 0.62, -0.08);
    band(BASE_Y - 0.72, DECK + 0.02, BASE_Y - 1.5, DECK - 0.3, 0.62, 1, -0.25);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('aCho', new THREE.Float32BufferAttribute(spot, 2));
    island.add(new THREE.Mesh(g, resinMaterial(look)));
    // Chữ kẻ trên mạn, và đôi mắt thuyền ở phía mũi (phía biển)
    const name = canvasTexture(2048, 128, (ctx, w, h) => {
      ctx.fillStyle = '#eafcff';
      ctx.font = '800 78px "Be Vietnam Pro", system-ui, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('SA BÀN MINH HỌA  CỬA VIỆT, QUẢNG TRỊ', w / 2, h / 2 + 4, w - 40);
    });
    const eyes = canvasTexture(256, 128, (ctx, w, h) => {
      const eye = (grow, fill) => { ctx.beginPath(); ctx.moveTo(14 - grow, h / 2); ctx.quadraticCurveTo(w * 0.42, -26 - grow, w - 12 + grow, h / 2 - 6); ctx.quadraticCurveTo(w * 0.5, h + 26 + grow, 14 - grow, h / 2); ctx.fillStyle = fill; ctx.fill(); };
      ctx.translate(w * 0.05, h * 0.05); ctx.scale(0.9, 0.9);
      eye(9, '#0a2f7c'); eye(0, '#f2fdff');
      ctx.fillStyle = '#062455'; ctx.beginPath(); ctx.arc(w * 0.54, h * 0.5, 34, 0, 7); ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(w * 0.59, h * 0.38, 11, 0, 7); ctx.fill();
    });
    const sides = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    for (const t of [name, eyes]) t.anisotropy = sides;
    const label = (map, w, h, x, z, turn, flip) => {
      const plate = new THREE.Mesh(new THREE.PlaneGeometry(w, h), plain({ wet: true }, '#ffffff', { map, transparent: true }));
      plate.position.set(x, BASE_Y - 0.445, z);
      plate.rotation.order = 'YXZ'; plate.rotation.y = turn; plate.rotation.x = 0.233;
      if (flip) plate.scale.x = -1, plate.material.side = THREE.DoubleSide;
      plate.renderOrder = 1;
      island.add(plate);
    };
    const skin = HALF_D + DECK - 0.02;
    label(name, 9.2, 0.575, -1.4, skin, 0);
    label(eyes, 1.12, 0.56, HALF_W - 1, skin, 0);
    label(eyes, 1.12, 0.56, HALF_W - 1, -skin, PI, true);
  }

  /* ------------------------------------------------ Mặt đất */
  const groundCanvas = document.createElement('canvas');
  const groundPicture = new THREE.CanvasTexture(groundCanvas);
  groundPicture.colorSpace = THREE.SRGBColorSpace;

  function buildTerrain() {
    const [nx, nz] = Q.terrainSeg;
    const g = new THREE.PlaneGeometry(2 * HALF_W, 2 * HALF_D, nx, nz);
    g.rotateX(-PI / 2);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, heightAt(p.getX(i), p.getZ(i)));
    g.computeVertexNormals();
    terrainGeo = g;
    // Đáy nước sâu nằm khuất hẳn dưới mặt nước: bỏ khỏi bản vẽ, đỡ tô hai lần cùng một chỗ
    const index = g.index.array, keep = [], deep = k => p.getY(k) < -DEEP - 0.03;
    for (let t = 0; t < index.length; t += 3) if (!(deep(index[t]) && deep(index[t + 1]) && deep(index[t + 2]))) keep.push(index[t], index[t + 1], index[t + 2]);
    const seen = new THREE.BufferGeometry();
    for (const name of ['position', 'normal']) seen.setAttribute(name, g.attributes[name]);
    seen.setIndex(keep);
    island.add(new THREE.Mesh(seen, groundMaterial(look, BASE)));
  }
  // Vẽ sau cùng, khi đã biết chỗ nào có nhà, có đường
  function paintTerrain() {
    groundCanvas.width = Math.round(HALF_W * 2 * Q.picture);
    groundCanvas.height = Math.round(HALF_D * 2 * Q.picture);
    paintGround(groundCanvas.getContext('2d'), Q.picture, {
      halfW: HALF_W, halfD: HALF_D, coastX, riverZ, riverHalf, noise: vnoise, hash: hash2, rand: makeRandom(1558),
      roads: roadLines, houses: yards, mouthX: MOUTH_X, monument: MON, quays, spit: SPIT, islet: ISLET,
    });
    groundPicture.needsUpdate = true;
  }

  /* ------------------------------------------------ Thành sa bàn: các lớp đất và khối nước */
  function buildSkirt() {
    const [nx, nz] = Q.terrainSeg;
    const earthPos = [], earthCol = [], waterPos = [], waterCol = [];
    const wavy = (base, p, k) => base + 0.05 * Math.sin(p[0] * 1.3 + k * 2 + p[1] * 0.9) + 0.03 * Math.sin(p[0] * 3.1 - p[1] * 2.3 + k);
    const levels = [(p) => wavy(-0.2, p, 0), (p) => wavy(-0.56, p, 1), () => BASE_Y];
    const topSoil = col('#d5ead2'), wetTop = col('#bff0f2'), band1 = col('#56c0ea'), band2 = col('#1f7ad4');
    const wTop = col('#5cd4f6'), wBot = col('#0a55b4'), wc = new THREE.Color();
    const edges = [
      [nx, i => [-HALF_W + (2 * HALF_W * i) / nx, -HALF_D]],
      [nx, i => [-HALF_W + (2 * HALF_W * i) / nx, HALF_D]],
      [nz, i => [-HALF_W, -HALF_D + (2 * HALF_D * i) / nz]],
      [nz, i => [HALF_W, -HALF_D + (2 * HALF_D * i) / nz]],
    ];
    const quad = (arr, a, b, ya1, yb1, ya2, yb2) => arr.push(
      a[0], ya1, a[1], b[0], yb1, b[1], b[0], yb2, b[1],
      a[0], ya1, a[1], b[0], yb2, b[1], a[0], ya2, a[1]);
    for (const [n, at] of edges) {
      for (let i = 0; i < n; i++) {
        const a = at(i), b = at(i + 1), ha = heightAt(a[0], a[1]), hb = heightAt(b[0], b[1]);
        let topA = ha, topB = hb;
        for (let k = 0; k < 3; k++) {
          const la = levels[k](a), lb = levels[k](b);
          quad(earthPos, a, b, Math.max(topA, la), Math.max(topB, lb), la, lb);
          const c = k === 0 ? ((ha + hb) / 2 > 0.02 ? topSoil : wetTop) : k === 1 ? band1 : band2;
          for (let v = 0; v < 6; v++) earthCol.push(c.r, c.g, c.b);
          topA = Math.min(topA, la); topB = Math.min(topB, lb);
        }
        if (ha < 0 || hb < 0) {
          const ya = Math.min(ha, 0), yb = Math.min(hb, 0);
          quad(waterPos, a, b, 0, 0, ya, yb);
          const ca = wc.copy(wTop).lerp(wBot, smooth(0, 0.7, -ya)).clone();
          const cb = wc.copy(wTop).lerp(wBot, smooth(0, 0.7, -yb)).clone();
          waterCol.push(wTop.r, wTop.g, wTop.b, wTop.r, wTop.g, wTop.b, cb.r, cb.g, cb.b,
            wTop.r, wTop.g, wTop.b, cb.r, cb.g, cb.b, ca.r, ca.g, ca.b);
        }
      }
    }
    const wall = (positions, colors, material, order = 0) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
      g.computeVertexNormals();
      const m = new THREE.Mesh(g, material);
      m.renderOrder = order;
      island.add(m);
    };
    wall(earthPos, earthCol, mat({ grow: 'land', wet: true, vach: true }, { double: true }));
    wall(waterPos, waterCol, mat({ grow: 'water', wet: true, vach: true }, { double: true, transparent: true, opacity: 0.84 }), 3);
  }

  /* ------------------------------------------------ Mặt nước: sông và biển có sóng, bọt, phản chiếu, nắng lấp lánh */
  function buildWater() {
    const [nx, nz] = Q.waterSeg;
    const g = new THREE.PlaneGeometry(2 * HALF_W, 2 * HALF_D, nx, nz);
    g.rotateX(-PI / 2);
    const p = g.attributes.position, n = p.count, sea = new Float32Array(n), depthOf = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const x = p.getX(i), z = p.getZ(i);
      depthOf[i] = -heightAt(x, z);
      sea[i] = smooth(-0.6, 2.2, x - coastX(z));
    }
    // Chỗ sâu vẽ đặc, chỗ nông mới cần nhìn xuyên xuống đáy: card đồ hoạ nhẹ việc hơn hẳn
    const index = g.index.array, shallow = [], deep = [];
    for (let t = 0; t < index.length; t += 3) {
      const a = index[t], b = index[t + 1], d = index[t + 2];
      if (Math.min(depthOf[a], depthOf[b], depthOf[d]) >= DEEP) deep.push(a, b, d);
      else if (Math.max(depthOf[a], depthOf[b], depthOf[d]) > -0.06) shallow.push(a, b, d);
    }
    g.setAttribute('aSea', new THREE.BufferAttribute(sea, 1));
    g.setAttribute('aDepth', new THREE.BufferAttribute(depthOf, 1));
    for (const [list, solidly, order] of [[deep, true, 1], [shallow, false, 2]]) {
      const part = new THREE.BufferGeometry();
      for (const name of ['position', 'aSea', 'aDepth']) part.setAttribute(name, g.attributes[name]);
      part.setIndex(list);
      const m = new THREE.Mesh(part, waterMaterial(look, BASE, solidly));
      m.renderOrder = order;
      island.add(m);
    }
  }
  /* Biển ngoài và bầu trời: vẽ sau sa bàn, chỗ nào sa bàn che thì khỏi tô */
  function buildSeaAndSky() {
    // Các vòng tròn càng ra xa càng thưa: gần thì chính xác, xa thì chạm đúng đường chân trời
    const radii = [30, 70, 170, 480, 1600, 7000, 42000], seg = 48, pos = [0, 0, 0], index = [];
    for (const r of radii) for (let i = 0; i < seg; i++) pos.push(Math.cos(i / seg * PI * 2) * r, 0, Math.sin(i / seg * PI * 2) * r);
    for (let k = 0; k < radii.length; k++) {
      for (let i = 0; i < seg; i++) {
        const j = (i + 1) % seg, a = 1 + k * seg + i, b = 1 + k * seg + j;
        if (!k) index.push(0, b, a); else index.push(a - seg, b - seg, a, b - seg, b, a);
      }
    }
    const disc = new THREE.BufferGeometry();
    disc.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    disc.setIndex(index);
    const sea = new THREE.Mesh(disc, seaMaterial(look, [HALF_W + DECK - 0.12, HALF_D + DECK - 0.12], 0.68));
    sea.position.y = SEA_Y;
    sea.renderOrder = 8;
    sea.frustumCulled = false;
    const sky = new THREE.Mesh(new THREE.SphereGeometry(10, 24, 16), skyMaterial(look));
    sky.renderOrder = 9;
    sky.frustumCulled = false;
    scene.add(sea, sky);
  }

  /* ------------------------------------------------ Đường (vẽ thẳng lên mặt đất, ở đây chỉ ghi lại đường đi) */
  const roadGrid = new Map();
  function roadInfo(x, z) {
    let best = Infinity, angle = 0;
    const ci = Math.floor(x), cj = Math.floor(z);
    for (let i = ci - 1; i <= ci + 1; i++) {
      for (let j = cj - 1; j <= cj + 1; j++) {
        const list = roadGrid.get(i * 1000 + j);
        if (!list) continue;
        for (let k = 0; k < list.length; k += 3) {
          const d = (list[k] - x) ** 2 + (list[k + 1] - z) ** 2;
          if (d < best) { best = d; angle = list[k + 2]; }
        }
      }
    }
    return { dist: Math.sqrt(best), angle };
  }
  const bridge = (() => {
    const rz = riverZ(BRIDGE_X), span = riverHalf(BRIDGE_X) + 0.25, ramp = 1.15;
    const deckY = z => Math.max(heightAt(BRIDGE_X, z) + 0.05, 0.6 - 0.5 * clamp((Math.abs(z - rz) - span) / ramp, 0, 1));
    return { rz, span, ramp, z0: rz - span - ramp, z1: rz + span + ramp, deckY };
  })();
  const lampSpots = [];
  function buildRoads() {
    for (const raw of ROADS) {
      const pts = raw.map(p => (p === 'bridge-north' ? [BRIDGE_X, bridge.z0 + 0.05] : p === 'bridge-south' ? [BRIDGE_X, bridge.z1 - 0.05] : p));
      // Đường uốn cong mềm qua các điểm, không gãy khúc
      const curve = new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal');
      const line = curve.getSpacedPoints(Math.ceil(curve.getLength() / 0.15)).map(v => [v.x, v.z]);
      roadLines.push(line);
      for (let i = 0; i < line.length; i++) {
        const [x, z] = line[i], [x0, z0] = line[Math.max(0, i - 1)], [x1, z1] = line[Math.min(line.length - 1, i + 1)];
        const dx = x1 - x0, dz = z1 - z0, len = Math.hypot(dx, dz) || 1;
        const key = Math.floor(x) * 1000 + Math.floor(z);
        if (!roadGrid.has(key)) roadGrid.set(key, []);
        roadGrid.get(key).push(x, z, Math.atan2(-dz, dx));
        // Đèn đường: mỗi ~1,2 đơn vị một ngọn, đổi bên đường
        if (i % 8 === 4) {
          const side = (i / 8) % 2 < 1 ? 0.18 : -0.18, lx = x - dz / len * side, lz = z + dx / len * side, lh = heightAt(lx, lz);
          if (lh > 0.1 && !nearRiver(lx, lz, 0.1)) lampSpots.push([lx, lh, lz]);
        }
      }
    }
  }

  /* ------------------------------------------------ Cầu Cửa Việt (minh họa) */
  function buildBridge() {
    const parts = [], lamps = [];
    const steps = Math.ceil((bridge.z1 - bridge.z0) / 0.12);
    for (let i = 0; i < steps; i++) {
      const za = lerp(bridge.z0, bridge.z1, i / steps), zb = lerp(bridge.z0, bridge.z1, (i + 1) / steps);
      const ya = bridge.deckY(za), yb = bridge.deckY(zb), len = Math.hypot(zb - za, yb - ya), tilt = Math.atan2(yb - ya, zb - za);
      const mid = [(za + zb) / 2, (ya + yb) / 2];
      const piece = (w, h, x, y, hex) => parts.push(paint(new THREE.BoxGeometry(w, h, len + 0.01).rotateX(-tilt).translate(BRIDGE_X + x, mid[1] + y, mid[0]), hex));
      piece(0.42, 0.06, 0, -0.03, '#f2e9dc');
      piece(0.27, 0.008, 0, 0.003, '#8c93ab');
      if (i % 2) piece(0.014, 0.01, 0, 0.005, '#fff4cf');
      for (const side of [-0.195, 0.195]) { piece(0.02, 0.06, side, 0.03, '#ffffff'); piece(0.028, 0.014, side, 0.062, '#ff6a3d'); }
    }
    const pierZs = [];
    for (let z = bridge.rz - bridge.span + 0.12; z < bridge.rz + bridge.span; z += 0.42) {
      const bottom = heightAt(BRIDGE_X, z) - 0.05, top = bridge.deckY(z) - 0.06;
      parts.push(shadeUp(new THREE.CylinderGeometry(0.05, 0.065, top - bottom, 8).translate(BRIDGE_X, (top + bottom) / 2, z), '#9c917f', '#f4e8d6', bottom, top));
      parts.push(paint(new THREE.BoxGeometry(0.36, 0.045, 0.13).translate(BRIDGE_X, top - 0.015, z), '#efe2cd'));
      pierZs.push(z);
    }
    // Nhịp vòm đỡ dưới mặt cầu giữa các trụ
    for (let i = 0; i < pierZs.length - 1; i++) {
      const zMid = (pierZs[i] + pierZs[i + 1]) / 2, r = (pierZs[i + 1] - pierZs[i]) * 0.45;
      parts.push(paint(new THREE.TorusGeometry(r, 0.02, 6, 14, PI).rotateY(PI / 2).translate(BRIDGE_X, bridge.deckY(zMid) - 0.06 - r * 0.92, zMid), '#ffb13b'));
    }
    // Trụ cổng hai đầu cầu
    for (const endZ of [bridge.rz - bridge.span, bridge.rz + bridge.span]) {
      for (const side of [-0.2, 0.2]) parts.push(paint(new THREE.BoxGeometry(0.05, 0.2, 0.05).translate(BRIDGE_X + side, bridge.deckY(endZ) + 0.1, endZ), '#ffffff'));
    }
    for (let z = bridge.rz - bridge.span; z <= bridge.rz + bridge.span + 0.01; z += 0.55) {
      for (const side of [-0.2, 0.2]) {
        const y = bridge.deckY(z);
        parts.push(paint(new THREE.CylinderGeometry(0.008, 0.01, 0.24, 5).translate(BRIDGE_X + side, y + 0.12, z), '#5a6480'));
        lamps.push(paint(new THREE.SphereGeometry(0.024, 8, 6).translate(BRIDGE_X + side, y + 0.25, z), '#ffffff'));
        lightSpots.push([BRIDGE_X + side, y + 0.26, z]);
      }
    }
    const mesh = new THREE.Mesh(merge(parts), mat({ grow: 'late' }));
    mesh.castShadow = true;
    island.add(mesh, new THREE.Mesh(merge(lamps), lampWorldMat));
  }

  /* ------------------------------------------------ Rừng phi lao ven biển và cây trong làng */
  // Phi lao: thân mảnh, năm tầng lá chồng nhau, trong tối ngoài sáng, mép so le
  function treeGeometry() {
    const pos = [], nor = [], color = [], seg = Q.mobile ? 6 : 8;
    const corner = (x, y, z, nx, ny, nz, c) => { pos.push(x, y, z); nor.push(nx, ny, nz); color.push(c.r, c.g, c.b); };
    const bark0 = col('#5f3b2a'), bark1 = col('#a8714a');
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * PI * 2, b = ((i + 1) / 5) * PI * 2, r0 = 0.028, r1 = 0.014, h = 0.44;
      for (const [an, r, y, c] of [[a, r0, 0, bark0], [b, r1, h, bark1], [b, r0, 0, bark0], [a, r0, 0, bark0], [a, r1, h, bark1], [b, r1, h, bark1]]) corner(Math.cos(an) * r, y, Math.sin(an) * r, Math.cos(an), 0, Math.sin(an), c);
    }
    const tiers = [
      [0.15, 0.27, 0.3, '#0b5548', '#1f8a54'], [0.145, 0.42, 0.3, '#0d5f4c', '#2f9a55'], [0.122, 0.56, 0.3, '#136d4d', '#48ab55'],
      [0.094, 0.7, 0.3, '#20804e', '#6cbd57'], [0.062, 0.85, 0.32, '#3b9a50', '#98d162'],
    ];
    tiers.forEach(([r, y, h, dark, light], t) => {
      const inner = col(dark), outer = col(light);
      for (let i = 0; i < seg; i++) {
        const at = k => ((k + t * 0.5) / seg) * PI * 2, a = at(i), b = at(i + 1), m = (a + b) / 2;
        const rim = (an, k) => { const rr = r * (k % 2 ? 0.84 : 1.06), yy = y - (k % 2 ? 0 : 0.035); corner(Math.cos(an) * rr, yy, Math.sin(an) * rr, Math.cos(an) * 0.8, 0.6, Math.sin(an) * 0.8, outer); };
        corner(0, y + h, 0, Math.cos(m) * 0.5, 0.86, Math.sin(m) * 0.5, inner);
        rim(b, i + 1); rim(a, i);
      }
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(color, 3));
    return g;
  }
  function roundTreeGeometry() {
    const ball = (r, x, y, z, fine) => new THREE.IcosahedronGeometry(r, fine).scale(1, 0.86, 1).translate(x, y, z);
    return mergeSoft([
      shadeUp(new THREE.CylinderGeometry(0.016, 0.026, 0.28, 5).translate(0, 0.14, 0), '#6b4330', '#a8734a', 0, 0.28),
      shadeUp(ball(0.18, 0, 0.38, 0, 1), '#1c7a45', '#a5dd55', 0.24, 0.54),
      shadeUp(ball(0.12, 0.1, 0.48, 0.05, Q.mobile ? 0 : 1), '#2a8f49', '#c5ee66', 0.36, 0.6),
      shadeUp(ball(0.11, -0.1, 0.44, -0.05, 0), '#24864a', '#b2e35b', 0.34, 0.56),
    ]);
  }
  const treeMat = mat({ sway: true, grow: 'instance' }, { wrap: 0.3 });
  function buildForest() {
    const mesh = new THREE.InstancedMesh(treeGeometry(), treeMat, Q.trees);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'ZYX');
    const s = new THREE.Vector3(), p = new THREE.Vector3(), color = new THREE.Color();
    const near = spatialGrid(0.5);
    let count = 0, tries = 0;
    while (count < Q.trees && tries++ < Q.trees * 60) {
      const x = lerp(-HALF_W + 0.3, HALF_W - 0.3, rand()), z = lerp(-HALF_D + 0.3, HALF_D - 0.3, rand());
      const toCoast = coastX(z) - x, h = heightAt(x, z);
      if (h < 0.14) continue;
      if (nearRiver(x, z, 0.55)) continue;
      const belt = toCoast > 1.35 && toCoast < 2.5 + 1.25 * vnoise(x * 0.3 + 3, z * 0.55 + 11);
      const grove = !belt && toCoast > 4 && vnoise(x * 0.55 + 20, z * 0.55 - 8) > 0.72 && rand() < 0.5;
      if (!belt && !grove) continue;
      if (x > 0.2 && x < 4.8 && z > -3.0 && z < 2.3) continue;   // khu cảng và cửa sông
      // Chừa một khoảng trống từ đài tưởng niệm nhìn thẳng ra sông
      if (Math.hypot(x - MON.x, z - MON.z) < 1.15 || (Math.abs(x - MON.x) < 1.3 && z > MON.z && z < -2)) continue;
      if (roadInfo(x, z).dist < 0.26 || !near.clear(x, z, 0.19)) continue;
      near.add(x, z);
      const sc = 0.66 + rand() * 0.5;
      e.set((rand() - 0.5) * 0.08, rand() * PI * 2, 0.05 + rand() * 0.08, 'ZYX');   // nghiêng nhẹ theo gió biển
      q.setFromEuler(e);
      s.set(sc, sc * (0.9 + rand() * 0.4), sc);
      p.set(x, h - 0.02, z);
      mesh.setMatrixAt(count, m4.compose(p, q, s));
      // Mỗi cây một sắc: cây ngả lam, cây ngả vàng
      const k = 0.84 + rand() * 0.28, warm = rand();
      mesh.setColorAt(count, color.setRGB(k * (0.82 + warm * 0.42), k, k * (1.12 - warm * 0.34)));
      count++;
    }
    mesh.count = count;
    mesh.castShadow = true;
    island.add(mesh);
  }

  /* ------------------------------------------------ Làng hai bờ: nhà mái ngói, nhà ống; tối đến thì sáng đèn */
  // Hình đơn vị: tường rộng 1, sâu 1, cao 1; mái nhô ra ngoài tường. aPart = 1 là mái, lấy màu riêng của từng nhà.
  function houseGeometry(kind) {
    const pos = [], color = [], part = [];
    const face = (points, tone, which) => {
      for (const k of points.length === 4 ? [0, 1, 2, 0, 2, 3] : [0, 1, 2]) {
        pos.push(...points[k]);
        const t = typeof tone === 'number' ? tone : tone[k];
        color.push(t, t, t); part.push(which);
      }
    };
    const box = (x0, x1, y0, y1, z0, z1, low, high, which, lid = true) => {
      const up = [low, low, high, high];
      face([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], up, which);
      face([[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], up, which);
      face([[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], up, which);
      face([[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], up, which);
      if (lid) face([[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], high, which);
    };
    if (kind === 'tile') {
      box(-0.5, 0.5, 0, 1, -0.5, 0.5, 0.72, 1, 0, false);
      const top = 1.78, eave = 0.9, ox = 0.64, oz = 0.7, hip = 0.34;
      face([[-ox, eave, oz], [ox, eave, oz], [ox - hip, top, 0], [-ox + hip, top, 0]], [0.8, 0.8, 1.16, 1.16], 1);
      face([[ox, eave, -oz], [-ox, eave, -oz], [-ox + hip, top, 0], [ox - hip, top, 0]], [0.8, 0.8, 1.16, 1.16], 1);
      face([[ox, eave, oz], [ox, eave, -oz], [ox - hip, top, 0]], [0.76, 0.76, 1.1], 1);
      face([[-ox, eave, -oz], [-ox, eave, oz], [-ox + hip, top, 0]], [0.76, 0.76, 1.1], 1);
      box(-ox + hip - 0.03, ox - hip + 0.03, top - 0.05, top + 0.06, -0.05, 0.05, 1.2, 1.35, 1);   // bờ nóc
    } else {
      box(-0.5, 0.5, 0, 1, -0.5, 0.5, 0.74, 1.02, 0);
      for (const y of [0.36, 0.7]) box(-0.54, 0.54, y, y + 0.035, 0.46, 0.66, 0.9, 1.05, 0);         // ban công
      box(-0.56, 0.56, 0.97, 1.05, -0.56, 0.56, 0.95, 1.1, 1, false);
      box(-0.46, 0.2, 1, 1.18, -0.44, 0.02, 0.9, 1.1, 1);                                            // tum trên mái
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(color, 3));
    g.setAttribute('aPart', new THREE.Float32BufferAttribute(part, 1));
    g.computeVertexNormals();
    return g;
  }
  function buildVillage() {
    const houseMat = mat({ grow: 'instance', windows: true });
    const wallColors = ['#fff8ea', '#ffe9b8', '#ffd98a', '#d9f1ff', '#d8f5df', '#ffe0d2'].map(col);
    const roofColors = ['#f2552c', '#ff7438', '#dd3f27', '#ff8a45', '#e84a2b', '#2b8ade', '#16a097'].map(col);
    const zones = [
      [-3.7, 2.4, -7.9, -2.2, 0.42], [-3.7, 2.3, 2.0, 7.5, 0.36], [-5.8, -3.2, -8.7, -5.8, 0.08],
      [-5.8, -3.2, 5.8, 8.7, 0.07], [-10.5, -5.8, -3.7, -1.9, 0.07],
    ];
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), s = new THREE.Vector3(), p = new THREE.Vector3();
    for (const [kind, n] of [['tube', Q.townhouses], ['tile', Q.houses]]) {
      const geo = houseGeometry(kind), lit = new Float32Array(n), roof = new Float32Array(n * 3);
      geo.setAttribute('aLit', new THREE.InstancedBufferAttribute(lit, 1));
      geo.setAttribute('aRoof', new THREE.InstancedBufferAttribute(roof, 3));
      const mesh = new THREE.InstancedMesh(geo, houseMat, n);
      let count = 0, tries = 0;
      while (count < n && tries++ < n * 90) {
        let r = rand(), zone = zones[0];
        for (const zz of zones) { if (r < zz[4]) { zone = zz; break; } r -= zz[4]; }
        const x = lerp(zone[0], zone[1], rand()), z = lerp(zone[2], zone[3], rand()), h = heightAt(x, z);
        if (h < 0.18 || coastX(z) - x < 4.05) continue;
        if (nearRiver(x, z, 0.5)) continue;
        if (Math.hypot(x - MON.x, z - MON.z) < 1.25) continue;
        if (inPort(x, z)) continue;
        const road = roadInfo(x, z);
        // Nhà ống bám mặt đường, nhà mái ngói lùi vào trong
        if (road.dist < 0.27 || (kind === 'tube' ? road.dist > 0.5 : road.dist > 1.4 && rand() > 0.15)) continue;
        if (!houseSpots.clear(x, z, kind === 'tube' ? 0.34 : 0.43)) continue;
        houseSpots.add(x, z);
        yards.push([x, z]);
        const yaw = (road.dist < 1.4 ? road.angle : rand() * PI) + (rand() < 0.5 ? 0 : PI / 2) + (rand() - 0.5) * 0.15;
        q.setFromAxisAngle(up, yaw);
        if (kind === 'tube') s.set(0.17 + rand() * 0.05, 0.4 + rand() * 0.2, 0.26 + rand() * 0.06);
        else s.set(0.27 + rand() * 0.12, 0.15 + rand() * 0.06, 0.21 + rand() * 0.07);
        mesh.setMatrixAt(count, m4.compose(p.set(x, h - 0.03, z), q, s));
        mesh.setColorAt(count, wallColors[Math.floor(rand() * wallColors.length)]);
        roofColors[Math.floor(rand() * roofColors.length)].toArray(roof, count * 3);
        lit[count] = rand() < 0.8 ? 0.45 + rand() * 0.55 : 0;
        count++;
      }
      mesh.count = count;
      mesh.castShadow = true;
      island.add(mesh);
    }
  }
  function buildRoundTrees() {
    const mesh = new THREE.InstancedMesh(roundTreeGeometry(), treeMat, Q.roundTrees);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), s = new THREE.Vector3(), p = new THREE.Vector3(), color = new THREE.Color();
    let count = 0, tries = 0;
    while (count < Q.roundTrees && tries++ < Q.roundTrees * 80) {
      const x = lerp(-HALF_W + 0.4, HALF_W - 0.4, rand()), z = lerp(-HALF_D + 0.4, HALF_D - 0.4, rand()), h = heightAt(x, z);
      if (h < 0.18 || coastX(z) - x < 4.1 || nearRiver(x, z, 0.4) || inPort(x, z)) continue;
      if (Math.hypot(x - MON.x, z - MON.z) < 1.1 || roadInfo(x, z).dist < 0.24) continue;
      let nearHouse = false;
      houseSpots.near(x, z, (hx, hz) => { if ((hx - x) ** 2 + (hz - z) ** 2 < 0.8) nearHouse = true; });
      if (!houseSpots.clear(x, z, 0.3)) continue;
      if (!nearHouse && rand() > 0.12) continue;
      const sc = 0.75 + rand() * 0.5;
      q.setFromAxisAngle(up, rand() * PI * 2);
      mesh.setMatrixAt(count, m4.compose(p.set(x, h - 0.02, z), q, s.set(sc, sc * (0.9 + rand() * 0.25), sc)));
      const k = 0.88 + rand() * 0.24, warm = rand();
      mesh.setColorAt(count, color.setRGB(k * (0.86 + warm * 0.4), k, k * (1.05 - warm * 0.3)));
      count++;
    }
    mesh.count = count;
    mesh.castShadow = true;
    island.add(mesh);
  }
  function buildBushes() {
    const mesh = new THREE.InstancedMesh(shadeUp(new THREE.IcosahedronGeometry(1, 0), '#3f9c48', '#ffffff', -0.9, 0.9), mat({ grow: 'instance' }, { wrap: 0.3 }), Q.bushes);
    const greens = ['#69bf4c', '#9fdc58', '#45a84c', '#c3ea62', '#ff8fb1', '#ffd34d'].map(col);   // thỉnh thoảng có bụi hoa
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(), p = new THREE.Vector3();
    let count = 0, tries = 0;
    while (count < Q.bushes && tries++ < Q.bushes * 60) {
      const x = lerp(-HALF_W + 0.2, HALF_W - 0.2, rand()), z = lerp(-HALF_D + 0.2, HALF_D - 0.2, rand()), h = heightAt(x, z);
      if (h < 0.15 || nearRiver(x, z, 0.15) || inPort(x, z) || Math.hypot(x - MON.x, z - MON.z) < 0.98) continue;
      const toCoast = coastX(z) - x, road = roadInfo(x, z).dist;
      if (toCoast < 1.6 || road < 0.2) continue;
      let nearHouse = false;
      houseSpots.near(x, z, (hx, hz) => { if ((hx - x) ** 2 + (hz - z) ** 2 < 0.5) nearHouse = true; });
      if (!houseSpots.clear(x, z, 0.2)) continue;
      const bank = nearRiver(x, z, 0.9) && x < 1;
      if (!(nearHouse || bank || road < 0.45 || (toCoast < 4.4 && rand() < 0.4))) continue;
      const r = 0.055 + rand() * 0.07, pick = rand();
      e.set((rand() - 0.5) * 0.5, rand() * PI, (rand() - 0.5) * 0.5);
      mesh.setMatrixAt(count, m4.compose(p.set(x, h + r * 0.35, z), q.setFromEuler(e), s.set(r, r * 0.75, r)));
      mesh.setColorAt(count, greens[pick > 0.95 ? 4 : pick > 0.9 ? 5 : Math.floor(pick / 0.9 * 4)]);
      count++;
    }
    mesh.count = count;
    mesh.castShadow = true;
    island.add(mesh);
  }

  /* ------------------------------------------------ Thuyền đánh cá */
  function boatGeometry(hullHex, stripeHex) {
    const L = 0.5, B = 0.16;
    // Mạn cong: mũi vểnh cao, lái hơi nhô, giống thuyền gỗ miền Trung
    const sheer = x => 0.085 + 0.1 * smooth(0.05, L / 2, x) ** 1.4 + 0.02 * smooth(0.1, L / 2, -x);
    const half = [[-L / 2, B * 0.4], [-L * 0.36, B * 0.5], [-L * 0.12, B * 0.52], [L * 0.12, B * 0.48], [L * 0.28, B * 0.34], [L * 0.41, B * 0.16], [L / 2 + 0.03, 0]];
    const outline = [...half, ...half.slice(0, -1).reverse().map(([x, z]) => [x, -z])];
    const hull = [], stripe = [], line = [], deck = [], bottom = [];
    for (let i = 0; i < outline.length; i++) {
      const [x0, z0] = outline[i], [x1, z1] = outline[(i + 1) % outline.length], y0 = sheer(x0), y1 = sheer(x1);
      const strip = (to, a, b, sa, sb) => to.push(x0 * sa, y0 * a + (a - 1) * 0.03, z0 * sa, x1 * sa, y1 * a + (a - 1) * 0.03, z1 * sa, x1 * sb, y1 * b + (b - 1) * 0.03, z1 * sb, x0 * sa, y0 * a + (a - 1) * 0.03, z0 * sa, x1 * sb, y1 * b + (b - 1) * 0.03, z1 * sb, x0 * sb, y0 * b + (b - 1) * 0.03, z0 * sb);
      strip(stripe, 1, 0.74, 1, 0.97);
      strip(line, 0.74, 0.62, 0.975, 0.955);
      strip(hull, 0.62, -0.2, 0.95, 0.72);
      deck.push(0, 0.075, 0, x1 * 0.93, y1 * 0.84, z1 * 0.9, x0 * 0.93, y0 * 0.84, z0 * 0.9);
      bottom.push(0, -0.05, 0, x0 * 0.72, y0 * -0.2 - 0.036, z0 * 0.72, x1 * 0.72, y1 * -0.2 - 0.036, z1 * 0.72);
    }
    return merge([
      triangles(hull, hullHex), triangles(stripe, stripeHex), triangles(line, '#ffffff'), triangles(deck, '#e2a869'), triangles(bottom, '#8e2a1e'),
      paint(new THREE.BoxGeometry(0.13, 0.1, 0.1).translate(-0.12, 0.13, 0), '#ffffff'),
      paint(new THREE.BoxGeometry(0.05, 0.036, 0.104).translate(-0.085, 0.145, 0), '#27466b'),
      paint(new THREE.BoxGeometry(0.16, 0.018, 0.13).translate(-0.12, 0.188, 0), stripeHex),
      paint(new THREE.CylinderGeometry(0.006, 0.008, 0.3, 5).translate(0.06, 0.22, 0), '#6b4630'),
      paint(new THREE.BoxGeometry(0.2, 0.006, 0.006).rotateZ(0.5).translate(-0.02, 0.28, 0), '#6b4630'),
      paint(new THREE.BoxGeometry(0.07, 0.044, 0.004).translate(0.1, 0.345, 0), '#f02a20'),
      paint(new THREE.SphereGeometry(0.018, 6, 5).translate(0.02, 0.1, 0.045), '#ff8a2a'),
      paint(new THREE.SphereGeometry(0.018, 6, 5).translate(0.14, 0.12, -0.02), '#ffd23f'),
    ]);
  }
  const boatInstMat = mat({ grow: 'instance', wet: true }, { wrap: 0.16 });
  const boatMat = mat({ wet: true }, { wrap: 0.16 });
  const shipMat = mat({ grow: 'late', wet: true });
  const boatGeos = [boatGeometry('#1769d8', '#f2412c'), boatGeometry('#0c9f9a', '#ffc42e'), boatGeometry('#2746b4', '#ff7a33')];
  const moored = [];        // { mesh, index, x, z, yaw, phase }
  const sailing = [];       // { mesh, curve, speed, offset, lamp, wake, wakeMat }
  let mooredRipples = null, wakeTex = null;
  let beaconPivot = null, beaconSweepMat = null, beaconGlow = null;
  const craneBooms = [], buoys = [], vehicles = [];

  function bankZNorth(x) {
    const rz = riverZ(x);
    for (let z = rz; z > rz - 4; z -= 0.02) if (heightAt(x, z) > 0.03) return z;
    return rz - riverHalf(x);
  }
  const port = {};
  function quayBox(xa, xb, depth, color, y = 0.07, height = 0.18) {
    const za = bankZNorth(xa) + 0.12, zb = bankZNorth(xb) + 0.12;
    const len = Math.hypot(xb - xa, zb - za), yaw = Math.atan2(-(zb - za), xb - xa);
    const g = new THREE.BoxGeometry(len, height, depth).rotateY(yaw).translate((xa + xb) / 2, y, (za + zb) / 2);
    const quay = { geo: paint(g, color), xa, xb, za, zb, yaw, len, deep: 0.95 };
    quays.push(quay);
    return quay;
  }
  function buildPort() {
    const parts = [];
    // Cảng cá: kè dọc bờ Bắc gần cửa sông, thuyền neo thành hàng
    const fish = quayBox(1.55, 4.25, 0.34, '#efe6da');
    parts.push(fish.geo);
    port.quay = fish;
    port.x = (fish.xa + fish.xb) / 2; port.z = (fish.za + fish.zb) / 2; port.yaw = fish.yaw;
    const meshes = boatGeos.map(g => new THREE.InstancedMesh(g, boatInstMat, 8));
    meshes.forEach(m => { m.count = 0; m.castShadow = true; island.add(m); });
    for (let i = 0; i < 12; i++) {
      const t = 0.06 + (i / 11) * 0.88;
      const qx = lerp(fish.xa, fish.xb, t), qz = lerp(fish.za, fish.zb, t);
      const x = qx + Math.sin(fish.yaw) * 0.43, z = qz + Math.cos(fish.yaw) * 0.43;   // phía lòng sông
      const mesh = meshes[i % 3];
      moored.push({ mesh, index: mesh.count++, x, z, yaw: fish.yaw - PI / 2 + (rand() - 0.5) * 0.12, phase: rand() * 6 });
      if (i % 2 === 0) lightSpots.push([x, 0.3, z]);   // đèn thuyền
    }
    mooredRipples = new THREE.InstancedMesh(
      new THREE.RingGeometry(0.18, 0.22, 24).rotateX(-PI / 2),
      new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.34, depthWrite: false }),
      moored.length
    );
    island.add(mooredRipples);
    // Kè chắn sóng và đèn luồng cửa biển phía Bắc cửa sông
    const bx = MOUTH_X + 0.45, bz = -1.35;
    parts.push(paint(new THREE.BoxGeometry(0.95, 0.22, 0.22).translate(bx - 0.38, -0.02, bz), '#b9a58e'));
    parts.push(paint(new THREE.CylinderGeometry(0.16, 0.2, 0.24, 10).translate(bx + 0.1, 0.0, bz), '#cdb89c'));
    parts.push(paint(new THREE.CylinderGeometry(0.075, 0.095, 0.22, 12).translate(bx + 0.1, 0.22, bz), '#f7f4ec'));
    parts.push(paint(new THREE.CylinderGeometry(0.065, 0.075, 0.18, 12).translate(bx + 0.1, 0.42, bz), '#ff4127'));
    parts.push(paint(new THREE.CylinderGeometry(0.055, 0.065, 0.16, 12).translate(bx + 0.1, 0.59, bz), '#f7f4ec'));
    parts.push(paint(new THREE.ConeGeometry(0.07, 0.08, 12).translate(bx + 0.1, 0.78, bz), '#ff4127'));
    island.add(new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.09, 10).translate(bx + 0.1, 0.71, bz), lampWorldMat));
    lightSpots.push([bx + 0.1, 0.72, bz]);
    beaconPivot = new THREE.Group();
    beaconPivot.position.set(bx + 0.1, 0.71, bz);
    const beamMap = pixelTexture(128, 64, (u, v) => {
      const spread = 0.05 + 0.95 * u, across = (v - 0.5) * 2 / spread;
      return Math.exp(-across * across * 4.2) * (1 - u) ** 1.7;
    });
    beaconSweepMat = new THREE.MeshBasicMaterial({
      map: beamMap, color: '#ffe3a6', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false,
    });
    const sweepGeo = new THREE.PlaneGeometry(4.8, 1.5).translate(2.4, 0, 0);
    for (let i = 0; i < 3; i++) {
      const blade = new THREE.Mesh(sweepGeo, beaconSweepMat);
      blade.rotation.x = i * PI / 3;
      beaconPivot.add(blade);
    }
    beaconGlow = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glowTex, color: '#ffd98a', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0, fog: false,
    }));
    beaconGlow.scale.setScalar(0.55);
    beaconPivot.add(beaconGlow);
    beaconPivot.visible = false;
    island.add(beaconPivot);
    // Chợ cá: mái xanh rộng cạnh kè
    const hx = 3.1, hz = bankZNorth(3.1) - 0.55, hy = heightAt(hx, hz);
    parts.push(paint(new THREE.BoxGeometry(0.95, 0.12, 0.42).rotateY(fish.yaw).translate(hx, hy + 0.06, hz), '#f2eee4'));
    parts.push(paint(new THREE.ConeGeometry(0.74, 1, 4).rotateY(PI / 4).scale(1.08, 0.2, 0.52).rotateY(fish.yaw).translate(hx, hy + 0.22, hz), '#1f8fe0'));
    // Cảng hàng: kè, cần cẩu xoay nhẹ, công-te-nơ, phao luồng và tàu hàng
    const cargo = quayBox(-1.4, 0.6, 0.4, '#dfe0e6');
    parts.push(cargo.geo);
    const craneBoomMat = mat({ grow: 'late' });
    [-0.95, -0.15].forEach((cx, ci) => {
      const cz = bankZNorth(cx) - 0.12, base = heightAt(cx, cz);
      parts.push(paint(new THREE.BoxGeometry(0.09, 0.82, 0.09).translate(cx, base + 0.41, cz), '#ffb921'));
      const boomGeo = merge([
        paint(new THREE.BoxGeometry(0.06, 0.05, 0.8).translate(0, 0.02, 0.28), '#ffb921'),
        paint(new THREE.BoxGeometry(0.14, 0.1, 0.14).translate(0, -0.04, -0.06), '#f3efe5'),
        paint(new THREE.CylinderGeometry(0.006, 0.006, 0.22, 4).translate(0, -0.11, 0.56), '#7c8689'),
        paint(new THREE.BoxGeometry(0.11, 0.07, 0.08).translate(0, -0.22, 0.56), ci ? '#1c7ed6' : '#f2552c'),
      ]);
      const boom = new THREE.Mesh(boomGeo, craneBoomMat);
      boom.position.set(cx, base + 0.78, cz);
      boom.castShadow = true;
      island.add(boom);
      craneBooms.push({ mesh: boom, phase: ci * 2.1 });
      lightSpots.push([cx, base + 0.86, cz]);
    });
    // Hai phao báo luồng đỏ/xanh ở cửa biển nhấp nhô theo sóng
    [
      [MOUTH_X + 0.85, riverZ(MOUTH_X) - 0.85, '#ff4127', '#ff6454', 0],
      [MOUTH_X + 0.95, riverZ(MOUTH_X) + 0.92, '#18a765', '#6df2a4', 2.4],
    ].forEach(([px, pz, bodyHex, glowHex, phase]) => {
      const bg = new THREE.Group();
      const bGeo = merge([
        paint(new THREE.CylinderGeometry(0.075, 0.095, 0.09, 8).translate(0, 0.02, 0), bodyHex),
        paint(new THREE.ConeGeometry(0.042, 0.11, 6).translate(0, 0.11, 0), bodyHex),
      ]);
      const body = new THREE.Mesh(bGeo, craneBoomMat);
      const tip = new THREE.Sprite(new THREE.SpriteMaterial({
        map: glowTex, color: glowHex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0, fog: false,
      }));
      tip.position.y = 0.2;
      tip.scale.setScalar(0.32);
      bg.add(body, tip);
      bg.position.set(px, 0.02, pz);
      island.add(bg);
      buoys.push({ group: bg, tip, px, pz, phase });
    });
    const boxColors = ['#f2552c', '#1c7ed6', '#22ab6a', '#ffbe2e', '#7d55cc', '#17a7b5'];
    for (let i = 0; i < 6; i++) {
      const cx = -1.25 + (i % 3) * 0.34, cz = bankZNorth(cx) - 0.5 - Math.floor(i / 3) * 0.17, base = heightAt(cx, cz);
      for (let k = 0; k < 1 + (i % 2); k++) parts.push(paint(new THREE.BoxGeometry(0.3, 0.13, 0.14).translate(cx, base + 0.065 + k * 0.13, cz), boxColors[(i + k) % boxColors.length]));
    }
    const sx = -0.4, sz = bankZNorth(-0.4) + 0.5;
    const ship = [
      paint(new THREE.BoxGeometry(1.5, 0.2, 0.34).translate(0, 0.02, 0), '#1560bd'),
      paint(new THREE.CylinderGeometry(0.17, 0.17, 0.2, 3).rotateY(-PI / 6).scale(1.4, 1, 1).translate(0.87, 0.02, 0), '#1560bd'),   // mũi tàu
      paint(new THREE.BoxGeometry(1.5, 0.04, 0.35).translate(0, 0.13, 0), '#f0402a'),
      paint(new THREE.BoxGeometry(0.3, 0.26, 0.28).translate(-0.55, 0.28, 0), '#f5f2ea'),
      paint(new THREE.BoxGeometry(0.2, 0.08, 0.3).translate(-0.55, 0.45, 0), '#f5f2ea'),
      paint(new THREE.BoxGeometry(0.6, 0.12, 0.26).translate(0.15, 0.21, 0), '#ff8f2b'),
    ];
    const shipGeo = merge(ship);
    shipGeo.rotateY(cargo.yaw);
    shipGeo.translate(sx, 0, sz);
    const shipMesh = new THREE.Mesh(shipGeo, shipMat);
    shipMesh.castShadow = true;
    island.add(shipMesh);
    lightSpots.push([sx - 0.5, 0.55, sz]);
    const mesh = new THREE.Mesh(merge(parts), mat({ grow: 'late' }));
    mesh.castShadow = true;
    island.add(mesh);
  }
  function buildSailing() {
    const paths = [
      { pts: [[0.8, -0.8], [2.6, -0.8], [4.0, 0.25], [5.2, 1.05], [7.0, 1.4], [9.5, 0.2], [10.2, 2.8], [8.0, 3.6], [6.0, 2.2], [5.0, 1.0], [3.6, 0.9], [2.0, 0.95], [0.8, 0.6]], speed: 1 / 75 },
      { pts: [[7.5, -4.5], [11.0, -5.5], [11.5, -1.0], [8.5, -1.6]], speed: 1 / 95 },
      { pts: [[8.0, 4.8], [11.5, 6.5], [12.0, 3.0], [9.0, 2.8]], speed: 1 / 85 },
    ];
    // Vệt bọt: hai cánh chữ V tản dần và dải nước trắng sau bánh lái, nhạt hẳn ở cuối
    wakeTex = pixelTexture(256, 96, (u, v) => {
      const x = 1 - u, off = Math.abs(v - 0.5), arm = 0.05 + 0.36 * x, soft = 0.018 + 0.06 * x;
      const streak = 0.62 + 0.38 * Math.sin(x * 46 + Math.sin(off * 38 + x * 9) * 1.7) * Math.sin(x * 17 + off * 61);
      const wings = Math.exp(-(((off - arm) / soft) ** 2)) * (1 - x) ** 1.3;
      const churn = Math.exp(-((off / (0.045 + 0.05 * x)) ** 2)) * (1 - x) ** 2.1;
      return clamp((wings * 0.9 + churn) * streak * smooth(0, 0.05, x), 0, 1);
    });
    const wakeGeo = new THREE.PlaneGeometry(1.75, 0.74).rotateX(-PI / 2).translate(-1.03, 0.006, 0);
    paths.forEach((path, i) => {
      const curve = new THREE.CatmullRomCurve3(path.pts.map(([x, z]) => new THREE.Vector3(x, 0, z)), true, 'centripetal');
      const mesh = new THREE.Mesh(boatGeos[i % 3], boatMat);
      const wakeMat = new THREE.MeshBasicMaterial({ map: wakeTex, color: '#ffffff', transparent: true, opacity: 0, depthWrite: false });
      const wake = new THREE.Mesh(wakeGeo, wakeMat);
      mesh.add(wake);
      const lamp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: '#ffc46a', transparent: true, depthWrite: false, opacity: 0 }));
      lamp.position.set(0.06, 0.34, 0);
      lamp.scale.setScalar(0.5);
      mesh.add(lamp);
      island.add(mesh);
      sailing.push({ mesh, curve, size: i === 0 ? 1.1 : 1.45, speed: path.speed, offset: i * 0.37, lamp, wake, wakeMat });
    });
  }

  /* ------------------------------------------------ Thuyền cá ngoài khơi: chạy vòng quanh sa bàn, vệt nước uốn theo đúng đường đi.
     Hải âu bay theo thuyền. Tối đến thì thuyền lên đèn, ánh đèn loang trên nước về phía người xem */
  const offshore = [], WAKE_CUTS = 18, WAKE_DAY = col('#ffffff'), WAKE_NIGHT = col('#86b4f0');
  const along = (line, u, out) => {
    const k = (u - Math.floor(u)) * (line.length - 1), i = Math.min(line.length - 2, Math.floor(k));
    return out.lerpVectors(line[i], line[i + 1], k - i);
  };
  let offWake = null, offLamp = null, offSheen = null;
  function buildOffshore() {
    if (Q.low) return;
    offWake = new THREE.MeshBasicMaterial({ map: wakeTex, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide });
    offLamp = new THREE.SpriteMaterial({ map: glowTex, color: '#ffbe62', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0, fog: false });
    offSheen = new THREE.MeshBasicMaterial({ map: glowTex, color: '#ff9a40', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0, fog: false });
    const shadeMat = cloudShadowMaterial(look, glowTex), lying = new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), uv = [], index = [];
    for (let k = 0; k <= WAKE_CUTS; k++) {
      uv.push(1 - k / WAKE_CUTS, 0, 1 - k / WAKE_CUTS, 1);
      if (k) index.push(k * 2 - 2, k * 2 - 1, k * 2, k * 2 - 1, k * 2 + 1, k * 2);
    }
    // Ba đường chạy: phía Tây, phía Bắc, phía Đông sa bàn [tâm x, tâm z, bán kính x, bán kính z, chiều chạy, [chỗ bắt đầu, cỡ thuyền]]
    [
      [-23, -4, 6.5, 12, 1, [[0.1, 3.1], [0.6, 2.7]]],
      [2, -21, 19, 5.4, -1, [[0.28, 3.2], [0.78, 2.8]]],
      [24.5, -4, 6, 13, 1, [[0.02, 2.8], [0.52, 3.2]]],
    ].forEach(([cx, cz, rx, rz, way, boats], r) => {
      const pts = [];
      for (let i = 0; i < 12; i++) {
        const a = i / 12 * PI * 2 * way, sway = 1 + 0.1 * Math.sin(a * 2 + r * 2.1);
        pts.push(new THREE.Vector3(cx + Math.cos(a) * rx * sway, 0, cz + Math.sin(a) * rz * sway));
      }
      const curve = new THREE.CatmullRomCurve3(pts, true, 'centripetal'), length = curve.getLength(), line = curve.getSpacedPoints(240);
      for (const [offset, size] of boats.slice(0, Q.mobile ? 1 : 2)) {
        const boat = new THREE.Mesh(boatGeos[offshore.length % 3], boatMat), ribbon = new THREE.BufferGeometry();
        ribbon.setAttribute('position', new THREE.BufferAttribute(new Float32Array((WAKE_CUTS + 1) * 6), 3).setUsage(THREE.DynamicDrawUsage));
        ribbon.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
        ribbon.setIndex(index);
        const wake = new THREE.Mesh(ribbon, offWake), shade = new THREE.Mesh(lying, shadeMat), sheen = new THREE.Mesh(lying, offSheen), lamp = new THREE.Sprite(offLamp);
        wake.frustumCulled = false;
        shade.renderOrder = 1; wake.renderOrder = 2; sheen.renderOrder = 10;
        lamp.position.set(0.06, 0.34, 0);
        lamp.scale.setScalar(0.95);
        boat.add(lamp);
        boat.visible = shade.visible = wake.visible = sheen.visible = false;
        scene.add(shade, wake, sheen, boat);
        offshore.push({ boat, wake, shade, sheen, lamp, line, length, offset, size, speed: (0.34 + 0.05 * (offshore.length % 3)) / length, vis: 1, at: new THREE.Vector3() });
      }
    });
  }
  const offA = new THREE.Vector3(), offB = new THREE.Vector3();
  function sailOffshore(t, sail) {
    if (!offshore.length) return;
    const night = clamp(look.lamp.value, 0, 1), sun = look.sunDir.value, eye = camera.position, lean = 0.14 / Math.max(sun.y, 0.5);
    const here = sail * (1 - smooth(0.02, 0.4, cur.lanterns || 0));      // đêm thả hoa đăng: nhường mặt nước cho hoa
    offWake.opacity = 0.86 * here * (1 - 0.45 * night);
    offWake.color.copy(WAKE_DAY).lerp(WAKE_NIGHT, night);
    offLamp.opacity = night * 0.95;
    offSheen.opacity = night * 0.75;
    for (const s of offshore) {
      const go = t * s.speed + s.offset, step = 0.35 / s.length;
      along(s.line, go, s.at);
      along(s.line, go + step, offA);
      along(s.line, go - step, offB);
      const yaw = Math.atan2(offB.z - offA.z, offA.x - offB.x);
      // Sát ống kính quá thì thu lại, kẻo một mạn thuyền che cả màn hình
      const near = Math.hypot(s.at.x - eye.x, SEA_Y - eye.y, s.at.z - eye.z) < 8;
      s.vis += ((near ? 0 : 1) - s.vis) * 0.12;
      const size = s.size * s.vis * here, show = size > 0.05;
      s.boat.visible = s.wake.visible = s.shade.visible = show;
      s.lamp.visible = s.sheen.visible = show && night > 0.05;
      if (!show) continue;
      const beat = s.offset * 40;
      s.boat.position.set(s.at.x, SEA_Y + Math.sin(t * 1.3 + beat) * 0.016 * size, s.at.z);
      s.boat.rotation.set(Math.sin(t * 1.05 + beat) * 0.06, yaw, Math.sin(t * 1.3 + beat + 1.1) * 0.035, 'YXZ');
      s.boat.scale.setScalar(size);
      s.shade.position.set(s.at.x - sun.x * lean * size, SEA_Y + 0.01, s.at.z - sun.z * lean * size);
      s.shade.rotation.y = yaw;
      s.shade.scale.set(1.25 * size, 1, 0.72 * size);
      // Vệt nước là một dải mỏng nằm trên đúng quãng đường thuyền vừa đi qua, nên thuyền quẹo thì vệt cũng cong theo
      const place = s.wake.geometry.attributes.position, xyz = place.array, half = 0.5 * size;
      for (let k = 0, o = 0; k <= WAKE_CUTS; k++) {
        const u = go - (k / WAKE_CUTS * 3.1 - 0.24) * size / s.length;
        along(s.line, u, offA);
        along(s.line, u - step, offB);
        const dx = offA.x - offB.x, dz = offA.z - offB.z, len = Math.hypot(dx, dz) || 1, nx = -dz / len * half, nz = dx / len * half;
        xyz[o++] = offA.x + nx; xyz[o++] = SEA_Y + 0.016; xyz[o++] = offA.z + nz;
        xyz[o++] = offA.x - nx; xyz[o++] = SEA_Y + 0.016; xyz[o++] = offA.z - nz;
      }
      place.needsUpdate = true;
      if (s.sheen.visible) {
        const toward = Math.atan2(eye.x - s.at.x, eye.z - s.at.z);
        s.sheen.position.set(s.at.x + Math.sin(toward) * size * 0.6, SEA_Y + 0.013, s.at.z + Math.cos(toward) * size * 0.6);
        s.sheen.rotation.y = toward;
        s.sheen.scale.set(size * 0.9, 1, size * 2.5);
      }
    }
  }

  /* ------------------------------------------------ Xe cộ thu nhỏ qua cầu Cửa Việt & đường ven sông */
  function buildTraffic() {
    if (Q.low) return;
    const carMat = mat({ lone: true }, { reach: 0.1 });
    const surfaceY = (x, z) => {
      if (Math.abs(x - BRIDGE_X) < 0.36 && z >= bridge.z0 - 0.1 && z <= bridge.z1 + 0.1) return bridge.deckY(z) + 0.004;
      return heightAt(x, z) + 0.022;
    };
    const makeCarGeo = (bodyHex, roofHex) => merge([
      paint(new THREE.BoxGeometry(0.11, 0.048, 0.21).translate(0, 0.032, 0), bodyHex),
      paint(new THREE.BoxGeometry(0.092, 0.036, 0.11).translate(0, 0.072, -0.01), roofHex),
    ]);
    const southPts = [
      [-4.45, -9.1], [-4.3, -7.0], [-4.05, -5.0], [-4.15, -3.2],
      [BRIDGE_X + 0.05, bridge.z0], [BRIDGE_X + 0.05, bridge.rz], [BRIDGE_X + 0.05, bridge.z1],
      [-4.06, 3.6], [-3.86, 5.6], [-4.25, 9.1],
    ];
    const northPts = [
      [-4.35, 9.1], [-3.96, 5.6], [-4.16, 3.6],
      [BRIDGE_X - 0.05, bridge.z1], [BRIDGE_X - 0.05, bridge.rz], [BRIDGE_X - 0.05, bridge.z0],
      [-4.23, -3.2], [-4.14, -5.0], [-4.38, -7.0], [-4.52, -9.1],
    ];
    const portPts = [
      [-9.8, -2.74], [-7.0, -2.6], [-4.15, -3.2], [-4.08, -4.7],
      [-2.0, -4.9], [0.2, -4.55], [1.25, -4.1], [2.3, -3.05], [2.95, -2.45],
    ];
    const specs = [
      { pts: southPts, speed: 1 / 28, offset: 0.08, body: '#ffffff', roof: '#1c9fd6' },
      { pts: southPts, speed: 1 / 31, offset: 0.58, body: '#ffb324', roof: '#fff6df' },
      { pts: northPts, speed: 1 / 29, offset: 0.34, body: '#f4432b', roof: '#ffe9dc' },
      { pts: portPts, speed: 1 / 24, offset: 0.22, body: '#138f9c', roof: '#eafcff' },
      { pts: [...portPts].reverse(), speed: 1 / 26, offset: 0.72, body: '#2f9e53', roof: '#f3ffe9' },
    ];
    specs.forEach(sp => {
      const curve = new THREE.CatmullRomCurve3(sp.pts.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal');
      const g = new THREE.Group();
      const body = new THREE.Mesh(makeCarGeo(sp.body, sp.roof), carMat);
      const head = new THREE.Sprite(new THREE.SpriteMaterial({
        map: glowTex, color: '#fff1b5', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0, fog: false,
      }));
      head.position.set(0, 0.036, 0.14);
      head.scale.set(0.32, 0.2, 1);
      const tail = new THREE.Sprite(new THREE.SpriteMaterial({
        map: glowTex, color: '#ff5244', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0, fog: false,
      }));
      tail.position.set(0, 0.036, -0.13);
      tail.scale.set(0.22, 0.14, 1);
      g.add(body, head, tail);
      island.add(g);
      vehicles.push({ group: g, curve, speed: sp.speed, offset: sp.offset, head, tail, surfaceY });
    });
  }

  /* ------------------------------------------------ Thúng chai trên bãi biển */
  function buildBaskets() {
    const count = Q.mobile ? 10 : 16;
    const mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.075, 9, 4, 0, PI * 2, PI / 2, PI / 2).scale(1, 0.6, 1),
      plain({ grow: 'instance' }, '#c8813c', { double: true }), count);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(1, 1, 1), p = new THREE.Vector3();
    let placed = 0, tries = 0;
    while (placed < count && tries++ < 3000) {
      const z = rand() < 0.6 ? lerp(-8.2, -3.4, rand()) : lerp(3.0, 7.6, rand());
      const x = coastX(z) - lerp(0.15, 0.85, rand()), h = heightAt(x, z);
      if (h < 0.04 || h > 0.2) continue;
      const flip = rand() < 0.4;
      e.set(flip ? PI : 0, rand() * PI, 0);
      mesh.setMatrixAt(placed++, m4.compose(p.set(x, h + (flip ? 0.045 : 0.04), z), q.setFromEuler(e), s));
    }
    mesh.count = placed;
    mesh.castShadow = true;
    island.add(mesh);
  }

  /* ------------------------------------------------ Trên bãi: tốp người kéo lưới rùng, dù ở bãi tắm; ngoài khơi: đèn câu đêm */
  function buildBeachLife() {
    const pick = makeRandom(1967), parts = [];
    const person = (x, z, lean, shirt, y = Math.max(heightAt(x, z), 0.012)) => {
      parts.push(
        paint(new THREE.CylinderGeometry(0.013, 0.023, 0.082, 6).translate(0, 0.041, 0).rotateZ(lean).translate(x, y, z), shirt),
        paint(new THREE.ConeGeometry(0.037, 0.024, 8).translate(0, 0.094, 0).rotateZ(lean).translate(x, y, z), '#f0dfae'),
      );
    };
    const shirts = ['#ff5436', '#1a80d9', '#ffb421', '#1fa35f', '#a23fb0', '#fff7e6'];
    // Lưới rùng: hai tốp đứng trên cát kéo hai đầu dây, phao lưới vòng ra ngoài biển
    const z0 = 4.7, z1 = 6.9;
    for (const [z, side] of [[z0, -1], [z1, 1]]) {
      const shore = coastX(z);
      for (let i = 0; i < 5; i++) person(shore - 0.12 - i * 0.15, z + side * (0.015 + i * 0.03), 0.2 + pick() * 0.14, shirts[(i + (side > 0 ? 3 : 0)) % shirts.length]);
      const rope = new THREE.BoxGeometry(1.05, 0.007, 0.007).rotateY(side * 0.19);
      parts.push(paint(rope.translate(shore - 0.36, heightAt(shore - 0.36, z) + 0.075, z + side * 0.055), '#efe5ca'));
    }
    const floats = Q.low ? 18 : 34;
    for (let i = 0; i <= floats; i++) {
      const u = i / floats, z = lerp(z0, z1, u), x = coastX(z) + 0.06 + 1.75 * Math.sin(PI * u) ** 0.75;
      parts.push(paint(new THREE.SphereGeometry(0.02, 6, 4).translate(x, 0.05, z), i % 4 ? '#fbf4e4' : '#e86a3a'));
    }
    // Dù che nắng ở bãi tắm phía Bắc
    for (let i = 0; i < (Q.low ? 7 : 13); i++) {
      const z = lerp(-8.1, -5.4, (i + 0.5 * pick()) / 13), x = coastX(z) - 0.3 - (i % 2) * 0.24 - pick() * 0.08, y = heightAt(x, z);
      if (y < 0.02) continue;
      parts.push(
        paint(new THREE.CylinderGeometry(0.005, 0.005, 0.15, 5).translate(x, y + 0.075, z), '#f3ead6'),
        paint(new THREE.ConeGeometry(0.105, 0.05, 8).translate(x, y + 0.16, z), ['#ff4f35', '#fffaf0', '#12a0b5', '#ffc02e'][i % 4]),
      );
      if (i % 3 === 0) person(x + 0.1, z + 0.09, 0, shirts[i % shirts.length]);
    }
    // Người mua bán trên kè cảng cá
    const quay = port.quay;
    for (let i = 0; i < (Q.low ? 8 : 16); i++) {
      const t = lerp(0.05, 0.95, (i + pick() * 0.8) / 16), across = (pick() - 0.5) * 0.24;
      person(lerp(quay.xa, quay.xb, t) + Math.sin(quay.yaw) * across, lerp(quay.za, quay.zb, t) + Math.cos(quay.yaw) * across, 0, shirts[Math.floor(pick() * shirts.length)], 0.158);
    }
    const mesh = new THREE.Mesh(merge(parts), mat({ grow: 'late' }));
    mesh.castShadow = true;
    island.add(mesh);
    // Đèn câu mực ngoài khơi, chỉ thấy lúc trời tối
    for (let i = 0; i < (Q.mobile ? 6 : 10); i++) lightSpots.push([lerp(9.6, 12.4, pick()), 0.12, lerp(-8.2, 8.2, (i + pick()) / 10)]);
  }

  /* ------------------------------------------------ Đài tưởng niệm (minh họa) và lá cờ bay */
  function buildMonument() {
    const h = heightAt(MON.x, MON.z);
    const pole = [MON.x - 0.42, MON.z - 0.36];
    const g = merge([
      paint(new THREE.CylinderGeometry(0.62, 0.66, 0.08, 22).translate(0, h + 0.0, 0), '#ebe4d4'),
      paint(new THREE.BoxGeometry(0.56, 0.08, 0.56).translate(0, h + 0.08, 0), '#e0d8c7'),
      paint(new THREE.BoxGeometry(0.4, 0.08, 0.4).translate(0, h + 0.16, 0), '#e9e2d3'),
      paint(new THREE.CylinderGeometry(0.045, 0.1, 1.15, 4).rotateY(PI / 4).translate(0, h + 0.775, 0), '#f8f6f0'),
      paint(new THREE.BoxGeometry(0.42, 0.2, 0.06).rotateY(0.25).translate(-0.42, h + 0.12, 0.14), '#d6ccb9'),
      paint(new THREE.BoxGeometry(0.42, 0.2, 0.06).rotateY(-0.25).translate(0.42, h + 0.12, 0.14), '#d6ccb9'),
      paint(new THREE.CylinderGeometry(0.009, 0.012, 1.3, 6).translate(pole[0] - MON.x, h + 0.65, pole[1] - MON.z), '#d9d6cf'),
    ]);
    g.translate(MON.x, 0, MON.z);
    const mesh = new THREE.Mesh(g, mat({ grow: 'late' }));
    mesh.castShadow = true;
    island.add(mesh);
    const star = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? 0.036 : 0.088, a = PI / 2 + (i * PI) / 5;
      if (i) star.lineTo(Math.cos(a) * r, Math.sin(a) * r); else star.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    const starGeo = new THREE.ExtrudeGeometry(star, { depth: 0.02, bevelEnabled: false }).translate(MON.x, h + 1.44, MON.z - 0.01);
    island.add(new THREE.Mesh(starGeo, plain({ grow: 'late', shine: 40 }, '#ffb921', { emissive: '#ff9a1f', emissiveIntensity: 0.3 })));
    // Cờ đỏ sao vàng bay trên cột cờ cạnh đài
    const flagTex = canvasTexture(192, 128, (ctx, w, hh) => {
      ctx.fillStyle = '#da251d'; ctx.fillRect(0, 0, w, hh);
      ctx.fillStyle = '#ffcd00';
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const r = i % 2 ? hh * 0.15 : hh * 0.38, a = -PI / 2 + (i * PI) / 5;
        ctx.lineTo(w / 2 + Math.cos(a) * r, hh / 2 + 4 + Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
    });
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.48, 0.32, 16, 4).translate(0.24, 0, 0),
      plain({ flag: true, grow: 'scale', wet: true }, '#ffffff', { map: flagTex, double: true }));
    flag.position.set(pole[0] + 0.006, h + 1.3 - 0.17, pole[1]);
    flag.rotation.y = -0.35;
    island.add(flag);
  }

  /* ------------------------------------------------ Đèn đường */
  function buildLamps() {
    const spots = lampSpots.slice(0, Q.mobile ? 50 : 90);
    if (!spots.length) return;
    const poles = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.007, 0.009, 0.24, 5).translate(0, 0.12, 0),
      plain({ grow: 'instance' }, '#55607c'), spots.length);
    const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.02, 8, 6).translate(0, 0.25, 0), lampInstMat, spots.length);
    const m4 = new THREE.Matrix4();
    spots.forEach(([x, y, z], i) => {
      m4.makeTranslation(x, y - 0.01, z);
      poles.setMatrixAt(i, m4);
      bulbs.setMatrixAt(i, m4);
      lightSpots.push([x, y + 0.25, z]);
    });
    poles.castShadow = true;
    island.add(poles, bulbs);
  }
  /* Quầng sáng của mọi ngọn đèn, chỉ hiện lúc chiều tối */
  let glowPoints = null, rimLights = null;
  function buildGlows() {
    // Dây đèn treo quanh mạn bè, sáng dần khi chiều xuống
    const spots = [], x = HALF_W + DECK + 0.1, z = HALF_D + DECK + 0.1, y = BASE_Y + 0.12;
    for (let i = 0; i <= 30; i++) { const u = lerp(-x + 0.5, x - 0.5, i / 30); spots.push(u, y, z, u, y, -z); }
    for (let i = 0; i <= 20; i++) { const v = lerp(-z + 0.5, z - 0.5, i / 20); spots.push(x, y, v, -x, y, v); }
    const strand = new THREE.BufferGeometry();
    strand.setAttribute('position', new THREE.Float32BufferAttribute(spots, 3));
    rimLights = new THREE.Points(strand, new THREE.PointsMaterial({
      map: glowTex, color: '#ffbf5a', size: 0.95, blending: THREE.AdditiveBlending, sizeAttenuation: true, transparent: true, depthWrite: false, opacity: 0, fog: false,
    }));
    rimLights.visible = false;
    rimLights.renderOrder = 13;
    island.add(rimLights);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(lightSpots.flat(), 3));
    glowPoints = new THREE.Points(g, new THREE.PointsMaterial({
      map: glowTex, color: '#ffb04a', size: 1.9, blending: THREE.AdditiveBlending, sizeAttenuation: true, transparent: true, depthWrite: false, opacity: 0, fog: false,
    }));
    glowPoints.visible = false;
    island.add(glowPoints);
  }

  /* ------------------------------------------------ Hoa đăng: thả trên biển quanh sa bàn trong đêm kết */
  let lanternMesh = null, lanternGlow = null, lanternSheen = null, lanternSpots = [], lanternFor = '';
  function buildLanterns() {
    const pos = [], nor = [], color = [], n = Q.lanterns;
    const put = (corners, tints) => {
      const [A, B, C] = corners, u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], v = [C[0] - A[0], C[1] - A[1], C[2] - A[2]];
      const N = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], len = Math.hypot(...N);
      if (len < 1e-9) return;
      corners.forEach((p, i) => { pos.push(...p); nor.push(N[0] / len, N[1] / len, N[2] / len); color.push(tints[i].r, tints[i].g, tints[i].b); });
    };
    // Bông sen giấy: ba vòng cánh cong ôm ngọn nến. Gốc cánh ửng vàng vì nến, ra đầu cánh thì hồng dần
    const near = col('#ffe07a'), mid = col('#ff8a58'), tip = col('#ff4a97');
    const petal = (a, root, reach, base, height, width, tone) => {
      const at = (u, v) => {
        const w = width * Math.sin(PI * (0.16 + 0.84 * u)) ** 0.8 * v, r = root + reach * u ** 0.85, y = base + height * u ** 1.6 + Math.abs(v) * width * 0.32 * Math.sin(PI * u);
        return [Math.cos(a) * r - Math.sin(a) * w, y, Math.sin(a) * r + Math.cos(a) * w];
      };
      const tint = (u, v) => (u < 0.45 ? near.clone().lerp(mid, u / 0.45) : mid.clone().lerp(tip, (u - 0.45) / 0.55)).multiplyScalar(tone * (1 - 0.16 * Math.abs(v)));
      for (let i = 0; i < 3; i++) for (const side of [-1, 1]) {
        const u0 = i / 3, u1 = (i + 1) / 3;
        put([at(u0, 0), at(u1, 0), at(u1, side)], [tint(u0, 0), tint(u1, 0), tint(u1, side)]);
        put([at(u0, 0), at(u1, side), at(u0, side)], [tint(u0, 0), tint(u1, side), tint(u0, side)]);
      }
    };
    for (const [count, turn, ...form] of [[8, 0, 0.07, 0.33, 0.03, 0.06, 0.125, 0.82], [8, 0.5, 0.06, 0.24, 0.05, 0.17, 0.11, 0.98], [5, 0.2, 0.04, 0.12, 0.07, 0.25, 0.085, 1.12]]) {
      for (let i = 0; i < count; i++) petal((i + turn) / count * PI * 2, ...form);
    }
    // Đài hoa: lấp khe hở giữa các gốc cánh
    for (let i = 0; i < 10; i++) {
      const a0 = i / 10 * PI * 2, a1 = (i + 1) / 10 * PI * 2;
      put([[0, 0.11, 0], [Math.cos(a1) * 0.13, 0.035, Math.sin(a1) * 0.13], [Math.cos(a0) * 0.13, 0.035, Math.sin(a0) * 0.13]], [near, near, near]);
    }
    const wick = col('#fff3c4'), flame = col('#ffe08a');
    for (let i = 0; i < 4; i++) {
      const a0 = i * PI / 2, a1 = a0 + PI / 2, ring = a => [Math.cos(a) * 0.035, 0.17, Math.sin(a) * 0.035];
      put([ring(a0), [0, 0.34, 0], ring(a1)], [wick, flame, wick]);
      put([ring(a0), ring(a1), [0, 0.08, 0]], [wick, wick, flame]);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(color, 3));
    lanternMesh = new THREE.InstancedMesh(g, mat({ wet: true, lit: true }, { double: true }), n);
    const points = new THREE.BufferGeometry();
    points.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    lanternGlow = new THREE.Points(points, new THREE.PointsMaterial({ map: glowTex, color: '#ffa04a', size: 2.6, sizeAttenuation: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0, fog: false }));
    // Ánh nến loang trên mặt nước, kéo dài về phía người xem
    lanternSheen = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: glowTex, color: '#ff7a3a', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0, fog: false }), n);
    for (const o of [lanternMesh, lanternGlow, lanternSheen]) { o.frustumCulled = false; o.visible = false; scene.add(o); }
    lanternMesh.renderOrder = 7; lanternSheen.renderOrder = 10; lanternGlow.renderOrder = 11;
    lanternFor = '';
  }
  // Rải hoa. Trong phim: một vòng quanh sa bàn. Ở màn kết: rải theo đúng góc nhìn của người xem, gần thì to và thưa, xa thì nhỏ và dày,
  // chừa trống sau lời kết và nút bấm; điện thoại nhìn từ xa hơn nên hoa to lên cho vừa mắt.
  function placeLanterns(shot) {
    const pick = makeRandom(2707), n = Q.lanterns, clear = (x, z) => Math.abs(x) > HALF_W + 1.3 || Math.abs(z) > HALF_D + 1.3;
    const add = (x, z, size) => lanternSpots.push({ x, z, size, phase: pick() * 6.3, turn: pick() * PI });
    lanternSpots = [];
    if (!shot) {
      for (let tries = 0; lanternSpots.length < n && tries < n * 40; tries++) {
        const a = lerp(-0.5, 2.0, pick()), r = 15 + 20 * pick() ** 1.5, x = Math.sin(a) * r * 1.1 + 1, z = Math.cos(a) * r * 0.95;
        if (clear(x, z)) add(x, z, lerp(0.9, 1.7, pick()));
      }
      return;
    }
    const pose = {};
    evalShot(shot, pose);
    const ce = Math.cos(pose.el), eye = camera.clone(), ray = new THREE.Vector3(), placed = [];
    eye.position.set(pose.tx + pose.dist * Math.sin(pose.az) * ce, pose.ty + pose.dist * Math.sin(pose.el), pose.tz + pose.dist * Math.cos(pose.az) * ce);
    eye.lookAt(pose.tx, pose.ty, pose.tz);
    eye.setViewOffset(view.w, view.h, view.w / 2 - pose.ax, view.h / 2 - pose.ay, view.w, view.h);
    eye.updateMatrixWorld();
    const big = clamp(pose.dist / 62, 1, 2.4), words = closing.words.map(r => ({ ...r, top: r.top - scrollY, bottom: r.bottom - scrollY }));
    const from = shot.stageBounds.top - scrollY, to = closing.bottom - scrollY;
    for (let tries = 0; placed.length < n && tries < n * 160; tries++) {
      const sx = lerp(-0.03, 1.03, pick()) * view.w, sy = lerp(from, to, pick() ** 1.25);
      ray.set(sx / view.w * 2 - 1, 1 - sy / view.h * 2, 0.5).unproject(eye).sub(eye.position).normalize();
      if (ray.y > -0.02) continue;
      const far = (SEA_Y - eye.position.y) / ray.y, x = eye.position.x + ray.x * far, z = eye.position.z + ray.z * far;
      if (far > pose.dist * 1.9 || !clear(x, z)) continue;
      // Hoa trôi theo luồng nước thành từng cụm, giữa các cụm là khoảng nước trống
      const drift = 0.5 + 0.5 * Math.sin(x * 0.19 / big + 1.9 * Math.sin(z * 0.11 / big + 0.6)) * Math.cos(z * 0.16 / big - x * 0.05 / big + 0.9);
      if (pick() > 0.1 + 1.25 * drift * drift) continue;
      const size = lerp(0.85, 1.6, pick()) * big, half = size * 0.4 * view.h / (2 * HALF_FOV_TAN * far);
      if (words.some(r => Math.hypot(Math.max(r.left - sx, 0, sx - r.right), Math.max(r.top - sy, 0, sy - r.bottom)) < half + 26 + r.air)) continue;
      if (placed.some(p => Math.hypot(p[0] - sx, (p[1] - sy) * 1.5) < (p[2] + half) * 1.12 + 5)) continue;
      placed.push([sx, sy, half]);
      add(x, z, size);
    }
  }
  const lanternM = new THREE.Matrix4(), lanternQ = new THREE.Quaternion(), lanternE = new THREE.Euler(), lanternP = new THREE.Vector3(), lanternS = new THREE.Vector3();
  // Mỗi bông nhấp nhô, xoay và trôi theo con sóng của riêng mình
  function floatLanterns(t) {
    const glow = lanternGlow.geometry.attributes.position, big = lanternSpots.reduce((m, s) => Math.max(m, s.size), 1) / 1.65;
    lanternSpots.forEach((s, i) => {
      const x = s.x + Math.sin(t * 0.11 + s.phase) * 0.5, z = s.z + Math.cos(t * 0.09 + s.phase * 1.7) * 0.5, y = SEA_Y + 0.02 + Math.sin(t * 1.1 + x * 0.34 + z * 0.5) * 0.045 * s.size;
      lanternQ.setFromEuler(lanternE.set(Math.sin(t * 0.8 + s.phase) * 0.09, s.turn + Math.sin(t * 0.13 + s.phase) * 0.5, Math.cos(t * 0.7 + s.phase * 1.3) * 0.09));
      lanternMesh.setMatrixAt(i, lanternM.compose(lanternP.set(x, y, z), lanternQ, lanternS.setScalar(s.size)));
      glow.setXYZ(i, x, y + 0.36 * s.size, z);
      // Vệt nến luôn đổ thẳng về phía người xem
      const toward = Math.atan2(camera.position.x - x, camera.position.z - z);
      lanternQ.setFromEuler(lanternE.set(0, toward, 0));
      lanternSheen.setMatrixAt(i, lanternM.compose(lanternP.set(x + Math.sin(toward) * s.size * 0.8, SEA_Y + 0.012, z + Math.cos(toward) * s.size * 0.8), lanternQ, lanternS.set(s.size * 1.7, 1, s.size * 5.2)));
    });
    lanternMesh.count = lanternSheen.count = lanternSpots.length;
    lanternGlow.geometry.setDrawRange(0, lanternSpots.length);
    lanternGlow.material.size = 2.6 * big;
    lanternMesh.instanceMatrix.needsUpdate = lanternSheen.instanceMatrix.needsUpdate = glow.needsUpdate = true;
  }

  /* ------------------------------------------------ Mây, hải âu, mặt trời lúc hoàng hôn */
  const clouds = [], cloudMats = [], cloudShades = [];
  // Ba dáng mây, mỗi dáng vài búp lớn [ngang, cao, bán kính] tính theo chiều cao ảnh; búp nhỏ tự mọc quanh vành búp lớn.
  // Ảnh ghi hướng mặt của từng điểm (đỏ, lục), độ thoáng (lam, kẽ giữa các búp thì tối) và độ dày (alpha),
  // để nắng rọi từ phía nào thì mây sáng phía đó.
  const CLOUD_SHAPES = [
    [[0.9, 0.42, 0.28], [0.58, 0.34, 0.22], [1.22, 0.36, 0.24], [0.34, 0.27, 0.14], [1.5, 0.27, 0.14], [0.74, 0.63, 0.19], [1.06, 0.6, 0.19]],
    [[0.62, 0.42, 0.27], [0.98, 0.36, 0.23], [0.34, 0.29, 0.15], [1.3, 0.32, 0.18], [1.54, 0.26, 0.11], [0.56, 0.66, 0.17], [0.84, 0.55, 0.17]],
    [[1.16, 0.42, 0.27], [0.8, 0.37, 0.24], [0.48, 0.31, 0.17], [1.48, 0.3, 0.16], [0.27, 0.26, 0.1], [1.24, 0.65, 0.17], [0.94, 0.6, 0.18], [0.62, 0.46, 0.13]],
  ];
  function paintCloud(k) {
    const w = Q.mobile ? 222 : 300, h = Math.round(w / 1.85), size = w * h, pick = makeRandom(811 + k * 97), balls = [];
    const puff = (x, y, r, level) => {
      balls.push([x * h, y * h, r * h]);
      if (!level) return;
      const n = level > 1 ? 6 : 3, turn = pick() * 0.6;
      for (let i = 0; i < n; i++) {
        const a = -0.25 + (i + turn) / (n - 0.4) * (PI + 0.5), s = r * (0.34 + pick() * 0.2), px = x + Math.cos(a) * r * 0.86, py = y + Math.sin(a) * r * 0.86;
        if (py + s < 0.93 && py > 0.16 && px - s > 0.05 && px + s < 1.8) puff(px, py, s, level - 1);
      }
    };
    for (const [x, y, r] of CLOUD_SHAPES[k]) puff(x, y, r, 2);
    const make = () => new Float32Array(size), sum = make(), nx = make(), ny = make(), tall = make(), inside = make(), rough = make(), zoom = 348 / w;
    for (let y = 0, o = 0; y < h; y++) {
      for (let x = 0; x < w; x++, o++) rough[o] = (vnoise(x * zoom * 0.11 + k * 9, y * zoom * 0.11) - 0.5) * 0.6 + (vnoise(x * zoom * 0.27, y * zoom * 0.27 + k * 5) - 0.5) * 0.3;
    }
    // Các búp hoà vào nhau: búp nào nhô cao hơn thì nặng phần hơn
    for (const [bx, by, r] of balls) {
      const reach = r * 1.2;
      for (let y = Math.max(0, Math.ceil(by - reach)); y < Math.min(h, by + reach); y++) {
        for (let x = Math.max(0, Math.ceil(bx - reach)); x < Math.min(w, bx + reach); x++) {
          const dx = (x - bx) / r, dy = (y - by) / r, o = y * w + x, q = 1 - dx * dx - dy * dy + rough[o] * 0.55;
          if (q <= 0) continue;
          const up = Math.sqrt(q) * r, weight = Math.exp(up / h * 30);
          sum[o] += weight; nx[o] += dx * weight; ny[o] += dy * weight; tall[o] += up * weight;
          inside[o] = Math.max(inside[o], q * r * 0.5);
        }
      }
    }
    for (let o = 0; o < size; o++) if (sum[o]) { nx[o] /= sum[o]; ny[o] /= sum[o]; tall[o] /= sum[o]; }
    // Độ cao trung bình quanh từng điểm: thấp hơn xung quanh tức là kẽ giữa các búp
    const around = Float32Array.from(tall), R = Math.round(h * 0.055), line = new Float32Array(w);
    const blur = (lines, length, step, next) => {
      for (let i = 0; i < lines; i++) {
        const at = i * next;
        for (let j = -R, total = 0; j < length; j++) {
          if (j + R < length) total += around[at + (j + R) * step];
          if (j >= 0) line[j] = total / (2 * R + 1);
          if (j >= R) total -= around[at + (j - R) * step];
        }
        for (let j = 0; j < length; j++) around[at + j * step] = line[j];
      }
    };
    for (let pass = 0; pass < 2; pass++) { blur(h, w, 1, w); blur(w, h, w, 1); }
    const data = new Uint8Array(size * 4);
    for (let y = 0, o = 0; y < h; y++) {
      for (let x = 0; x < w; x++, o++) {
        data[o * 4] = 127.5 + 127 * clamp(nx[o], -1, 1); data[o * 4 + 1] = 127.5 + 127 * clamp(ny[o], -1, 1);
        data[o * 4 + 2] = 255 * clamp(0.66 + (tall[o] - around[o]) / (h * 0.07), 0, 1) * (0.58 + 0.42 * smooth(0.16, 0.62, y / h));
        data[o * 4 + 3] = 255 * smooth(0, h * 0.034, inside[o]) * smooth(0.13, 0.27, y / h + rough[o] * 0.1);
      }
    }
    const tex = new THREE.DataTexture(data, w, h, THREE.RGBAFormat);
    tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.generateMipmaps = true; tex.needsUpdate = true;
    cloudMats.push(cloudMaterial(look, tex));
    cloudShades.push(cloudShadowMaterial(look, tex));
  }
  function buildClouds() {
    const sheet = new THREE.PlaneGeometry(2, 2 / 1.85), lying = sheet.clone().rotateX(-PI / 2);
    for (let i = 0; i < Q.clouds; i++) {
      const mesh = new THREE.Mesh(sheet, cloudMats[i % cloudMats.length]), shade = new THREE.Mesh(lying, cloudShades[i % cloudMats.length]);
      const ang = (i / Q.clouds) * PI * 2 + rand() * 0.5, rad = 18 + rand() * 12, y = 1.6 + rand() * 4.2;
      // Ba dáng, lật gương thành sáu, mỗi đám lại dài ngắn khác nhau: nhìn cả trời không thấy hai đám giống hệt
      const wide = (i % 2 ? -1 : 1) * (0.94 + (i * 3 % 5) * 0.11), tall = 0.84 + (i * 2 % 5) * 0.07;
      mesh.userData = { ang, rad, y, speed: 0.004 + rand() * 0.005, vis: 1, size: 2.2 + rand() * 2.2, wide, tall, shade };
      mesh.renderOrder = 12;
      shade.renderOrder = 1;
      mesh.frustumCulled = shade.frustumCulled = false;
      clouds.push(mesh);
      scene.add(mesh, shade);
    }
    // Mây xa nằm trên đường chân trời, chỉ thấy khi máy quay hạ thấp
    for (let i = 0; i < 9; i++) {
      const mesh = new THREE.Mesh(sheet, cloudMats[(i * 2 + 1) % cloudMats.length]), a = (i + 0.25 + rand() * 0.5) / 9 * PI * 2, far = 900 + rand() * 500;
      mesh.position.set(Math.cos(a) * far, 50 + rand() * 190, Math.sin(a) * far);
      const size = 70 + rand() * 90;
      mesh.scale.set(size * (i % 2 ? 1 : -1), size, 1);
      mesh.renderOrder = 11;
      mesh.frustumCulled = false;
      scene.add(mesh);
    }
  }
  const birds = [];
  function buildBirds() {
    const wing = new THREE.BufferGeometry();
    wing.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.035, 0, 0, -0.035, 0.2, 0.02, -0.03], 3));
    wing.setAttribute('color', new THREE.Float32BufferAttribute([1, 1, 1, 0.86, 0.92, 1, 0.2, 0.26, 0.4], 3));   // trắng, đầu cánh xám như hải âu
    const mat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
    const count = Q.mobile ? 4 : 7;
    const hatch = (size, path) => {
      const bird = new THREE.Group(), left = new THREE.Mesh(wing, mat), right = new THREE.Mesh(wing, mat);
      right.scale.x = -1;
      bird.add(left, right);
      bird.scale.setScalar(size);
      bird.userData = { left, right, ...path };
      birds.push(bird);
      island.add(bird);
    };
    for (let i = 0; i < count; i++) {
      hatch(1, { cx: 3.5 + (rand() - 0.5) * 3, cz: (rand() - 0.5) * 4, r: 2 + rand() * 2.8, y: 1.9 + rand() * 1.4, speed: (0.18 + rand() * 0.12) * (rand() < 0.5 ? 1 : -1), phase: rand() * 6 });
    }
    // Hai đàn nhỏ bay theo hai chiếc thuyền ngoài khơi
    const pick = makeRandom(811), flock = offshore.length ? (Q.mobile ? 4 : 8) : 0;
    for (let i = 0; i < flock; i++) {
      const follow = offshore[i % 2 ? 0 : Math.floor(offshore.length / 3)];
      hatch(1.7, { follow, r: 0.7 + pick() * 1.3, y: SEA_Y + 1.25 + pick() * 1.1, speed: (0.45 + pick() * 0.3) * (i % 4 < 2 ? 1 : -1), phase: pick() * 6 });
    }
  }
  let sunDisk = null, sunHalo = null;
  let moonDisk = null, moonHalo = null, starPoints = null, starMat = null, shootingStar = null, shootingMat = null;
  function buildSunDisk() {
    const tex = canvasTexture(256, 256, (ctx, w, h) => {
      const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
      g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.5, 'rgba(255,250,232,1)'); g.addColorStop(0.93, 'rgba(255,226,170,1)'); g.addColorStop(0.97, 'rgba(255,214,150,0.55)'); g.addColorStop(1, 'rgba(255,206,140,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    });
    sunDisk = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, fog: false, opacity: 0 }));
    sunDisk.visible = false;
    sunDisk.renderOrder = 13;
    const haloTex = canvasTexture(256, 256, (ctx, w, h) => {
      const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
      g.addColorStop(0, 'rgba(255,214,140,0.9)'); g.addColorStop(0.14, 'rgba(255,190,110,0.5)'); g.addColorStop(0.42, 'rgba(255,140,90,0.16)'); g.addColorStop(1, 'rgba(255,120,90,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    });
    sunHalo = new THREE.Sprite(new THREE.SpriteMaterial({
      map: haloTex, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, opacity: 0,
    }));
    sunHalo.visible = false;
    sunHalo.renderOrder = 14;
    scene.add(sunHalo, sunDisk);
  }
  function buildSkyNight() {
    const moonTex = canvasTexture(512, 512, (ctx, w, h) => {
      const cx = w / 2, cy = h / 2, r = w * 0.24;
      const glow = ctx.createRadialGradient(cx, cy, r * 0.8, cx, cy, w * 0.5);
      glow.addColorStop(0, 'rgba(226,242,255,0.42)');
      glow.addColorStop(0.4, 'rgba(170,210,255,0.12)');
      glow.addColorStop(1, 'rgba(130,175,245,0)');
      ctx.fillStyle = glow; ctx.fillRect(0, 0, w, h);
      ctx.save();
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, PI * 2); ctx.clip();
      const orb = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.3, r * 0.05, cx, cy, r);
      orb.addColorStop(0, '#fdfeff');
      orb.addColorStop(0.7, '#e6f3fb');
      orb.addColorStop(1, '#c2d9ea');
      ctx.fillStyle = orb; ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
      // biển trăng: các mảng xám mờ chồng lên nhau
      const mr = makeRandom(1558);
      for (const [mx, my, rr] of [[-0.28, -0.22, 0.34], [0.12, -0.3, 0.26], [0.22, 0.06, 0.3], [-0.12, 0.2, 0.24], [0.02, 0.42, 0.16], [-0.42, 0.12, 0.18]]) {
        const g = ctx.createRadialGradient(cx + mx * r, cy + my * r, 0, cx + mx * r, cy + my * r, rr * r);
        g.addColorStop(0, 'rgba(150,158,172,0.42)'); g.addColorStop(0.7, 'rgba(160,168,182,0.22)'); g.addColorStop(1, 'rgba(170,176,190,0)');
        ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      }
      // miệng hố nhỏ: vành sáng phía nắng, lòng tối phía đối diện
      for (let i = 0; i < 26; i++) {
        const a = mr() * PI * 2, d = Math.sqrt(mr()) * r * 0.88, cr = r * (0.025 + mr() * 0.06);
        const x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d;
        ctx.fillStyle = 'rgba(120,128,142,0.28)'; ctx.beginPath(); ctx.arc(x + cr * 0.18, y + cr * 0.18, cr, 0, PI * 2); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,250,0.35)'; ctx.lineWidth = Math.max(1, cr * 0.22);
        ctx.beginPath(); ctx.arc(x, y, cr, PI * 0.95, PI * 1.75); ctx.stroke();
      }
      // viền tối dần như quả cầu thật
      const limb = ctx.createRadialGradient(cx, cy, r * 0.62, cx, cy, r);
      limb.addColorStop(0, 'rgba(40,60,90,0)'); limb.addColorStop(1, 'rgba(40,60,90,0.32)');
      ctx.fillStyle = limb; ctx.fillRect(0, 0, w, h);
      ctx.restore();
    });
    moonDisk = new THREE.Sprite(new THREE.SpriteMaterial({ map: moonTex, transparent: true, depthWrite: false, fog: false, opacity: 0 }));
    moonDisk.visible = false; moonDisk.renderOrder = 13;
    const moonHaloTex = canvasTexture(256, 256, (ctx, w, h) => {
      const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
      g.addColorStop(0, 'rgba(160,220,255,0.45)'); g.addColorStop(0.45, 'rgba(96,176,240,0.14)'); g.addColorStop(1, 'rgba(70,150,232,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    });
    moonHalo = new THREE.Sprite(new THREE.SpriteMaterial({
      map: moonHaloTex, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, opacity: 0,
    }));
    moonHalo.visible = false; moonHalo.renderOrder = 12;
    scene.add(moonHalo, moonDisk);

    const n = Q.mobile ? 420 : 900;
    const pos = new Float32Array(n * 3), phase = new Float32Array(n), size = new Float32Array(n), tint = new Float32Array(n * 3);
    const palette = [col('#ffffff'), col('#d8ebff'), col('#ffe9bf'), col('#b7dcff')];
    for (let i = 0; i < n; i++) {
      const th = rand() * PI * 2, el = lerp(0.03, 1.2, Math.pow(rand(), 1.5)), R = lerp(900, 1200, rand());
      pos[i * 3] = Math.cos(el) * Math.cos(th) * R;
      pos[i * 3 + 1] = Math.sin(el) * R;
      pos[i * 3 + 2] = Math.cos(el) * Math.sin(th) * R;
      phase[i] = rand() * PI * 2;
      size[i] = lerp(1.6, 4.4, Math.pow(rand(), 2));
      const c = palette[Math.floor(rand() * palette.length)];
      tint[i * 3] = c.r; tint[i * 3 + 1] = c.g; tint[i * 3 + 2] = c.b;
    }
    const sg = new THREE.BufferGeometry();
    sg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    sg.setAttribute('aPhase', new THREE.BufferAttribute(phase, 1));
    sg.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
    sg.setAttribute('aTint', new THREE.BufferAttribute(tint, 3));
    starMat = new THREE.ShaderMaterial({
      uniforms: { uTime: look.time, uOpacity: { value: 0 }, uDpr: { value: Math.min(2, renderer.getPixelRatio()) } },
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
      vertexShader: `attribute float aPhase; attribute float aSize; attribute vec3 aTint;
        uniform float uTime; uniform float uDpr; varying float vTwinkle; varying vec3 vTint;
        void main() {
          vTwinkle = 0.52 + 0.48 * sin(uTime * 1.9 + aPhase);
          vTint = aTint;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = aSize * uDpr * (0.85 + 0.3 * vTwinkle);
        }`,
      fragmentShader: `uniform float uOpacity; varying float vTwinkle; varying vec3 vTint;
        void main() {
          float d = length(gl_PointCoord - 0.5) * 2.0;
          if (d > 1.0) discard;
          float core = smoothstep(1.0, 0.08, d);
          gl_FragColor = vec4(vTint, core * core * vTwinkle * uOpacity);
        }`,
    });
    starPoints = new THREE.Points(sg, starMat);
    starPoints.visible = false;
    scene.add(starPoints);

    if (!Q.low) {
      const shootTex = canvasTexture(128, 16, (ctx, w, h) => {
        const g = ctx.createLinearGradient(0, 0, w, 0);
        g.addColorStop(0, 'rgba(255,255,255,0)');
        g.addColorStop(0.7, 'rgba(215,236,255,0.65)');
        g.addColorStop(1, 'rgba(255,255,255,1)');
        ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      });
      shootingMat = new THREE.MeshBasicMaterial({
        map: shootTex, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, opacity: 0,
      });
      shootingStar = new THREE.Mesh(new THREE.PlaneGeometry(5.5, 0.14), shootingMat);
      shootingStar.visible = false;
      scene.add(shootingStar);
    }
  }

  /* ------------------------------------------------ Hơi sương sớm trên sông và hạt nắng / đom đóm chiều */
  const mists = [];
  let motePoints = null, moteData = null, moteMat = null;
  function buildAtmosphere() {
    if (Q.low) return;
    const mistTex = canvasTexture(256, 128, (ctx, w, h) => {
      const g = ctx.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w / 2);
      g.addColorStop(0, 'rgba(255,255,255,0.42)'); g.addColorStop(0.55, 'rgba(240,250,255,0.16)'); g.addColorStop(1, 'rgba(240,250,255,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    });
    const mistGeo = new THREE.PlaneGeometry(5.2, 2.1).rotateX(-PI / 2);
    const mistSpots = [[-6.5, 0.24, -0.3], [-2.5, 0.28, 0.4], [1.2, 0.25, -0.8], [3.5, 0.22, 1.8], [-3.8, 0.34, -4.8]];
    mistSpots.forEach(([x, y, z], i) => {
      const mat = new THREE.MeshBasicMaterial({ map: mistTex, transparent: true, depthWrite: false, opacity: 0.16, fog: false });
      const mesh = new THREE.Mesh(mistGeo, mat);
      mesh.position.set(x, y, z);
      mesh.rotation.y = (i - 2) * 0.22;
      mesh.userData = { x, y, z, phase: i * 1.4, mat };
      mists.push(mesh);
      island.add(mesh);
    });

    const n = Q.mobile ? 36 : 64;
    const pos = new Float32Array(n * 3);
    moteData = [];
    for (let i = 0; i < n; i++) {
      const x = lerp(-9.5, 5.8, rand()), z = lerp(-8.2, 8.2, rand()), y = 0.32 + rand() * 1.55;
      moteData.push({ x, y, z, phase: rand() * PI * 2, speed: 0.4 + rand() * 0.65, rad: 0.14 + rand() * 0.24 });
      pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    moteMat = new THREE.PointsMaterial({
      map: glowTex, color: '#fff8de', size: 0.24, sizeAttenuation: true,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.22, fog: false,
    });
    motePoints = new THREE.Points(g, moteMat);
    island.add(motePoints);
  }

  /* ------------------------------------------------ Cột mốc 5 Chạm: cột, đầu tròn, cột sáng, vòng sóng */
  const markers = [];
  const beamTex = canvasTexture(8, 128, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.65, 'rgba(255,255,255,0.35)'); g.addColorStop(1, 'rgba(255,255,255,0.9)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  });
  function readPoints() {
    const fallback = { 1: ['Cửa Việt – cửa biển của ký ức', '#1f62f0'], 2: ['Dấu ấn lịch sử Cửa Việt', '#1f62f0'], 3: ['Người kể chuyện Cửa Việt', '#0a8f72'], 4: ['Nhịp sống làng biển', '#0a8f72'], 5: ['Cửa Việt trong mắt người trẻ', '#0a8fc4'] };
    const out = {};
    for (const id of [1, 2, 3, 4, 5]) {
      const pin = document.querySelector(`#map-pins .map-pin[data-id="${id}"]`);
      const title = pin?.querySelector('.stop-copy strong')?.textContent.trim() || fallback[id][0];
      const color = pin?.style.getPropertyValue('--pin-color').trim() || fallback[id][1];
      const sub = pin?.querySelector('.stop-copy em')?.textContent.trim() || '';
      const img = pin?.querySelector('img');
      const thumb = img?.getAttribute('srcset')?.split(',')[0].trim().split(/\s+/)[0];   // ảnh thu nhỏ của chấm bản đồ
      out[id] = { title, color, sub, img: img ? (thumb || img.getAttribute('src') || '') : '' };
    }
    return out;
  }
  const shortTitle = t => {
    const s = t.replace(/^Cửa Việt\s*[–-]\s*/u, '').replace(/\s+Cửa Việt$/u, '').replace(/^Cửa Việt\s+(?=trong\b)/u, '');
    return s.charAt(0).toUpperCase() + s.slice(1);
  };
  function buildMarkers() {
    const info = readPoints();
    const spots = {
      1: [SPIT.x + 0.05, SPIT.z + 0.62],                // mũi doi cát nơi sông gặp biển
      2: [MON.x + 0.62, MON.z + 0.25],                  // cạnh đài tưởng niệm
      3: [BRIDGE_X, bridge.rz],                         // giữa cầu, nối đôi bờ
      4: [-0.2, 3.9],                                   // làng biển bờ Nam (nhịp sống làng biển)
      5: [coastX(-7.2) - 0.9, -7.2],                    // bãi biển, rừng phi lao (phía Bắc)
    };
    const poleGeo = new THREE.CylinderGeometry(0.02, 0.02, HEAD_Y - 0.08, 6).translate(0, (HEAD_Y - 0.08) / 2, 0);
    const poleMat = plain({ wet: true }, '#ffffff');
    const headGeo = new THREE.SphereGeometry(0.17, 24, 16);
    const ringGeo = new THREE.TorusGeometry(0.23, 0.02, 8, 40).rotateX(PI / 2);
    const haloGeo = new THREE.TorusGeometry(0.29, 0.011, 6, 40);
    const baseRingGeo = new THREE.RingGeometry(0.07, 0.12, 24).rotateX(-PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
    const pulseGeo = new THREE.RingGeometry(0.12, 0.2, 36).rotateX(-PI / 2);
    const beamGeo = new THREE.CylinderGeometry(0.1, 0.2, 2.4, 24, 1, true).translate(0, 1.2, 0);
    const hitGeo = new THREE.SphereGeometry(0.42, 8, 6);
    for (const id of [1, 2, 3, 4, 5]) {
      const [x, z] = spots[id];
      const y = id === 3 ? bridge.deckY(z) : Math.max(heightAt(x, z), id === 4 ? 0.17 : 0.05);
      const color = new THREE.Color(info[id].color);
      const group = new THREE.Group();
      group.position.set(x, y, z);
      const headMat = plain({ wet: true, shine: 60 }, color, { emissive: color, emissiveIntensity: 0.16, wrap: 0.3 });
      const head = new THREE.Mesh(headGeo, headMat);
      const ring = new THREE.Mesh(ringGeo, ringMat);
      const halo = new THREE.Mesh(haloGeo, new THREE.MeshBasicMaterial({
        color: '#8ff0ff', transparent: true,
      }));
      halo.rotation.set(PI * 0.34, 0, 0.25);
      const baseRing = new THREE.Mesh(baseRingGeo, new THREE.MeshBasicMaterial({
        color: '#ffffff', transparent: true, opacity: 0.85, depthWrite: false,
      }));
      baseRing.position.y = 0.02;
      const pulse = new THREE.Mesh(pulseGeo, new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.5, depthWrite: false }));
      pulse.position.y = 0.05;
      const beam = new THREE.Mesh(beamGeo, new THREE.MeshBasicMaterial({
        color: color.clone().lerp(col('#ffffff'), 0.35), map: beamTex, transparent: true, opacity: 0.32, depthWrite: false, side: THREE.DoubleSide, fog: false,
      }));
      const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color, transparent: true, depthWrite: false, opacity: 0.55 }));
      const hit = new THREE.Mesh(hitGeo, poleMat);
      hit.visible = false;
      hit.position.y = HEAD_Y - 0.1;
      group.add(beam, baseRing, new THREE.Mesh(poleGeo, poleMat), head, ring, halo, pulse, glow, hit);
      island.add(group);
      const m = {
        id, x, y, z, group, head, ring, halo, pulse, beam, glow, hit, headMat, color, baseColor: color.clone(),
        title: info[id].title, short: shortTitle(info[id].title), sub: info[id].sub, img: info[id].img,
        scale: 1, appear: 1, hover: false, active: false, stamped: false, filtered: false, sx: 0, sy: 0, onScreen: false,
      };
      hit.userData.marker = m;
      markers.push(m);
    }
  }

  /* ------------------------------------------------ Dựng lần lượt, nhường máy giữa các bước */
  const builders = [buildRaft, buildTerrain, buildSkirt, buildWater, buildSeaAndSky, buildRoads, buildBridge, buildForest,
    buildVillage, buildRoundTrees, buildBushes, buildPort, buildSailing, buildOffshore, buildTraffic, buildBaskets, buildBeachLife, buildMonument, buildLamps,
    buildGlows, buildLanterns, () => paintCloud(0), () => paintCloud(1), () => paintCloud(2), buildClouds, buildBirds, buildSunDisk, buildSkyNight, buildAtmosphere, buildMarkers, paintTerrain];
  try {
    // Nhóm các bước nhỏ, nhường luồng chính cho cuộn và bấm sau mỗi lát khoảng 6 ms.
    let start = performance.now();
    for (const build of builders) {
      build();
      if (performance.now() - start >= 6) {
        await yieldToBrowser();
        await opts.whenAvailable?.();
        start = performance.now();
      }
    }
  } catch (error) {
    renderer.dispose();
    host.remove();
    throw error;
  }
  const SHADE_LAYER = 1;
  island.traverse(o => {
    if (o.castShadow) { o.castShadow = false; o.layers.enable(SHADE_LAYER); }
    if (o.isInstancedMesh && !o.material.transparent && !o.renderOrder) o.renderOrder = -1;   // cây, nhà vẽ trước: đất bị che thì khỏi tô
  });
  // Màn dựng sa bàn: chờ tới khi khung bản đồ hiện ra
  const intro = { state: look.grow.value < 1 ? 'waiting' : 'done', start: 0, last: 0 };

  /* ================================================================ Giao diện: nhãn cột mốc, điều khiển */
  // "Sân khấu" trống ở phần kết (chỉ hiện khi bật 3D): sa bàn hoàng hôn nằm ở đây, không đè lên chữ
  const closingBox = document.querySelector('.closing .container') || document.querySelector('.closing');
  if (closingBox && !closingBox.querySelector('.w3d-stage')) {
    const stage = document.createElement('div');
    stage.className = 'w3d-stage';
    stage.setAttribute('aria-hidden', 'true');
    closingBox.prepend(stage);
  }
  const mapSection = document.getElementById('memory-map');
  const mapCard = document.querySelector('.map-canvas');
  const ui = document.createElement('div');
  ui.className = 'world3d-ui';
  ui.id = 'world3d-ui';
  ui.style.setProperty('--w3d-chip-card-width', `${CHIP_CARD_WIDTH}px`);
  const hoverCards = matchMedia('(hover: hover)').matches;
  for (const m of markers) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'world-chip';
    b.inert = true;
    b.dataset.id = String(m.id);
    b.style.setProperty('--pin-color', `#${m.baseColor.getHexString()}`);
    // Tên đọc bắt đầu bằng đúng chữ đang hiện trên nhãn (số + tên ngắn), rồi mới tới tên đầy đủ (WCAG 2.5.3)
    b.setAttribute('aria-label', `${two(m.id)} ${m.short}. Mở Chạm ${two(m.id)}: ${m.title}`);
    b.innerHTML = `<span class="chip-card" aria-hidden="true"><span class="chip-photo"></span><span class="chip-sub"></span><span class="chip-go">Mở Chạm ${two(m.id)} →</span></span>`
      + `<span class="chip-row"><b aria-hidden="true">${two(m.id)}</b> <span class="chip-title"></span></span>`;
    b.querySelector('.chip-title').textContent = m.short;
    b.querySelector('.chip-sub').textContent = m.sub || m.title;
    // Ảnh nền CSS (không dùng thẻ img) để phần ghi nguồn ảnh của trang không gắn chú thích vào thẻ nhỏ này
    const photo = b.querySelector('.chip-photo');
    const loadImg = () => {
      if (!hoverCards || !m.img || photo.dataset.loaded) return;
      photo.dataset.loaded = '1';
      photo.style.backgroundImage = `url("${m.img.replace(/"/g, '%22')}")`;
    };
    b.addEventListener('pointerenter', () => { loadImg(); m.hover = true; wake(); });
    b.addEventListener('pointerleave', () => { m.hover = false; wake(); });
    b.addEventListener('focus', () => { loadImg(); m.hover = true; wake(); });
    b.addEventListener('blur', () => { m.hover = false; wake(); });
    b.addEventListener('click', () => openMarker(m, b));
    m.chip = b;
    m.loadImg = loadImg;
    ui.append(b);
  }
  (mapSection || document.body).append(ui);

  const touchLike = matchMedia('(pointer: coarse)').matches;
  const TOD_PRESETS = { real: null, dawn: 0.04, day: 0.24, sunset: 0.98, night: 1.32 };
  function getRealTimeInfo(now = new Date()) {
    const h = now.getHours() + now.getMinutes() / 60 + now.getSeconds() / 3600;
    let tod, label;
    if (h < 4.75) { tod = -0.32; label = 'Đêm khuya'; }
    else if (h < 5.75) { tod = lerp(-0.32, 0.02, smooth(4.75, 5.75, h)); label = 'Rạng đông'; }
    else if (h < 6.75) { tod = lerp(0.02, 0.14, h - 5.75); label = 'Bình minh'; }
    else if (h < 11.0) { tod = lerp(0.14, 0.36, (h - 6.75) / 4.25); label = 'Buổi sáng'; }
    else if (h < 14.5) { tod = lerp(0.36, 0.48, (h - 11.0) / 3.5); label = 'Buổi trưa'; }
    else if (h < 17.0) { tod = lerp(0.48, 0.78, (h - 14.5) / 2.5); label = 'Buổi chiều'; }
    else if (h < 18.0) { tod = lerp(0.78, 0.99, h - 17.0); label = 'Hoàng hôn'; }
    else if (h < 18.75) { tod = lerp(0.99, 1.32, smooth(18.0, 18.75, h)); label = 'Chạng vạng'; }
    else { tod = 1.32; label = 'Đêm sao'; }
    return { tod, clock: `${two(now.getHours())}:${two(now.getMinutes())}`, label };
  }
  let userTod = TOD_PRESETS.day, todMode = 'day', autoOrbit = false, clockTimer = 0;
  const TOUR_STOP_MS = 7600, TOUR_DRIFT = 0.6;
  // Góc nhìn đẹp nhất của từng chặng: bến thuyền và hải đăng, tượng đài, cầu, làng biển, bãi tắm. Máy quay lướt nhẹ quanh góc này
  const TOUR_AZ = { 1: 0.3, 2: -0.5, 3: 1.35, 4: 0.6, 5: 3.25 };
  const tour = { active: false, held: false, step: 0, timer: 0, orbit: 0, az: 0, userAz: 0 };
  // Chặng bay giữa hai cột mốc: nhấc lên cao, lượn sang rồi hạ xuống (t chạy từ 0 đến 1)
  const hop = { from: null, t: 1, seconds: 2.6 };
  let tools = null, hint = null, todBar = null, tourHud = null;
  let tourBtn = null, holdBtn = null, orbitBtn = null, realTodBtn = null, compass = null;
  function syncClockBtn() {
    if (!realTodBtn) return;
    const info = getRealTimeInfo();
    const clockEl = realTodBtn.querySelector('.tod-clock');
    if (clockEl) clockEl.textContent = ` · ${info.clock}`;
    realTodBtn.title = `Tự động theo giờ ngoài đời (${info.clock} · ${info.label})`;
    realTodBtn.setAttribute('aria-label', `Theo giờ ngoài đời (${info.clock}, ${info.label})`);
  }
  function setOrbit(on) {
    autoOrbit = Boolean(on) && !reduceMotion.matches;
    if (orbitBtn) orbitBtn.setAttribute('aria-pressed', String(autoOrbit));
    if (autoOrbit) lastActivity = performance.now();
    wake();
  }
  function updateTourHud(m) {
    if (!tourHud || !m) return;
    tourHud.querySelector('.tour-count').textContent = `Chạm ${m.id} trong ${markers.length}`;
    tourHud.querySelector('.tour-title').textContent = m.title;
    tourHud.querySelector('.tour-sub').textContent = m.sub || m.short;
    // Ảnh nền CSS như thẻ nhãn: phần ghi nguồn ảnh của trang không gắn chú thích vào khung nhỏ này
    tourHud.querySelector('.tour-photo').style.backgroundImage = m.img ? `url("${m.img.replace(/"/g, '%22')}")` : '';
    [...tourHud.querySelectorAll('.tour-steps i')].forEach((bar, i) => {
      bar.className = i < tour.step ? 'is-past' : '';
      if (i !== tour.step) return;
      void bar.offsetWidth;                       // chạy lại vạch thời gian từ đầu
      bar.className = 'is-now';
    });
  }
  function holdTour(on) {
    tour.held = on;
    tourHud.classList.toggle('is-held', on);
    tourHud.querySelector('.tour-meta').setAttribute('aria-live', on ? 'polite' : 'off');
    holdBtn.setAttribute('aria-label', on ? 'Bay tiếp' : 'Tạm dừng');
    holdBtn.title = on ? 'Bay tiếp' : 'Tạm dừng';
  }
  function scheduleTourNext() {
    clearTimeout(tour.timer);
    if (!tour.active || tour.held || reduceMotion.matches) return;
    tour.timer = setTimeout(() => {
      if (!tour.active || modalOpen || windowOn || document.hidden) { scheduleTourNext(); return; }
      setTour(true, (tour.step + 1) % markers.length);
    }, TOUR_STOP_MS);
  }
  function setTour(on, stepIdx = tour.step) {
    clearTimeout(tour.timer);
    if (!on) {
      tour.active = false;
      hop.t = 1;
      if (tourHud) tourHud.hidden = true;
      if (tourBtn) tourBtn.setAttribute('aria-pressed', 'false');
      mapCard?.classList.remove('is-touring');
      fly.goal = 0;
      wake();
      return;
    }
    setOrbit(false);
    const previous = tour.active && fly.weight > 0.4 ? markers[tour.step] : null;
    if (!tour.active) { holdTour(false); tour.userAz = view.userAz; }
    tour.orbit = reduceMotion.matches ? 0 : -TOUR_DRIFT / 2;
    tour.active = true;
    tour.step = ((stepIdx % markers.length) + markers.length) % markers.length;
    const m = markers[tour.step];
    if (previous && previous !== m) { hop.from = { x: cur.tx, y: cur.ty - 0.6, z: cur.tz }; hop.t = 0; tour.az = cur.az; }   // đang bay dở mà bấm tiếp: đi luôn từ chỗ đang đứng
    fly.id = m.id;
    fly.goal = 1;
    updateTourHud(m);
    if (tourHud) tourHud.hidden = false;
    if (tourBtn) tourBtn.setAttribute('aria-pressed', 'true');
    mapCard?.classList.add('is-touring');
    lastActivity = performance.now();
    markUsed();
    wake();
    scheduleTourNext();
  }
  if (mapCard) {
    todBar = document.createElement('div');
    todBar.className = 'world-map-tod';
    todBar.setAttribute('role', 'group');
    todBar.setAttribute('aria-label', 'Chế độ ánh sáng sa bàn');
    todBar.innerHTML = `
      <button type="button" data-w3d-tod="real" aria-pressed="false">Theo giờ<span class="tod-clock"></span></button>
      <button type="button" data-w3d-tod="dawn" aria-pressed="false">Bình minh</button>
      <button type="button" data-w3d-tod="day" aria-pressed="true">Ban ngày</button>
      <button type="button" data-w3d-tod="sunset" aria-pressed="false">Hoàng hôn</button>
      <button type="button" data-w3d-tod="night" aria-pressed="false">Đêm sao</button>`;
    realTodBtn = todBar.querySelector('[data-w3d-tod="real"]');
    syncClockBtn();

    tools = document.createElement('div');
    tools.className = 'world-map-tools';
    tools.setAttribute('role', 'group');
    tools.setAttribute('aria-label', 'Điều khiển sa bàn 3D');
    const icon = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
    tools.innerHTML = `
      <button type="button" class="w3d-tour-btn" data-w3d="tour" aria-pressed="false" aria-label="Bay qua 5 điểm chạm">${icon('M5 5l14 7-14 7V5z')}<span>Bay 5 Chạm</span></button>
      <button type="button" data-w3d="orbit" aria-pressed="false" aria-label="Tự động xoay sa bàn">${icon('M12 3a9 9 0 1 0 8.5 6M21 3v6h-6')}</button>
      <button type="button" data-w3d="zoom-in" aria-label="Phóng to sa bàn">${icon('M12 5v14M5 12h14')}</button>
      <button type="button" data-w3d="zoom-out" aria-label="Thu nhỏ sa bàn">${icon('M5 12h14')}</button>
      <button type="button" data-w3d="left" aria-label="Xoay sa bàn sang trái">${icon('M4 12a8 8 0 1 0 2.3-5.6M4 4v4.5h4.5')}</button>
      <button type="button" data-w3d="right" aria-label="Xoay sa bàn sang phải">${icon('M20 12a8 8 0 1 1-2.3-5.6M20 4v4.5h-4.5')}</button>
      <button type="button" data-w3d="reset" aria-label="Về góc nhìn ban đầu" title="Về góc nhìn ban đầu">
        <svg class="map-bearing" viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="12" r="11" stroke="#7de8ff" stroke-width="2" fill="#0746a6"/>
          <path fill="#7de8ff" d="M12 2.5 16 12H8Z"/><path fill="#ffffff" d="M8 12H16L12 21.5Z"/>
          <circle cx="12" cy="12" r="1.5" fill="#0746a6"/>
        </svg></button>`;
    tourBtn = tools.querySelector('[data-w3d="tour"]');
    compass = tools.querySelector('.map-bearing');
    orbitBtn = tools.querySelector('[data-w3d="orbit"]');
    orbitBtn.disabled = reduceMotion.matches;

    tourHud = document.createElement('div');
    tourHud.className = 'world-tour-hud';
    tourHud.setAttribute('role', 'region');
    tourHud.setAttribute('aria-label', 'Chuyến bay qua 5 điểm chạm');
    tourHud.hidden = true;
    tourHud.style.setProperty('--tour-stop', `${TOUR_STOP_MS}ms`);
    tourHud.innerHTML = `
      <span class="tour-photo" aria-hidden="true"></span>
      <div class="tour-meta" aria-live="off">
        <span class="tour-count"></span>
        <strong class="tour-title"></strong>
        <span class="tour-sub"></span>
      </div>
      <div class="tour-actions">
        <button type="button" data-tour="prev" aria-label="Điểm chạm trước" title="Điểm chạm trước">${icon('M14.5 6l-6 6 6 6')}</button>
        <button type="button" data-tour="hold" aria-label="Tạm dừng" title="Tạm dừng">${icon('M9 6v12M15 6v12')}${icon('M8 5.5l10 6.5-10 6.5z')}</button>
        <button type="button" data-tour="next" aria-label="Điểm chạm tiếp theo" title="Điểm chạm tiếp theo">${icon('M9.5 6l6 6-6 6')}</button>
        <button type="button" class="tour-open-btn" data-tour="open">Mở Chạm này</button>
      </div>
      <button type="button" class="tour-close" data-tour="stop" aria-label="Dừng chuyến bay" title="Dừng chuyến bay">${icon('M7 7l10 10M17 7L7 17')}</button>
      <span class="tour-steps" aria-hidden="true">${'<i></i>'.repeat(markers.length)}</span>`;
    holdBtn = tourHud.querySelector('[data-tour="hold"]');
    holdBtn.hidden = reduceMotion.matches;

    hint = document.createElement('p');
    hint.className = 'world-map-hint';
    hint.textContent = touchLike ? 'Vuốt ngang để xoay, chạm cột mốc để mở' : 'Kéo để xoay sa bàn, bấm cột mốc để mở';
    const dock = document.createElement('div');
    dock.className = 'world-map-dock';
    dock.append(tourHud, hint, todBar, tools);
    mapCard.append(dock);

    todBar.addEventListener('click', e => {
      const b = e.target.closest('[data-w3d-tod]');
      if (!b) return;
      const key = b.dataset.w3dTod;
      if (!(key in TOD_PRESETS)) return;
      todMode = key;
      userTod = TOD_PRESETS[key];
      syncClockBtn();
      for (const btn of todBar.querySelectorAll('[data-w3d-tod]')) btn.setAttribute('aria-pressed', String(btn === b));
      lastActivity = performance.now();
      markUsed();
      wake();
    });

    tools.addEventListener('click', e => {
      const b = e.target.closest('[data-w3d]');
      if (!b) return;
      const act = b.dataset.w3d;
      lastActivity = performance.now();
      if (act === 'tour') {
        setTour(!tour.active, 0);
        // Trên điện thoại hàng nút này nhường chỗ cho thẻ chuyến bay: đưa con trỏ bàn phím theo.
        if (tour.active && getComputedStyle(tools).display === 'none') tourHud.querySelector('.tour-open-btn').focus({ preventScroll: true });
        return;
      }
      if (act === 'orbit') { if (tour.active) setTour(false); setOrbit(!autoOrbit); markUsed(); return; }
      easyUntil = performance.now() + 1600;
      spinAz = spinEl = 0;
      if (act === 'zoom-in') view.userZoom = clamp(view.userZoom * 0.84, 0.6, 1.36);
      else if (act === 'zoom-out') view.userZoom = clamp(view.userZoom / 0.84, 0.6, 1.36);
      else if (act === 'left') { if (tour.active) setTour(false); view.userAz -= PI / 4; }
      else if (act === 'right') { if (tour.active) setTour(false); view.userAz += PI / 4; }
      else if (act === 'reset') {
        if (tour.active) setTour(false);
        setOrbit(false);
        view.userAz = 0; view.userEl = 0; view.userZoom = 1;
      }
      markUsed();
      wake();
    });

    tourHud.addEventListener('click', e => {
      const b = e.target.closest('[data-tour]');
      if (!b) return;
      const act = b.dataset.tour;
      lastActivity = performance.now();
      if (act === 'prev') setTour(true, tour.step - 1);
      else if (act === 'next') setTour(true, tour.step + 1);
      else if (act === 'hold') { holdTour(!tour.held); scheduleTourNext(); wake(); }
      else if (act === 'stop') { setTour(false); tourBtn.focus({ preventScroll: true }); }
      else if (act === 'open') {
        const m = markers[tour.step];
        if (m) openMarker(m, tourBtn);
      }
    });
  }
  function markUsed() { hint?.classList.add('is-used'); }

  /* Bấm một Chạm: máy quay thu phóng, bay sát tới cột mốc rồi mới mở nội dung; đóng lại thì lùi về toàn cảnh. */
  let markerFlightTimer = 0;
  function cancelMarkerFlight() {
    if (!markerFlightTimer) return;
    clearTimeout(markerFlightTimer);
    markerFlightTimer = 0;
  }
  document.getElementById('experience-dialog')?.addEventListener('close', () => {
    cancelMarkerFlight();
    if (!tour.active && fly.goal) { fly.goal = 0; lastActivity = performance.now(); wake(); }
  });
  function openMarker(m, opener) {
    cancelMarkerFlight();
    if (tour.active) setTour(false);
    if (!reduceMotion.matches && state.enabled && !modalOpen) {
      fly.id = m.id;
      fly.goal = 1;
      lastActivity = performance.now();
      markUsed();
      wake();
      markerFlightTimer = setTimeout(() => { markerFlightTimer = 0; openMarkerNow(m, opener); }, glass ? 380 : 640);
      return;
    }
    openMarkerNow(m, opener);
  }
  function openMarkerNow(m, opener) {
    const { id } = m;
    if (typeof window.openPoint === 'function') {
      window.openPoint(id, 0, opener);
      return;
    }
    const pin = document.querySelector(`#map-pins .map-pin[data-id="${id}"]`);
    if (pin) { pin.click(); return; }
    const temp = document.createElement('button');
    temp.dataset.action = 'open-point';
    temp.dataset.id = String(id);
    temp.hidden = true;
    document.body.append(temp);
    temp.click();
    temp.remove();
  }
  /* ================================================================ Camera và cảnh quay */
  const view = { w: 1, h: 1, userAz: 0, userEl: 0, userZoom: 1, px: 0, py: 0 };
  const EL_LOW = -0.35, EL_HIGH = 0.4;     // ngửa lên, cúi xuống tới đâu thì thôi
  const cur = {}, goal = {}, shotA = {}, shotB = {}, flyShot = {};
  let firstFrame = true, layoutDirty = true, activeShots = [], mapWeight = 0, showWeight = 0;
  let mapBounds = null, mapAnimating = false, qualityScale = 1;
  let quietUntil = 0;            // một cảnh 3D phía trước đang diễn (hieu-ung.js): nền đi chậm lại tới lúc này
  document.addEventListener('cv:dang-dien', event => { quietUntil = performance.now() + (event.detail || 0); });
  const fly = { id: 0, weight: 0, goal: 0 };
  const tmp = new THREE.Vector3();
  const glass = useGlass ? createGlass(renderer, look) : null;

  function resizeBuffer() {
    const baseRatio = Math.min(Q.dpr, Math.sqrt(Q.pixelBudget / (view.w * view.h)));
    renderer.setDrawingBufferSize(view.w, view.h, baseRatio * qualityScale);
    look.screen.value.set(canvas.width, canvas.height);
    glass?.resize(canvas.width, canvas.height);
    step = STEPS[0];
    canvas.style.transform = '';
    renderDirty = true;
  }
  /* Các nấc vẽ, từ đẹp nhất tới nhẹ nhất. Đứng yên thì luôn ở nấc đầu. Lúc trang đang trôi, máy kham không nổi thì xuống nấc dưới:
     thôi lấy mẫu nhiều lần mà lọc mịn mép sau khi vẽ (loc), rồi mới tới bớt nét (net: chỉ vẽ vào một góc của khung rồi phóng ra cho
     vừa màn hình). Đổi được ngay giữa hai hình, mắt không kịp thấy. phan: nặng bằng mấy phần nấc đầu, đo trên máy văn phòng đời cũ. */
  const STEPS = glass && Q.antialias
    ? [[1, 4, 1], [1, 0, 0.6], [0.9, 0, 0.52], [0.8, 0, 0.45], [0.7, 0, 0.39], [0.62, 0, 0.34]].map(([net, mau, phan]) => ({ net, mau, phan, loc: !mau }))
    : [1, 0.9, 0.8, 0.7, 0.62].map(net => ({ net, mau: 0, phan: 0.3 + 0.7 * net * net, loc: false }));
  STEPS[0].nghi = true;
  const BUDGET = 11;              // mỗi hình được dùng chừng này mili giây của card đồ hoạ, phần còn lại để trình duyệt ghép trang
  const meter = createMeter(renderer.getContext());
  let step = STEPS[0], level = Q.weak ? 2 : 0, cost = 0, spare = 0, patience = 90, pace = 16.7, smoothRun = 0, sinceRaise = 1e9, movedAt = 0;
  // Card đồ hoạ nào cho biết giờ vẽ thì chọn nấc theo giờ đo được, không thì dò dần theo nhịp khung hình (tunePace)
  function weigh(ms, drawn) {
    if (ms > 120) return;                                    // máy vừa bận việc khác
    const whole = ms / drawn.phan, most = film ? BUDGET + 1.5 : BUDGET;      // lúc chiếu phim trình duyệt không phải ghép trang
    cost = cost ? cost + (whole - cost) * 0.1 : whole;
    if (cost * STEPS[level].phan > most + 1) {
      while (level < STEPS.length - 1 && cost * STEPS[level].phan > most) level++;
      spare = 0;
    } else if (level && !film && cost * STEPS[level - 1].phan < BUDGET - 0.5) {
      if (++spare > patience) { level--; spare = sinceRaise = 0; }
    } else spare = 0;
  }
  function setStep(next) {
    if (next === step) return;
    step = next;
    renderer.setViewport(0, 0, view.w * step.net, view.h * step.net);
    look.screen.value.set(canvas.width * step.net, canvas.height * step.net);
    canvas.style.transform = step.net === 1 ? '' : `scale(${1 / step.net})`;   // gốc ở góc dưới bên trái (world3d.css)
    renderDirty = true;
  }
  function tunePace(gap) {
    pace += (gap - pace) * 0.12;
    sinceRaise++;
    if (cost && cost * step.phan < 7) return;                // card đồ hoạ còn dư sức: khựng do việc khác, bớt nét cũng không đỡ
    if (pace > 18.9) {
      if (level < STEPS.length - 1) {
        level = Math.min(STEPS.length - 1, level + (pace > 24 ? 2 : 1));
        spare = 0;
        if (sinceRaise < 120) patience = Math.min(1500, patience * 2);   // vừa lên nấc đã hụt hơi: lần sau chờ lâu hơn mới thử lại
      }
      pace = 16.7;
      smoothRun = 0;
    } else if (pace > 17.3) smoothRun = 0;
    else if (!cost && ++smoothRun > patience && level) {
      level--;
      smoothRun = sinceRaise = 0;
    }
  }

  function resize(force) {
    const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight;
    if (!force && w === view.w && h === view.h) return;
    view.w = w; view.h = h;
    resizeBuffer();
    camera.aspect = w / h;
    layoutDirty = true;
    measureChips();
  }
  // Khung bản đồ đang hiện "Bản đồ thật" (Google 3D, ban-do-thuc.js): sa bàn lùi ra làm nền mờ như các phần khác
  let realMap = document.documentElement.classList.contains('real-map-on');
  document.addEventListener('cv:mapmode', event => {
    realMap = Boolean(event.detail?.real);
    if (realMap) {
      if (tour.active) setTour(false);
      if (autoOrbit) setOrbit(false);
      clearMapPointer();
    }
    layoutDirty = true;
    wake();
  });
  const opening = document.querySelector('.mo-man');
  document.addEventListener('cv:moman', () => { layoutDirty = true; wake(); });
  let openingEnd = 0, openingSpan = 0, coverBands = [], closing = null;
  // 0 khi tấm ảnh còn đang bay, 1 khi đã nằm hẳn trên mặt sa bàn (cùng mốc với các @keyframes mo-tan… trong mo-man.css)
  const landing = () => (windowOn || performance.now() < windowUntil ? 1 : openingEnd ? clamp((scrollY - openingEnd + openingSpan * 0.17) / (openingSpan * 0.17), 0, 1) : 1);
  function layoutShots() {
    layoutDirty = false;
    const vh = innerHeight, sy = scrollY;
    const documentRect = el => {
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { left: r.left, right: r.right, top: r.top + sy, bottom: r.bottom + sy, width: r.width, height: r.height };
    };
    mapBounds = documentRect(mapCard);
    // Màn mở đầu (mo-man.js): tấm ảnh biển ngả xuống đúng mặt sa bàn. Ghi lại quãng cuộn mà ảnh đang bay và chạm xuống.
    openingEnd = root.classList.contains('co-mo-man') ? +opening?.dataset.toi || 0 : 0;
    openingSpan = openingEnd ? openingEnd - (+opening.dataset.tu || 0) : 0;
    // Phần có ảnh phủ kín màn hình (data-che-nen): đang đọc phần đó thì sa bàn phía sau không cần vẽ.
    coverBands = [...document.querySelectorAll('[data-che-nen]')].map(documentRect);
    activeShots = [];
    for (const shot of SHOTS) {
      const s = (realMap && REAL_MAP_SHOTS[shot.sel]) || shot;
      const el = document.querySelector(s.sel);
      if (!el) continue;
      const r = el.getBoundingClientRect();
      if (!r.height) continue;
      // Đầu trang được ghim trong khung cao hơn (mo-man.css): chỉ tính chiều cao của chính tấm ảnh.
      const height = el.classList.contains('mo-man') ? el.firstElementChild.offsetHeight : r.height;
      const center = r.top + sy + height / 2 - vh / 2, hold = Math.max(0, (height - vh) / 2) * 0.9;
      activeShots.push({ ...s, stageBounds: s.stage ? documentRect(document.querySelector(s.stage)) : null, a: center - hold, b: center + hold });
    }
    // Chỗ của lời kết và nút bấm, để hoa đăng nhường ra
    const end = activeShots.find(shot => shot.lanterns && shot.stageBounds);
    closing = end ? {
      shot: end, bottom: document.documentElement.scrollHeight,
      // Đo theo khung dàn trang, không đo khung đang hiện: chữ và nút có thể đang bay vào dở
      words: [...document.querySelectorAll('.closing h2, .closing .btn')].map(el => {
        let x = 0, y = 0, width = el.offsetWidth;
        for (let n = el; n; n = n.offsetParent) { x += n.offsetLeft; y += n.offsetTop; }
        if (el.tagName === 'H2') {
          const range = document.createRange();
          range.selectNodeContents(el);
          const text = Math.min(width, range.getBoundingClientRect().width);
          x += (width - text) / 2; width = text;
        }
        return { left: x, right: x + width, top: y, bottom: y + el.offsetHeight, air: el.tagName === 'H2' ? 0 : 22 };
      }),
      key: [view.w, view.h, end.stageBounds.width, end.stageBounds.height].map(Math.round).join(),
    } : null;
    activeShots.sort((p, q) => p.a - q.a);
    // Trước lúc ảnh chạm xuống, sa bàn đã phải đứng sẵn ở góc nhìn chuẩn
    const mapShot = openingEnd && activeShots.find(shot => shot.map);
    if (mapShot) mapShot.a = Math.min(mapShot.a, openingEnd - openingSpan * 0.3);
    glass?.measure();
  }
  function horizontalTan() { return HALF_FOV_TAN * view.w / view.h; }
  function fitDistance(az, el, t, boxW, boxH) {
    // Chiếu tám góc lên hệ trục máy quay để tính khoảng cách vừa khung ngay trong một lượt.
    const sinAz = Math.sin(az), cosAz = Math.cos(az), sinEl = Math.sin(el), cosEl = Math.cos(el);
    const widthScale = view.h / (Math.max(1, boxW) * HALF_FOV_TAN);
    const heightScale = view.h / (Math.max(1, boxH) * HALF_FOV_TAN);
    let distance = 0;
    for (const corner of ISLAND_CORNERS) {
      const x = corner.x - t[0], y = corner.y - t[1], z = corner.z - t[2];
      const depth = x * sinAz + z * cosAz;
      const across = x * cosAz - z * sinAz;
      const up = y * cosEl - depth * sinEl;
      distance = Math.max(distance, depth * cosEl + y * sinEl
        + Math.max(Math.abs(across) * widthScale, Math.abs(up) * heightScale));
    }
    return distance;
  }
  let mapRect = null;
  function evalShot(s, out) {
    const vw = view.w, vh = innerHeight, narrow = vw < 760;
    out.tod = s.tod;
    out.xanh = 1;
    out.markers = s.markers || 0;
    out.show = s.show || 0;
    out.lanterns = s.lanterns || 0;
    let az = s.az, el = s.el;
    const stageRect = s.stageBounds;
    if (stageRect && stageRect.height > 10) {
      out.ax = stageRect.left + stageRect.width / 2;
      out.ay = stageRect.top - scrollY + stageRect.height / 2;
      out.dist = fitDistance(az, el, s.target, stageRect.width * s.fit, stageRect.height * s.fit);
    } else if ((s.map || s.inMap) && mapRect) {
      const portrait = mapRect.width / mapRect.height < 0.95;
      // Góc chéo nhẹ để thấy cả mặt cắt bờ biển. Khung dọc ưu tiên diện tích cho 5 nhãn.
      const bearing = portrait && s.map ? 0.075 : s.az;
      az = bearing + (portrait ? -PI / 2 : 0) + (s.map ? view.userAz : 0);
      el = clamp(s.el + (s.map ? view.userEl : 0), 0.5, 1.35);
      // Điện thoại: hai hàng nút nằm ở đáy khung nên sa bàn nhích lên, cân giữa phần còn trống.
      const free = mapRect.height - (narrow && s.map ? 52 : 0);
      out.ax = mapRect.left + mapRect.width / 2;
      out.ay = mapRect.top + free / 2;
      out.dist = fitDistance(az, el, s.target, mapRect.width * s.fit, free * s.fit) * (s.map ? view.userZoom : 1);
    } else if (s.fit) {
      const a = narrow ? (s.mAnchor || [0.5, s.anchor[1]]) : s.anchor, f = narrow ? (s.mFit || s.fit) : s.fit;
      out.ax = a[0] * vw; out.ay = a[1] * vh;
      out.dist = fitDistance(az, el, s.target, vw * f, vh * f * (narrow ? 0.7 : 1.15));
    } else {
      const a = narrow ? [0.5, s.anchor[1]] : s.anchor;
      out.ax = a[0] * vw; out.ay = a[1] * vh;
      out.dist = (narrow ? s.mSpan || s.span : s.span) / (2 * horizontalTan());
    }
    out.az = az; out.el = el;
    [out.tx, out.ty, out.tz] = s.target;
  }
  function mix(a, b, t, out) {
    for (const k of CAM_KEYS) out[k] = k === 'az' ? a.az + wrapAngle(b.az - a.az) * t : lerp(a[k], b[k], t);
  }
  function computeGoal() {
    if (layoutDirty) layoutShots();
    if (!activeShots.length) return;
    const y = scrollY;
    // Vị trí tài liệu chỉ đổi khi bố cục đổi; cuộn chỉ trừ scrollY.
    // Tránh ép trình duyệt tính lại layout sau các cập nhật nhãn ở khung hình trước.
    mapRect = mapAnimating ? mapCard.getBoundingClientRect() : mapBounds && { ...mapBounds, top: mapBounds.top - y, bottom: mapBounds.bottom - y };
    trackMapPointer();
    let A = activeShots[0], B = A, t = 0;
    if (y > A.b) {
      A = B = activeShots[activeShots.length - 1];
      for (let i = 0; i < activeShots.length - 1; i++) {
        const s = activeShots[i], next = activeShots[i + 1];
        if (y <= s.b) { A = B = s; break; }                                     // đang ở phần s
        if (y < next.a) { A = s; B = next; t = smooth(0, 1, (y - s.b) / (next.a - s.b)); break; }  // đang chuyển cảnh
      }
    }
    evalShot(A, shotA);
    if (B !== A) { evalShot(B, shotB); mix(shotA, shotB, t, goal); } else Object.assign(goal, shotA);
    // Nút chọn giờ chỉ đổi ánh sáng ở phần bản đồ; các phần sau vẫn theo mạch một ngày, từ sáng tới đêm, trong các tông xanh
    const onMap = (A.map || A.inMap ? 1 - t : 0) + (B !== A && (B.map || B.inMap) ? t : 0);
    goal.tod = lerp(goal.tod, todMode === 'real' ? getRealTimeInfo().tod : userTod, onMap);
    if (todMode !== 'day') goal.xanh = 1 - onMap;     // người xem tự chọn giờ: cho thấy đúng màu thật của giờ đó
    mapWeight = (A.map ? 1 - t : 0) + (B !== A && B.map ? t : 0);
    showWeight = goal.show;
    goal.az += lean.x * 0.045 * mapWeight;
    goal.el += lean.y * 0.026 * mapWeight;
    if (fly.weight > 0.001) {
      const m = markers.find(mm => mm.id === fly.id);
      if (m) {
        const f = glide5(fly.goal ? early(fly.weight) : 1 - early(1 - fly.weight));
        const from = hop.t < 1 ? hop.from : m, along = glide5(early(hop.t, 1.4));
        // Càng xa càng phải nhấc cao để thấy đường đi giữa hai nơi
        const climb = Math.sin(along * PI) * clamp(Math.hypot(m.x - from.x, m.z - from.z) / 8, 0.35, 1);
        Object.assign(flyShot, goal);
        flyShot.tx = lerp(from.x, m.x, along); flyShot.ty = lerp(from.y, m.y, along) + 0.6; flyShot.tz = lerp(from.z, m.z, along);
        if (tour.active) {
          const aim = TOUR_AZ[m.id] + tour.orbit + view.userAz - tour.userAz;
          flyShot.az = aim + wrapAngle(tour.az - aim) * (1 - along);
        }
        flyShot.el = (tour.active ? 0.44 : 0.56) + climb * 0.24; flyShot.dist = ((windowOn ? 12.5 : 5.5) / (2 * horizontalTan())) * view.userZoom * (1 + climb * 0.72);
        flyShot.ax = view.w / 2; flyShot.ay = innerHeight * (tour.active || windowOn ? 0.52 : 0.42); flyShot.markers = 1;
        mix(goal, flyShot, f, goal);
        goal.el = clamp(goal.el + Math.sin(f * PI) * 0.14, 0.35, 1.38);
      }
    }
  }
  const glide5 = t => t * t * t * (t * (t * 6 - 15) + 10);   // vào đà và hãm đều êm, không có điểm gãy
  const early = (t, k = 1.55) => 1 - (1 - t) ** k;            // bấm là thấy chuyển động ngay, phần hãm lại thì dài
  function advanceFlight(dt) {
    const gap = fly.goal - fly.weight, still = reduceMotion.matches, hopping = hop.t < 1;
    if (gap) {
      const step = dt / (tour.active ? 1.8 : fly.goal ? 1 : 1.25);
      fly.weight = still || Math.abs(gap) <= step ? fly.goal : fly.weight + Math.sign(gap) * step;
      renderDirty = true;
    }
    if (hopping) hop.t = still ? 1 : Math.min(1, hop.t + dt / hop.seconds);
    return (gap !== 0 || hopping) && !still;
  }
  /* Máy quay chạy bằng lò xo giảm chấn tới hạn: vận tốc luôn liền mạch nên vào đà êm, hãm êm, đổi hướng giữa chừng
     cũng không giật. "time" là số giây để đuổi kịp đích. */
  const speed = {}, seen = { ax: 0, ay: 0 };
  let easyUntil = 0;             // vừa bấm nút xoay, phóng to, về góc đầu: đi thong thả hơn tới lúc này
  let spinAz = 0, spinEl = 0;    // đà còn lại sau khi thả tay (radian mỗi giây)
  function spring(key, gap, time, dt) {
    const w = 2 / time, x = w * dt, e = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
    const push = ((speed[key] || 0) - w * gap) * dt;
    speed[key] = ((speed[key] || 0) - w * push) * e;
    return gap + (push - gap) * e;
  }
  function approach(dt, now) {
    const slideX = goal.ax - seen.ax, slideY = goal.ay - seen.ay;
    seen.ax = goal.ax; seen.ay = goal.ay;
    if (firstFrame || reduceMotion.matches) {
      Object.assign(cur, goal);
      for (const key of CAM_KEYS) speed[key] = 0;
      firstFrame = false;
      return false;
    }
    // Khung bản đồ trôi theo trang bao nhiêu thì sa bàn trôi theo bấy nhiêu, ngay trong hình đó: không còn cảnh sa bàn bơi trong khung
    if (Math.abs(slideX) < 400 && Math.abs(slideY) < 400) { cur.ax += slideX; cur.ay += slideY; }
    if (Math.abs(goal.tod - cur.tod) > 1.4) cur.tod = goal.tod;
    const turn = drag?.moved || spinAz || spinEl ? 0.05 : now < easyUntil ? 0.44 : 0.16;
    let moving = slideX !== 0 || slideY !== 0;
    for (const key of CAM_KEYS) {
      const gap = key === 'az' ? wrapAngle(goal.az - cur.az) : goal[key] - cur[key];
      if (Math.abs(gap) > CAM_EPS[key] || Math.abs(speed[key] || 0) > CAM_EPS[key] * 5) {
        moving = true;
        cur[key] += spring(key, gap, key === 'az' || key === 'el' || key === 'dist' ? turn : key === 'tod' || key === 'xanh' ? 0.5 : key === 'markers' || key === 'show' || key === 'lanterns' ? 0.22 : 0.16, dt);
      } else if (gap || speed[key]) {
        cur[key] = goal[key];
        speed[key] = 0;
        renderDirty = true;
      }
    }
    return moving;
  }
  // Thả tay thì sa bàn còn trôi theo đà rồi mới dừng; rê chuột thì cả cảnh ngả theo thật chậm
  const lean = { x: 0, y: 0 };
  function coast(dt) {
    let moving = false;
    if ((spinAz || spinEl) && !drag) {
      view.userAz += spinAz * dt;
      view.userEl = clamp(view.userEl + spinEl * dt, EL_LOW, EL_HIGH);
      const fade = Math.exp(-dt * 2.6);
      spinAz *= fade; spinEl *= fade * fade;
      if (Math.abs(spinAz) < 0.014) spinAz = 0;
      if (Math.abs(spinEl) < 0.014) spinEl = 0;
      moving = true;
    }
    const k = 1 - Math.exp(-dt * 4.2);
    for (const [axis, want] of [['x', view.px], ['y', view.py]]) {
      const gap = want - lean[axis];
      if (Math.abs(gap) > 0.004) { lean[axis] += gap * k; moving = true; } else lean[axis] = want;
    }
    return moving;
  }
  function applyCamera() {
    const ce = Math.cos(cur.el);
    camera.position.set(cur.tx + cur.dist * Math.sin(cur.az) * ce, cur.ty + cur.dist * Math.sin(cur.el), cur.tz + cur.dist * Math.cos(cur.az) * ce);
    camera.lookAt(cur.tx, cur.ty, cur.tz);
    // Chiếu hướng bắc của sa bàn (−Z) lên mặt phẳng máy quay.
    if (compass && mapWeight > 0 && !realMap) {
      const angle = Math.atan2(Math.sin(cur.az), Math.cos(cur.az) * Math.sin(cur.el));
      compass.style.transform = `rotate(${angle.toFixed(3)}rad)`;
    }
    camera.setViewOffset(view.w, view.h, view.w / 2 - cur.ax, view.h / 2 - cur.ay, view.w, view.h);
    camera.updateMatrixWorld();
    // Không khí: phần sa bàn ở xa ngả dần sang màu trời
    look.air.value.set(cur.dist * 0.95, cur.dist * 2.4 + 8, 0.62);
  }

  /* ---------------- Giờ trong ngày: bình minh → trưa → hoàng hôn → giờ xanh → đêm sao (bảng màu ở world3d-mau.js) */
  const MOTE_DAY = col('#fff8de'), MOTE_DUSK = col('#ffc868'), MOTE_NIGHT = col('#9ee8ff');
  const STAMP_ICE = col('#8ff0ff'), LAMP_ICE = col('#c9f6ff');
  let lastTod = -9, lastXanh = -9, lastNightClass = null, hour = { lamp: 0, stars: 0 };
  function applyTimeOfDay(tod, xanh = 0) {
    if (Math.abs(tod - lastTod) < 0.0015 && Math.abs(xanh - lastXanh) < 0.004) return;
    lastTod = tod;
    lastXanh = xanh;
    hour = applyHour(look, tod, xanh);
    const glow = clamp(hour.lamp, 0, 1);
    look.lamp.value = hour.lamp;
    look.deep.value = hour.stars;
    renderer.setClearColor(look.near.value, 1);
    if (moteMat) moteMat.color.copy(MOTE_DAY).lerp(MOTE_DUSK, glow).lerp(MOTE_NIGHT, hour.stars * 0.65);
    for (const lights of [glowPoints, rimLights]) { lights.material.opacity = smooth(0.15, 1, hour.lamp) * 0.95; lights.visible = hour.lamp > 0.16; }
    for (const s of sailing) { s.lamp.material.opacity = glow * 0.92; s.lamp.visible = glow > 0.05; }
    if (starPoints && starMat) {
      starPoints.visible = hour.stars > 0.02;
      starMat.uniforms.uOpacity.value = hour.stars;
    }
    // Trời tối thì cột mốc tự sáng lên như đèn
    for (const m of markers) {
      m.headMat.uniforms.uEmitOn.value = 0.16 + 0.6 * glow;
      m.glow.material.color.copy(m.stamped ? STAMP_ICE : m.baseColor).lerp(LAMP_ICE, glow * 0.55);
    }
    const isNight = tod > 1.04 || tod < -0.05;
    if (isNight !== lastNightClass) {
      lastNightClass = isNight;
      root.classList.toggle('w3d-is-night', isNight);
    }
  }
  /* Mặt trời bình minh / hoàng hôn & mặt trăng: đặt theo góc nhìn, rồi báo cho trời và biển biết để rọi ánh sáng đúng chỗ */
  const sunDir = new THREE.Vector3(), sunRay = new THREE.Vector3();
  let moonSpot = null;   // chỗ đặt trăng do phim chọn; bình thường tính theo mép sa bàn
  const DISK_DAWN = col('#ffeecb'), DISK_DUSK = col('#ffc878'), FAR_OFF = 20000;
  function placeSunDisk() {
    if (!sunDisk) return;
    const tod = cur.tod ?? 0;
    const dawnO = (1 - smooth(0.02, 0.16, tod)) * smooth(-0.1, 0.02, tod);
    const duskO = smooth(0.7, 0.95, tod) * (1 - smooth(1.02, 1.14, tod)) * (1 - (cur.xanh ?? 0));
    const o = Math.max(dawnO, duskO);
    sunDir.set(cur.tx - camera.position.x, 0, cur.tz - camera.position.z).normalize();
    // Đường chân trời đang ở đâu trên màn hình
    tmp.copy(camera.position).addScaledVector(sunDir, 1000).project(camera);
    const horizonY = tmp.y;
    tmp.set(cur.tx, cur.ty, cur.tz).project(camera);
    const middleX = tmp.x;
    look.diskOn.value = look.halo.value.w = 0;
    sunDisk.visible = sunHalo.visible = o > 0.01;
    if (sunDisk.visible) {
      const x = clamp(middleX - 0.16, -0.7, 0.7), y = horizonY + 0.1 - 0.16 * smooth(0.9, 1.1, tod);
      sunRay.set(x, y, 0.5).unproject(camera).sub(camera.position).normalize();
      sunDisk.material.opacity = o;
      sunDisk.material.color.copy(DISK_DAWN).lerp(DISK_DUSK, duskO > dawnO ? 1 : 0);
      sunHalo.material.color.copy(sunDisk.material.color);
      sunDisk.position.copy(camera.position).addScaledVector(sunRay, FAR_OFF);
      sunDisk.scale.setScalar(FAR_OFF * 0.12);
      sunHalo.material.opacity = o * 0.75;
      sunHalo.position.copy(sunDisk.position);
      sunHalo.scale.setScalar(FAR_OFF * 0.62);
      look.disk.value.copy(sunRay);
      look.diskOn.value = o;
      look.halo.value.set(sunRay.x, sunRay.y, sunRay.z, o * 0.68);
      look.haloTint.value.setRGB(1, 0.51, 0.16, THREE.LinearSRGBColorSpace).multiply(sunDisk.material.color);
      look.haloFall.value = 4.2;
    }
    const moonO = Math.max(smooth(1.06, 1.28, tod), smooth(0.04, 0.28, -tod));
    moonDisk.visible = moonHalo.visible = moonO > 0.01;
    if (moonDisk.visible) {
      const narrow = view.w < 700;
      // Trăng nằm trên chân trời; máy quay cúi xuống, chân trời dâng lên thì trăng lặn dần, quầng sáng cũng lặn theo
      const y = moonSpot ? moonSpot[1] : Math.min(0.76, horizonY + 0.24), up = smooth(-0.14, 0.02, y - horizonY);
      sunRay.set(moonSpot ? moonSpot[0] : middleX + (narrow ? 0.34 : 0.6), y, 0.5).unproject(camera).sub(camera.position).normalize();
      moonDisk.material.opacity = moonO;
      moonDisk.position.copy(camera.position).addScaledVector(sunRay, FAR_OFF);
      moonDisk.scale.setScalar(FAR_OFF * (narrow ? 0.175 : 0.2));
      moonHalo.material.opacity = moonO * 0.6 * up;
      moonHalo.position.copy(moonDisk.position);
      moonHalo.scale.setScalar(FAR_OFF * (narrow ? 0.46 : 0.58));
      // Trăng cao hơn chân trời: đường trăng trên biển nằm ngay dưới trăng
      look.disk.value.copy(sunRay).setY(Math.max(0.1, sunRay.y)).normalize();
      look.diskOn.value = moonO * 0.8;
      look.halo.value.set(sunRay.x, sunRay.y, sunRay.z, moonO * 0.27 * up);
      look.haloTint.value.setRGB(0.2, 0.56, 0.94, THREE.LinearSRGBColorSpace);
      look.haloFall.value = 2.6;
    }
  }

  /* ---------------- Chuyển động */
  const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e4 = new THREE.Euler(), v4 = new THREE.Vector3(), s4 = new THREE.Vector3(1, 1, 1), r4 = new THREE.Vector3();
  const tangent = new THREE.Vector3();
  function animate(t) {
    const mw = cur.markers ?? 1, grow = look.grow.value;
    const drop = 1 - (1 - smooth(0.62, 0.96, grow)) ** 3;
    const markerScale = Math.max(0.001, smooth(0, 1, mw));
    const shown = markerScale * smooth(0.62, 0.73, grow);
    const dark = Math.min(1, look.lamp.value);
    look.shade.value = smooth(0.78, 1, grow);
    for (const m of markers) {
      m.group.visible = mw > 0.02 && shown > 0.01 && m.appear > 0.01;
      if (!m.group.visible) continue;
      m.group.scale.setScalar(markerScale * m.appear);
      m.group.position.y = m.y + (1 - drop) * 1.3;
      const bob = Math.sin(t * 1.8 + m.id) * 0.04;
      m.scale = m.hover ? 1.22 : m.active ? 1.13 : 1;
      const lift = (m.scale - 1) * 0.35;
      m.head.position.y = m.ring.position.y = m.halo.position.y = m.glow.position.y = HEAD_Y + bob + lift;
      m.halo.rotation.y = t * (m.hover ? 1.7 : 0.95) + m.id;
      m.halo.rotation.x = PI * 0.34 + Math.sin(t * 1.2 + m.id) * 0.14;
      const k = (t * 0.55 + m.id * 0.21) % 1;
      m.pulse.scale.setScalar(1 + k * 1.3);
      m.pulse.material.opacity = (1 - k) * (m.filtered ? 0.15 : 0.85);
      m.beam.material.opacity = (m.filtered ? 0.06 : (m.hover ? 0.68 : 0.5 + Math.sin(t * 2 + m.id) * 0.05) * dark) * drop;
      m.beam.visible = m.beam.material.opacity > 0.01;
      m.head.scale.setScalar(m.scale);
      m.ring.scale.setScalar(m.scale);
      m.halo.scale.setScalar(m.scale * (m.hover ? 1.14 : 1));
      m.halo.material.opacity = m.filtered ? 0.2 : 1;
      m.glow.scale.setScalar((1.22 + dark * 0.5) * m.scale);
      m.glow.material.opacity = m.filtered ? 0.1 * dark : m.hover ? 0.35 + dark * 0.55 : dark * 0.82;
      m.glow.visible = m.glow.material.opacity > 0.01;
      m.headMat.uniforms.uOpacity.value = m.filtered ? 0.45 : 1;
    }
    const touched = new Set();
    moored.forEach((b, idx) => {
      const roll = Math.sin(t * 1.3 + b.phase) * 0.06, y = Math.sin(t * 1.1 + b.phase) * 0.012;
      e4.set(roll, b.yaw, 0, 'YXZ');
      b.mesh.setMatrixAt(b.index, m4.compose(v4.set(b.x, y, b.z), q4.setFromEuler(e4), s4));
      touched.add(b.mesh);
      if (mooredRipples) {
        const rp = 0.82 + 0.42 * ((t * 0.42 + b.phase * 0.19) % 1);
        q4.identity();
        mooredRipples.setMatrixAt(idx, m4.compose(v4.set(b.x, 0.01, b.z), q4, r4.set(rp * 1.35, 1, rp * 0.85)));
      }
    });
    for (const mesh of touched) mesh.instanceMatrix.needsUpdate = true;
    if (mooredRipples) mooredRipples.instanceMatrix.needsUpdate = true;
    const sail = smooth(0.55, 0.85, grow);
    for (const s of sailing) {
      const u = (t * s.speed + s.offset) % 1;
      s.curve.getPointAt(u, v4);
      s.curve.getTangentAt(u, tangent);
      s.mesh.position.set(v4.x, Math.sin(t * 1.6 + s.offset * 9) * 0.012, v4.z);
      s.mesh.rotation.set(Math.sin(t * 1.2 + s.offset) * 0.05, Math.atan2(-tangent.z, tangent.x), 0, 'YXZ');
      s.mesh.scale.setScalar(Math.max(0.001, sail * s.size));
      s.mesh.visible = sail > 0.01;
      s.wake.scale.set(1 + Math.sin(t * 2.5 + s.offset * 8) * 0.05, 1, 1 + Math.cos(t * 1.9 + s.offset * 8) * 0.07);
      s.wakeMat.opacity = 0.9 * sail * (1 - 0.6 * look.lamp.value);
    }
    sailOffshore(t, sail);
    if (beaconPivot && beaconSweepMat) {
      beaconPivot.rotation.y = t * 0.85;
      const bVis = look.lamp.value > 0.3 && grow > 0.5;
      beaconPivot.visible = bVis;
      beaconSweepMat.opacity = clamp((look.lamp.value - 0.3) * 0.34, 0, 0.42) * smooth(0.5, 0.85, grow);
      if (beaconGlow) {
        beaconGlow.material.opacity = clamp(look.lamp.value * 0.85, 0, 1) * (0.65 + 0.25 * Math.sin(t * 3.2)) * smooth(0.5, 0.85, grow);
      }
    }
    for (const cb of craneBooms) cb.mesh.rotation.y = Math.sin(t * 0.25 + cb.phase) * 0.26;
    const buoyShow = smooth(0.45, 0.8, grow);
    for (const by of buoys) {
      by.group.visible = buoyShow > 0.02;
      by.group.scale.setScalar(Math.max(0.001, buoyShow));
      by.group.position.y = 0.015 + Math.sin(t * 1.8 + by.phase) * 0.018;
      by.group.rotation.z = Math.sin(t * 1.45 + by.phase) * 0.09;
      by.group.rotation.x = Math.cos(t * 1.15 + by.phase) * 0.06;
      const blink = Math.sin(t * 2.5 + by.phase) > 0.15 ? 1 : 0.18;
      by.tip.material.opacity = clamp(look.lamp.value * 0.75 * blink, 0, 0.95) * buoyShow;
    }
    if (vehicles.length) {
      const carAppear = smooth(0.62, 0.9, grow);
      const carGlow = clamp(look.lamp.value, 0, 1.3);
      for (const v of vehicles) {
        const u = (t * v.speed + v.offset) % 1;
        const uNext = Math.min(1, u + 0.008);
        v.curve.getPointAt(u, v4);
        v.curve.getPointAt(uNext, tangent);
        const y = v.surfaceY(v4.x, v4.z);
        const y2 = v.surfaceY(tangent.x, tangent.z);
        v.group.position.set(v4.x, y, v4.z);
        v4.set(tangent.x, y2, tangent.z);
        v.group.lookAt(v4);
        const fade = smooth(0, 0.05, u) * (1 - smooth(0.95, 1, u)) * carAppear;
        v.group.scale.setScalar(Math.max(0.001, fade));
        v.group.visible = fade > 0.02;
        v.head.material.opacity = clamp(carGlow * 0.72, 0, 0.92);
        v.tail.material.opacity = clamp(carGlow * 0.56, 0, 0.78);
      }
    }
    if (shootingStar && shootingMat) {
      const cyc = (t * 0.11) % 1;
      const showShoot = look.deep.value > 0.45 && cyc < 0.14 && !Q.low;
      shootingStar.visible = showShoot;
      if (showShoot) {
        const k = cyc / 0.14;
        shootingStar.position.set(lerp(24, -18, k), lerp(28, 12, k), lerp(-45, -62, k));
        shootingStar.rotation.set(0.15, -0.35, -0.34);
        shootingMat.opacity = Math.sin(k * PI) * 0.85 * look.deep.value;
      }
    }
    if (mists.length) {
      const tVal = cur.tod ?? 0;
      const mistFade = (1 - smooth(0.16, 0.48, Math.max(0, tVal))) * (1 - smooth(0.05, 0.25, -tVal)) * (1 - smooth(0.95, 1.2, tVal)) * smooth(0.35, 0.8, grow);
      for (const ms of mists) {
        const d = ms.userData;
        ms.visible = mistFade > 0.01;
        if (!ms.visible) continue;
        ms.position.x = d.x + Math.sin(t * 0.16 + d.phase) * 0.55;
        ms.position.z = d.z + Math.cos(t * 0.13 + d.phase) * 0.22;
        d.mat.opacity = mistFade * (0.12 + 0.05 * Math.sin(t * 0.4 + d.phase));
      }
    }
    if (motePoints && moteData && moteMat) {
      const mShow = smooth(0.55, 0.9, grow);
      motePoints.visible = mShow > 0.02;
      if (motePoints.visible) {
        moteMat.opacity = (0.12 + 0.5 * look.lamp.value) * mShow;
        const attr = motePoints.geometry.attributes.position, arr = attr.array;
        for (let i = 0; i < moteData.length; i++) {
          const d = moteData[i], ph = t * d.speed + d.phase;
          arr[i * 3] = d.x + Math.sin(ph) * d.rad;
          arr[i * 3 + 1] = d.y + Math.sin(ph * 1.3 + 1.1) * 0.12;
          arr[i * 3 + 2] = d.z + Math.cos(ph * 0.85) * d.rad;
        }
        attr.needsUpdate = true;
      }
    }
    if (lanternMesh) {
      const lit = (cur.lanterns || 0) * smooth(0.4, 1, look.deep.value) * smooth(0.6, 1, grow);
      lanternMesh.visible = lanternGlow.visible = lanternSheen.visible = lit > 0.02;
      if (lanternMesh.visible) {
        // Nến lập loè và cả đoàn nhấp nhô theo cùng một con sóng
        const flicker = 0.93 + 0.05 * Math.sin(t * 7.3) + 0.03 * Math.sin(t * 11.7);
        lanternGlow.material.opacity = lit * flicker;
        lanternSheen.material.opacity = 0.62 * lit * flicker;
        const sheet = film && filmBand ? 'phim' : closing?.key || 'vong';
        if (sheet !== lanternFor) { lanternFor = sheet; placeLanterns(sheet === closing?.key ? closing.shot : null); }
        floatLanterns(t);
      }
    }
    for (const b of birds) {
      const d = b.userData, a = t * d.speed + d.phase, x = d.follow ? d.follow.at.x : d.cx, z = d.follow ? d.follow.at.z : d.cz;
      b.position.set(x + Math.cos(a) * d.r, d.y + Math.sin(t * 0.7 + d.phase) * 0.15, z + Math.sin(a) * d.r);
      b.rotation.y = -a + (d.speed > 0 ? PI : 0);
      const flap = Math.sin(t * 9 + d.phase * 3) * 0.55;
      d.left.rotation.z = flap; d.right.rotation.z = -flap;
      b.visible = grow > 0.85 && (!d.follow || d.follow.boat.visible) && b.position.distanceToSquared(camera.position) > 9;   // không bay sát ống kính
    }
    for (const c of clouds) {
      const d = c.userData, a = d.ang + t * d.speed;
      c.position.set(Math.cos(a) * d.rad, d.y, Math.sin(a) * d.rad * 0.8);
      // Bóng rơi theo hướng nắng; nắng xiên quá thì giữ bóng lại gần, kẻo mây một nơi bóng một nẻo
      const sun = look.sunDir.value, reach = (d.y - SEA_Y) / Math.max(sun.y, 0.6), eye = camera.position, s = d.shade;
      s.position.set(c.position.x - sun.x * reach, SEA_Y + 0.02, c.position.z - sun.z * reach);
      s.rotation.y = Math.atan2(eye.x - s.position.x, eye.z - s.position.z);
    }
  }
  function hideCloudsNearView() {
    // Mây bay phía trước sa bàn mà chồng lên hình sa bàn trên màn hình thì thu nhỏ dần cho khỏi che làng, biển
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const v of ISLAND_CORNERS) {
      tmp.copy(v).project(camera);
      x0 = Math.min(x0, tmp.x); x1 = Math.max(x1, tmp.x); y0 = Math.min(y0, tmp.y); y1 = Math.max(y1, tmp.y);
    }
    const cp = camera.position, centre = Math.hypot(cur.tx - cp.x, cur.ty - cp.y, cur.tz - cp.z);
    for (const c of clouds) {
      tmp.copy(c.position).project(camera);
      const covers = c.position.distanceTo(cp) < centre && tmp.x > x0 - 0.1 && tmp.x < x1 + 0.1 && tmp.y > y0 - 0.1 && tmp.y < y1 + 0.1;
      const d = c.userData;
      d.vis += ((covers ? 0 : 1) - d.vis) * 0.2;
      const size = Math.max(0.001, d.vis * d.size * smooth(0.5, 0.95, look.grow.value));
      c.scale.set(size * d.wide, size * d.tall, 1);
      d.shade.scale.set(size * d.wide * 1.25, 1, size * d.tall * 1.25);
      c.visible = d.shade.visible = d.vis > 0.03 && look.grow.value > 0.5;
    }
  }

  /* ---------------- Nhãn cột mốc (nút HTML) bám theo vị trí 3D */
  function measureChips() {
    for (const m of markers) { m.cw = m.chip.offsetWidth || 120; m.ch = m.chip.offsetHeight || 32; }
  }
  function setChipShown(m, visible) {
    if (m.chipShown === visible) return;
    m.chipShown = visible;
    m.chip.inert = !visible;
    m.chip.classList.toggle('is-shown', visible);
  }
  let lastClip = '';
  let chipAt = 0, chipsBusy = false;
  function updateChips(now) {
    chipsBusy = false;
    const narrow = view.w < 700;
    const visTop = mapRect ? Math.max(mapRect.top, narrow ? 72 : 82) : 0;
    const visBot = mapRect ? Math.min(mapRect.bottom, innerHeight - 10) : 0;
    const show = state.enabled && !windowOn && landing() > 0.96 && mapWeight > 0.72 && fly.weight < 0.28 && look.grow.value > 0.78 && mapRect &&
      (visBot - visTop) >= Math.min(mapRect.height * 0.58, 240);
    if (!show) {
      if (lastClip) { lastClip = ''; ui.style.clipPath = ''; }
      for (const m of markers) setChipShown(m, false);
      return;
    }
    const cTop = Math.max(0, Math.round(visTop));
    const cRight = Math.max(0, Math.round(view.w - Math.min(mapRect.right, view.w)));
    const cBot = Math.max(0, Math.round(innerHeight - Math.min(mapRect.bottom, innerHeight)));
    const cLeft = Math.max(0, Math.round(Math.max(mapRect.left, 0)));
    const clip = `inset(${cTop}px ${cRight}px ${cBot}px ${cLeft}px)`;
    if (clip !== lastClip) { lastClip = clip; ui.style.clipPath = clip; }
    const placed = [], dodge = reduceMotion.matches ? 1 : 1 - Math.exp(-Math.min(0.05, (now - chipAt) / 1000) * 9);
    chipAt = now;
    for (const m of markers) {
      tmp.set(m.x, m.group.position.y + HEAD_Y + 0.24, m.z).project(camera);
      m.sx = (tmp.x + 1) / 2 * view.w;
      m.sy = (1 - tmp.y) / 2 * view.h;
      m.onScreen = tmp.z < 1 && (!mapRect || (m.sx > mapRect.left + 16 && m.sx < mapRect.right - 16 && m.sy > mapRect.top + 16 && m.sy < mapRect.bottom - 10));
    }
    // Nhãn ở thấp xếp trước; nhãn nào đè lên nhãn đã xếp thì đẩy lên trên
    const order = [...markers].sort((a, b) => b.sy - a.sy);
    const topLimit = Math.max(visTop + 26, mapRect.top + (narrow ? 86 : 34));
    const botLimit = Math.min(visBot - 6, mapRect.bottom - (narrow ? 112 : 18));
    const leftLimit = Math.max(mapRect.left, 0) + 5;
    const rightLimit = Math.min(mapRect.right, view.w) - 5;
    for (const m of order) {
      if (!m.onScreen) {
        setChipShown(m, false);
        continue;
      }
      const x = clamp(m.sx, leftLimit + m.cw / 2, rightLimit - m.cw / 2);
      let y = m.sy;
      for (const p of placed) {
        if (Math.abs(p.x - x) < (p.w + m.cw) / 2 + 6 && Math.abs(p.y - y) < m.ch + 4) y = p.y - m.ch - 4;
      }
      placed.push({ x, y, w: m.cw });
      // Hai nhãn chạm nhau thì nhãn trên trượt lên chỗ mới, không nhảy cóc
      const lift = y - m.sy, gap = lift - (m.lift ?? lift);
      m.lift = m.chipShown && Math.abs(gap) > 0.4 ? lift - gap * (1 - dodge) : lift;
      if (m.lift !== lift) chipsBusy = true;
      y = m.sy + m.lift;
      const visible = y >= topLimit && y <= botLimit;
      setChipShown(m, visible);
      if (visible) {
        const tx = Math.round(x * 10) / 10, ty = Math.round(y * 10) / 10;
        if (tx !== m.lastX || ty !== m.lastY) { m.lastX = tx; m.lastY = ty; m.chip.style.transform = `translate3d(${tx}px, ${ty}px, 0)`; }
        const pointerOffset = Math.round(m.sx - x);
        if (pointerOffset !== m.pointerOffset) {
          m.pointerOffset = pointerOffset;
          m.chip.style.setProperty('--w3d-chip-pointer-offset', `${pointerOffset}px`);
        }
        if (hoverCards) {
          const cardX = clamp(x, leftLimit + CHIP_CARD_WIDTH / 2, rightLimit - CHIP_CARD_WIDTH / 2);
          const cardOffset = Math.round(cardX - x);
          if (cardOffset !== m.cardOffset) {
            m.cardOffset = cardOffset;
            m.chip.style.setProperty('--w3d-chip-card-offset', `${cardOffset}px`);
          }
        }
        const isTop = ty < 320;
        if (m.isTop !== isTop) { m.isTop = isTop; m.chip.classList.toggle('is-top', isTop); }
      }
    }
  }
  function syncPins() {
    for (const m of markers) {
      const pin = document.querySelector(`#map-pins .map-pin[data-id="${m.id}"]`);
      m.active = !!pin?.classList.contains('active');
      m.filtered = !!pin?.classList.contains('filtered');
      m.stamped = !!pin?.classList.contains('stamped');
      m.headMat.uniforms.uColor.value.copy(m.stamped ? STAMP_ICE : m.baseColor);
      m.headMat.uniforms.uEmit.value.copy(m.headMat.uniforms.uColor.value);
      if (m.headMat.transparent !== m.filtered) { m.headMat.transparent = m.filtered; m.headMat.needsUpdate = true; }
      m.chip.classList.toggle('is-active', m.active);
      m.chip.classList.toggle('is-filtered', m.filtered);
      m.chip.classList.toggle('is-stamped', m.stamped);
    }
    syncWindows();
    wake();
  }
  function syncWindows() {
    const open = [...document.querySelectorAll('dialog[open]')], was = windowOn || modalOpen, wasWindow = windowOn;
    const same = open.length === openWindows.length && open.every((d, i) => d === openWindows[i]);
    openWindows = open;
    windowOn = Boolean(glass) && state.enabled && !film && open.length > 0 && !open.some(d => d.classList.contains('man-lon'));
    modalOpen = open.length > 0 && !windowOn;
    if (!same || was !== (windowOn || modalOpen)) { layoutDirty = true; clearMapPointer(); }      // hộp vừa mở có thể là hộp mới tạo: đo lại
    if (windowOn !== wasWindow) {
      root.classList.toggle('co-cua-so', windowOn);          // cua-so.css: trang lùi đi, cửa sổ bỏ kiểu kính thay thế
      windowVideo = false;
      lastActivity = performance.now();
      if (!windowOn) { windowUntil = lastActivity + 420; setTimeout(() => { layoutDirty = true; wake(); }, 440); }
    }
    if (modalOpen) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    if (windowOn) visitOpenPoint();
  }
  // Mở một Chạm ở đâu trên trang thì máy quay cũng bay tới đúng nơi đó trên sa bàn; đổi Chạm thì bay tiếp từ chỗ đang đứng
  function visitOpenPoint() {
    if (!document.getElementById('experience-dialog')?.open || tour.active) return;
    const id = typeof currentPoint === 'number' ? currentPoint : 0;       // biến của app.js
    if (!markers.some(m => m.id === id) || fly.goal && fly.id === id) return;
    if (fly.weight > 0.4 && fly.id !== id) { hop.from = { x: cur.tx, y: cur.ty - 0.6, z: cur.tz }; hop.t = 0; }
    fly.id = id;
    fly.goal = 1;
  }

  /* ---------------- Tương tác trong khung bản đồ: kéo xoay, rê và bấm cột mốc */
  const raycaster = new THREE.Raycaster(), ndc = new THREE.Vector2();
  const hitTargets = markers.map(m => m.hit);
  const hits = [];
  function pick(x, y) {
    if (realMap || !mapRect || look.grow.value < 0.78
        || x < mapRect.left || x > mapRect.right || y < mapRect.top || y > mapRect.bottom) return null;
    ndc.set((x / view.w) * 2 - 1, -(y / view.h) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    hits.length = 0;
    raycaster.intersectObjects(hitTargets, false, hits);
    return hits.find(hit => hit.object.userData.marker.group.visible)?.object.userData.marker || null;
  }
  let drag = null, hovered = null, pointer = null;
  function setHover(m) {
    if (hovered === m) return;
    if (hovered) { hovered.hover = false; hovered.chip.classList.remove('is-hover'); }
    hovered = m;
    if (m) { m.hover = true; m.loadImg(); m.chip.classList.add('is-hover'); }
    mapCard?.classList.toggle('is-marker-hovered', Boolean(m));
    renderDirty = true;
  }
  function clearMapPointer() {
    const hadPointer = Boolean(pointer || hovered || view.px || view.py || drag);
    pointer = null;
    drag = null;
    view.px = view.py = 0;
    setHover(null);
    mapCard?.classList.remove('is-dragging');
    if (hadPointer) wake();
  }
  function trackMapPointer() {
    if (!pointer || pointer.overControl || !mapRect || realMap || drag) {
      view.px = view.py = 0;
      if (!drag) setHover(null);
      return;
    }
    const { x, y } = pointer;
    if (!reduceMotion.matches && !Q.mobile) {
      view.px = clamp(((x - mapRect.left) / mapRect.width - 0.5) * 2, -1, 1);
      view.py = clamp(((y - mapRect.top) / mapRect.height - 0.5) * 2, -1, 1);
    }
    if (pointer.updated) {
      pointer.updated = false;
      setHover(pick(x, y));
    }
  }
  // Kéo quá giới hạn thì căng dần như dây chun chứ không khựng lại
  const stretch = value => value > EL_HIGH ? EL_HIGH + 0.1 * (1 - Math.exp(-(value - EL_HIGH) * 5))
    : value < EL_LOW ? EL_LOW - 0.1 * (1 - Math.exp(-(EL_LOW - value) * 5)) : value;
  if (mapCard) {
    mapCard.addEventListener('pointerdown', e => {
      if (!state.enabled || realMap || !e.isPrimary || e.button !== 0 || e.target.closest('button, a')) return;
      spinAz = spinEl = 0;     // chạm vào là giữ lại ngay
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, az: view.userAz, el: view.userEl, moved: false, type: e.pointerType, at: e.timeStamp, vAz: 0, vEl: 0 };
      if (e.pointerType === 'mouse') {
        try { mapCard.setPointerCapture(e.pointerId); } catch { /* Con trỏ đã rời khung. */ }
      }
    });
    mapCard.addEventListener('pointermove', e => {
      if (!state.enabled || realMap || !e.isPrimary) return;
      if (drag && e.pointerId === drag.id) {
        const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
        if (!drag.moved && Math.hypot(dx, dy) > 7) {
          if (drag.type !== 'mouse' && Math.abs(dy) > Math.abs(dx)) { drag = null; return; }   // vuốt dọc: để trang cuộn
          drag.moved = true;
          drag.x = e.clientX; drag.y = e.clientY; drag.at = e.timeStamp;   // tính từ chỗ bắt đầu thật, để không giật một cái
          if (!mapCard.hasPointerCapture(e.pointerId)) {
            try { mapCard.setPointerCapture(e.pointerId); } catch { /* Cử chỉ đã bị trình duyệt hủy. */ }
          }
          pointer = null;
          mapCard.classList.add('is-dragging');
          setHover(null);
          if (tour.active) setTour(false);
          if (autoOrbit) setOrbit(false);
          markUsed();
        }
        if (drag.moved) {
          const az = view.userAz, el = view.userEl, time = Math.max(1, e.timeStamp - drag.at) / 1000, keep = Math.exp(-time / 0.045);
          view.userAz = drag.az - (e.clientX - drag.x) * (drag.type === 'mouse' ? 0.0065 : 0.009);
          if (drag.type === 'mouse') view.userEl = stretch(drag.el + (e.clientY - drag.y) * 0.003);
          drag.vAz = drag.vAz * keep + (view.userAz - az) / time * (1 - keep);
          drag.vEl = drag.vEl * keep + (view.userEl - el) / time * (1 - keep);
          drag.at = e.timeStamp;
          lastActivity = performance.now();
          wake();
        }
      } else if (e.pointerType === 'mouse') {
        pointer = { x: e.clientX, y: e.clientY, updated: true, overControl: Boolean(e.target.closest('button, a')) };
        lastActivity = performance.now();
        wake(false);
      }
    }, { passive: true });
    function finishDrag(e) {
      if (!drag || e.pointerId !== drag.id) return;
      const moved = drag.moved;
      if (moved && !reduceMotion.matches && e.timeStamp - drag.at < 70) {
        spinAz = clamp(drag.vAz, -3, 3);
        spinEl = clamp(drag.vEl, -1, 1);
      }
      view.userEl = clamp(view.userEl, EL_LOW, EL_HIGH);
      drag = null;
      mapCard.classList.remove('is-dragging');
      if (moved) wake();
      return moved;
    }
    let suppressClick = false;   // vừa kéo xoay xong thì không tính là bấm
    mapCard.addEventListener('pointerup', e => {
      if (finishDrag(e)) { suppressClick = true; setTimeout(() => { suppressClick = false; }, 0); }
    });
    mapCard.addEventListener('pointercancel', finishDrag);
    mapCard.addEventListener('lostpointercapture', finishDrag);
    mapCard.addEventListener('pointerleave', () => { if (!drag) clearMapPointer(); });
    mapCard.addEventListener('click', e => {
      if (!state.enabled || realMap || suppressClick || e.target.closest('button, a')) return;
      const m = pick(e.clientX, e.clientY);
      if (m) openMarker(m, m.chipShown ? m.chip : tourBtn);
    });
  }

  /* ---------------- Vòng vẽ: chỉ vẽ khi camera đang di chuyển hoặc cảnh đang "sống" */
  let rafId = 0, last = 0, lastRender = 0, time = 0, modalOpen = false, lastActivity = performance.now();
  /* Cửa sổ kính đang mở (một Chạm, một tấm ảnh…): trang lùi đi, cửa sổ nổi trên cảnh này nên cảnh vẫn sống, chỉ đi thong thả.
     Đang cuộn chữ hay đang xem video trong cửa sổ thì cảnh đứng yên, nhường máy. */
  let openWindows = [], windowOn = false, windowUntil = 0, windowHold = 0, windowVideo = false;
  let renderDirty = true;
  let slowFrames = 0, frameCount = 0, degraded = 0;
  // Nhịp cảnh nền (sóng, thuyền, cột mốc) khi đứng yên: bắt đầu như cũ, lên 60 nếu lúc lướt máy đạt gần đủ 60 khung/giây
  let ambientFps = Q.ambientFps;
  function ambientActive(now) {
    if (windowOn) return Q.ambient && !reduceMotion.matches && !windowVideo && now > windowHold && now - lastActivity < 30000;
    return Q.ambient && !reduceMotion.matches && !document.hidden && !modalOpen && (showWeight > 0.5 || tour.active)
      && (tour.active || autoOrbit || now - lastActivity < 12000);
  }
  function wake(redraw = true) {
    if (redraw) renderDirty = true;
    if (!rafId && state.enabled && !document.hidden && !modalOpen) {
      last = 0;
      rafId = requestAnimationFrame(frame);
    }
  }
  // Có màn mở đầu: tấm ảnh hạ xuống thì đất đã nằm sẵn dưới nó; ảnh tan dần, nhà cửa và cây mọc lên. Cuộn ngược lại thì cảnh lùi về.
  const SEED = 0.42;
  let landed = false;
  function growUnderPhoto(now) {
    const down = landing(), grown = look.grow.value;
    const target = down > 0.55 ? 1 : SEED;
    const step = Math.min(80, now - (intro.last || now)) / (target > grown ? 1500 : 420);
    intro.last = now;
    const next = target > grown ? Math.min(target, Math.max(SEED, grown) + step) : Math.max(target, grown - step);
    if (landed !== (down > 0.96)) { landed = down > 0.96; renderDirty = true; } // nhãn chờ ảnh tan hẳn mới hiện
    const see = String(smooth(0, 0.4, down));
    if (canvas.style.opacity !== see) { canvas.style.opacity = see; renderDirty = true; }
    if (next !== grown) {
      look.grow.value = next;
      renderDirty = true;
    }
    intro.state = next === 1 && down === 1 ? 'done' : 'playing';
    if (down <= 0) { view.userAz = view.userEl = spinAz = spinEl = 0; view.userZoom = 1; } // ảnh luôn hạ xuống ở góc nhìn chuẩn
    return next !== target;
  }
  function runIntro(now) {
    if (openingEnd && !reduceMotion.matches && !realMap) {
      if (intro.state === 'done' && landing() === 1) return false;
      return growUnderPhoto(now);
    }
    if (intro.state === 'done') return false;
    if (reduceMotion.matches || !mapRect || realMap || mapRect.bottom <= 0) {
      look.grow.value = 1;
    } else {
      const visible = (innerHeight - mapRect.top) / Math.max(1, Math.min(innerHeight, mapRect.height));
      // Trên khung dọc, mô hình nằm thấp hơn để chừa chỗ cho thanh chỉnh ánh sáng.
      const offset = mapRect.width < mapRect.height * 0.95 ? 0.1 : 0;
      if (intro.state === 'waiting') {
        if (visible <= 0.08 + offset) return false;
        intro.state = 'playing';
        intro.last = now;
      }
      // Cuộn tới đâu dựng tới đó. Khi dừng giữa chừng, hoàn tất cảnh một cách tự nhiên.
      if (!intro.start && visible >= 0.32 + offset) intro.start = now;
      const scroll = smooth(0.08, 0.76, visible - offset);
      const elapsed = intro.start ? smooth(0, INTRO_MS, now - intro.start) : 0;
      const current = look.grow.value;
      const target = Math.max(current, scroll, elapsed);
      const step = Math.min(120, now - intro.last) / 460;
      intro.last = now;
      look.grow.value = Math.min(target, current + step);
      if (look.grow.value < 1) {
        if (look.grow.value !== current) {
          canvas.style.opacity = String(smooth(0, 0.64, look.grow.value));
          renderDirty = true;
        }
        return !!intro.start || look.grow.value < target;
      }
    }
    intro.state = 'done';
    canvas.style.opacity = '';
    renderDirty = true;
    return false;
  }
  /* ---------------- Phim (phim-mot-phut.js): máy quay đi theo kịch bản thay cho vị trí cuộn trang.
     film.shot() trả về góc máy của khung hình này, hoặc null khi ảnh đang che kín màn hình (khỏi vẽ sa bàn). */
  let film = null, filmSlow = 0, filmScale = 1, filmBand = null;
  const trial = { frames: 0, start: 0, rounds: 0 };
  function startFilm(script) {
    film = script;
    root.classList.remove('kinh-that');
    setStep(STEPS[filmStep()]);
    filmSlow = 0;
    filmScale = qualityScale;
    trial.frames = trial.rounds = 0;
    film.tuned = false;

    if (tour.active) setTour(false);
    setOrbit(false);
    cancelMarkerFlight();
    clearMapPointer();
    fly.goal = fly.weight = 0;
    if (intro.state !== 'done') {
      look.grow.value = 1;
      intro.state = 'done';
      canvas.style.opacity = '';
    }
    resize(false);
    wake();
  }
  function stopFilm() {
    film = moonSpot = filmBand = null;
    if (glass && state.enabled) root.classList.add('kinh-that');
    renderer.setScissorTest(false);
    for (const m of markers) m.appear = 1;
    if (qualityScale !== filmScale) { qualityScale = filmScale; resizeBuffer(); }
    firstFrame = layoutDirty = true;
    lastActivity = performance.now();
    resize(false);
    wake();
  }
  // Vị trí đầu cột mốc trên màn hình, để phim đặt tên Chạm cạnh đó
  function locate(id) {
    const m = markers.find(mark => mark.id === id);
    tmp.set(m.x, m.group.position.y + HEAD_Y + 0.24, m.z).project(camera);
    return { x: (tmp.x + 1) / 2 * view.w, y: (1 - tmp.y) / 2 * view.h, visible: tmp.z < 1 };
  }
  // Phim lúc nào cũng chuyển động: có nấc lọc mịn mép thì dùng nấc đó, trừ khi đã đo thấy card đồ hoạ dư sức cho nấc đẹp nhất
  const filmStep = () => STEPS[1].loc ? cost ? level : Math.max(1, level) : 0;
  // Trong lúc tên phim còn che màn hình: vẽ thử vài khung. Hụt hơi thì xuống nấc nhẹ hơn; hết nấc (hoặc máy không có các nấc đó)
  // thì giảm độ nét của cả khung cho tới khi chạy được chừng 40 khung/giây.
  function tuneFilm(now) {
    if (++trial.frames === 5) trial.start = now;           // bỏ qua vài khung đầu còn khựng vì chuẩn bị
    if (trial.frames < 15) return;
    const gap = (now - trial.start) / (trial.frames - 5);
    trial.frames = 0;
    if (STEPS[1].loc && gap > 19 && level < STEPS.length - 1) { level = Math.max(1, level + 1); return; }
    if (gap < 26 || ++trial.rounds > 2 || qualityScale < filmScale * 0.55) { film.tuned = true; return; }
    qualityScale = Math.max(filmScale * 0.52, qualityScale * clamp(Math.sqrt(21 / gap), 0.68, 0.94));
    resizeBuffer();
  }
  function filmFrame(now) {
    const shot = film.shot(now);
    if (shot && !film.tuned) tuneFilm(now);
    if (shot) {
      const gap = lastRender ? now - lastRender : 0;
      filmSlow = clamp(filmSlow + (gap > 40 && gap < 400 ? 1 : -0.5), 0, 60);
      cur.tx = shot.x; cur.ty = shot.y; cur.tz = shot.z;
      cur.az = shot.az; cur.el = shot.el;
      cur.dist = shot.span / (2 * horizontalTan());
      cur.ax = view.w / 2; cur.ay = innerHeight * shot.ay;
      cur.tod = shot.tod; cur.xanh = 1; cur.show = 1; cur.lanterns = shot.lanterns || 0;
      cur.markers = shot.marks ? 1 : 0;
      markers.forEach((m, i) => { m.appear = shot.marks ? shot.marks[i] : 1; });
      moonSpot = shot.moon || null;
      const [bandTop, bandBottom] = shot.band;
      setStep(STEPS[filmStep()]);
      renderer.setScissorTest(true);
      renderer.setScissor(0, (view.h - bandBottom - 1) * step.net, view.w * step.net, (bandBottom - bandTop + 2) * step.net);
      filmBand = [(view.h - bandBottom - 1) / view.h, (bandBottom - bandTop + 2) / view.h];
      mapWeight = 0;
      time += Math.min(0.1, gap / 1000);
      render(now, true);
      film?.drawn?.(locate);
    } else if (filmSlow > 24 && qualityScale > filmScale * 0.6) {
      // Máy không theo kịp: hạ độ nét một nấc trong lúc ảnh đang che, người xem không thấy khựng
      filmSlow = 0;
      qualityScale *= 0.8;
      resizeBuffer();
    }
    rafId = requestAnimationFrame(frame);
  }
  let ready = false;
  // ban-do-thuc.js báo khi khung bản đồ thật đang nằm trên màn hình
  let bgPaused = false;
  document.addEventListener('cv:mapvisible', e => { bgPaused = Boolean(e.detail?.visible); wake(); });
  function frame(ts) {
    rafId = 0;
    if (!state.enabled || modalOpen || document.hidden || compiling) return;
    // Mốc thời gian của khung hình (rAF) đều hơn performance.now() đo giữa chừng → máy quay trôi đều, không rung
    const now = ts;
    if (film) { filmFrame(now); return; }
    window.cuonMuot?.nhip(ts);             // trang nhích trước rồi sa bàn mới tính theo, để hai bên cùng một hình
    if (layoutDirty) layoutShots();
    // Ảnh đầu trang còn che kín: chưa cần vẽ sa bàn. Đang khép lại: vẽ nửa nhịp, nhường máy cho ảnh chạy mượt.
    const closing = scrollY < openingEnd && !windowOn;
    const window3d = windowOn || now < windowUntil;
    const hidden = !window3d && (landing() <= 0 && look.grow.value <= SEED || coverBands.some(b => b.top <= scrollY && b.bottom >= scrollY + innerHeight));
    if (ready && hidden) {
      firstFrame = true; // lộ ra là đứng đúng góc nhìn, không trôi từ vị trí cũ
      for (const m of markers) setChipShown(m, false); // nhảy thẳng tới đây thì nhãn chưa kịp ẩn, đừng để nổi trên phần đang đọc
      last = 0;
      return;
    }
    // Ảnh đầu trang đang khép lại, hoặc một cảnh 3D phía trước đang diễn (hieu-ung.js): vẽ thưa hơn, nhường máy
    const keen = !degraded && (cost ? cost * STEPS[level].phan < BUDGET + 1 : ambientFps === 60);     // máy kham nổi: giữ nguyên nhịp, nền không bị giật mỗi lần có chữ hiện ra
    const slid = glass?.stale;                       // trang vừa trôi dưới các tấm kính: kính phải đi cùng chữ ngay trong hình này
    if (!keen && (closing || now < quietUntil) && lastRender && now - lastRender < (now < quietUntil ? 60 : 28) && (!slid || glass.redraw(now, view))) {
      rafId = requestAnimationFrame(frame);
      return;
    }
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
    last = now;
    if (autoOrbit && !tour.active && !windowOn && mapWeight > 0.45 && !drag?.moved && !fly.goal) view.userAz += dt * 0.16;
    if (tour.active && !tour.held && !reduceMotion.matches && !drag?.moved) tour.orbit = Math.min(TOUR_DRIFT, tour.orbit + dt * TOUR_DRIFT * 1000 / TOUR_STOP_MS);
    const flying = advanceFlight(dt), coasting = coast(dt);
    computeGoal();
    if (!activeShots.length) return;
    let moving = approach(dt, now) || flying || coasting;
    if (runIntro(now)) moving = true;
    if (!moving && pendingDegrade) degrade();
    if (compiling) return;
    // Bản đồ thật đang hiện: sa bàn nền thôi chuyển động sóng/mây (vẫn vẽ khi máy quay còn đang di chuyển,
    // để kịp lùi khỏi khung bản đồ và ẩn nhãn — dừng sớm làm nhãn, sa bàn đứng chồng lên trang)
    const ambient = (!bgPaused || windowOn) && ambientActive(now);
    const ambientFrame = ambient && now - lastRender >= 1000 / (windowOn ? Math.min(30, ambientFps) : ambientFps) - 3;
    if (moving) { movedAt = now; setStep(STEPS[level]); } else if (now - movedAt > 130) setStep(STEPS[0]);
    if (moving || ambientFrame || renderDirty || chipsBusy) {
      if (!reduceMotion.matches && (ambient || moving)) time += Math.min(0.1, (now - (lastRender || now)) / 1000);
      render(now, moving);
      if (moving && !closing && now > quietUntil) watchSpeed(now); else prevRenderAt = 0;
    } else if (slid && !glass.redraw(now, view)) render(now);      // cảnh đứng yên, chỉ có trang trôi: đặt lại kính trên hình cũ
    if (moving || ambient || chipsBusy || step !== STEPS[0] || glass?.stale || windowOn && now < windowHold) rafId = requestAnimationFrame(frame);
  }
  let prevRenderAt = 0;
  function render(now, moving = false) {
    const repositionChips = moving || renderDirty || chipsBusy;
    renderDirty = false;
    look.time.value = time;
    applyTimeOfDay(cur.tod, cur.xanh);
    animate(time);
    applyCamera();
    hideCloudsNearView();
    placeSunDisk();
    meter?.read(weigh);
    meter?.start(step);
    glass?.begin(step, film ? filmBand : null);
    renderer.render(scene, camera);
    if (repositionChips) updateChips(now);
    if (film) glass?.present();
    else glass?.draw(now, view, smooth(0.5, 1.3, hour.lamp));
    meter?.stop();
    // Chỉ chuyển từ ảnh xem trước sau khi đã vẽ khung hình và đặt nhãn.
    if (!ready && (!intro.start || look.grow.value > 0.78)) {
      ready = true;
      opts.onReady?.();
    }
    lastRender = now;
  }
  let pendingDegrade = false, compiling = false;
  // Lần đầu dùng mỗi shader, trình duyệt phải hỏi card đồ hoạ về các biến của nó. Hỏi sẵn từng ít một ngay sau khi
  // biên dịch, để không dồn vào đúng lúc người xem bắt đầu cuộn.
  async function warmPrograms() {
    let start = performance.now();
    for (const program of [...renderer.info.programs]) {
      program.getUniforms();
      program.getAttributes();
      if (performance.now() - start < 6) continue;
      await new Promise(resolve => setTimeout(resolve));
      start = performance.now();
    }
  }
  function watchSpeed(now) {
    // Đo nhịp khung hình lúc máy quay đang lướt. Máy không theo kịp (~dưới 40 khung hình/giây) thì hạ chất lượng
    // từng bậc — nhưng chỉ đổi lúc máy quay đứng yên, để không khựng giữa lúc đang cuộn.
    const gap = prevRenderAt ? now - prevRenderAt : 0;
    prevRenderAt = now;
    if (gap > 0 && gap < 400) { frameCount++; if (gap > 27) slowFrames++; }
    if (gap > 0 && gap < 120) tunePace(gap);
    if (frameCount >= 40) {
      if (slowFrames > 22 && degraded < 3 && level === STEPS.length - 1) pendingDegrade = true;   // đã giảm nét hết mức mà vẫn chậm
      if (slowFrames <= 3 && !degraded && !Q.low && (!cost || cost < 9)) ambientFps = 60;
      else if (slowFrames > 10) ambientFps = Q.ambientFps;
      frameCount = 0; slowFrames = 0;
    }
  }
  function degrade() {
    pendingDegrade = false;
    degraded++;
    ambientFps = Q.ambientFps;
    if (degraded === 1) {
      if (motePoints) { motePoints.visible = false; moteData = null; }
      for (const ms of mists) ms.visible = false;
      mists.length = 0;
      if (shootingStar) shootingStar.visible = false;
      for (const v of vehicles) v.group.visible = false;
      vehicles.length = 0;
    }
    qualityScale *= 0.82;
    resizeBuffer();
  }

  /* ---------------- Sự kiện trang */
  const onScroll = () => {
    lastActivity = performance.now();
    if (pointer) pointer.updated = true;
    wake();
  };
  const onResize = () => { resize(false); layoutDirty = true; wake(); };
  const onVisibility = () => {
    if (document.hidden) {
      clearMapPointer();
      cancelAnimationFrame(rafId);
      rafId = 0;
      return;
    }
    lastActivity = performance.now();
    wake();
  };
  reduceMotion.addEventListener('change', () => {
    if (orbitBtn) orbitBtn.disabled = reduceMotion.matches;
    if (reduceMotion.matches) {
      setOrbit(false);
      clearMapPointer();
      tour.orbit = 0;
    }
    scheduleTourNext();
    wake();
  });
  addEventListener('scroll', onScroll, { passive: true });
  if (glass) for (const type of ['pointermove', 'pointerdown']) addEventListener(type, () => { if (glass.nudge()) wake(); }, { passive: true });
  document.addEventListener('cv:kinh-bung', () => wake());
  if (glass) {
    addEventListener('pointermove', () => { if (windowOn) { lastActivity = performance.now(); wake(false); } }, { passive: true });
    document.addEventListener('scroll', event => {
      if (!windowOn || event.target === document) return;
      lastActivity = performance.now();
      windowHold = lastActivity + 240;
      wake(false);
    }, { passive: true, capture: true });
    for (const type of ['play', 'pause', 'ended']) document.addEventListener(type, () => {
      windowVideo = [...document.querySelectorAll('dialog[open] video')].some(v => !v.paused && !v.ended);
      wake(false);
    }, true);
  }
  addEventListener('resize', onResize);
  document.addEventListener('visibilitychange', onVisibility);
  let roRaf = 0;
  const ro = new ResizeObserver(() => {
    if (roRaf) return;
    roRaf = requestAnimationFrame(() => { roRaf = 0; layoutDirty = true; wake(); });
  });
  ro.observe(document.body);
  if (mapCard) ro.observe(mapCard);
  // Một hiệu ứng xuất hiện có transform riêng: theo khung thật trong thời gian
  // ngắn này, rồi trở lại cache khi hiệu ứng kết thúc.
  if (mapCard) {
    mapCard.addEventListener('animationstart', event => {
      if (event.target !== mapCard) return;
      mapAnimating = true;
      wake();
    });
    const finishMapAnimation = event => {
      if (event.target !== mapCard) return;
      mapAnimating = false;
      layoutDirty = true;
      wake();
    };
    mapCard.addEventListener('animationend', finishMapAnimation);
    mapCard.addEventListener('animationcancel', finishMapAnimation);
  }
  const pinsHost = document.getElementById('map-pins');
  const mo = new MutationObserver(syncPins);
  if (pinsHost) mo.observe(pinsHost, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
  // Community dialogs may be created after Firebase connects. Observe open
  // changes in the body so these pause the scene too, without watching every
  // class/style mutation made by the animation loop.
  new MutationObserver(syncPins).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['open'] });
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); opts.onFail?.(new Error('Mất ngữ cảnh WebGL')); });

  /* ---------------- Chuẩn bị bóng đổ và biên dịch shader trước khi hiện */
  resize(true);
  syncPins();
  computeGoal();
  Object.assign(cur, goal);
  firstFrame = false;
  applyCamera();
  applyTimeOfDay(cur.tod, cur.xanh);
  animate(0);
  await opts.whenAvailable?.();
  await bakeLight(renderer, look, {
    scene, terrain: terrainGeo, picture: groundPicture, half: [HALF_W, HALF_D], layer: SHADE_LAYER,
    size: Q.bakeSize, detail: Q.bakeDetail, skies: Q.skies, rest: yieldToBrowser,
  });
  await opts.whenAvailable?.();
  try { await renderer.compileAsync(scene, camera).then(warmPrograms); } catch { /* trình duyệt cũ: biên dịch khi vẽ */ }
  await opts.whenAvailable?.();
  // Vẽ nháp ở nấc lúc trang trôi và nấc lúc đứng yên: cấp sẵn bộ nhớ, tới lúc cuộn không bị khựng
  for (const at of new Set(glass ? [STEPS[level], STEPS[0]] : [step])) {
    glass?.begin(at);
    renderer.render(scene, camera);
    glass?.present();
  }
  try { await glass?.warm(); } catch { /* máy không biên dịch trước được: để lần vẽ đầu lo */ }

  /* ================================================================ API cho world3d.js */
  return {
    enable() {
      if (state.disposed) return;
      state.enabled = true;
      root.classList.add('world-3d');
      if (glass) root.classList.add('kinh-that');     // mot-ngay.css: bỏ kiểu kính thay thế
      layoutDirty = true;
      syncClockBtn();
      clearInterval(clockTimer);
      clockTimer = setInterval(() => {
        if (!state.enabled || document.hidden) return;
        syncClockBtn();
        if (todMode === 'real') wake();
      }, 20000);
      firstFrame = true; // Đo lại vị trí hiện tại nếu người xem vừa cuộn trong lúc biên dịch.
      resize(false);
      requestAnimationFrame(() => { measureChips(); wake(); });
      lastActivity = performance.now();
      wake();
    },
    disable() {
      state.enabled = false;
      clearMapPointer();
      clearInterval(clockTimer);
      clockTimer = 0;
      setTour(false);
      setOrbit(false);
      root.classList.remove('world-3d', 'w3d-is-night', 'kinh-that');
      cancelAnimationFrame(rafId);
      rafId = 0;
      for (const m of markers) {
        setChipShown(m, false);
        m.chip.classList.remove('is-hover');
      }
    },
    marks: markers.map(m => ({ id: m.id, title: m.title, short: m.short, color: `#${m.baseColor.getHexString()}` })),
    film(script) { if (script) startFilm(script); else if (film) stopFilm(); },
    get enabled() { return state.enabled; },
    parts: opts.debug ? { scene, island, renderer, look } : null,   // để dò lỗi và đo tốc độ trên máy mình
  };
}
