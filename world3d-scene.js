/* CHẠM CỬA VIỆT — Sa bàn 3D Cửa Việt: thế giới 3D phía sau toàn trang.
 *
 * - Mọi hình khối được dựng bằng mã, không tải mô hình ngoài. Vị trí và tỉ lệ mang tính minh họa.
 * - Lần đầu cuộn tới "Bản đồ ký ức": sa bàn được dựng lên trước mắt người xem (đất trồi lên, nước dâng,
 *   cây và nhà mọc lan ra từ cửa biển, cột mốc Chạm rơi xuống).
 * - Camera bay quanh sa bàn theo từng phần của trang; nắng đi từ buổi sáng (mặt trời mọc phía biển)
 *   tới hoàng hôn: cửa sổ nhà, đèn đường, đèn thuyền sáng dần, mặt trời lặn sau sa bàn.
 * - Nhãn của 5 cột mốc là nút HTML; bấm vào thì mở ngay đúng nội dung Chạm
 *   (qua nút Chạm sẵn có của bản đồ 2D, nên mọi chức năng cũ giữ nguyên).
 * - Tệp này do world3d.js nạp khi cần; three.js được lưu sẵn trong vendor/three (không dùng CDN).
 */
import * as THREE from './vendor/three/three.module.min.js';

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
const bump = (x, z, b) => b.top - 0.55 * (((x - b.x) / b.rx) ** 2 + ((z - b.z) / b.rz) ** 2);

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
    const bank = smooth(rh * 0.72, rh * 1.2 + 0.3, d);
    h = lerp(h, lerp(Math.min(bed, h), h, bank), mask);
  }
  return Math.max(h, bump(x, z, SPIT), bump(x, z, ISLET));
}
const nearRiver = (x, z, pad) => Math.abs(z - riverZ(x)) < riverHalf(x) * 1.2 + pad;
const inPort = (x, z) => x > -1.7 && x < 4.8 && z > -2.8 && z < -0.6;

const col = hex => new THREE.Color(hex);
const PAL = {
  sand: col('#f3e2b8'), dune: col('#e9d8a6'), wetSand: col('#e0c790'),
  shoal: col('#e2d2a3'), seabed: col('#a3c0b7'),
  forest: col('#c6c690'), grass1: col('#b9d295'), grass2: col('#91b478'),
  field1: col('#cedb80'), field2: col('#a8c768'), field3: col('#e6d58a'), fieldWet: col('#88c395'),
};
const WATER = { shallow: col('#9ce8cf'), mid: col('#32b9b9'), deep: col('#126b94'), river: col('#4eab9f') };

function landColor(x, z, h, out) {
  if (h < 0.015) return out.copy(PAL.shoal).lerp(PAL.seabed, smooth(-0.02, -0.5, h));
  if (h < 0.1) return out.copy(PAL.wetSand);
  const toCoast = coastX(z) - x, rz = riverZ(x), rh = riverHalf(x), d = Math.abs(z - rz);
  const n = vnoise(x * 0.9 + 11, z * 0.9 - 4);
  if (toCoast < 1.55 || bump(x, z, SPIT) > -0.02 || bump(x, z, ISLET) > -0.02 || (x > -1.5 && d < rh * 1.2 + 0.4)) {
    return out.copy(PAL.sand).lerp(PAL.dune, n * 0.6);
  }
  if (toCoast < 4.1) return out.copy(PAL.forest).lerp(PAL.dune, n * 0.4);
  const south = z > rz + rh + 0.9, north = z < rz - rh - 0.9;
  const southFields = south && x < -1.2 && !(x > -5.6 && x < -3.0);
  const northFields = north && x < -6.5 && z > -8.3 && !(z > -3.9 && z < -1.6);
  if (southFields || northFields) {                       // ruộng lúa: ô chữ nhật đổi màu
    const k = hash2(Math.floor((x + 40) / 0.95), Math.floor((z + 40) / 0.62));
    return out.copy(k < 0.34 ? PAL.field1 : k < 0.68 ? PAL.field2 : k < 0.86 ? PAL.field3 : PAL.fieldWet);
  }
  return out.copy(PAL.grass1).lerp(PAL.grass2, n);
}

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
// anchor: vị trí điểm nhìn trên màn hình. tod: giờ trong ngày (0 sáng → 1 hoàng hôn). veil: lớp mờ cho chữ dễ đọc.
const SHOTS = [
  // Đầu trang: sa bàn đã nằm sẵn trong khung bản đồ (phía dưới), nhìn từ trên cao và xoay lệch;
  // cuộn xuống thì sa bàn xoay dần về góc nhìn chuẩn đúng lúc khung bản đồ hiện ra.
  { sel: '#home', inMap: true, target: [0.25, -0.15, -0.15], az: -0.75, el: 1.25, fit: 0.88, tod: 0, veil: 0 },
  { sel: '#memory-map', map: true, markers: 1, target: [0.25, -0.15, -0.15], az: 0.23, el: 0.745, fit: 0.95, tod: 0.06, veil: 0, show: 1 },
  { sel: '#points', target: [2.2, 0, 0], az: -0.78, el: 0.56, span: 23, mSpan: 15, anchor: [0.5, 0.58], tod: 0.14, veil: 0.46 },
  { sel: '#stories', target: [2.4, 0.1, -0.9], az: 0.48, el: 0.62, span: 16, mSpan: 10, anchor: [0.5, 0.5], tod: 0.26, veil: 0.38 },
  { sel: '#gallery', target: [3.6, 0, 0], az: 1.2, el: 0.52, span: 21, mSpan: 13, anchor: [0.5, 0.56], tod: 0.38, veil: 0.46 },
  { sel: '.creation', target: [-0.4, 0.2, -3.4], az: -0.42, el: 0.72, span: 17, mSpan: 11, anchor: [0.5, 0.5], tod: 0.48, veil: 0.38 },
  { sel: '#community-board', target: [3.8, 0.2, -3.4], az: 0.95, el: 0.52, span: 17, mSpan: 11, anchor: [0.5, 0.5], tod: 0.58, veil: 0.38 },
  { sel: '#passport', target: [0.3, -0.2, 0], az: 0.2, el: 1.05, fit: 0.86, mFit: 1.25, anchor: [0.5, 0.5], tod: 0.68, veil: 0.34 },
  { sel: '#about', target: [-3.8, 0.4, 0.7], az: -0.95, el: 0.44, span: 14, mSpan: 9, anchor: [0.5, 0.5], tod: 0.8, veil: 0.4 },
  // Kết: nhìn từ phía biển về đất liền, mặt trời lặn sau sa bàn, đèn làng sáng
  { sel: '.closing', stage: '.w3d-stage', target: [0.6, -0.25, 0.1], az: 0.85, el: 0.38, fit: 0.96, tod: 1, veil: 0, show: 1 },
];
// Khi khung bản đồ hiện bản đồ thật (Google 3D) thay cho sa bàn: đầu trang và phần bản đồ dùng góc nhìn nền mờ
const REAL_MAP_SHOTS = {
  '#home': { sel: '#home', target: [2.2, 0, 0], az: -0.95, el: 0.62, span: 24, mSpan: 15, anchor: [0.5, 0.6], tod: 0, veil: 0.46 },
  '#memory-map': { sel: '#memory-map', target: [2.2, 0, 0], az: -0.78, el: 0.56, span: 23, mSpan: 15, anchor: [0.5, 0.58], tod: 0.07, veil: 0.58 },
};
const CAM_KEYS = ['tx', 'ty', 'tz', 'az', 'el', 'dist', 'ax', 'ay', 'tod', 'veil', 'markers', 'show'];
const CAM_EPS = { tx: 0.002, ty: 0.002, tz: 0.002, az: 0.0006, el: 0.0006, dist: 0.004, ax: 0.35, ay: 0.35, tod: 0.001, veil: 0.002, markers: 0.003, show: 0.01 };
const ISLAND_BOX = [-13.6, 13.6, -1.55, 0.95, -9.6, 9.6];
const ISLAND_CORNERS = [];
for (const x of ISLAND_BOX.slice(0, 2)) {
  for (const y of ISLAND_BOX.slice(2, 4)) {
    for (const z of ISLAND_BOX.slice(4, 6)) ISLAND_CORNERS.push(new THREE.Vector3(x, y, z));
  }
}
const HEAD_Y = 1.32;   // độ cao đầu cột mốc Chạm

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
    pixelBudget: weak ? (coarse ? 640000 : 1000000) : mobile ? 1000000 : 2100000,
    antialias: dpr < 1.5,
    shadows: !low,
    shadowSize: mobile || low ? 1024 : 1536,
    terrainSeg: mobile ? [112, 78] : [156, 108],
    waterSeg: mobile ? [84, 58] : [124, 86],
    trees: low ? 200 : mobile ? 270 : 430,
    roundTrees: low ? 50 : mobile ? 80 : 130,
    houses: low ? 70 : mobile ? 95 : 135,
    bushes: low ? 120 : mobile ? 190 : 330,
    clouds: mobile ? 5 : 8,
    ambient: !low,
    ambientFps: 30,
  };
}

/* Shader dùng chung: nhiễu mịn (cho vệt sóng, ánh nắng lấp lánh trên mặt nước) */
const GLSL_NOISE = `
float w3dHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float w3dNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
  return mix(mix(w3dHash(i), w3dHash(i + vec2(1.0, 0.0)), u.x), mix(w3dHash(i + vec2(0.0, 1.0)), w3dHash(i + vec2(1.0, 1.0)), u.x), u.y);
}
`;

/* ================================================================== Dựng thế giới */
export async function createWorld(opts = {}) {
  // Không dựng cảnh nặng trong lúc người xem đang mở nội dung của một Chạm.
  await opts.whenAvailable?.();
  const Q = pickQuality(opts.gpu);
  const root = document.documentElement;
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const rand = makeRandom(1973);
  const state = { enabled: false, disposed: false };

  /* --- Lớp canvas cố định phía sau trang --- */
  const host = document.createElement('div');
  host.id = 'world3d';
  host.setAttribute('aria-hidden', 'true');
  const nightLayer = document.createElement('div');
  nightLayer.className = 'w3d-night';
  const duskLayer = document.createElement('div');
  duskLayer.className = 'w3d-dusk';
  // Rạng đông và "giờ xanh" (sau khi mặt trời lặn, trước khi trời tối hẳn)
  const dawnLayer = document.createElement('div');
  dawnLayer.className = 'w3d-dawn';
  const blueLayer = document.createElement('div');
  blueLayer.className = 'w3d-blue';
  const veilLayer = document.createElement('div');
  veilLayer.className = 'w3d-veil';
  const renderer = new THREE.WebGLRenderer({
    antialias: Q.antialias,
    alpha: true,
    stencil: false,
    powerPreference: 'default',
    failIfMajorPerformanceCaveat: !opts.allowSoftware,
  });
  renderer.setClearColor(0x000000, 0);
  // Bật lên khi cần dò lỗi shader. Bình thường để tắt: mỗi shader phải hỏi card đồ hoạ thêm ba lượt, gây khựng lúc cuộn.
  renderer.debug.checkShaderErrors = false;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.enabled = Q.shadows;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const canvas = renderer.domElement;
  canvas.className = 'w3d-canvas';
  if (!reduceMotion.matches) canvas.style.opacity = '0';
  host.append(dawnLayer, duskLayer, blueLayer, nightLayer, canvas, veilLayer);
  document.body.prepend(host);

  const scene = new THREE.Scene();
  const FOG_DAY = col('#e8f4f9'), FOG_DAWN = col('#f5e0da'), FOG_DUSK = col('#f6dcd0'), FOG_BLUE = col('#474b80'), FOG_NIGHT = col('#0c1e3a');
  scene.fog = new THREE.Fog(FOG_DAY.clone(), 40, 120);
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 400);
  const uniforms = {
    uTime: { value: 0 },
    uGrow: { value: reduceMotion.matches ? 1 : 0 },   // 0 → 1: sa bàn được dựng lên
    uNight: { value: 0 },                              // 0 → 1.45: đèn sáng dần lúc hoàng hôn & đêm
    uDusk: { value: 0 },                               // 0 → 1: sắc hoàng hôn (phản chiếu, sương ấm)
    uDeepNight: { value: 0 },                          // 0 → 1: chế độ đêm sao & ánh trăng
    uDetail: { value: Q.low ? 0.5 : 1 },               // 1 → 0.5 khi hạ chất lượng trên máy yếu
    uGlint: { value: col('#fff6e2') },
    uSkyReflect: { value: col('#d6eefb') },
    uSunDir: { value: new THREE.Vector3(0.55, 0.72, 0.42).normalize() },
  };
  const island = new THREE.Group();
  scene.add(island);

  /* --- Thêm hiệu ứng vào shader có sẵn của three.js --- */
  // grow: 'land' (trồi lên cùng mặt đất) | 'water' | 'late' (công trình, sau mặt đất) | 'instance' (mọc lan từ cửa biển)
  //       | 'scale' (lớn dần quanh gốc của chính vật). Các hiệu ứng khác: sway (cây đung đưa), water (sóng, bọt, phản chiếu, lấp lánh),
  //       terrain (hạt bề mặt và cát ướt ven mép nước), windows (cửa sổ nhà, sáng đèn lúc tối), flag (cờ bay).
  function patch(material, key, fx = {}) {
    const base = BASE_Y.toFixed(3);
    material.onBeforeCompile = shader => {
      shader.uniforms.uTime = uniforms.uTime;
      shader.uniforms.uGrow = uniforms.uGrow;
      shader.uniforms.uNight = uniforms.uNight;
      shader.uniforms.uDusk = uniforms.uDusk;
      shader.uniforms.uDeepNight = uniforms.uDeepNight;
      shader.uniforms.uDetail = uniforms.uDetail;
      shader.uniforms.uGlint = uniforms.uGlint;
      shader.uniforms.uSkyReflect = uniforms.uSkyReflect;
      shader.uniforms.uSunDir = uniforms.uSunDir;
      let head = 'uniform float uTime;\nuniform float uGrow;\nuniform float uNight;\nuniform float uDusk;\nuniform float uDetail;\n';
      let body = '';
      if (fx.sway) {
        body += `#ifdef USE_INSTANCING
          float swayPhase = instanceMatrix[3].x * 0.7 + instanceMatrix[3].z * 0.45;
          float swayAmt = max(position.y - 0.12, 0.0);
          transformed.x += (sin(uTime * 1.55 + swayPhase) * 0.036 + sin(uTime * 3.1 + swayPhase * 1.7) * 0.008) * swayAmt;
          transformed.z += cos(uTime * 1.25 + swayPhase) * 0.02 * swayAmt;
        #endif\n`;
      }
      if (fx.flag) {
        body += `transformed.z += sin(position.x * 11.0 - uTime * 6.0) * 0.032 * position.x / 0.48;
          transformed.y += sin(position.x * 7.0 - uTime * 4.0) * 0.01 * position.x / 0.48;\n`;
      }
      if (fx.water) {
        head += 'attribute float aSea;\nattribute float aDepth;\nvarying float vSea;\nvarying float vDepth;\nvarying vec2 vWorld;\nvarying vec3 vWorldPos;\n';
        body += `float shorePull = mix(0.38, 1.0, aSea);
          float wv = sin(position.x * 1.9 + uTime * 1.45 * shorePull) * 0.48 + sin(position.z * 2.5 - uTime * 1.15) * 0.28
            + sin((position.x * 0.72 + position.z) * 4.2 + uTime * 2.25) * 0.24;
          transformed.y += wv * (0.012 + 0.052 * aSea);
          vSea = aSea; vDepth = aDepth;\n`;
      } else if (fx.terrain) {
        head += 'varying vec3 vWorldPos;\n';
      }
      if (fx.windows) {
        head += 'attribute float aLit;\nvarying float vLit;\nvarying vec3 vBox;\n';
        body += 'vLit = aLit; vBox = position;\n';
      }
      if (fx.grow === 'land') body += `transformed.y = mix(${base}, transformed.y, smoothstep(0.0, 0.4, uGrow));\n`;
      else if (fx.grow === 'water') body += `transformed.y = mix(${base}, transformed.y, smoothstep(0.12, 0.5, uGrow));\n`;
      else if (fx.grow === 'late') body += `transformed.y = mix(${base}, transformed.y, smoothstep(0.42, 0.72, uGrow));\n`;
      else if (fx.grow === 'scale') body += 'transformed *= smoothstep(0.5, 0.78, uGrow);\n';
      else if (fx.grow === 'instance') {
        body += `#ifdef USE_INSTANCING
          float growDelay = clamp(length(instanceMatrix[3].xz - vec2(4.5, 0.0)) / 17.0, 0.0, 1.0) * 0.48;
          transformed *= smoothstep(0.34 + growDelay, 0.5 + growDelay, uGrow);
        #endif\n`;
      }
      if (fx.water) {
        body += 'vec4 wPos4 = modelMatrix * vec4(transformed, 1.0); vWorld = wPos4.xz; vWorldPos = wPos4.xyz;\n';
      } else if (fx.terrain) {
        body += 'vWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;\n';
      }
      shader.vertexShader = head + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + body);
      if (fx.water) {
        // Pháp tuyến mượt tính từ chính hàm sóng: mặt nước bóng mịn, không vỡ thành ô tam giác khi nhìn gần hoặc từ trên xuống
        shader.vertexShader = shader.vertexShader.replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
          float wAmp = 0.012 + 0.052 * aSea;
          float wPull = mix(0.38, 1.0, aSea);
          float wA = position.x * 1.9 + uTime * 1.45 * wPull;
          float wB = position.z * 2.5 - uTime * 1.15;
          float wC = (position.x * 0.72 + position.z) * 4.2 + uTime * 2.25;
          objectNormal = normalize(vec3(-wAmp * (0.912 * cos(wA) + 0.726 * cos(wC)), 1.0, -wAmp * (0.7 * cos(wB) + 1.008 * cos(wC))));`);
      }
      if (fx.water) {
        shader.fragmentShader = 'uniform float uTime;\nuniform float uNight;\nuniform float uDusk;\nuniform float uDeepNight;\nuniform float uDetail;\nuniform vec3 uGlint;\nuniform vec3 uSunDir;\nuniform vec3 uSkyReflect;\nvarying float vSea;\nvarying float vDepth;\nvarying vec2 vWorld;\nvarying vec3 vWorldPos;\n'
          + GLSL_NOISE + shader.fragmentShader
            .replace('#include <color_fragment>', `#include <color_fragment>
              // Vệt sóng bạc đầu đa lớp chạy vào bờ và tụ sáng nhẹ ở vùng nước nông
              float shore = 1.0 - smoothstep(0.0, 0.34, vDepth);
              float swirl = w3dNoise(vWorld * 1.85 + vec2(uTime * 0.12, -uTime * 0.08));
              float crest1 = smoothstep(0.56, 0.98, sin(vDepth * 42.0 + uTime * 2.35 + swirl * 2.8));
              float crest2 = smoothstep(0.68, 1.0, sin(vDepth * 26.0 - uTime * 1.3 + swirl * 2.1));
              float rim = 1.0 - smoothstep(0.0, 0.048, vDepth);
              float foam = clamp(shore * max(crest1, crest2 * 0.65) * (0.28 + 0.72 * vSea) + rim * 0.78, 0.0, 1.0);
              // Các dải sóng ngoài cửa biển nối tiếp bọt sát bờ, dùng lại nhiễu sẵn có.
              float breaking = sin(vWorld.x * 6.6 + vWorld.y * 0.82 + uTime * 1.75 + swirl * 1.4);
              float surf = smoothstep(0.88, 1.0, breaking) * smoothstep(0.24, 0.78, swirl);
              foam += surf * vSea * (1.0 - smoothstep(0.35, 0.74, vDepth)) * 0.48 * (1.0 - foam);
              float shallowMask = (1.0 - smoothstep(0.03, 0.42, vDepth)) * smoothstep(-0.01, 0.03, vDepth);
              float caustA = w3dNoise(vWorld * 4.6 + vec2(uTime * 0.55, uTime * 0.35));
              float caustB = w3dNoise(vWorld * 6.2 - vec2(uTime * 0.42, -uTime * 0.48));
              float caustic = pow(clamp(1.0 - abs(caustA - caustB) * 3.4, 0.0, 1.0), 3.0) * shallowMask * uDetail;
              diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb + vec3(0.22, 0.36, 0.34), caustic * 0.38);
              diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.98, 0.99, 1.0), foam * 0.86);
              diffuseColor.a = max(diffuseColor.a, foam * 0.95);`)
            .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
              // Gợn sóng vi mô và phản chiếu Fresnel bầu trời
              vec2 flowUv = mix(vec2(-uTime * 0.42, 0.0), vec2(uTime * 0.58, -uTime * 0.22), vSea);
              vec2 pA = vWorld * 3.8 + flowUv;
              vec2 pB = vWorld * 7.6 - flowUv * 0.85;
              float n0 = w3dNoise(pA) + 0.5 * w3dNoise(pB);
              float nX = w3dNoise(pA + vec2(0.08, 0.0)) + 0.5 * w3dNoise(pB + vec2(0.08, 0.0));
              float nZ = w3dNoise(pA + vec2(0.0, 0.08)) + 0.5 * w3dNoise(pB + vec2(0.0, 0.08));
              float ripAmp = (0.3 + 0.48 * vSea) * (1.0 - foam * 0.85) * (0.35 + 0.65 * uDetail) * (1.0 - 0.45 * uDeepNight);
              vec3 rippleW = normalize(vec3((n0 - nX) * ripAmp * 2.2, 1.0, (n0 - nZ) * ripAmp * 2.2));
              normal = normalize(mix(normal, normalize((viewMatrix * vec4(rippleW, 0.0)).xyz), 0.78 - 0.3 * uDeepNight));
              vec3 viewDirW = normalize(cameraPosition - vWorldPos);
              float fresnel = pow(1.0 - clamp(dot(rippleW, viewDirW), 0.0, 1.0), 3.1);
              diffuseColor.rgb = mix(diffuseColor.rgb, uSkyReflect, fresnel * (0.3 + 0.32 * uDusk) * (1.0 - foam * 0.88));
              diffuseColor.a = clamp(diffuseColor.a + fresnel * 0.26, 0.0, 0.96);
              // Đêm: mặt biển sẫm lại, chỉ còn dải trăng và sóng bạc ven bờ (như biển thật lúc đêm)
              diffuseColor.rgb *= mix(1.0, 0.45, uDeepNight * (1.0 - foam * 0.7));`)
            .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
              // Dải nắng/trăng lấp lánh theo hướng nguồn sáng + chút phát quang nhẹ ven bờ lúc đêm
              vec3 halfW = normalize(normalize(uSunDir) + viewDirW);
              float specBase = max(dot(rippleW, halfW), 0.0);
              float sparkMask = smoothstep(0.34, 0.86, w3dNoise(vWorld * 9.5 + vec2(uTime * 0.9, -uTime * 0.55)));
              float sunPath = pow(specBase, 42.0) * (0.14 + 0.32 * uDusk + 0.1 * uDeepNight) + pow(specBase, 175.0) * sparkMask * 1.55 * (1.0 - 0.78 * uDeepNight);
              totalEmissiveRadiance += uGlint * sunPath * (0.42 + 0.48 * uDusk) * (0.28 + 0.72 * vSea) * (1.0 - foam * 0.88);
              totalEmissiveRadiance += vec3(0.45, 0.88, 0.92) * caustic * 0.14 * (1.0 - uDusk * 0.55) * (1.0 - uDeepNight * 0.65) * (1.0 - foam);
              float bioWave = uDeepNight * shore * crest1 * smoothstep(0.44, 0.88, w3dNoise(vWorld * 5.2 - vec2(uTime * 0.6, uTime * 0.2)));
              totalEmissiveRadiance += vec3(0.18, 0.84, 0.96) * bioWave * 0.62;`);
      }
      if (fx.terrain) {
        shader.fragmentShader = 'uniform float uDusk;\nuniform float uDetail;\nvarying vec3 vWorldPos;\n'
          + GLSL_NOISE + shader.fragmentShader
            .replace('#include <color_fragment>', `#include <color_fragment>
              // Hạt cát/cỏ mịn và vệt cát ướt ven mép sóng
              float tGrain = (w3dNoise(vWorldPos.xz * 7.2) - 0.5) * 0.055;
              float tMicro = (w3dNoise(vWorldPos.xz * 21.0) - 0.5) * 0.028;
              float wetBand = (1.0 - smoothstep(0.005, 0.11, vWorldPos.y)) * smoothstep(-0.02, 0.015, vWorldPos.y);
              diffuseColor.rgb *= (1.0 + (tGrain + tMicro) * uDetail);
              diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.84, 0.81, 0.76), wetBand * 0.52);`);
      }
      if (fx.windows) {
        shader.fragmentShader = 'uniform float uNight;\nvarying float vLit;\nvarying vec3 vBox;\n' + shader.fragmentShader
          .replace('#include <color_fragment>', `#include <color_fragment>
            // Hai ô cửa sổ trên mỗi mặt tường
            float wallSide = step(0.485, max(abs(vBox.x), abs(vBox.z)));
            float along = abs(vBox.x) > abs(vBox.z) ? vBox.z : vBox.x;
            float cell = fract(along * 2.0 + 0.5);
            float winMask = wallSide * step(0.34, vBox.y) * step(vBox.y, 0.68) * step(0.42, cell) * step(cell, 0.86);
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.28, 0.38, 0.46), winMask * 0.8);`)
          .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
            vec3 winWarm = mix(vec3(1.0, 0.66, 0.34), vec3(1.0, 0.86, 0.56), fract(vLit * 7.3));
            float winOn = step(0.05, vLit);
            totalEmissiveRadiance += winWarm * winMask * winOn * (0.7 + 0.45 * vLit) * uNight * 2.9;`);
      }
    };
    material.customProgramCacheKey = () => 'w3d-' + key;
    return material;
  }
  const lambert = (key, fx, params = {}) => patch(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, ...params }), key, fx);

  /* --- Ánh sáng: nắng, trời, ánh lấp vùng tối và ánh viền hoàng hôn --- */
  const hemi = new THREE.HemisphereLight(0xe3f3ff, 0xe8dcc0, 1.25);
  const sun = new THREE.DirectionalLight(0xfff3e2, 2.75);
  const fill = new THREE.DirectionalLight(0xbfe3ff, 0.48);
  const rim = new THREE.DirectionalLight(0xffbe88, 0);
  sun.castShadow = Q.shadows;
  if (Q.shadows) {
    sun.shadow.mapSize.set(Q.shadowSize, Q.shadowSize);
    const sc = sun.shadow.camera;
    sc.left = -17; sc.right = 17; sc.top = 17; sc.bottom = -17; sc.near = 1; sc.far = 90;
    sun.shadow.bias = -0.0006;
    sun.shadow.normalBias = 0.03;
  }
  scene.add(hemi, sun, sun.target, fill, fill.target, rim, rim.target);
  const lampWorldMat = patch(new THREE.MeshLambertMaterial({ color: '#fff1cf', emissive: '#ffcf73', emissiveIntensity: 0 }), 'lamp-world', { grow: 'late' });
  const lampInstMat = patch(new THREE.MeshLambertMaterial({ color: '#fff1cf', emissive: '#ffcf73', emissiveIntensity: 0 }), 'lamp-inst', { grow: 'instance' });
  const glowTex = canvasTexture(128, 128, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(255,255,255,0.95)'); g.addColorStop(0.35, 'rgba(255,255,255,0.4)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  });
  const lightSpots = [];          // vị trí các ngọn đèn (đường, cầu, thuyền) để vẽ quầng sáng lúc tối
  const occluders = spatialGrid(0.5);   // cây, nhà, bụi: để đổ bóng mềm xuống mặt đất
  const houseSpots = spatialGrid(0.5);
  let terrainGeo = null;
  let plinthShadowMat = null;

  /* ------------------------------------------------ Bệ sa bàn */
  function roundedRect(w, d, r) {
    const s = new THREE.Shape(), x = -w / 2, y = -d / 2;
    s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
    s.lineTo(x + w, y + d - r); s.quadraticCurveTo(x + w, y + d, x + w - r, y + d);
    s.lineTo(x + r, y + d); s.quadraticCurveTo(x, y + d, x, y + d - r);
    s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
    return s;
  }
  function slab(w, d, r, depth, finish, y) {
    const g = new THREE.ExtrudeGeometry(roundedRect(w, d, r), {
      depth, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 2, curveSegments: 10,
    });
    g.rotateX(-PI / 2);
    g.translate(0, y, 0);
    const m = new THREE.Mesh(g, finish.isMaterial ? finish : new THREE.MeshLambertMaterial({ color: finish }));
    m.receiveShadow = true;
    return m;
  }
  function buildPlinth() {
    // Bệ sơn xanh biển, nẹp đồng mảnh bắt sáng theo góc nhìn.
    island.add(slab(2 * HALF_W + 1, 2 * HALF_D + 1, 0.85, 0.36, '#154a53', BASE_Y - 0.4));
    const brass = new THREE.MeshPhongMaterial({ color: '#e5ad56', specular: '#ffe4a5', shininess: 38 });
    island.add(slab(2 * HALF_W + 1.04, 2 * HALF_D + 1.04, 0.86, 0.058, brass, BASE_Y - 0.5));
    island.add(slab(2 * HALF_W + 0.8, 2 * HALF_D + 0.8, 0.76, 0.20, '#0a323e', BASE_Y - 0.76));
    // Biển tên ở mặt trước bệ (chữ to, tương phản cao và lọc dị hướng để đọc rõ ở góc nhìn mặc định)
    const plaque = canvasTexture(2048, 112, (ctx, w, h) => {
      ctx.fillStyle = '#174850'; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(243, 225, 185, 0.65)'; ctx.lineWidth = 4;
      ctx.strokeRect(10, 8, w - 20, h - 16);
      ctx.fillStyle = '#f8e9c4';
      ctx.font = '700 52px "Be Vietnam Pro", system-ui, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('SA BÀN MINH HỌA  ·  CỬA VIỆT, QUẢNG TRỊ', w / 2, h / 2 + 2);
    });
    plaque.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(8.2, 0.36), new THREE.MeshBasicMaterial({ map: plaque }));
    plate.position.set(0, BASE_Y - 0.22, HALF_D + 0.552);
    island.add(plate);
    // Bóng đổ mềm bo góc đúng dáng bệ sa bàn, giúp sa bàn bám nền chắc hơn
    const shade = canvasTexture(512, 384, (ctx, w, h) => {
      const roundPath = (x, y, rw, rh, r) => {
        ctx.beginPath();
        ctx.moveTo(x + r, y); ctx.lineTo(x + rw - r, y); ctx.quadraticCurveTo(x + rw, y, x + rw, y + r);
        ctx.lineTo(x + rw, y + rh - r); ctx.quadraticCurveTo(x + rw, y + rh, x + rw - r, y + rh);
        ctx.lineTo(x + r, y + rh); ctx.quadraticCurveTo(x, y + rh, x, y + rh - r);
        ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y);
        ctx.closePath();
      };
      for (let i = 0; i < 16; i++) {
        const t = i / 15;
        const padX = lerp(18, 86, t), padY = lerp(16, 68, t);
        ctx.fillStyle = `rgba(255, 255, 255, ${(0.018 + 0.055 * t * t).toFixed(4)})`;
        roundPath(padX, padY, w - padX * 2, h - padY * 2, lerp(48, 22, t));
        ctx.fill();
      }
    });
    plinthShadowMat = new THREE.MeshBasicMaterial({
      map: shade, color: '#143b49', transparent: true, depthWrite: false, opacity: 0.56, fog: false,
    });
    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(2 * HALF_W + 7.5, 2 * HALF_D + 6.5), plinthShadowMat);
    shadow.rotation.x = -PI / 2;
    shadow.position.y = BASE_Y - 0.88;
    island.add(shadow);
  }

  /* ------------------------------------------------ Mặt đất */
  function buildTerrain() {
    const [nx, nz] = Q.terrainSeg;
    const g = new THREE.PlaneGeometry(2 * HALF_W, 2 * HALF_D, nx, nz);
    g.rotateX(-PI / 2);
    const p = g.attributes.position, colors = new Float32Array(p.count * 3), c = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), h = heightAt(x, z);
      p.setY(i, h);
      landColor(x, z, h, c);
      const k = 0.95 + 0.08 * hash2(Math.round(x * 6), Math.round(z * 6));
      colors[i * 3] = c.r * k; colors[i * 3 + 1] = c.g * k; colors[i * 3 + 2] = c.b * k;
    }
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    g.computeVertexNormals();
    terrainGeo = g;
    const m = new THREE.Mesh(g, lambert('terrain', { grow: 'land', terrain: true }));
    m.receiveShadow = true;
    island.add(m);
  }

  /* ------------------------------------------------ Thành sa bàn: các lớp đất và khối nước */
  function buildSkirt() {
    const [nx, nz] = Q.terrainSeg;
    const earthPos = [], earthCol = [], waterPos = [], waterCol = [];
    const levels = [-0.22, -0.56, BASE_Y];
    const topSoil = col('#d8bf8f'), wetTop = col('#cdb98c'), band1 = col('#b8956b'), band2 = col('#93735a');
    const wTop = col('#71dfdb'), wBot = col('#0a4e69'), wc = new THREE.Color();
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
          const lv = levels[k];
          const ya = Math.max(topA, lv), yb = Math.max(topB, lv);
          quad(earthPos, a, b, ya, yb, lv, lv);
          const c = k === 0 ? ((ha + hb) / 2 > 0.02 ? topSoil : wetTop) : k === 1 ? band1 : band2;
          for (let v = 0; v < 6; v++) earthCol.push(c.r, c.g, c.b);
          topA = Math.min(topA, lv); topB = Math.min(topB, lv);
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
    const earth = new THREE.BufferGeometry();
    earth.setAttribute('position', new THREE.Float32BufferAttribute(earthPos, 3));
    earth.setAttribute('color', new THREE.Float32BufferAttribute(earthCol, 3));
    earth.computeVertexNormals();
    island.add(new THREE.Mesh(earth, lambert('skirt', { grow: 'land' }, { side: THREE.DoubleSide })));
    const wg = new THREE.BufferGeometry();
    wg.setAttribute('position', new THREE.Float32BufferAttribute(waterPos, 3));
    wg.setAttribute('color', new THREE.Float32BufferAttribute(waterCol, 3));
    wg.computeVertexNormals();
    const wm = new THREE.Mesh(wg, patch(new THREE.MeshPhongMaterial({
      vertexColors: true, transparent: true, opacity: 0.68, side: THREE.DoubleSide, depthWrite: false, shininess: 95, specular: 0xc2f2fa,
    }), 'water-side', { grow: 'water' }));
    wm.renderOrder = 3;
    island.add(wm);
  }

  /* ------------------------------------------------ Mặt nước: sông và biển có sóng, bọt, phản chiếu, nắng lấp lánh */
  let waterMat = null;
  function buildWater() {
    const [nx, nz] = Q.waterSeg;
    const g = new THREE.PlaneGeometry(2 * HALF_W, 2 * HALF_D, nx, nz);
    g.rotateX(-PI / 2);
    const p = g.attributes.position, n = p.count;
    const colors = new Float32Array(n * 4), sea = new Float32Array(n), depthOf = new Float32Array(n), c = new THREE.Color();
    for (let i = 0; i < n; i++) {
      const x = p.getX(i), z = p.getZ(i), depth = -heightAt(x, z);
      depthOf[i] = depth;
      const s = smooth(-0.6, 2.2, x - coastX(z));
      sea[i] = s;
      c.copy(WATER.shallow).lerp(WATER.mid, smooth(0.04, 0.3, depth)).lerp(WATER.deep, smooth(0.3, 0.72, depth));
      c.lerp(WATER.river, (1 - s) * 0.35);
      colors[i * 4] = c.r; colors[i * 4 + 1] = c.g; colors[i * 4 + 2] = c.b;
      colors[i * 4 + 3] = depth < -0.02 ? 0 : lerp(0.55, 0.9, smooth(0, 0.5, depth));
    }
    const index = g.index.array, keep = [];
    for (let t = 0; t < index.length; t += 3) {
      const a = index[t], b = index[t + 1], d = index[t + 2];
      if (Math.max(depthOf[a], depthOf[b], depthOf[d]) > -0.06) keep.push(a, b, d);
    }
    g.setIndex(keep);
    g.setAttribute('color', new THREE.BufferAttribute(colors, 4));
    g.setAttribute('aSea', new THREE.BufferAttribute(sea, 1));
    g.setAttribute('aDepth', new THREE.BufferAttribute(depthOf, 1));
    const mat = patch(new THREE.MeshPhongMaterial({
      vertexColors: true, transparent: true, shininess: 145, specular: 0xcff4ff, depthWrite: false,
    }), 'water', { water: true, grow: 'water' });
    waterMat = mat;
    const m = new THREE.Mesh(g, mat);
    m.renderOrder = 2;
    m.receiveShadow = true;
    island.add(m);
  }

  /* ------------------------------------------------ Đường */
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
    const pos = [], c = col('#ece6d9'), colors = [];
    for (const raw of ROADS) {
      const pts = raw.map(p => (p === 'bridge-north' ? [BRIDGE_X, bridge.z0 + 0.05] : p === 'bridge-south' ? [BRIDGE_X, bridge.z1 - 0.05] : p));
      const line = densify(pts, 0.15);
      let prevL = null, prevR = null;
      for (let i = 0; i < line.length; i++) {
        const [x, z] = line[i], [x0, z0] = line[Math.max(0, i - 1)], [x1, z1] = line[Math.min(line.length - 1, i + 1)];
        let dx = x1 - x0, dz = z1 - z0;
        const len = Math.hypot(dx, dz) || 1;
        dx /= len; dz /= len;
        const key = Math.floor(x) * 1000 + Math.floor(z);
        if (!roadGrid.has(key)) roadGrid.set(key, []);
        roadGrid.get(key).push(x, z, Math.atan2(-dz, dx));
        const ox = -dz * 0.11, oz = dx * 0.11;
        const y = Math.max(heightAt(x + ox, z + oz), heightAt(x - ox, z - oz), heightAt(x, z)) + 0.018;
        const L = [x + ox, y, z + oz], R = [x - ox, y, z - oz];
        if (prevL) {
          pos.push(...prevL, ...prevR, ...R, ...prevL, ...R, ...L);
          for (let k = 0; k < 6; k++) colors.push(c.r, c.g, c.b);
        }
        prevL = L; prevR = R;
        // Đèn đường: mỗi ~1,2 đơn vị một ngọn, đổi bên đường
        if (i % 8 === 4) {
          const side = (i / 8) % 2 < 1 ? 1.5 : -1.5, lx = x + ox * side, lz = z + oz * side, lh = heightAt(lx, lz);
          if (lh > 0.1 && !nearRiver(lx, lz, 0.1)) lampSpots.push([lx, lh, lz]);
        }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, lambert('roads', { grow: 'land' }, { side: THREE.DoubleSide }));
    m.receiveShadow = true;
    island.add(m);
  }

  /* ------------------------------------------------ Cầu Cửa Việt (minh họa) */
  function buildBridge() {
    const parts = [], lamps = [];
    const steps = Math.ceil((bridge.z1 - bridge.z0) / 0.12);
    for (let i = 0; i < steps; i++) {
      const za = lerp(bridge.z0, bridge.z1, i / steps), zb = lerp(bridge.z0, bridge.z1, (i + 1) / steps);
      const ya = bridge.deckY(za), yb = bridge.deckY(zb), len = Math.hypot(zb - za, yb - ya), tilt = Math.atan2(yb - ya, zb - za);
      const mid = [(za + zb) / 2, (ya + yb) / 2];
      const deck = new THREE.BoxGeometry(0.38, 0.06, len + 0.01).rotateX(-tilt).translate(BRIDGE_X, mid[1] - 0.03, mid[0]);
      parts.push(paint(deck, '#eeeae1'));
      for (const side of [-0.18, 0.18]) {
        const rail = new THREE.BoxGeometry(0.025, 0.06, len + 0.01).rotateX(-tilt).translate(BRIDGE_X + side, mid[1] + 0.03, mid[0]);
        parts.push(paint(rail, '#5e9ea4'));
      }
    }
    const pierZs = [];
    for (let z = bridge.rz - bridge.span + 0.12; z < bridge.rz + bridge.span; z += 0.42) {
      const bottom = heightAt(BRIDGE_X, z) - 0.05, top = bridge.deckY(z) - 0.06;
      parts.push(paint(new THREE.CylinderGeometry(0.05, 0.06, top - bottom, 8).translate(BRIDGE_X, (top + bottom) / 2, z), '#cfc6b6'));
      parts.push(paint(new THREE.BoxGeometry(0.34, 0.04, 0.12).translate(BRIDGE_X, top - 0.015, z), '#dfd8c8'));
      pierZs.push(z);
    }
    // Nhịp vòm đỡ dưới mặt cầu giữa các trụ
    for (let i = 0; i < pierZs.length - 1; i++) {
      const zMid = (pierZs[i] + pierZs[i + 1]) / 2, r = (pierZs[i + 1] - pierZs[i]) * 0.45;
      const arch = new THREE.TorusGeometry(r, 0.018, 6, 14, PI).rotateY(PI / 2).translate(BRIDGE_X, bridge.deckY(zMid) - 0.06 - r * 0.92, zMid);
      parts.push(paint(arch, '#b8c4c2'));
    }
    // Trụ cổng hai đầu cầu
    for (const endZ of [bridge.rz - bridge.span, bridge.rz + bridge.span]) {
      const ey = bridge.deckY(endZ);
      for (const side of [-0.19, 0.19]) {
        parts.push(paint(new THREE.BoxGeometry(0.045, 0.16, 0.045).translate(BRIDGE_X + side, ey + 0.08, endZ), '#dfd8c8'));
      }
    }
    for (let z = bridge.rz - bridge.span; z <= bridge.rz + bridge.span + 0.01; z += 0.55) {
      for (const side of [-0.19, 0.19]) {
        const y = bridge.deckY(z);
        parts.push(paint(new THREE.CylinderGeometry(0.008, 0.01, 0.2, 5).translate(BRIDGE_X + side, y + 0.1, z), '#5b6c70'));
        lamps.push(new THREE.SphereGeometry(0.022, 8, 6).translate(BRIDGE_X + side, y + 0.21, z));
        lightSpots.push([BRIDGE_X + side, y + 0.22, z]);
      }
    }
    const mesh = new THREE.Mesh(merge(parts), lambert('bridge', { grow: 'late' }));
    mesh.castShadow = true; mesh.receiveShadow = true;
    island.add(mesh);
    for (const g of lamps) island.add(new THREE.Mesh(g, lampWorldMat));
  }

  /* ------------------------------------------------ Rừng phi lao ven biển và cây trong làng */
  function treeGeometry() {
    const parts = [paint(new THREE.CylinderGeometry(0.014, 0.026, 0.46, 5).translate(0, 0.23, 0), '#7a5a44')];
    const tiers = [[0.15, 0.3, 0.36, '#4a7657'], [0.13, 0.3, 0.52, '#517d5c'], [0.1, 0.28, 0.68, '#5a8662'], [0.065, 0.24, 0.83, '#669167']];
    for (const [r, h, y, c] of tiers) parts.push(paint(new THREE.ConeGeometry(r, h, 7).translate(0, y, 0), c));
    return merge(parts);
  }
  function roundTreeGeometry() {
    return merge([
      paint(new THREE.CylinderGeometry(0.016, 0.024, 0.26, 5).translate(0, 0.13, 0), '#7d5e45'),
      paint(new THREE.IcosahedronGeometry(0.17, 0).scale(1, 0.85, 1).translate(0, 0.38, 0), '#6f9a58'),
      paint(new THREE.IcosahedronGeometry(0.11, 0).translate(0.08, 0.48, 0.04), '#80aa64'),
      paint(new THREE.IcosahedronGeometry(0.1, 0).translate(-0.08, 0.44, -0.05), '#76a15e'),
    ]);
  }
  const treeMat = lambert('tree', { sway: true, grow: 'instance' });
  function buildForest() {
    const mesh = new THREE.InstancedMesh(treeGeometry(), treeMat, Q.trees);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'ZYX');
    const s = new THREE.Vector3(), p = new THREE.Vector3(), color = new THREE.Color();
    let count = 0, tries = 0;
    while (count < Q.trees && tries++ < Q.trees * 60) {
      const x = lerp(-HALF_W + 0.3, HALF_W - 0.3, rand()), z = lerp(-HALF_D + 0.3, HALF_D - 0.3, rand());
      const toCoast = coastX(z) - x, h = heightAt(x, z);
      if (h < 0.14) continue;
      if (nearRiver(x, z, 0.55)) continue;
      const belt = toCoast > 1.25 && toCoast < 3.95;
      const grove = !belt && toCoast > 4 && vnoise(x * 0.55 + 20, z * 0.55 - 8) > 0.72 && rand() < 0.5;
      if (!belt && !grove) continue;
      if (x > 0.2 && x < 4.8 && z > -3.0 && z < 2.3) continue;   // khu cảng và cửa sông
      if (Math.hypot(x - MON.x, z - MON.z) < 0.85) continue;
      if (roadInfo(x, z).dist < 0.24) continue;
      const sc = 0.78 + rand() * 0.5;
      e.set((rand() - 0.5) * 0.08, rand() * PI * 2, 0.05 + rand() * 0.08, 'ZYX');   // nghiêng nhẹ theo gió biển
      q.setFromEuler(e);
      s.set(sc, sc * (0.9 + rand() * 0.35), sc);
      p.set(x, h - 0.02, z);
      mesh.setMatrixAt(count, m4.compose(p, q, s));
      const k = 0.86 + rand() * 0.22;
      mesh.setColorAt(count, color.setRGB(k, k * (0.97 + rand() * 0.06), k * (0.93 + rand() * 0.06)));
      occluders.add(x, z, 0.24 * sc);
      count++;
    }
    mesh.count = count;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    island.add(mesh);
  }

  /* ------------------------------------------------ Làng hai bờ: nhà có cửa sổ, tối đến thì sáng đèn */
  function buildVillage() {
    const n = Q.houses;
    const wallGeo = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
    const lit = new Float32Array(n);
    wallGeo.setAttribute('aLit', new THREE.InstancedBufferAttribute(lit, 1));
    const walls = new THREE.InstancedMesh(wallGeo, patch(new THREE.MeshLambertMaterial({ flatShading: true }), 'walls', { grow: 'instance', windows: true }), n);
    const roofs = new THREE.InstancedMesh(new THREE.ConeGeometry(0.74, 1, 4).rotateY(PI / 4).translate(0, 0.5, 0),
      patch(new THREE.MeshLambertMaterial({ flatShading: true }), 'roofs', { grow: 'instance' }), n);
    const wallColors = ['#fbf7ee', '#f4ecda', '#f6e8c3', '#e2eef2', '#eef3e5'].map(col);
    const roofColors = ['#b9634a', '#c97d5c', '#a65b43', '#6f93a8', '#58858a', '#d39b5a', '#b9634a'].map(col);
    const zones = [
      [-3.7, 2.4, -7.9, -2.2, 0.42], [-3.7, 2.3, 2.0, 7.5, 0.36], [-5.8, -3.2, -8.7, -5.8, 0.08],
      [-5.8, -3.2, 5.8, 8.7, 0.07], [-10.5, -5.8, -3.7, -1.9, 0.07],
    ];
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), s = new THREE.Vector3(), p = new THREE.Vector3();
    let count = 0, tries = 0;
    while (count < n && tries++ < n * 80) {
      let r = rand(), zone = zones[0];
      for (const zz of zones) { if (r < zz[4]) { zone = zz; break; } r -= zz[4]; }
      const x = lerp(zone[0], zone[1], rand()), z = lerp(zone[2], zone[3], rand()), h = heightAt(x, z);
      if (h < 0.18 || coastX(z) - x < 4.05) continue;
      if (nearRiver(x, z, 0.5)) continue;
      if (Math.hypot(x - MON.x, z - MON.z) < 1.0) continue;
      if (inPort(x, z)) continue;
      const road = roadInfo(x, z);
      if (road.dist < 0.23 || (road.dist > 1.4 && rand() > 0.15)) continue;
      if (!houseSpots.clear(x, z, 0.41)) continue;
      houseSpots.add(x, z);
      const yaw = (road.dist < 1.4 ? road.angle : rand() * PI) + (rand() < 0.5 ? 0 : PI / 2) + (rand() - 0.5) * 0.15;
      const w = 0.24 + rand() * 0.12, d = 0.2 + rand() * 0.1, tall = rand() < 0.12;
      const hh = tall ? 0.32 + rand() * 0.08 : 0.15 + rand() * 0.1, rh = 0.12 + rand() * 0.06;
      q.setFromAxisAngle(up, yaw);
      walls.setMatrixAt(count, m4.compose(p.set(x, h - 0.03, z), q, s.set(w, hh, d)));
      roofs.setMatrixAt(count, m4.compose(p.set(x, h - 0.03 + hh, z), q, s.set(w, rh, d)));
      walls.setColorAt(count, wallColors[Math.floor(rand() * wallColors.length)]);
      roofs.setColorAt(count, roofColors[Math.floor(rand() * roofColors.length)]);
      lit[count] = rand() < 0.72 ? 0.45 + rand() * 0.55 : 0;
      occluders.add(x, z, Math.max(w, d) * 0.8);
      count++;
    }
    walls.count = roofs.count = count;
    for (const m of [walls, roofs]) { m.castShadow = true; m.receiveShadow = true; island.add(m); }
  }
  function buildRoundTrees() {
    const mesh = new THREE.InstancedMesh(roundTreeGeometry(), treeMat, Q.roundTrees);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), s = new THREE.Vector3(), p = new THREE.Vector3(), color = new THREE.Color();
    let count = 0, tries = 0;
    while (count < Q.roundTrees && tries++ < Q.roundTrees * 80) {
      const x = lerp(-HALF_W + 0.4, HALF_W - 0.4, rand()), z = lerp(-HALF_D + 0.4, HALF_D - 0.4, rand()), h = heightAt(x, z);
      if (h < 0.18 || coastX(z) - x < 4.1 || nearRiver(x, z, 0.4) || inPort(x, z)) continue;
      if (Math.hypot(x - MON.x, z - MON.z) < 0.9 || roadInfo(x, z).dist < 0.2) continue;
      let nearHouse = false;
      houseSpots.near(x, z, (hx, hz) => { if ((hx - x) ** 2 + (hz - z) ** 2 < 0.8) nearHouse = true; });
      if (!houseSpots.clear(x, z, 0.3)) continue;
      if (!nearHouse && rand() > 0.12) continue;
      const sc = 0.75 + rand() * 0.45;
      q.setFromAxisAngle(up, rand() * PI * 2);
      mesh.setMatrixAt(count, m4.compose(p.set(x, h - 0.02, z), q, s.set(sc, sc * (0.9 + rand() * 0.25), sc)));
      const k = 0.88 + rand() * 0.2;
      mesh.setColorAt(count, color.setRGB(k, k, k * 0.95));
      occluders.add(x, z, 0.3 * sc);
      count++;
    }
    mesh.count = count;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    island.add(mesh);
  }
  function buildBushes() {
    const mesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), patch(new THREE.MeshLambertMaterial({ flatShading: true }), 'bush', { grow: 'instance' }), Q.bushes);
    const greens = ['#6f9a5c', '#88aa66', '#5f8d58', '#97b571', '#7a9f5f'].map(col);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(), p = new THREE.Vector3();
    let count = 0, tries = 0;
    while (count < Q.bushes && tries++ < Q.bushes * 60) {
      const x = lerp(-HALF_W + 0.2, HALF_W - 0.2, rand()), z = lerp(-HALF_D + 0.2, HALF_D - 0.2, rand()), h = heightAt(x, z);
      if (h < 0.15 || nearRiver(x, z, 0.15) || inPort(x, z) || Math.hypot(x - MON.x, z - MON.z) < 0.8) continue;
      const toCoast = coastX(z) - x, road = roadInfo(x, z).dist;
      if (toCoast < 1.6 || road < 0.15) continue;
      let nearHouse = false;
      houseSpots.near(x, z, (hx, hz) => { if ((hx - x) ** 2 + (hz - z) ** 2 < 0.5) nearHouse = true; });
      if (!houseSpots.clear(x, z, 0.2)) continue;
      const bank = nearRiver(x, z, 0.9) && x < 1;
      if (!(nearHouse || bank || road < 0.45 || (toCoast < 4.4 && rand() < 0.4))) continue;
      const r = 0.055 + rand() * 0.07;
      e.set(rand(), rand() * PI, rand());
      mesh.setMatrixAt(count, m4.compose(p.set(x, h + r * 0.35, z), q.setFromEuler(e), s.set(r, r * 0.75, r)));
      mesh.setColorAt(count, greens[Math.floor(rand() * greens.length)]);
      occluders.add(x, z, r * 1.7);
      count++;
    }
    mesh.count = count;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    island.add(mesh);
  }

  /* ------------------------------------------------ Thuyền đánh cá */
  function boatGeometry(hullHex, stripeHex) {
    const L = 0.5, B = 0.15, deckY = 0.085, midY = 0.05, keelY = -0.035;
    const half = [[-L / 2, B * 0.42], [-L * 0.3, B * 0.5], [0, B * 0.5], [L * 0.22, B * 0.42], [L * 0.38, B * 0.24], [L / 2, 0]];
    const outline = [...half, ...half.slice(0, -1).reverse().map(([x, z]) => [x, -z])];
    const hull = [], stripe = [], deck = [], bottom = [];
    for (let i = 0; i < outline.length; i++) {
      const [x0, z0] = outline[i], [x1, z1] = outline[(i + 1) % outline.length];
      const d0 = [x0, deckY, z0], d1 = [x1, deckY, z1];
      const m0 = [x0 * 0.99, midY, z0 * 0.9], m1 = [x1 * 0.99, midY, z1 * 0.9];
      const k0 = [x0 * 0.9, keelY, z0 * 0.55], k1 = [x1 * 0.9, keelY, z1 * 0.55];
      stripe.push(...d0, ...d1, ...m1, ...d0, ...m1, ...m0);
      hull.push(...m0, ...m1, ...k1, ...m0, ...k1, ...k0);
      deck.push(0, deckY, 0, ...d1, ...d0);
      bottom.push(0, keelY, 0, ...k0, ...k1);
    }
    return merge([
      triangles(hull, hullHex), triangles(stripe, stripeHex), triangles(deck, '#c9a173'), triangles(bottom, '#24506e'),
      paint(new THREE.BoxGeometry(0.13, 0.09, 0.11).translate(-0.12, deckY + 0.045, 0), '#f7f4ec'),
      paint(new THREE.BoxGeometry(0.15, 0.016, 0.13).translate(-0.12, deckY + 0.098, 0), hullHex),
      paint(new THREE.CylinderGeometry(0.006, 0.006, 0.24, 5).translate(0.06, deckY + 0.12, 0), '#5a4636'),
      paint(new THREE.BoxGeometry(0.055, 0.034, 0.004).translate(0.088, deckY + 0.215, 0), '#d8342c'),
    ]);
  }
  const boatInstMat = lambert('boat-inst', { grow: 'instance' });
  const boatMat = lambert('boat', {});
  const shipMat = lambert('ship', { grow: 'late' });
  const boatGeos = [boatGeometry('#2f6ea5', '#c8453a'), boatGeometry('#2a7f86', '#e0b13f'), boatGeometry('#3c5f9e', '#f2efe6')];
  const moored = [];        // { mesh, index, x, z, yaw, phase }
  const sailing = [];       // { mesh, curve, speed, offset, lamp, wakes }
  let mooredRipples = null;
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
    return { geo: paint(g, color), xa, xb, za, zb, yaw, len };
  }
  function buildPort() {
    const parts = [];
    // Cảng cá: kè dọc bờ Bắc gần cửa sông, thuyền neo thành hàng
    const fish = quayBox(1.55, 4.25, 0.34, '#d9d4c8');
    parts.push(fish.geo);
    port.quay = fish;
    port.x = (fish.xa + fish.xb) / 2; port.z = (fish.za + fish.zb) / 2; port.yaw = fish.yaw;
    const meshes = boatGeos.map(g => new THREE.InstancedMesh(g, boatInstMat, 8));
    meshes.forEach(m => { m.count = 0; m.receiveShadow = true; island.add(m); });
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
      patch(new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.22, depthWrite: false }), 'moored-ripple', { grow: 'water' }),
      moored.length
    );
    island.add(mooredRipples);
    // Kè chắn sóng và đèn luồng cửa biển phía Bắc cửa sông
    const bx = MOUTH_X + 0.45, bz = -1.35;
    parts.push(paint(new THREE.BoxGeometry(0.95, 0.22, 0.22).translate(bx - 0.38, -0.02, bz), '#b5aea0'));
    parts.push(paint(new THREE.CylinderGeometry(0.16, 0.2, 0.24, 10).translate(bx + 0.1, 0.0, bz), '#b5aea0'));
    parts.push(paint(new THREE.CylinderGeometry(0.075, 0.095, 0.22, 12).translate(bx + 0.1, 0.22, bz), '#f7f4ec'));
    parts.push(paint(new THREE.CylinderGeometry(0.065, 0.075, 0.18, 12).translate(bx + 0.1, 0.42, bz), '#d14b3c'));
    parts.push(paint(new THREE.CylinderGeometry(0.055, 0.065, 0.16, 12).translate(bx + 0.1, 0.59, bz), '#f7f4ec'));
    parts.push(paint(new THREE.ConeGeometry(0.07, 0.08, 12).translate(bx + 0.1, 0.78, bz), '#d14b3c'));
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
    parts.push(paint(new THREE.ConeGeometry(0.74, 1, 4).rotateY(PI / 4).scale(1.08, 0.2, 0.52).rotateY(fish.yaw).translate(hx, hy + 0.22, hz), '#5f93ad'));
    // Cảng hàng: kè, cần cẩu xoay nhẹ, công-te-nơ, phao luồng và tàu hàng
    const cargo = quayBox(-1.4, 0.6, 0.4, '#cfd2cf');
    parts.push(cargo.geo);
    const craneBoomMat = lambert('crane', { grow: 'late' });
    [-0.95, -0.15].forEach((cx, ci) => {
      const cz = bankZNorth(cx) - 0.12, base = heightAt(cx, cz);
      parts.push(paint(new THREE.BoxGeometry(0.09, 0.82, 0.09).translate(cx, base + 0.41, cz), '#e2b244'));
      const boomGeo = merge([
        paint(new THREE.BoxGeometry(0.06, 0.05, 0.8).translate(0, 0.02, 0.28), '#e2b244'),
        paint(new THREE.BoxGeometry(0.14, 0.1, 0.14).translate(0, -0.04, -0.06), '#f3efe5'),
        paint(new THREE.CylinderGeometry(0.006, 0.006, 0.22, 4).translate(0, -0.11, 0.56), '#7c8689'),
        paint(new THREE.BoxGeometry(0.11, 0.07, 0.08).translate(0, -0.22, 0.56), ci ? '#3f7fa6' : '#b8634a'),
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
      [MOUTH_X + 0.85, riverZ(MOUTH_X) - 0.85, '#d14b3c', '#ff6454', 0],
      [MOUTH_X + 0.95, riverZ(MOUTH_X) + 0.92, '#3b8c5e', '#6df2a4', 2.4],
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
    const boxColors = ['#b8634a', '#3f7fa6', '#5f8f6f', '#d8a64a', '#7a6aa0', '#3f7fa6'];
    for (let i = 0; i < 6; i++) {
      const cx = -1.25 + (i % 3) * 0.34, cz = bankZNorth(cx) - 0.5 - Math.floor(i / 3) * 0.17, base = heightAt(cx, cz);
      for (let k = 0; k < 1 + (i % 2); k++) parts.push(paint(new THREE.BoxGeometry(0.3, 0.13, 0.14).translate(cx, base + 0.065 + k * 0.13, cz), boxColors[(i + k) % boxColors.length]));
    }
    const sx = -0.4, sz = bankZNorth(-0.4) + 0.5;
    const ship = [
      paint(new THREE.BoxGeometry(1.5, 0.2, 0.34).translate(0, 0.02, 0), '#4f7f8f'),
      paint(new THREE.CylinderGeometry(0.17, 0.17, 0.2, 3).rotateY(-PI / 6).scale(1.4, 1, 1).translate(0.87, 0.02, 0), '#4f7f8f'),   // mũi tàu
      paint(new THREE.BoxGeometry(1.5, 0.04, 0.35).translate(0, 0.13, 0), '#c8453a'),
      paint(new THREE.BoxGeometry(0.3, 0.26, 0.28).translate(-0.55, 0.28, 0), '#f5f2ea'),
      paint(new THREE.BoxGeometry(0.2, 0.08, 0.3).translate(-0.55, 0.45, 0), '#f5f2ea'),
      paint(new THREE.BoxGeometry(0.6, 0.12, 0.26).translate(0.15, 0.21, 0), '#d8a64a'),
    ];
    const shipGeo = merge(ship);
    shipGeo.rotateY(cargo.yaw);
    shipGeo.translate(sx, 0, sz);
    const shipMesh = new THREE.Mesh(shipGeo, shipMat);
    shipMesh.castShadow = true;
    island.add(shipMesh);
    lightSpots.push([sx - 0.5, 0.55, sz]);
    const mesh = new THREE.Mesh(merge(parts), lambert('port', { grow: 'late' }));
    mesh.castShadow = true; mesh.receiveShadow = true;
    island.add(mesh);
  }
  function buildSailing() {
    const paths = [
      { pts: [[0.8, -0.8], [2.6, -0.8], [4.0, 0.25], [5.2, 1.05], [7.0, 1.4], [9.5, 0.2], [10.2, 2.8], [8.0, 3.6], [6.0, 2.2], [5.0, 1.0], [3.6, 0.9], [2.0, 0.95], [0.8, 0.6]], speed: 1 / 75 },
      { pts: [[7.5, -4.5], [11.0, -5.5], [11.5, -1.0], [8.5, -1.6]], speed: 1 / 95 },
      { pts: [[8.0, 4.8], [11.5, 6.5], [12.0, 3.0], [9.0, 2.8]], speed: 1 / 85 },
    ];
    const wakeOuterGeo = new THREE.BufferGeometry();
    wakeOuterGeo.setAttribute('position', new THREE.Float32BufferAttribute([-0.22, 0.005, 0, -0.95, 0.005, 0.22, -0.95, 0.005, -0.22], 3));
    const wakeInnerGeo = new THREE.BufferGeometry();
    wakeInnerGeo.setAttribute('position', new THREE.Float32BufferAttribute([-0.24, 0.008, 0, -0.68, 0.008, 0.09, -0.68, 0.008, -0.09], 3));
    paths.forEach((path, i) => {
      const curve = new THREE.CatmullRomCurve3(path.pts.map(([x, z]) => new THREE.Vector3(x, 0, z)), true, 'centripetal');
      const mesh = new THREE.Mesh(boatGeos[i % 3], boatMat);
      const wakeOuterMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.25, depthWrite: false, side: THREE.DoubleSide });
      const wakeInnerMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide });
      const wakeOuter = new THREE.Mesh(wakeOuterGeo, wakeOuterMat);
      const wakeInner = new THREE.Mesh(wakeInnerGeo, wakeInnerMat);
      mesh.add(wakeOuter, wakeInner);
      const lamp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: '#ffc46a', transparent: true, depthWrite: false, opacity: 0 }));
      lamp.position.set(0.06, 0.34, 0);
      lamp.scale.setScalar(0.5);
      mesh.add(lamp);
      island.add(mesh);
      sailing.push({ mesh, curve, size: i === 0 ? 1.1 : 1.45, speed: path.speed, offset: i * 0.37, lamp, wakeOuter, wakeInner, wakeOuterMat, wakeInnerMat });
    });
  }

  /* ------------------------------------------------ Xe cộ thu nhỏ qua cầu Cửa Việt & đường ven sông */
  function buildTraffic() {
    if (Q.low) return;
    const carMat = lambert('car', {});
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
      { pts: southPts, speed: 1 / 28, offset: 0.08, body: '#f4f1e6', roof: '#2e7d8b' },
      { pts: southPts, speed: 1 / 31, offset: 0.58, body: '#d89b3f', roof: '#f7f4ec' },
      { pts: northPts, speed: 1 / 29, offset: 0.34, body: '#c85a48', roof: '#f6f2ea' },
      { pts: portPts, speed: 1 / 24, offset: 0.22, body: '#4a8594', roof: '#f4f1e6' },
      { pts: [...portPts].reverse(), speed: 1 / 26, offset: 0.72, body: '#6c9162', roof: '#eeeae0' },
    ];
    specs.forEach(sp => {
      const curve = new THREE.CatmullRomCurve3(sp.pts.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal');
      const g = new THREE.Group();
      const body = new THREE.Mesh(makeCarGeo(sp.body, sp.roof), carMat);
      body.castShadow = true;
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
      patch(new THREE.MeshLambertMaterial({ color: '#3c5966', flatShading: true, side: THREE.DoubleSide }), 'basket', { grow: 'instance' }), count);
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
    const shirts = ['#c8553d', '#2f6f86', '#e4a53a', '#4f7d56', '#7b4a6b', '#e9e2d2'];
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
        paint(new THREE.ConeGeometry(0.105, 0.05, 8).translate(x, y + 0.16, z), ['#d9583f', '#f6efe0', '#2d7f8c', '#eab04a'][i % 4]),
      );
      if (i % 3 === 0) person(x + 0.1, z + 0.09, 0, shirts[i % shirts.length]);
    }
    // Người mua bán trên kè cảng cá
    const quay = port.quay;
    for (let i = 0; i < (Q.low ? 8 : 16); i++) {
      const t = lerp(0.05, 0.95, (i + pick() * 0.8) / 16), across = (pick() - 0.5) * 0.24;
      person(lerp(quay.xa, quay.xb, t) + Math.sin(quay.yaw) * across, lerp(quay.za, quay.zb, t) + Math.cos(quay.yaw) * across, 0, shirts[Math.floor(pick() * shirts.length)], 0.158);
    }
    const mesh = new THREE.Mesh(merge(parts), lambert('beach', { grow: 'late' }));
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
    const mesh = new THREE.Mesh(g, lambert('monument', { grow: 'late' }));
    mesh.castShadow = true; mesh.receiveShadow = true;
    island.add(mesh);
    const star = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? 0.036 : 0.088, a = PI / 2 + (i * PI) / 5;
      if (i) star.lineTo(Math.cos(a) * r, Math.sin(a) * r); else star.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    const starGeo = new THREE.ExtrudeGeometry(star, { depth: 0.02, bevelEnabled: false }).translate(MON.x, h + 1.44, MON.z - 0.01);
    island.add(new THREE.Mesh(starGeo, patch(new THREE.MeshPhongMaterial({ color: '#e3b04b', emissive: '#e3a43a', emissiveIntensity: 0.35, shininess: 90 }), 'star', { grow: 'late' })));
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
      patch(new THREE.MeshLambertMaterial({ map: flagTex, side: THREE.DoubleSide }), 'flag', { flag: true, grow: 'scale' }));
    flag.position.set(pole[0] + 0.006, h + 1.3 - 0.17, pole[1]);
    flag.rotation.y = -0.35;
    island.add(flag);
  }

  /* ------------------------------------------------ Đèn đường */
  function buildLamps() {
    const spots = lampSpots.slice(0, Q.mobile ? 50 : 90);
    if (!spots.length) return;
    const poles = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.007, 0.009, 0.24, 5).translate(0, 0.12, 0),
      patch(new THREE.MeshLambertMaterial({ color: '#5b6c70', flatShading: true }), 'lamp-pole', { grow: 'instance' }), spots.length);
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
  let glowPoints = null;
  function buildGlows() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(lightSpots.flat(), 3));
    glowPoints = new THREE.Points(g, new THREE.PointsMaterial({
      map: glowTex, color: '#ffd27a', size: 2.4, sizeAttenuation: true, transparent: true, depthWrite: false, opacity: 0, fog: false,
    }));
    glowPoints.visible = false;
    island.add(glowPoints);
  }

  /* ------------------------------------------------ Mây, hải âu, mặt trời lúc hoàng hôn */
  const clouds = [];
  const cloudMat = new THREE.MeshLambertMaterial({ color: '#ffffff', emissive: '#ffffff', emissiveIntensity: 0.42, flatShading: true, transparent: true, opacity: 0.92, depthWrite: false });
  function buildClouds() {
    for (let i = 0; i < Q.clouds; i++) {
      const puffs = 5 + Math.floor(rand() * 3), list = [];
      for (let k = 0; k < puffs; k++) {
        const r = 0.42 + rand() * 0.5;
        list.push(paint(new THREE.IcosahedronGeometry(r, 1).scale(1, 0.68, 1).translate((k - puffs / 2) * 0.5 + rand() * 0.2, rand() * 0.28 - (k % 2) * 0.08, (rand() - 0.5) * 0.55), '#ffffff'));
      }
      const mesh = new THREE.Mesh(merge(list), cloudMat);
      const ang = (i / Q.clouds) * PI * 2 + rand() * 0.5, rad = 16 + rand() * 5, y = 2.8 + rand() * 2.4;
      mesh.userData = { ang, rad, y, speed: 0.006 + rand() * 0.006, vis: 1 };
      clouds.push(mesh);
      scene.add(mesh);
    }
  }
  const birds = [];
  function buildBirds() {
    const wing = new THREE.BufferGeometry();
    wing.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.035, 0, 0, -0.035, 0.2, 0.02, -0.03], 3));
    wing.computeVertexNormals();
    const mat = new THREE.MeshBasicMaterial({ color: '#ffffff', side: THREE.DoubleSide });
    const dark = new THREE.MeshBasicMaterial({ color: '#5d7480', side: THREE.DoubleSide });
    const count = Q.mobile ? 4 : 7;
    for (let i = 0; i < count; i++) {
      const bird = new THREE.Group(), left = new THREE.Mesh(wing, i % 3 ? mat : dark), right = new THREE.Mesh(wing, i % 3 ? mat : dark);
      right.scale.x = -1;
      bird.add(left, right);
      bird.userData = { left, right, cx: 3.5 + (rand() - 0.5) * 3, cz: (rand() - 0.5) * 4, r: 2 + rand() * 2.8, y: 1.9 + rand() * 1.4, speed: (0.18 + rand() * 0.12) * (rand() < 0.5 ? 1 : -1), phase: rand() * 6 };
      birds.push(bird);
      island.add(bird);
    }
  }
  let sunDisk = null, sunHalo = null, sunRays = null;
  let moonDisk = null, moonHalo = null, starPoints = null, starMat = null, shootingStar = null, shootingMat = null;
  function buildSunDisk() {
    const tex = canvasTexture(256, 256, (ctx, w, h) => {
      const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
      g.addColorStop(0, 'rgba(255,252,240,1)'); g.addColorStop(0.12, 'rgba(255,236,190,1)'); g.addColorStop(0.22, 'rgba(255,205,140,0.82)');
      g.addColorStop(0.48, 'rgba(255,168,118,0.34)'); g.addColorStop(1, 'rgba(255,145,115,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    });
    sunDisk = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, fog: false, opacity: 0 }));
    sunDisk.visible = false;
    sunDisk.renderOrder = -1;
    const haloTex = canvasTexture(256, 256, (ctx, w, h) => {
      const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
      g.addColorStop(0, 'rgba(255,212,155,0.52)'); g.addColorStop(0.45, 'rgba(255,178,136,0.2)'); g.addColorStop(1, 'rgba(255,165,145,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    });
    sunHalo = new THREE.Sprite(new THREE.SpriteMaterial({
      map: haloTex, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, opacity: 0,
    }));
    sunHalo.visible = false;
    sunHalo.renderOrder = -2;
    const raysTex = pixelTexture(160, 160, (u, v) => {
      const x = u * 2 - 1, y = v * 2 - 1, r = Math.hypot(x, y), a = Math.atan2(y, x);
      const ray = 0.5 + 0.28 * Math.sin(a * 7 + 0.6) + 0.22 * Math.sin(a * 13 + 2.1);
      return Math.max(0, 1 - r) ** 2.2 * (0.25 + 0.75 * ray * ray) * smooth(0.02, 0.16, r) * 0.5;
    });
    sunRays = new THREE.Sprite(new THREE.SpriteMaterial({
      map: raysTex, color: '#ffd9a6', transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, opacity: 0,
    }));
    sunRays.visible = false;
    sunRays.renderOrder = -2;
    scene.add(sunHalo, sunRays, sunDisk);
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
      orb.addColorStop(0, '#fffdf6');
      orb.addColorStop(0.7, '#f1f1ea');
      orb.addColorStop(1, '#d6dbe2');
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
    moonDisk.visible = false; moonDisk.renderOrder = -1;
    const moonHaloTex = canvasTexture(256, 256, (ctx, w, h) => {
      const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
      g.addColorStop(0, 'rgba(175,212,255,0.45)'); g.addColorStop(0.45, 'rgba(120,170,240,0.14)'); g.addColorStop(1, 'rgba(100,150,235,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    });
    moonHalo = new THREE.Sprite(new THREE.SpriteMaterial({
      map: moonHaloTex, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, opacity: 0,
    }));
    moonHalo.visible = false; moonHalo.renderOrder = -2;
    scene.add(moonHalo, moonDisk);

    const n = Q.mobile ? 180 : 320;
    const pos = new Float32Array(n * 3), phase = new Float32Array(n), size = new Float32Array(n), tint = new Float32Array(n * 3);
    const palette = [col('#ffffff'), col('#d8ebff'), col('#ffe9bf'), col('#b7dcff')];
    for (let i = 0; i < n; i++) {
      const th = rand() * PI * 2, el = lerp(0.14, 1.38, Math.pow(rand(), 0.72)), R = lerp(95, 138, rand());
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
      uniforms: { uTime: uniforms.uTime, uOpacity: { value: 0 }, uDpr: { value: Math.min(2, renderer.getPixelRatio()) } },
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
    const fallback = { 1: ['Cửa Việt – cửa biển của ký ức', '#a65b43'], 2: ['Dấu ấn lịch sử Cửa Việt', '#a65b43'], 3: ['Người kể chuyện Cửa Việt', '#55754c'], 4: ['Nhịp sống làng biển', '#55754c'], 5: ['Cửa Việt trong mắt người trẻ', '#287e87'] };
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
    const poleMat = new THREE.MeshLambertMaterial({ color: '#ffffff' });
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
      const headMat = new THREE.MeshPhongMaterial({ color, emissive: color, emissiveIntensity: 0.22, shininess: 110 });
      const head = new THREE.Mesh(headGeo, headMat);
      const ring = new THREE.Mesh(ringGeo, ringMat);
      const halo = new THREE.Mesh(haloGeo, new THREE.MeshBasicMaterial({
        color: color.clone().lerp(col('#ffffff'), 0.45), transparent: true, opacity: 0.65, depthWrite: false,
      }));
      halo.rotation.set(PI * 0.34, 0, 0.25);
      const baseRing = new THREE.Mesh(baseRingGeo, new THREE.MeshBasicMaterial({
        color: '#ffffff', transparent: true, opacity: 0.85, depthWrite: false,
      }));
      baseRing.position.y = 0.02;
      const pulse = new THREE.Mesh(pulseGeo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.5, depthWrite: false }));
      pulse.position.y = 0.03;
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

  /* ------------------------------------------------ Bóng mềm dưới chân cây, nhà, bụi (tô sẵn vào màu mặt đất) */
  function bakeOcclusion() {
    if (!terrainGeo) return;
    const p = terrainGeo.attributes.position, c = terrainGeo.attributes.color;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i);
      let o = 0;
      occluders.near(x, z, (ox, oz, r) => {
        const d = Math.hypot(ox - x, oz - z);
        if (d < r) o += (1 - d / r) ** 2;
      });
      if (o > 0) {
        const f = 1 - 0.3 * Math.min(1, o);
        c.setXYZ(i, c.getX(i) * f, c.getY(i) * f, c.getZ(i) * f);
      }
    }
    c.needsUpdate = true;
  }

  /* ------------------------------------------------ Dựng lần lượt, nhường máy giữa các bước */
  const builders = [buildPlinth, buildTerrain, buildSkirt, buildWater, buildRoads, buildBridge, buildForest,
    buildVillage, buildRoundTrees, buildBushes, buildPort, buildSailing, buildTraffic, buildBaskets, buildBeachLife, buildMonument, buildLamps,
    buildGlows, buildClouds, buildBirds, buildSunDisk, buildSkyNight, buildAtmosphere, buildMarkers, bakeOcclusion];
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
  const casters = [];
  island.traverse(o => { if (o.castShadow) casters.push(o); });
  function setCasting(on) {
    for (const o of casters) o.castShadow = on;
    if (Q.shadows) renderer.shadowMap.needsUpdate = true;
  }
  // Màn dựng sa bàn: chờ tới khi khung bản đồ hiện ra
  const intro = { state: uniforms.uGrow.value < 1 ? 'waiting' : 'done', start: 0, last: 0 };
  if (intro.state === 'waiting') setCasting(false);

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
  const TOD_PRESETS = { real: null, dawn: 0.04, day: 0.36, sunset: 0.98, night: 1.32 };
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
  let userTod = null, todMode = 'real', autoOrbit = false, clockTimer = 0;
  const TOUR_STOP_MS = 7600;
  const tour = { active: false, held: false, step: 0, timer: 0, orbit: 0 };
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
      if (!tour.active || modalOpen || document.hidden) { scheduleTourNext(); return; }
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
    if (!previous) tour.orbit = 0;
    if (!tour.active) holdTour(false);
    tour.active = true;
    tour.step = ((stepIdx % markers.length) + markers.length) % markers.length;
    const m = markers[tour.step];
    if (previous && previous !== m) { hop.from = previous; hop.t = 0; }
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
      <button type="button" data-w3d-tod="real" aria-pressed="true">Theo giờ<span class="tod-clock"></span></button>
      <button type="button" data-w3d-tod="dawn" aria-pressed="false">Bình minh</button>
      <button type="button" data-w3d-tod="day" aria-pressed="false">Trưa</button>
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
          <circle cx="12" cy="12" r="11" stroke="#d4a663" stroke-width="1.5" fill="#123e49"/>
          <path fill="#ff8260" d="M12 2.5 16 12H8Z"/><path fill="#fff1c9" d="M8 12H16L12 21.5Z"/>
          <circle cx="12" cy="12" r="1.5" fill="#7e5a2d"/>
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
      if (act === 'zoom-in') view.userZoom = clamp(view.userZoom - 0.14, 0.66, 1.34);
      else if (act === 'zoom-out') view.userZoom = clamp(view.userZoom + 0.14, 0.66, 1.34);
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
      markerFlightTimer = setTimeout(() => { markerFlightTimer = 0; openMarkerNow(m, opener); }, 640);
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
  const cur = {}, goal = {}, shotA = {}, shotB = {}, flyShot = {};
  let firstFrame = true, layoutDirty = true, activeShots = [], mapWeight = 0, showWeight = 0;
  let mapBounds = null, mapAnimating = false, qualityScale = 1;
  let softBackdrop = false;      // sa bàn đang làm nền mờ sau nội dung: vẽ ở độ nét thấp hơn
  let quietUntil = 0;            // một cảnh 3D phía trước đang diễn (hieu-ung.js): nền đi chậm lại tới lúc này
  document.addEventListener('cv:dang-dien', event => { quietUntil = performance.now() + (event.detail || 0); });
  const fly = { id: 0, weight: 0, goal: 0 };
  const tmp = new THREE.Vector3();

  function resizeBuffer() {
    const baseRatio = Math.min(Q.dpr, Math.sqrt(Q.pixelBudget / (view.w * view.h)));
    renderer.setDrawingBufferSize(view.w, view.h, baseRatio * qualityScale * (softBackdrop ? 0.62 : 1));
    renderDirty = true;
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
  let openingEnd = 0, openingSpan = 0, coverBands = [];
  // 0 khi tấm ảnh còn đang bay, 1 khi đã nằm hẳn trên mặt sa bàn (cùng mốc với các @keyframes mo-tan… trong mo-man.css)
  const landing = () => (openingEnd ? clamp((scrollY - openingEnd + openingSpan * 0.17) / (openingSpan * 0.17), 0, 1) : 1);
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
    activeShots.sort((p, q) => p.a - q.a);
    // Trước lúc ảnh chạm xuống, sa bàn đã phải đứng sẵn ở góc nhìn chuẩn
    const mapShot = openingEnd && activeShots.find(shot => shot.map);
    if (mapShot) mapShot.a = Math.min(mapShot.a, openingEnd - openingSpan * 0.3);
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
    out.veil = narrow && s.veil > 0 ? Math.min(0.6, s.veil + 0.08) : s.veil;
    out.markers = s.markers || 0;
    out.show = s.show || 0;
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
    goal.tod = todMode === 'real' ? getRealTimeInfo().tod : userTod;
    mapWeight = (A.map ? 1 - t : 0) + (B !== A && B.map ? t : 0);
    showWeight = goal.show;
    goal.az += view.px * 0.032 * mapWeight;
    goal.el += view.py * 0.02 * mapWeight;
    if (fly.weight > 0.001) {
      const m = markers.find(mm => mm.id === fly.id);
      if (m) {
        const f = smooth(0, 1, fly.weight);
        const from = hop.t < 1 ? hop.from : m, along = smooth(0, 1, hop.t);
        // Càng xa càng phải nhấc cao để thấy đường đi giữa hai nơi
        const climb = Math.sin(along * PI) * clamp(Math.hypot(m.x - from.x, m.z - from.z) / 8, 0.35, 1);
        Object.assign(flyShot, goal);
        flyShot.tx = lerp(from.x, m.x, along); flyShot.ty = lerp(from.y, m.y, along) + 0.6; flyShot.tz = lerp(from.z, m.z, along);
        if (tour.active) flyShot.az = goal.az + tour.orbit;
        flyShot.el = 0.56 + climb * 0.24; flyShot.dist = (5.5 / (2 * horizontalTan())) * view.userZoom * (1 + climb * 0.72);
        flyShot.ax = view.w / 2; flyShot.ay = innerHeight * 0.42; flyShot.veil = 0; flyShot.markers = 1;
        mix(goal, flyShot, f, goal);
        goal.el = clamp(goal.el + Math.sin(f * PI) * 0.14, 0.35, 1.38);
      }
    }
  }
  function advanceFlight(dt) {
    const flightDelta = fly.goal - fly.weight;
    const flying = Math.abs(flightDelta) > 0.002;
    fly.weight = flying && !reduceMotion.matches ? fly.weight + flightDelta * (1 - Math.exp(-dt * 5)) : fly.goal;
    if (flightDelta && !flying) renderDirty = true;
    const hopping = hop.t < 1;
    if (hopping) hop.t = reduceMotion.matches ? 1 : Math.min(1, hop.t + dt / hop.seconds);
    return (flying || hopping) && !reduceMotion.matches;
  }
  function approach(dt) {
    if (firstFrame || reduceMotion.matches) {
      Object.assign(cur, goal);
      firstFrame = false;
      return false;
    }
    if (Math.abs(goal.tod - cur.tod) > 1.4) cur.tod = goal.tod;
    const k = 1 - Math.exp(-dt * 9);
    const kAnchor = 1 - Math.exp(-dt * 17);
    const kTurn = drag?.moved ? 1 - Math.exp(-dt * 27) : k;
    let moving = false;
    for (const key of CAM_KEYS) {
      const d = key === 'az' ? wrapAngle(goal.az - cur.az) : goal[key] - cur[key];
      if (Math.abs(d) > CAM_EPS[key]) {
        moving = true;
        const weight = key === 'ax' || key === 'ay' ? kAnchor
          : key === 'az' || key === 'el' || key === 'dist' ? kTurn : k;
        cur[key] += d * weight;
      } else if (d) {
        cur[key] = goal[key];
        renderDirty = true;
      }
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
    // Sương xa theo khoảng cách camera: phần sa bàn ở xa nhạt dần vào nền trang
    scene.fog.near = cur.dist * 0.92;
    scene.fog.far = cur.dist * 2.3;
  }

  /* ---------------- Giờ trong ngày: bình minh → trưa → hoàng hôn → đêm sao */
  const SUN_DAY = col('#fff4e3'), SUN_DAWN = col('#ffcf9f'), SUN_DUSK = col('#ffb27c'), SUN_BLUE = col('#9d9fe0'), SUN_NIGHT = col('#b8d6ff');
  const SKY_DAY = col('#e4f4ff'), SKY_DAWN = col('#f2dfe6'), SKY_DUSK = col('#ffd7c4'), SKY_BLUE = col('#6b7ac4'), SKY_NIGHT = col('#2b4a7d');
  const GROUND_DAY = col('#eadfc4'), GROUND_DUSK = col('#d4b08f'), GROUND_BLUE = col('#584c6b'), GROUND_NIGHT = col('#1e2d48');
  const FILL_DAY = col('#bfe3ff'), FILL_DUSK = col('#c9c3ff'), FILL_BLUE = col('#7d86d8'), FILL_NIGHT = col('#5e8bd4');
  const RIM_BLUE = col('#ff9c86');
  // Ánh phản quang của mặt biển: ban ngày sáng, đêm dịu xuống (đỡ lấm tấm trắng)
  const WSPEC_DAY = col('#598998'), WSPEC_NIGHT = col('#3d5a80');
  const GLINT_DAY = col('#fff6e2'), GLINT_DAWN = col('#ffd9a2'), GLINT_DUSK = col('#ffc27a'), GLINT_NIGHT = col('#dceeff');
  const REFLECT_DAY = col('#cbeaf8'), REFLECT_DAWN = col('#f6d2c2'), REFLECT_DUSK = col('#f7b58e'), REFLECT_BLUE = col('#6a629c'), REFLECT_NIGHT = col('#1a3864');
  const CLOUD_DAY = col('#ffffff'), CLOUD_DUSK = col('#fde4d2'), CLOUD_BLUE = col('#a99bbd'), CLOUD_NIGHT = col('#7f92b0');
  const CLOUD_EM_DAY = col('#e8f4ff'), CLOUD_EM_DUSK = col('#f0ab8b'), CLOUD_EM_BLUE = col('#5b4a7a'), CLOUD_EM_NIGHT = col('#1c2c49');
  const MOTE_DAY = col('#fff8de'), MOTE_DUSK = col('#ffc868'), MOTE_NIGHT = col('#9ee8ff');
  const STAMP_GOLD = col('#e3b04b'), LAMP_WARM = col('#ffd9a0');
  const sunGoal = new THREE.Vector3(), vSunNight = new THREE.Vector3(14, 21, -11);
  let sunMoved = true;
  let lastTod = -1, lastShadow = -1e9, lastVeil = -1, lastNightClass = null;
  const skyShown = {};
  function setSky(name, value) {
    const v = Math.round(value * 1000) / 1000;
    if (skyShown[name] === v) return;
    skyShown[name] = v;
    host.style.setProperty(`--w3d-${name}`, String(v));
  }
  // Đặt mặt trời và vẽ lại bóng đổ. Lúc máy quay đang lướt, chờ ít nhất 1,8 giây giữa hai lần vẽ bóng.
  // (trước đây 0,2 giây một lần — gây giật nhẹ đều đặn khi cuộn), dừng lại thì cập nhật ngay.
  function placeSun(now, moving) {
    if (!sunMoved || intro.state === 'playing') return;
    if (Q.shadows && moving && now - lastShadow < (film ? 2600 : 1800)) return;
    sunMoved = false;
    sun.position.copy(sunGoal);
    fill.position.set(-sunGoal.x, 12, -sunGoal.z);
    rim.position.set(sunGoal.x * 0.85, 6.5, sunGoal.z * 0.85);
    if (Q.shadows) { renderer.shadowMap.needsUpdate = true; lastShadow = now; }
  }
  function applyTimeOfDay(tod) {
    if (Math.abs(tod - lastTod) < 0.002) return;
    lastTod = tod;
    const clampedDay = clamp(tod, 0, 1);
    const sunset = smooth(0.55, 1, clampedDay);
    const deepNight = Math.max(smooth(1.0, 1.32, tod), smooth(0, 0.32, -tod));
    // Trời: bình minh hồng nhạt → ngày → hoàng hôn → giờ xanh → đêm. Mỗi lớp phủ kín lớp trước rồi mới tới lớp sau,
    // nên lúc giao giờ không còn màu xám đục như khi pha thẳng nền sáng với nền đêm.
    const before = -tod, after = tod - 1;
    const blueHour = Math.max(smooth(0, 0.11, after), smooth(0.015, 0.11, before));
    const nightSky = Math.max(smooth(0.13, 0.31, after), smooth(0.13, 0.31, before));
    const dawnSky = smooth(-0.12, 0.01, tod) * (1 - smooth(0.05, 0.19, tod));
    const twilight = sunset * (1 - deepNight * 0.72);
    const nightGlow = clamp(Math.max(smooth(0.72, 1, clampedDay), deepNight), 0, 1);
    const lampPower = clamp(Math.max(smooth(0.68, 0.98, clampedDay) + deepNight * 0.45, deepNight * 1.45), 0, 1.45);
    // Bốn nấc nối nhau: ngày → hoàng hôn → giờ xanh → đêm (bình minh pha thêm vào nấc ngày)
    const shade = (day, dusk, blue, night) => lerp(lerp(lerp(day, dusk, sunset), blue, blueHour), night, nightSky);
    sun.color.copy(SUN_DAY).lerp(SUN_DAWN, dawnSky).lerp(SUN_DUSK, sunset).lerp(SUN_BLUE, blueHour).lerp(SUN_NIGHT, nightSky);
    sun.intensity = shade(2.75 + 0.35 * dawnSky, 2.3, 0.72, 1.15);
    hemi.color.copy(SKY_DAY).lerp(SKY_DAWN, dawnSky).lerp(SKY_DUSK, sunset).lerp(SKY_BLUE, blueHour).lerp(SKY_NIGHT, nightSky);
    hemi.groundColor.copy(GROUND_DAY).lerp(GROUND_DUSK, sunset).lerp(GROUND_BLUE, blueHour).lerp(GROUND_NIGHT, nightSky);
    hemi.intensity = shade(1.25 + 0.2 * dawnSky, 1.6, 1.3, 0.92);
    fill.color.copy(FILL_DAY).lerp(FILL_DUSK, sunset).lerp(FILL_BLUE, blueHour).lerp(FILL_NIGHT, nightSky);
    fill.intensity = shade(0.48, 0.62, 0.7, 0.56);
    rim.color.copy(SUN_DUSK).lerp(RIM_BLUE, blueHour).lerp(SUN_NIGHT, nightSky);
    rim.intensity = shade(0, 0.95, 0.62, 0.78);
    // Sáng: mặt trời mọc phía biển, bóng đổ dài. Chiều: lặn phía đất liền. Đêm: ánh trăng dịu từ trên cao.
    const theta = PI * lerp(0.15, 0.9, clampedDay);
    sunGoal.set(Math.cos(theta) * 30, Math.max(0.25, Math.sin(theta)) * 24 + 3, lerp(14, 9, sunset));
    if (deepNight > 0) sunGoal.lerp(vSunNight, deepNight);
    if (!Q.shadows || sunGoal.distanceToSquared(sun.position) > 0.36 || sun.position.lengthSq() < 1) sunMoved = true;
    uniforms.uNight.value = lampPower;
    uniforms.uDusk.value = Math.max(twilight, dawnSky * 0.6);
    uniforms.uDeepNight.value = deepNight;
    uniforms.uSunDir.value.copy(sunGoal).normalize();
    uniforms.uGlint.value.copy(GLINT_DAY).lerp(GLINT_DAWN, dawnSky).lerp(GLINT_DUSK, sunset).lerp(GLINT_NIGHT, deepNight);
    uniforms.uSkyReflect.value.copy(REFLECT_DAY).lerp(REFLECT_DAWN, dawnSky).lerp(REFLECT_DUSK, sunset).lerp(REFLECT_BLUE, blueHour).lerp(REFLECT_NIGHT, nightSky);
    if (waterMat) waterMat.specular.copy(WSPEC_DAY).lerp(WSPEC_NIGHT, deepNight);
    cloudMat.color.copy(CLOUD_DAY).lerp(CLOUD_DUSK, sunset).lerp(CLOUD_BLUE, blueHour).lerp(CLOUD_NIGHT, nightSky);
    cloudMat.emissive.copy(CLOUD_EM_DAY).lerp(CLOUD_EM_DUSK, sunset).lerp(CLOUD_EM_BLUE, blueHour).lerp(CLOUD_EM_NIGHT, nightSky);
    cloudMat.emissiveIntensity = lerp(lerp(lerp(0.35, 0.5, sunset), 0.42, blueHour), 0.34, nightSky);
    if (moteMat) moteMat.color.copy(MOTE_DAY).lerp(MOTE_DUSK, nightGlow).lerp(MOTE_NIGHT, deepNight * 0.65);
    lampWorldMat.emissiveIntensity = lampInstMat.emissiveIntensity = lampPower * 2.5;
    if (glowPoints) { glowPoints.material.opacity = nightGlow; glowPoints.visible = nightGlow > 0.02; }
    for (const s of sailing) { s.lamp.material.opacity = nightGlow * 0.92; s.lamp.visible = nightGlow > 0.02; }
    if (beaconPivot && beaconSweepMat) {
      beaconPivot.visible = nightGlow > 0.02 && uniforms.uGrow.value > 0.5;
      beaconSweepMat.opacity = clamp(lampPower * 0.34, 0, 0.46) * smooth(0.5, 0.85, uniforms.uGrow.value);
    }
    if (starPoints && starMat) {
      const starO = smooth(0.06, 0.65, deepNight);
      starPoints.visible = starO > 0.01;
      starMat.uniforms.uOpacity.value = starO;
    }
    scene.fog.color.copy(FOG_DAY).lerp(FOG_DAWN, dawnSky).lerp(FOG_DUSK, sunset).lerp(FOG_BLUE, blueHour).lerp(FOG_NIGHT, nightSky);
    // Trời tối thì cột mốc tự sáng lên như đèn
    for (const m of markers) {
      m.headMat.emissiveIntensity = 0.22 + 0.62 * nightGlow;
      m.glow.material.color.copy(m.stamped ? STAMP_GOLD : m.baseColor).lerp(LAMP_WARM, nightGlow * 0.55);
    }
    setSky('dawn', dawnSky);
    setSky('dusk', sunset * 0.85);
    setSky('blue', blueHour);
    setSky('night', nightSky);
    const isNight = blueHour > 0.5;
    if (isNight !== lastNightClass) {
      lastNightClass = isNight;
      root.classList.toggle('w3d-is-night', isNight);
    }
  }
  /* Mặt trời bình minh / hoàng hôn & mặt trăng đêm sao */
  const sunDir = new THREE.Vector3(), sunRay = new THREE.Vector3();
  let moonSpot = null;   // chỗ đặt trăng do phim chọn; bình thường tính theo mép sa bàn
  const DISK_DAWN = col('#ffe7b8'), DISK_DUSK = col('#ffab6e'), sunWarm = new THREE.Color();
  function placeSunDisk() {
    if (!sunDisk) return;
    const tod = cur.tod ?? 0;
    const dawnO = (1 - smooth(0.02, 0.16, tod)) * smooth(-0.1, 0.02, tod) * 0.86;
    const duskBase = cur.markers > 0.5 ? 0.88 : 0.96;
    const duskO = smooth(0.78, 1, tod) * (1 - smooth(1.02, 1.18, tod)) * duskBase;
    const o = Math.max(dawnO, duskO);
    sunDisk.visible = o > 0.01;
    if (sunHalo) sunHalo.visible = sunDisk.visible;
    if (sunRays) sunRays.visible = o > 0.02 && !Q.low;
    sunDir.set(cur.tx - camera.position.x, 0, cur.tz - camera.position.z).normalize();
    tmp.set(cur.tx + sunDir.x * 10.5, 0.9, cur.tz + sunDir.z * 10.5).project(camera);
    const edgeY = tmp.y;
    tmp.set(cur.tx, cur.ty, cur.tz).project(camera);
    if (sunDisk.visible) {
      sunDisk.material.opacity = o;
      sunWarm.copy(DISK_DAWN).lerp(DISK_DUSK, duskO > dawnO ? smooth(0.82, 1.02, tod) : 0);
      sunDisk.material.color.copy(sunWarm);
      if (sunHalo) sunHalo.material.color.copy(sunWarm);
      const horizonOffset = cur.markers > 0.5 ? 0.085 : 0.035;
      sunRay.set(tmp.x - 0.1, edgeY + horizonOffset, 0.5).unproject(camera).sub(camera.position).normalize();
      sunDisk.position.copy(camera.position).addScaledVector(sunRay, cur.dist * 1.9);
      sunDisk.scale.setScalar(cur.dist * 0.55);
      if (sunHalo) {
        sunHalo.material.opacity = o * 0.78;
        sunHalo.position.copy(sunDisk.position);
        sunHalo.scale.setScalar(cur.dist * 1.15);
      }
      if (sunRays && sunRays.visible) {
        sunRays.material.opacity = o * 0.4;
        sunRays.material.rotation = time * 0.04;
        sunRays.position.copy(sunDisk.position);
        sunRays.scale.setScalar(cur.dist * 1.45);
      }
    }
    if (moonDisk && moonHalo) {
      const moonO = Math.max(smooth(1.04, 1.28, tod), smooth(0.04, 0.28, -tod)) * (1 - smooth(0.5, 0.9, cur.veil ?? 0));
      moonDisk.visible = moonO > 0.01;
      moonHalo.visible = moonDisk.visible;
      if (moonDisk.visible) {
        moonDisk.material.opacity = moonO;
        const narrow = view.w < 700;
        const my = moonSpot ? moonSpot[1] : Math.min(0.84, edgeY + (cur.markers > 0.5 ? (narrow ? 0.16 : 0.24) : 0.34));
        sunRay.set(moonSpot ? moonSpot[0] : tmp.x + (narrow ? 0.26 : 0.24), my, 0.5).unproject(camera).sub(camera.position).normalize();
        moonDisk.position.copy(camera.position).addScaledVector(sunRay, cur.dist * 2.05);
        moonDisk.scale.setScalar(cur.dist * (narrow ? 0.16 : 0.19));
        moonHalo.material.opacity = moonO * 0.58;
        moonHalo.position.copy(moonDisk.position);
        moonHalo.scale.setScalar(cur.dist * (narrow ? 0.46 : 0.56));
      }
    }
  }

  /* ---------------- Chuyển động */
  const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e4 = new THREE.Euler(), v4 = new THREE.Vector3(), s4 = new THREE.Vector3(1, 1, 1), r4 = new THREE.Vector3();
  const tangent = new THREE.Vector3();
  function animate(t) {
    const mw = cur.markers ?? 1, grow = uniforms.uGrow.value;
    const drop = 1 - (1 - smooth(0.62, 0.96, grow)) ** 3;
    const markerScale = Math.max(0.001, smooth(0, 1, mw));
    const shown = markerScale * smooth(0.62, 0.73, grow);
    const dark = Math.min(1, uniforms.uNight.value);
    if (plinthShadowMat) plinthShadowMat.opacity = 0.56 * smooth(0, 0.45, grow);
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
      m.pulse.scale.setScalar(1 + k * 2.4);
      m.pulse.material.opacity = (1 - k) * (m.filtered ? 0.1 : m.hover ? 0.54 : 0.38);
      m.beam.material.opacity = (m.filtered ? 0.06 : m.hover ? 0.68 : 0.28 + dark * 0.24 + Math.sin(t * 2 + m.id) * 0.05) * drop;
      m.head.scale.setScalar(m.scale);
      m.ring.scale.setScalar(m.scale);
      m.halo.scale.setScalar(m.scale * (m.hover ? 1.14 : 1));
      m.halo.material.opacity = m.filtered ? 0.14 : m.hover ? 0.92 : 0.6;
      m.glow.scale.setScalar((1.22 + dark * 0.5) * m.scale);
      m.glow.material.opacity = m.filtered ? 0.15 : m.hover ? 0.9 : 0.58 + dark * 0.24;
      m.headMat.opacity = m.filtered ? 0.45 : 1;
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
      const wp = 1 + Math.sin(t * 2.5 + s.offset * 8) * 0.08;
      s.wakeOuter.scale.set(wp, 1, 1 + Math.cos(t * 2.5 + s.offset * 8) * 0.06);
      s.wakeOuterMat.opacity = 0.24 * sail;
      s.wakeInnerMat.opacity = 0.52 * sail;
    }
    if (beaconPivot && beaconSweepMat) {
      beaconPivot.rotation.y = t * 0.85;
      const bVis = uniforms.uNight.value > 0.02 && grow > 0.5;
      beaconPivot.visible = bVis;
      beaconSweepMat.opacity = clamp(uniforms.uNight.value * 0.34, 0, 0.46) * smooth(0.5, 0.85, grow);
      if (beaconGlow) {
        beaconGlow.material.opacity = clamp(uniforms.uNight.value * 0.85, 0, 1) * (0.65 + 0.25 * Math.sin(t * 3.2)) * smooth(0.5, 0.85, grow);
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
      by.tip.material.opacity = clamp(uniforms.uNight.value * 0.75 * blink, 0, 0.95) * buoyShow;
    }
    if (vehicles.length) {
      const carAppear = smooth(0.62, 0.9, grow);
      const carGlow = clamp(uniforms.uNight.value, 0, 1.3);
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
      const showShoot = uniforms.uDeepNight.value > 0.45 && cyc < 0.14 && !Q.low;
      shootingStar.visible = showShoot;
      if (showShoot) {
        const k = cyc / 0.14;
        shootingStar.position.set(lerp(24, -18, k), lerp(28, 12, k), lerp(-45, -62, k));
        shootingStar.rotation.set(0.15, -0.35, -0.34);
        shootingMat.opacity = Math.sin(k * PI) * 0.85 * uniforms.uDeepNight.value;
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
        moteMat.opacity = (0.2 + 0.56 * uniforms.uNight.value) * mShow;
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
    for (const b of birds) {
      const d = b.userData, a = t * d.speed + d.phase;
      b.position.set(d.cx + Math.cos(a) * d.r, d.y + Math.sin(t * 0.7 + d.phase) * 0.15, d.cz + Math.sin(a) * d.r);
      b.rotation.y = -a + (d.speed > 0 ? PI : 0);
      const flap = Math.sin(t * 9 + d.phase * 3) * 0.55;
      d.left.rotation.z = flap; d.right.rotation.z = -flap;
      b.visible = grow > 0.85;
    }
    for (const c of clouds) {
      const d = c.userData, a = d.ang + t * d.speed;
      c.position.set(Math.cos(a) * d.rad, d.y, Math.sin(a) * d.rad * 0.75);
      c.rotation.y = -a;
    }
  }
  function hideCloudsNearView() {
    if (cloudMat.opacity < 0.02) { for (const c of clouds) c.visible = false; return; }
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
      c.scale.setScalar(Math.max(0.001, d.vis));
      c.visible = cloudMat.opacity > 0.02 && d.vis > 0.03;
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
  function updateChips() {
    const narrow = view.w < 700;
    const visTop = mapRect ? Math.max(mapRect.top, narrow ? 72 : 82) : 0;
    const visBot = mapRect ? Math.min(mapRect.bottom, innerHeight - 10) : 0;
    const show = state.enabled && landing() > 0.96 && mapWeight > 0.72 && fly.weight < 0.28 && uniforms.uGrow.value > 0.78 && mapRect &&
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
    const placed = [];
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
      m.headMat.color.copy(m.stamped ? col('#e3b04b') : m.baseColor);
      m.headMat.emissive.copy(m.headMat.color);
      if (m.headMat.transparent !== m.filtered) { m.headMat.transparent = m.filtered; m.headMat.needsUpdate = true; }
      m.chip.classList.toggle('is-active', m.active);
      m.chip.classList.toggle('is-filtered', m.filtered);
      m.chip.classList.toggle('is-stamped', m.stamped);
    }
    const wasModalOpen = modalOpen;
    modalOpen = !!document.querySelector('dialog[open]');
    if (wasModalOpen !== modalOpen) layoutDirty = true;
    if (modalOpen) {
      clearMapPointer();
      cancelAnimationFrame(rafId);
      rafId = 0;
      setGlassBusy(false);
    }
    wake();
  }

  /* ---------------- Tương tác trong khung bản đồ: kéo xoay, rê và bấm cột mốc */
  const raycaster = new THREE.Raycaster(), ndc = new THREE.Vector2();
  const hitTargets = markers.map(m => m.hit);
  const hits = [];
  function pick(x, y) {
    if (realMap || !mapRect || uniforms.uGrow.value < 0.78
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
  if (mapCard) {
    mapCard.addEventListener('pointerdown', e => {
      if (!state.enabled || realMap || !e.isPrimary || e.button !== 0 || e.target.closest('button, a')) return;
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, az: view.userAz, el: view.userEl, moved: false, type: e.pointerType };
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
          view.userAz = drag.az - dx * (drag.type === 'mouse' ? 0.0065 : 0.009);
          if (drag.type === 'mouse') view.userEl = clamp(drag.el + dy * 0.003, -0.35, 0.4);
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
  let renderDirty = true;
  let glassCalm = true, slowFrames = 0, frameCount = 0, degraded = 0;
  // Nhịp cảnh nền (sóng, thuyền, cột mốc) khi đứng yên: bắt đầu như cũ, lên 60 nếu lúc lướt máy đạt gần đủ 60 khung/giây
  let ambientFps = Q.ambientFps;
  function ambientActive(now) {
    return Q.ambient && !reduceMotion.matches && !document.hidden && !modalOpen && (showWeight > 0.5 || tour.active)
      && (tour.active || autoOrbit || now - lastActivity < 12000);
  }
  function setGlassBusy(busy) {
    // Kính khúc xạ (liquid-glass-fx.js) phải tính lại mỗi khung hình khi nền chuyển động: tạm tắt như lúc cuộn
    if (busy === !glassCalm) return;
    glassCalm = !busy;
    if (busy) document.dispatchEvent(new Event('lg:scrollstart'));
    else document.dispatchEvent(new Event('lg:scrollend'));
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
    const down = landing(), grown = uniforms.uGrow.value;
    const target = down > 0.55 ? 1 : SEED;
    const step = Math.min(80, now - (intro.last || now)) / (target > grown ? 1500 : 420);
    intro.last = now;
    const next = target > grown ? Math.min(target, Math.max(SEED, grown) + step) : Math.max(target, grown - step);
    if (landed !== (down > 0.96)) { landed = down > 0.96; renderDirty = true; } // nhãn chờ ảnh tan hẳn mới hiện
    const see = String(smooth(0, 0.4, down));
    if (canvas.style.opacity !== see) { canvas.style.opacity = see; renderDirty = true; }
    if (next !== grown) {
      uniforms.uGrow.value = next;
      renderDirty = true;
      if ((next === 1) !== (grown === 1)) setCasting(next === 1);
    }
    intro.state = next === 1 && down === 1 ? 'done' : 'playing';
    if (down <= 0) { view.userAz = view.userEl = 0; view.userZoom = 1; } // ảnh luôn hạ xuống ở góc nhìn chuẩn
    return next !== target;
  }
  function runIntro(now) {
    if (openingEnd && !reduceMotion.matches && !realMap) {
      if (intro.state === 'done' && landing() === 1) return false;
      return growUnderPhoto(now);
    }
    if (intro.state === 'done') return false;
    if (reduceMotion.matches || !mapRect || realMap || mapRect.bottom <= 0) {
      uniforms.uGrow.value = 1;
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
      const current = uniforms.uGrow.value;
      const target = Math.max(current, scroll, elapsed);
      const step = Math.min(120, now - intro.last) / 460;
      intro.last = now;
      uniforms.uGrow.value = Math.min(target, current + step);
      if (uniforms.uGrow.value < 1) {
        if (uniforms.uGrow.value !== current) {
          canvas.style.opacity = String(smooth(0, 0.64, uniforms.uGrow.value));
          renderDirty = true;
        }
        return !!intro.start || uniforms.uGrow.value < target;
      }
    }
    intro.state = 'done';
    canvas.style.opacity = '';
    setCasting(true);
    renderDirty = true;
    return false;
  }
  /* ---------------- Phim (phim-mot-phut.js): máy quay đi theo kịch bản thay cho vị trí cuộn trang.
     film.shot() trả về góc máy của khung hình này, hoặc null khi ảnh đang che kín màn hình (khỏi vẽ sa bàn). */
  let film = null, filmSlow = 0, filmScale = 1;
  const trial = { frames: 0, start: 0, rounds: 0 };
  function startFilm(script) {
    film = script;
    filmSlow = 0;
    softBackdrop = false;
    filmScale = qualityScale;
    trial.frames = trial.rounds = 0;
    film.tuned = false;
    if (Q.weak && qualityScale > 0.8) { qualityScale *= 0.8; resizeBuffer(); }
    if (tour.active) setTour(false);
    setOrbit(false);
    cancelMarkerFlight();
    clearMapPointer();
    fly.goal = fly.weight = 0;
    if (intro.state !== 'done') {
      uniforms.uGrow.value = 1;
      intro.state = 'done';
      canvas.style.opacity = '';
      setCasting(true);
    }
    resize(false);
    wake();
  }
  function stopFilm() {
    film = moonSpot = null;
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
  // Trong lúc tên phim còn che màn hình: vẽ thử vài khung, chọn độ nét mà máy này chạy được chừng 40 khung/giây.
  function tuneFilm(now) {
    if (++trial.frames === 5) trial.start = now;           // bỏ qua vài khung đầu còn khựng vì chuẩn bị
    if (trial.frames < 15) return;
    const gap = (now - trial.start) / (trial.frames - 5);
    trial.frames = 0;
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
      cur.tod = shot.tod; cur.veil = 0; cur.show = 1;
      cur.markers = shot.marks ? 1 : 0;
      markers.forEach((m, i) => { m.appear = shot.marks ? shot.marks[i] : 1; });
      moonSpot = shot.moon || null;
      const [bandTop, bandBottom] = shot.band;
      renderer.setScissorTest(true);
      renderer.setScissor(0, view.h - bandBottom - 1, view.w, bandBottom - bandTop + 2);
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
    if (layoutDirty) layoutShots();
    // Ảnh đầu trang còn che kín: chưa cần vẽ sa bàn. Đang khép lại: vẽ nửa nhịp, nhường máy cho ảnh chạy mượt.
    const closing = scrollY < openingEnd;
    const hidden = landing() <= 0 && uniforms.uGrow.value <= SEED || coverBands.some(b => b.top <= scrollY && b.bottom >= scrollY + innerHeight);
    if (ready && hidden) {
      firstFrame = true; // lộ ra là đứng đúng góc nhìn, không trôi từ vị trí cũ
      for (const m of markers) setChipShown(m, false); // nhảy thẳng tới đây thì nhãn chưa kịp ẩn, đừng để nổi trên phần đang đọc
      last = 0;
      setGlassBusy(false);
      return;
    }
    // Sa bàn chỉ làm nền mờ sau nội dung (không phải khung bản đồ hay phần kết): vẽ nửa nhịp là đủ,
    // nhường sức máy cho chữ và các cảnh 3D phía trước (hieu-ung.js)
    const backdrop = ready && mapWeight < 0.3 && showWeight < 0.5 && !tour.active && fly.weight < 0.01;
    if (softBackdrop !== backdrop && !film) { softBackdrop = backdrop; resizeBuffer(); }
    if ((closing || backdrop) && lastRender && now - lastRender < (backdrop && now < quietUntil ? 120 : 28)) {
      rafId = requestAnimationFrame(frame);
      return;
    }
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
    last = now;
    if (autoOrbit && !tour.active && !modalOpen && mapWeight > 0.45 && !drag?.moved && !fly.goal) view.userAz += dt * 0.16;
    if (tour.active && !tour.held && !reduceMotion.matches && !drag?.moved) tour.orbit += dt * 0.11;
    const flying = advanceFlight(dt);
    computeGoal();
    if (!activeShots.length) return;
    let moving = approach(dt) || flying;
    if (runIntro(now)) moving = true;
    if (!moving && pendingDegrade) degrade();
    if (compiling) { setGlassBusy(false); return; }
    // Bản đồ thật đang hiện: sa bàn nền thôi chuyển động sóng/mây (vẫn vẽ khi máy quay còn đang di chuyển,
    // để kịp lùi khỏi khung bản đồ và ẩn nhãn — dừng sớm làm nhãn, sa bàn đứng chồng lên trang)
    const ambient = !bgPaused && ambientActive(now);
    const ambientFrame = ambient && now - lastRender >= 1000 / ambientFps - 3;
    setGlassBusy(ambient || moving);
    if (moving || ambientFrame || renderDirty || (sunMoved && intro.state !== 'playing')) {
      if (!reduceMotion.matches && (ambient || moving)) time += Math.min(0.1, (now - (lastRender || now)) / 1000);
      render(now, moving);
      if (moving && !closing && !backdrop) watchSpeed(now); else prevRenderAt = 0;
    }
    if (moving || ambient) rafId = requestAnimationFrame(frame);
  }
  let prevRenderAt = 0;
  function render(now, moving = false) {
    const repositionChips = moving || renderDirty;
    renderDirty = false;
    uniforms.uTime.value = time;
    applyTimeOfDay(cur.tod);
    animate(time);
    applyCamera();
    cloudMat.opacity = 0.92 * (1 - smooth(0.2, 0.8, mapWeight));
    hideCloudsNearView();
    placeSunDisk();
    const v = Math.round(cur.veil * 1000) / 1000;
    if (v !== lastVeil) { lastVeil = v; host.style.setProperty('--w3d-veil', String(v)); }
    placeSun(now, moving);
    renderer.render(scene, camera);
    if (repositionChips) updateChips();
    // Chỉ chuyển từ ảnh xem trước sau khi đã vẽ khung hình và đặt nhãn.
    if (!ready && (!intro.start || uniforms.uGrow.value > 0.78)) {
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
    if (frameCount >= 40) {
      if (slowFrames > 22 && degraded < 3) pendingDegrade = true;
      if (slowFrames <= 3 && !degraded && !Q.low) ambientFps = 60;
      else if (slowFrames > 10) ambientFps = Q.ambientFps;
      frameCount = 0; slowFrames = 0;
    }
  }
  function degrade() {
    pendingDegrade = false;
    degraded++;
    ambientFps = Q.ambientFps;
    if (degraded === 1) {
      uniforms.uDetail.value = 0.4;
      if (motePoints) { motePoints.visible = false; moteData = null; }
      for (const ms of mists) ms.visible = false;
      mists.length = 0;
      if (shootingStar) shootingStar.visible = false;
      for (const v of vehicles) v.group.visible = false;
      vehicles.length = 0;
    }
    if (degraded === 2 && Q.shadows) {
      // Tắt bóng đổ: shader phải biên dịch lại — biên dịch ngầm (không đứng hình), xong mới vẽ tiếp
      Q.shadows = false; renderer.shadowMap.enabled = false; sun.castShadow = false;
      scene.traverse(o => { if (o.material) for (const m of [].concat(o.material)) m.needsUpdate = true; });
      compiling = true;
      renderer.compileAsync(scene, camera).then(warmPrograms).catch(() => {}).finally(() => { compiling = false; wake(); });
      return;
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
      setGlassBusy(false);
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
  applyTimeOfDay(cur.tod);
  placeSun(performance.now(), false);
  if (Q.shadows) renderer.shadowMap.needsUpdate = true;
  await opts.whenAvailable?.();
  try { await renderer.compileAsync(scene, camera).then(warmPrograms); } catch { /* trình duyệt cũ: biên dịch khi vẽ */ }
  await opts.whenAvailable?.();
  renderer.render(scene, camera);

  /* ================================================================ API cho world3d.js */
  return {
    enable() {
      if (state.disposed) return;
      state.enabled = true;
      root.classList.add('world-3d');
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
      root.classList.remove('world-3d', 'w3d-is-night');
      cancelAnimationFrame(rafId);
      rafId = 0;
      for (const m of markers) {
        setChipShown(m, false);
        m.chip.classList.remove('is-hover');
      }
      setGlassBusy(false);
    },
    marks: markers.map(m => ({ id: m.id, title: m.title, short: m.short, color: `#${m.baseColor.getHexString()}` })),
    film(script) { if (script) startFilm(script); else if (film) stopFilm(); },
    get enabled() { return state.enabled; },
  };
}
