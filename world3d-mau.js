/* CHẠM CỬA VIỆT — Màu sắc và ánh sáng của thế giới 3D (dùng trong world3d-scene.js).
 *
 * - Một con số (giờ trong ngày, tod) quyết định mọi màu: nắng, bóng, trời, biển, nước sông, mây, đèn.
 * - Chỗ khuất nắng không bao giờ xám: nó nhận màu của bầu trời lúc đó (xanh, tím, chàm).
 * - Bóng đổ và độ khuất được tính một lần lúc dựng cảnh rồi cất vào ảnh. Lúc cuộn trang, card đồ hoạ chỉ việc
 *   đọc ảnh, nên máy yếu vẫn vẽ được cảnh ở đúng độ nét màn hình.
 */
import * as THREE from './vendor/three/three.module.min.js';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const col = hex => new THREE.Color(hex);

/* ------------------------------------------------------------------ Bảng màu từng buổi
   sun: nắng (hoặc trăng) · sky: ánh trời rọi vào chỗ khuất · ground: ánh hắt từ dưới lên · rim: viền sáng
   top, mid, low, edge: bầu trời từ đỉnh xuống chân trời · near, far: biển ngoài, gần và xa
   w1, w2, w3: nước nông, vừa, sâu · reflect: màu trời soi trên mặt nước · glint: nắng lấp lánh
   turn: màu nước ở quãng giữa lúc soi trời (lam và cam trộn thẳng ra xám nên phải đi vòng qua hồng, tím)
   fog: màu không khí ở xa · cloud, cloudLow: mây, chỗ sáng và chỗ khuất
   dir: hướng nắng [x Đông, y cao, z Nam] · bake: ảnh bóng nào đang dùng [sáng, trưa, chiều, trăng] */
const HOUR = {
  night: {
    sun: ['#94c6ff', 0.95], sky: ['#2f58d8', 0.56], ground: ['#20399a', 0.36], rim: ['#78b4ff', 0.5],
    top: '#030822', mid: '#08174c', low: '#14307c', edge: '#2d56a8', near: '#06143f', far: '#173a86',
    w1: '#2f9fae', w2: '#145a96', w3: '#0a2c6c', reflect: '#2a5eb4', glint: ['#cdeeff', 0.9],
    fog: '#1a3c88', cloud: '#6fa8ec', cloudLow: '#153c84', dir: [0.42, 0.78, -0.46], bake: [0, 0, 0, 1], lamp: 1.45, stars: 1,
  },
  blue: {
    sun: ['#a79bff', 0.55], sky: ['#4a6cff', 0.68], ground: ['#5b55b8', 0.34], rim: ['#ffa0b4', 0.5],
    top: '#0a1150', mid: '#1f3298', low: '#5a52b8', edge: '#e98ea4', near: '#0a226e', far: '#2b50ac',
    w1: '#58b4d4', w2: '#2360b6', w3: '#12328c', reflect: '#7a78d2', turn: '#3c5abc', glint: ['#ffc8b8', 0.8],
    fog: '#4a479f', cloud: '#c9a4ea', cloudLow: '#3c3a9c', dir: [-0.5, 0.62, -0.1], bake: [0, 0, 0.35, 0.65], lamp: 1.1, stars: 0.35,
  },
  dawn: {
    sun: ['#ffc08a', 1.7], sky: ['#7f9dff', 0.7], ground: ['#ffa28c', 0.3], rim: ['#ffdcb0', 0.5],
    top: '#2f7fe0', mid: '#86b0ee', low: '#ffbfa6', edge: '#ffe0aa', near: '#0f66cc', far: '#4fa6ea',
    w1: '#a2f0dc', w2: '#3cacdc', w3: '#1c6acc', reflect: '#ffd2c6', turn: '#8cbcf2', glint: ['#ffe2ba', 1.4],
    fog: '#a9bce8', cloud: '#fff4ea', cloudLow: '#d3a6cc', dir: [0.84, 0.42, 0.34], bake: [1, 0, 0, 0], lamp: 0.25, stars: 0,
  },
  morning: {
    sun: ['#ffeaba', 1.95], sky: ['#6f9dff', 0.66], ground: ['#ffc98a', 0.3], rim: ['#ffffff', 0.18],
    top: '#1479d6', mid: '#3fb2ee', low: '#a6e6f2', edge: '#fff0c4', near: '#0468bc', far: '#2fb0e0',
    w1: '#a2f5d8', w2: '#22c0c8', w3: '#0b86c4', reflect: '#bff1ff', glint: ['#fffbe6', 1.15],
    fog: '#8fdde6', cloud: '#ffffff', cloudLow: '#9ec3ff', dir: [0.72, 0.62, 0.42], bake: [1, 0, 0, 0], lamp: 0, stars: 0,
  },
  noon: {
    sun: ['#fff3d2', 2.05], sky: ['#6aa6ff', 0.72], ground: ['#ffd79a', 0.32], rim: ['#ffffff', 0.12],
    top: '#0f72d4', mid: '#38aef0', low: '#9fe6f4', edge: '#f2fbe6', near: '#0362c2', far: '#25a8e6',
    w1: '#9af6dc', w2: '#1abfd0', w3: '#0780c8', reflect: '#c6f4ff', glint: ['#ffffff', 1],
    fog: '#90e0ea', cloud: '#ffffff', cloudLow: '#a3caff', dir: [0.3, 0.88, 0.42], bake: [0, 1, 0, 0], lamp: 0, stars: 0,
  },
  golden: {
    sun: ['#ffc067', 2.1], sky: ['#8a80ff', 0.66], ground: ['#ff9a5c', 0.36], rim: ['#ffd890', 0.6],
    top: '#2c7fd6', mid: '#74bde6', low: '#ffdc96', edge: '#fff0b8', near: '#0672b4', far: '#34b0d4',
    w1: '#b4f5d2', w2: '#2cbccc', w3: '#0b7cbe', reflect: '#ffe9bc', turn: '#6cccd8', glint: ['#ffd98a', 1.7],
    fog: '#e9c78f', cloud: '#fff3d4', cloudLow: '#f0a79a', dir: [-0.66, 0.5, 0.5], bake: [0, 0, 1, 0], lamp: 0.2, stars: 0,
  },
  amber: {
    sun: ['#ffa555', 2.12], sky: ['#6c86ff', 0.72], ground: ['#ff8f68', 0.36], rim: ['#ffc876', 0.78],
    top: '#1f66cc', mid: '#7f9be0', low: '#ffb684', edge: '#ffe296', near: '#0b5cb4', far: '#3c9ae0',
    w1: '#b8f0d6', w2: '#34a4d8', w3: '#1262b6', reflect: '#ffd2a0', turn: '#8fb8ea', glint: ['#ffd88c', 1.8],
    fog: '#a8a0cc', cloud: '#ffe6c0', cloudLow: '#d2819c', dir: [-0.73, 0.42, 0.4], bake: [0, 0, 1, 0], lamp: 0.5, stars: 0,
  },
  sunset: {
    sun: ['#ff9a58', 2.15], sky: ['#5f78ff', 0.78], ground: ['#ff7460', 0.34], rim: ['#ffbf74', 0.95],
    top: '#16389c', mid: '#6a5cc0', low: '#ff8a62', edge: '#ffd274', near: '#08419c', far: '#2f7cd0',
    w1: '#9adfe0', w2: '#2b80c6', w3: '#0f469e', reflect: '#ffb07c', turn: '#8a86d8', glint: ['#ffd690', 2],
    fog: '#7f78c0', cloud: '#ffd0a6', cloudLow: '#b0568f', dir: [-0.8, 0.34, 0.3], bake: [0, 0, 1, 0], lamp: 0.85, stars: 0,
  },
  dusk: {
    sun: ['#ff94a4', 1.3], sky: ['#5874ff', 0.74], ground: ['#a8609c', 0.34], rim: ['#ff9f86', 0.75],
    top: '#12267e', mid: '#4546b0', low: '#dc6a8c', edge: '#ffb088', near: '#0b3288', far: '#3062b8',
    w1: '#82c4de', w2: '#2c68bc', w3: '#133c94', reflect: '#c48cc8', turn: '#5068c6', glint: ['#ffd0ac', 1.4],
    fog: '#4f5cae', cloud: '#f2b4c8', cloudLow: '#6a4aa4', dir: [-0.68, 0.46, 0.12], bake: [0, 0, 0.7, 0.3], lamp: 0.98, stars: 0.12,
  },
};
/* Chiều và chạng vạng trong các tông xanh: dùng khi cuộn trang, để cả trang giữ một màu biển từ sáng tới đêm.
   Nút "Hoàng hôn" và giờ thật dùng bảng ở trên: biển vẫn xanh, chỉ nắng, mây và chân trời ngả cam hồng. */
const XANH = {
  golden: {
    sun: ['#fff4d6', 2], sky: ['#6b9cff', 0.7], ground: ['#a8dcff', 0.3], rim: ['#ffffff', 0.3],
    top: '#0c62cf', mid: '#37a2f2', low: '#94e0fb', edge: '#e6fcff', near: '#035cb6', far: '#279fe2',
    w1: '#98f4e4', w2: '#1cb6d6', w3: '#0871c6', reflect: '#b8efff', glint: ['#ffffff', 1.25],
    fog: '#88d6f0', cloud: '#ffffff', cloudLow: '#84c8fb',
  },
  amber: {
    sun: ['#dcf2ff', 1.8], sky: ['#5c8cff', 0.74], ground: ['#5fb4f0', 0.34], rim: ['#d8f7ff', 0.5],
    top: '#0a4ab8', mid: '#2687e8', low: '#68c8f8', edge: '#c8f5ff', near: '#08559f', far: '#2a90da',
    w1: '#86ebe8', w2: '#1a9bd4', w3: '#0a57b4', reflect: '#8fd8fc', glint: ['#eaffff', 1.25],
    fog: '#64b8e8', cloud: '#ecfaff', cloudLow: '#62b0ee',
  },
  sunset: {
    sun: ['#a8d6ff', 1.4], sky: ['#4b78ff', 0.76], ground: ['#3c90de', 0.36], rim: ['#9fe9ff', 0.7],
    top: '#082c8c', mid: '#175dcc', low: '#3fa6ef', edge: '#a4eeff', near: '#083c86', far: '#2072c6',
    w1: '#6cdae4', w2: '#187cc6', w3: '#083c9c', reflect: '#60b7f4', glint: ['#dcf8ff', 1.15],
    fog: '#3b8ed6', cloud: '#d8f3ff', cloudLow: '#5fa8e8',
  },
  dusk: {
    sun: ['#8fbdff', 0.95], sky: ['#4268ff', 0.72], ground: ['#2f70d2', 0.36], rim: ['#7fdeff', 0.65],
    top: '#071d6a', mid: '#1244a6', low: '#2b86d8', edge: '#7adff8', near: '#062c6e', far: '#1a5aae',
    w1: '#5ac6de', w2: '#1666b4', w3: '#08338a', reflect: '#4298e2', glint: ['#cff1ff', 1.05],
    fog: '#2870ba', cloud: '#addcfc', cloudLow: '#3a7ecb',
  },
  blue: {
    sun: ['#86aeff', 0.62], sky: ['#3d5cf6', 0.64], ground: ['#2a57ba', 0.35], rim: ['#6fcaff', 0.55],
    top: '#051454', mid: '#0d3288', low: '#2068be', edge: '#54c2e8', near: '#06225c', far: '#164a94',
    w1: '#48b6d1', w2: '#1558a6', w3: '#082b7a', reflect: '#327eca', glint: ['#d2ecff', 0.95],
    fog: '#1c5aa6', cloud: '#84c0f4', cloudLow: '#1c5098',
  },
};
// Mốc giờ: số càng lớn càng về đêm (0 = bình minh, 1 = mặt trời lặn). Số âm là trước lúc rạng đông.
const TIMELINE = [[-0.32, 'night'], [-0.12, 'blue'], [0.03, 'dawn'], [0.2, 'morning'], [0.46, 'noon'], [0.78, 'golden'], [0.875, 'amber'], [0.98, 'sunset'], [1.055, 'dusk'], [1.13, 'blue'], [1.32, 'night']];
const COLORS = ['sun', 'sky', 'ground', 'rim', 'top', 'mid', 'low', 'edge', 'near', 'far', 'w1', 'w2', 'w3', 'reflect', 'turn', 'glint', 'fog', 'cloud', 'cloudLow'];

/* Pha màu theo cảm nhận của mắt (OKLab): chặng giữa hai buổi vẫn tươi, không đi qua màu xám đục */
function toLab(c) {
  const l = Math.cbrt(0.4122214708 * c.r + 0.5363325363 * c.g + 0.0514459929 * c.b);
  const m = Math.cbrt(0.2119034982 * c.r + 0.6806995451 * c.g + 0.1073969566 * c.b);
  const s = Math.cbrt(0.0883024619 * c.r + 0.2817188376 * c.g + 0.6299787005 * c.b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}
function fromLab([L, a, b], gain, out) {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return out.setRGB(
    Math.max(0, 4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s) * gain,
    Math.max(0, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s) * gain,
    Math.max(0, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s) * gain, THREE.LinearSRGBColorSpace);
}
const keysOf = hours => TIMELINE.map(([t, name]) => {
  const h = hours[name], key = { t, lab: {}, gain: {}, dir: h.dir, bake: h.bake, lamp: h.lamp, stars: h.stars };
  for (const name2 of COLORS) {
    const [hex, gain] = Array.isArray(h[name2]) ? h[name2] : [h[name2], 1];
    // Buổi nào nước và trời cùng tông thì quãng giữa là trung bình của hai màu
    key.lab[name2] = toLab(hex ? col(hex) : col(h.near).lerp(col(h.reflect), 0.5));
    key.gain[name2] = gain;
  }
  return key;
});
const KEYS = keysOf(HOUR);
const KEYS_XANH = keysOf(Object.fromEntries(Object.entries(HOUR).map(([name, h]) => [name, XANH[name] ? { ...h, turn: null, ...XANH[name] } : h])));
// Bốn hướng nắng được tính sẵn bóng đổ: sáng, trưa, chiều, trăng
export const SUNS = [HOUR.morning.dir, HOUR.noon.dir, [-0.76, 0.4, 0.4], HOUR.night.dir];

const mixLab = [0, 0, 0];
/* Đặt mọi màu theo giờ. look: bộ số dùng chung của mọi vật liệu (createLook). xanh: 0 là màu thật của buổi đó,
   1 là buổi chiều giữ tông xanh. Trả về độ sáng đèn và sao. */
export function applyHour(look, tod, xanh = 0) {
  let i = 0;
  while (i < KEYS.length - 2 && tod > KEYS[i + 1].t) i++;
  const a = KEYS[i], b = KEYS[i + 1], a2 = KEYS_XANH[i], b2 = KEYS_XANH[i + 1], t = smooth(a.t, b.t, tod);
  for (const name of COLORS) {
    const p = a.lab[name], q = b.lab[name], p2 = a2.lab[name], q2 = b2.lab[name];
    for (let k = 0; k < 3; k++) {
      const real = p[k] + (q[k] - p[k]) * t;
      mixLab[k] = real + (p2[k] + (q2[k] - p2[k]) * t - real) * xanh;
    }
    const gain = a.gain[name] + (b.gain[name] - a.gain[name]) * t;
    fromLab(mixLab, gain + (a2.gain[name] + (b2.gain[name] - a2.gain[name]) * t - gain) * xanh, look[name].value);
  }
  look.sunDir.value.set(a.dir[0] + (b.dir[0] - a.dir[0]) * t, a.dir[1] + (b.dir[1] - a.dir[1]) * t, a.dir[2] + (b.dir[2] - a.dir[2]) * t).normalize();
  look.bake.value.set(...a.bake.map((v, k) => v + (b.bake[k] - v) * t));
  return { lamp: a.lamp + (b.lamp - a.lamp) * t, stars: a.stars + (b.stars - a.stars) * t };
}

export function createLook() {
  const look = {
    time: { value: 0 }, grow: { value: 1 },
    lamp: { value: 0 }, deep: { value: 0 },             // đèn sáng tới đâu, khuya tới đâu
    sunDir: { value: new THREE.Vector3(0, 1, 0) },
    bake: { value: new THREE.Vector4(1, 0, 0, 0) },     // đang dùng ảnh bóng của buổi nào
    shade: { value: 1 },                                // 0: chưa có bóng (đang dựng cảnh), 1: bóng đầy đủ
    air: { value: new THREE.Vector3(40, 120, 0.5) },    // không khí: bắt đầu mờ, mờ hẳn, mờ nhiều nhất
    disk: { value: new THREE.Vector3(0, 0, -1) },       // hướng nhìn thấy mặt trời / mặt trăng
    diskOn: { value: 0 },
    halo: { value: new THREE.Vector4(0, 1, 0, 0) },     // quầng quanh mặt trời / mặt trăng: hướng và độ sáng ở tâm
    haloTint: { value: new THREE.Color() }, haloFall: { value: 2.6 },
    light: { value: null }, open: { value: null },      // ảnh nắng/bóng, ảnh độ thoáng
    ground2: { value: null },                           // bức vẽ mặt đất, kèm độ thoáng ở kênh alpha
    noise: { value: null },
    box: { value: new THREE.Vector4(1, 1, 0, 0) },      // 1/bề ngang, 1/bề dọc sa bàn
    screen: { value: new THREE.Vector2(1, 1) },
  };
  for (const name of COLORS) look[name] = { value: new THREE.Color() };
  return look;
}

/* ------------------------------------------------------------------ Ảnh nhiễu dùng chung, lặp lại không lộ mép
   R, G: độ dốc gợn nước · B: mảng loang lớn nhỏ · A: lưới nắng dưới đáy nước nông */
export function createNoise(size = 256) {
  const data = new Uint8Array(size * size * 4);
  const lattice = (n, seed) => {
    const g = new Float32Array(n * n);
    let s = seed;
    for (let i = 0; i < g.length; i++) { s = Math.imul(s ^ (s >>> 15), 0x2c1b3c6d) + 0x9e3779b9 | 0; g[i] = ((s ^ (s >>> 13)) >>> 0) / 4294967296; }
    return (x, y) => {
      const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j;
      const u = fx * fx * fx * (fx * (fx * 6 - 15) + 10), v = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
      const at = (p, q) => g[(((q % n) + n) % n) * n + ((p % n) + n) % n];
      return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v;
    };
  };
  const a8 = lattice(8, 11), a16 = lattice(16, 23), a32 = lattice(32, 37), b4 = lattice(4, 5), b8 = lattice(8, 71), b24 = lattice(24, 91);
  const cells = lattice(7, 3), cells2 = lattice(7, 9);
  const height = new Float32Array(size * size);
  for (let y = 0, o = 0; y < size; y++) {
    for (let x = 0; x < size; x++, o++) {
      const u = x / size, v = y / size;
      height[o] = a8(u * 8, v * 8) * 0.55 + a16(u * 16, v * 16) * 0.3 + a32(u * 32, v * 32) * 0.15;
    }
  }
  for (let y = 0, o = 0; y < size; y++) {
    for (let x = 0; x < size; x++, o++) {
      const u = x / size, v = y / size;
      const gx = height[y * size + (x + 1) % size] - height[y * size + (x + size - 1) % size];
      const gy = height[((y + 1) % size) * size + x] - height[((y + size - 1) % size) * size + x];
      // Lưới sáng: khoảng cách tới hai hạt gần nhất (ô Voronoi)
      let d1 = 9, d2 = 9;
      const cx = u * 7, cy = v * 7, ci = Math.floor(cx), cj = Math.floor(cy);
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
        const px = ci + i + 0.15 + 0.7 * cells(ci + i, cj + j) - cx, py = cj + j + 0.15 + 0.7 * cells2(ci + i, cj + j) - cy;
        const d = Math.sqrt(px * px + py * py);
        if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d;
      }
      data[o * 4] = clamp(128 + gx * 128 * 9, 0, 255);
      data[o * 4 + 1] = clamp(128 + gy * 128 * 9, 0, 255);
      data[o * 4 + 2] = clamp((b4(u * 4, v * 4) * 0.5 + b8(u * 8, v * 8) * 0.32 + b24(u * 24, v * 24) * 0.18) * 255, 0, 255);
      data[o * 4 + 3] = clamp((1 - smooth(0.02, 0.2, d2 - d1)) * 255, 0, 255);
    }
  }
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/* ------------------------------------------------------------------ Mã shader dùng chung */
const HEAD_V = `
uniform float uTime, uGrow, uShade;
uniform vec3 uSun, uSky, uGround, uRim, uSunDir, uAir;
uniform vec4 uBake, uBox;
uniform sampler2D uLight, uOpen;
varying vec3 vTint, vLit, vDim;
varying float vAir;
`;
const TAIL_F = `
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
`;
/* Các cách "mọc lên" lúc dựng sa bàn: cùng mặt đất, cùng mặt nước, sau mặt đất, lan từ cửa biển */
const growCode = (kind, base) => ({
  land: `transformed.y = mix(${base}, transformed.y, smoothstep(0.0, 0.4, uGrow));\n`,
  water: `transformed.y = mix(${base}, transformed.y, smoothstep(0.12, 0.5, uGrow));\n`,
  late: `transformed.y = mix(${base}, transformed.y, smoothstep(0.42, 0.72, uGrow));\n`,
  scale: 'transformed *= smoothstep(0.5, 0.78, uGrow);\n',
  instance: `#ifdef USE_INSTANCING
    float growDelay = clamp(length(instanceMatrix[3].xz - vec2(4.5, 0.0)) / 17.0, 0.0, 1.0) * 0.48;
    float growUp = clamp((uGrow - 0.34 - growDelay) / 0.16, 0.0, 1.0);
    growUp = 1.0 - pow(1.0 - growUp, 3.0) * cos(growUp * 7.0);      // nảy nhẹ khi vừa mọc xong
    transformed *= max(growUp, 0.0);
  #endif\n`,
}[kind] || '');

const link = (look, extra) => ({
  uTime: look.time, uGrow: look.grow, uShade: look.shade, uSun: look.sun, uSky: look.sky, uGround: look.ground, uRim: look.rim,
  uSunDir: look.sunDir, uAir: look.air, uBake: look.bake, uBox: look.box, uLight: look.light, uOpen: look.open, uFog: look.fog,
  uLamp: look.lamp, uNoise: look.noise, ...extra,
});

/* Vật liệu cho mọi vật trên sa bàn. fx: sway (cây đung đưa), flag (cờ bay), windows (cửa sổ sáng đèn), grow, glow (tự sáng khi tối),
   shine (bóng như sơn, như đồng), wet (thả trên nước, không có chân đất), vach (thành sa bàn: ánh nước lay trong lòng). */
export function solid(look, base, fx = {}, p = {}) {
  let body = '';
  if (fx.sway) {
    body += `#ifdef USE_INSTANCING
      float swayPhase = instanceMatrix[3].x * 0.7 + instanceMatrix[3].z * 0.45;
      float gust = 0.6 + 0.4 * sin(uTime * 0.5 - instanceMatrix[3].x * 0.5);      // gió thổi từng đợt từ biển vào
      float swayAmt = max(position.y - 0.1, 0.0);
      transformed.x -= (sin(uTime * 1.5 + swayPhase) * 0.045 + 0.05) * gust * swayAmt;
      transformed.z += cos(uTime * 1.2 + swayPhase) * 0.022 * swayAmt;
    #endif\n`;
  }
  if (fx.flag) {
    body += `transformed.z += sin(position.x * 11.0 - uTime * 6.0) * 0.032 * position.x / 0.48;
      transformed.y += sin(position.x * 7.0 - uTime * 4.0) * 0.01 * position.x / 0.48;\n`;
  }
  body += growCode(fx.grow, base);
  const vertex = `${HEAD_V}
${fx.windows ? 'attribute float aLit; attribute vec3 aRoof; attribute float aPart; varying float vLitOn; varying vec3 vBox; varying float vPart;' : ''}
${p.map ? 'varying vec2 vMapUv;' : ''}
${fx.shine ? 'varying vec3 vNormalW, vEye;' : ''}
${fx.vach ? 'varying vec3 vCho;' : ''}
uniform vec3 uColor;
void main() {
  vec3 transformed = position;
  ${body}
  mat4 world = modelMatrix;
  #ifdef USE_INSTANCING
    world = modelMatrix * instanceMatrix;
  #endif
  vec4 P = world * vec4(transformed, 1.0);
  mat3 turn = mat3(world);
  vec3 N = normalize(turn * (normal / vec3(dot(turn[0], turn[0]), dot(turn[1], turn[1]), dot(turn[2], turn[2]))));
  vec3 eye = normalize(cameraPosition - P.xyz);
  ${p.double ? 'if (dot(N, eye) < 0.0) N = -N;' : ''}
  // Nắng tới được không: đọc ảnh bóng ngay trước chân vật, phía có nắng. Càng lên cao càng thoáng.
  vec2 foot = ${fx.lone ? 'world[3].xz' : '(\n  #ifdef USE_INSTANCING\n    world[3].xz\n  #else\n    P.xz\n  #endif\n  )'};
  float rise = ${fx.wet ? '1.0' : `
  #ifdef USE_INSTANCING
    transformed.y * length(turn[1])
  #else
    P.y - 0.12
  #endif
  `};
  vec2 mapAt = vec2(foot.x, -foot.y) * uBox.xy + 0.5;
  float lit = dot(texture2D(uLight, mapAt + vec2(uSunDir.x, -uSunDir.z) * ${(p.reach ?? 0.16).toFixed(2)} * uBox.xy), uBake);
  lit = mix(lit, 1.0, smoothstep(0.1, 0.7, rise));
  float airy = mix(dot(texture2D(uOpen, mapAt), vec4(0.25)), 1.0, smoothstep(0.0, 0.42, rise));
  lit = mix(1.0, lit, uShade); airy = mix(1.0, airy, uShade);
  float facing = dot(N, uSunDir);
  vLit = uSun * clamp(facing * ${(p.wrap ?? 0.12) > 0 ? (1 - (p.wrap ?? 0.12)).toFixed(2) : '1.0'} + ${(p.wrap ?? 0.12).toFixed(2)}, 0.0, 1.0) * lit;
  vDim = mix(uGround, uSky, N.y * 0.5 + 0.5) * (0.35 + 0.65 * airy) + uRim * pow(1.0 - clamp(dot(N, eye), 0.0, 1.0), 3.0) * (0.35 + 0.65 * lit);
  vTint = uColor;
  #ifdef USE_COLOR
    vTint *= color;
  #endif
  ${fx.windows ? 'vTint = mix(vTint, aRoof * color, step(0.5, aPart));\n  #ifdef USE_INSTANCING_COLOR\n    vTint = mix(instanceColor * color, vTint, step(0.5, aPart));\n  #endif\n  vLitOn = aLit; vBox = position; vPart = aPart;'
    : '#ifdef USE_INSTANCING_COLOR\n    vTint *= instanceColor;\n  #endif'}
  ${p.map ? 'vMapUv = uv;' : ''}
  ${fx.shine ? 'vNormalW = N; vEye = eye;' : ''}
  ${fx.vach ? 'vCho = P.xyz;' : ''}
  vAir = smoothstep(uAir.x, uAir.y, distance(P.xyz, cameraPosition)) * uAir.z;
  gl_Position = projectionMatrix * viewMatrix * P;
}`;
  const fragment = `
uniform vec3 uFog, uSun, uSunDir, uEmit;
uniform float uLamp, uOpacity, uEmitOn;
${p.map ? 'uniform sampler2D uMap; varying vec2 vMapUv;' : ''}
${fx.windows ? 'varying float vLitOn; varying vec3 vBox; varying float vPart;' : ''}
${fx.shine ? 'varying vec3 vNormalW, vEye;' : ''}
${fx.vach ? 'uniform sampler2D uNoise; uniform float uTime; varying vec3 vCho;' : ''}
varying vec3 vTint, vLit, vDim;
varying float vAir;
void main() {
  vec3 tint = vTint;
  ${p.map ? 'vec4 picture = texture2D(uMap, vMapUv); tint *= picture.rgb;' : ''}
  vec3 emit = uEmit * uEmitOn;
  ${fx.windows ? `
  // Mỗi mặt tường một cửa sổ, một cửa ra vào; tối đến thì sáng đèn
  float side = step(0.485, max(abs(vBox.x), abs(vBox.z))) * (1.0 - step(0.5, vPart));
  float along = abs(vBox.x) > abs(vBox.z) ? vBox.z : vBox.x;
  // Ô cửa che điểm ảnh bao nhiêu phần thì tô bấy nhiêu, mép cửa mịn như mép nhà
  vec2 hole = vec2(abs(fract(along * 2.0 + 0.5) - 0.51) - 0.21, abs(vBox.y - 0.54) - 0.18);
  vec2 cover = clamp(0.5 - hole / max(vec2(fwidth(along) * 2.0, fwidth(vBox.y)), 0.0001), 0.0, 1.0);
  float pane = side * cover.x * cover.y;
  tint = mix(tint, vec3(0.05, 0.13, 0.24), pane * 0.85);
  emit += mix(vec3(1.0, 0.5, 0.16), vec3(1.0, 0.72, 0.34), fract(vLitOn * 7.3)) * pane * step(0.05, vLitOn) * (0.7 + 0.5 * vLitOn) * uLamp * 1.9;` : ''}
  ${fx.glow ? 'emit += tint * uLamp * 1.5;' : ''}
  ${fx.lit ? 'emit += tint * 1.05;' : ''}
  vec3 c = tint * (vLit + vDim);
  ${fx.shine ? `float gloss = pow(max(dot(normalize(vNormalW), normalize(uSunDir + vEye)), 0.0), ${Number(fx.shine).toFixed(1)}); c += uSun * gloss * 0.5;` : ''}
  ${fx.vach ? `
  float doc = vCho.x + vCho.z, sau = clamp(-vCho.y / 1.7, 0.0, 1.0);
  float net = texture2D(uNoise, vec2(doc * 0.13 + uTime * 0.005, vCho.y * 0.2 - uTime * 0.007), 1.6).a * texture2D(uNoise, vec2(doc * 0.19 - uTime * 0.004, vCho.y * 0.31 + uTime * 0.005), 1.6).a, tia = texture2D(uNoise, vec2(doc * 0.06 - uTime * 0.002, vCho.y * 0.05 + uTime * 0.003)).b;
  c *= mix(1.1, 0.74, sau * sau) + 0.34 * (smoothstep(0.4, 0.74, tia) - 0.4) * (1.0 - 0.5 * sau);
  c += (vec3(0.16, 0.52, 0.62) * uSun * 0.34 + vec3(0.0, 0.03, 0.05)) * net * (1.5 - sau);` : ''}
  c = mix(c + emit, uFog, vAir);
  gl_FragColor = vec4(c, uOpacity${p.map && p.transparent ? ' * picture.a' : ''});
  ${TAIL_F}
}`;
  return new THREE.ShaderMaterial({
    uniforms: link(look, {
      uColor: { value: col(p.color || '#ffffff') }, uOpacity: { value: p.opacity ?? 1 },
      uEmit: { value: col(p.emissive || '#000000') }, uEmitOn: { value: p.emissiveIntensity ?? 0 },
      ...(p.map ? { uMap: { value: p.map } } : {}),
    }),
    vertexShader: vertex, fragmentShader: fragment,
    vertexColors: p.vertexColors ?? true, side: p.double ? THREE.DoubleSide : THREE.FrontSide,
    transparent: Boolean(p.transparent), depthWrite: p.depthWrite ?? !p.transparent,
  });
}

/* Đế sa bàn: một khối kính biển đúc đặc. Mép trên trong vắt, càng xuống càng xanh thẫm; ánh nước lay trong lòng khối,
   cạnh nào xiên với mắt nhìn thì soi bầu trời. Tối đến thì khối kính tự hắt sáng nhè nhẹ. */
export function resinMaterial(look) {
  return new THREE.ShaderMaterial({
    uniforms: link(look, { uTop: look.top, uEdge: look.edge, uLow: look.low }),
    vertexShader: `
attribute vec2 aCho;                       // dọc quanh khối, và từ mép trên (0) xuống đáy (1)
uniform vec3 uAir;
varying vec3 vN, vEye; varying vec2 vCho; varying float vAir;
void main() {
  vN = normal; vCho = aCho;
  vEye = cameraPosition - position;
  vAir = smoothstep(uAir.x, uAir.y, length(vEye)) * uAir.z;
  gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
}`,
    fragmentShader: `
uniform sampler2D uNoise;
uniform vec3 uSun, uSky, uSunDir, uTop, uEdge, uLow, uFog;
uniform float uTime, uLamp;
varying vec3 vN, vEye; varying vec2 vCho; varying float vAir;
void main() {
  vec3 N = normalize(vN), E = normalize(vEye);
  float v = vCho.y, flatTop = smoothstep(0.5, 0.9, N.y), up = 1.0 - v;
  float look = clamp(dot(N, E), 0.0, 1.0), fresnel = pow(1.0 - look, 3.0);
  // Khối kính dày nên ánh trong lòng xê dịch theo chỗ đứng của người xem
  float shift = dot(E, vec3(N.z, 0.0, -N.x)) * 2.2;
  vec3 c = mix(mix(vec3(0.34, 0.86, 1.0), vec3(0.012, 0.36, 0.78), smoothstep(0.0, 0.34, v)), vec3(0.002, 0.07, 0.34), smoothstep(0.24, 1.0, v));
  float shaft = texture2D(uNoise, vec2((vCho.x + shift) * 0.055, v * 0.06 + uTime * 0.003)).b;
  float net = texture2D(uNoise, vec2((vCho.x + shift * 0.6) * 0.17 + uTime * 0.006, v * 0.5 - uTime * 0.012)).a;
  c += vec3(0.1, 0.62, 0.95) * smoothstep(0.46, 0.74, shaft) * up * up * 0.9;
  c += vec3(0.3, 0.9, 1.0) * net * net * up * 0.55;
  c *= uSun * 0.34 + uSky * 0.72 + 0.06;
  c = mix(c, vec3(0.5, 0.93, 1.0) * (uSun * 0.3 + uSky * 0.5 + 0.05), flatTop * 0.6);
  // Soi trời, soi nắng
  vec3 sky = mix(uEdge * vec3(0.72, 0.96, 1.0), uTop, clamp(0.5 - reflect(-E, N).y * -0.9, 0.0, 1.0));
  c = mix(c, sky, 0.1 + 0.62 * fresnel);
  c += uSun * pow(max(dot(N, normalize(uSunDir + E)), 0.0), 70.0) * 0.9;
  // Gờ vát mép trên và vệt nước dưới chân bắt sáng thành một đường mảnh
  float gleam = smoothstep(0.075, 0.03, abs(v - 0.05)) * (1.0 - flatTop);
  c += (uEdge * vec3(0.4, 0.5, 0.56) + 0.35) * gleam * 0.75;
  c += vec3(0.05, 0.5, 0.85) * uLamp * (0.1 + 0.5 * up * up) * 0.55;
  gl_FragColor = vec4(mix(c, uFog, vAir), 1.0);
  ${TAIL_F}
}`,
  });
}

/* Mặt đất: màu và độ thoáng nằm chung một ảnh (bakeLight in sẵn), nắng và bóng ở ảnh thứ hai; mây trôi che nắng từng mảng */
export function groundMaterial(look, base) {
  return new THREE.ShaderMaterial({
    uniforms: link(look, { uMap: look.ground2 }),
    vertexShader: `${HEAD_V}
uniform sampler2D uNoise;
varying vec2 vAt; varying float vWet;
void main() {
  vec3 transformed = position;
  ${growCode('land', base)}
  vec4 P = modelMatrix * vec4(transformed, 1.0);
  vec3 N = normalize(normal);
  vAt = vec2(P.x, -P.z) * uBox.xy + 0.5;
  // Gò cát, bờ sông: nhấn độ dốc lên một chút cho mặt đất có hình khối
  N = normalize(vec3(N.x * 2.2, N.y, N.z * 2.2));
  float cloud = smoothstep(0.5, 0.68, textureLod(uNoise, P.xz * 0.02 + vec2(uTime * 0.0035, uTime * 0.0012), 0.0).b);
  vLit = uSun * clamp(dot(N, uSunDir), 0.0, 1.0) * (1.0 - 0.34 * cloud);
  vDim = mix(uGround, uSky, N.y * 0.5 + 0.5);
  vTint = vec3(1.0);
  // Cát ướt sẫm lại sát mép nước
  vWet = (1.0 - smoothstep(0.02, 0.1, P.y)) * smoothstep(-0.06, 0.01, P.y) * 0.75;
  vAir = smoothstep(uAir.x, uAir.y, distance(P.xyz, cameraPosition)) * uAir.z;
  gl_Position = projectionMatrix * viewMatrix * P;
}`,
    fragmentShader: `
uniform sampler2D uMap, uLight;
uniform vec4 uBake; uniform vec3 uFog; uniform float uShade;
varying vec3 vLit, vDim; varying vec2 vAt; varying float vAir, vWet;
void main() {
  vec4 map = texture2D(uMap, vAt);
  vec3 tint = map.rgb * map.rgb * (1.0 - vec3(0.28, 0.32, 0.38) * vWet);
  float lit = mix(1.0, dot(texture2D(uLight, vAt), uBake), uShade);
  float airy = mix(1.0, map.a, uShade);
  vec3 c = tint * (vLit * lit + vDim * (0.22 + 0.78 * airy * airy));
  gl_FragColor = vec4(mix(c, uFog, vAir), 1.0);
  ${TAIL_F}
}`,
  });
}

/* Cắt mép theo cỡ điểm ảnh: lại gần vẫn sắc như nét cắt giấy, ra xa thì tự mượt */
const CRISP = `
float cut(float v, float at) { float w = clamp(fwidth(v) * 0.8, 0.0015, 0.5); return smoothstep(at - w, at + w, v); }
float bands(float v, float n) { float x = v * n, w = clamp(fwidth(x) * 0.8, 0.004, 0.5), i = floor(x); return (i + smoothstep(0.5 - w, 0.5 + w, x - i)) / n; }`;

/* Mặt nước trong sa bàn: màu theo độ sâu, bọt sóng vỗ bờ, lưới nắng ở chỗ nông, vệt nắng lấp lánh */
// Càng nghiêng càng soi trời: nước → quãng giữa → trời
const SHEEN = `
vec3 soi(vec3 c, vec3 turn, vec3 sky, float s) { return s < 0.5 ? mix(c, turn, s * 2.0) : mix(turn, sky, s * 2.0 - 1.0); }`;
export function waterMaterial(look, base, deep) {
  return new THREE.ShaderMaterial({
    transparent: !deep, depthWrite: Boolean(deep), defines: deep ? { DEEP: 1 } : {},
    uniforms: link(look, { uW1: look.w1, uW2: look.w2, uW3: look.w3, uReflect: look.reflect, uTurn: look.turn, uGlint: look.glint, uDisk: look.disk, uDeep: look.deep }),
    vertexShader: `
uniform float uTime, uGrow; uniform vec3 uAir; uniform vec4 uBox;
attribute float aSea, aDepth;
varying float vSea, vDepth, vAir; varying vec3 vP; varying vec2 vAt;
void main() {
  vec3 transformed = position;
  float pull = mix(0.38, 1.0, aSea);
  float wave = sin(position.x * 1.9 + uTime * 1.45 * pull) * 0.48 + sin(position.z * 2.5 - uTime * 1.15) * 0.28 + sin((position.x * 0.72 + position.z) * 4.2 + uTime * 2.25) * 0.24;
  transformed.y += wave * (0.01 + 0.045 * aSea);
  ${growCode('water', base)}
  vSea = aSea; vDepth = aDepth;
  vec4 P = modelMatrix * vec4(transformed, 1.0);
  vP = P.xyz; vAt = vec2(P.x, -P.z) * uBox.xy + 0.5;
  vAir = smoothstep(uAir.x, uAir.y, distance(P.xyz, cameraPosition)) * uAir.z;
  gl_Position = projectionMatrix * viewMatrix * P;
}`,
    fragmentShader: `
uniform sampler2D uNoise, uLight;
uniform vec3 uW1, uW2, uW3, uReflect, uTurn, uGlint, uSun, uSky, uSunDir, uDisk, uFog;
uniform vec4 uBake; uniform float uTime, uShade, uDeep;
varying float vSea, vDepth, vAir; varying vec3 vP; varying vec2 vAt;
${CRISP}${SHEEN}
void main() {
  float t = uTime;
  vec2 flow = mix(vec2(t * 0.05, 0.0), vec2(-t * 0.035, t * 0.012), vSea);
  vec4 n1 = texture2D(uNoise, vP.xz * 0.085 + flow * 0.55);
  vec4 n2 = texture2D(uNoise, vP.zx * 0.21 - flow * 0.8);
  vec3 toEye = cameraPosition - vP; float far = length(toEye); vec3 eye = toEye / far;
  float near = 1.0 - smoothstep(20.0, 38.0, far);
  // Máy quay xuống sát mặt nước: thêm gợn nhỏ và bỏ dần kiểu tô mảng, kẻo mặt nước loang như vải rằn ri
  float close = 1.0 - smoothstep(13.0, 25.0, far);
  vec4 n3 = texture2D(uNoise, vP.xz * 0.66 + vec2(t * 0.045, -t * 0.03));
  vec2 slope = (n1.rg + n2.rg - 1.0 + (n3.rg - 0.5) * 0.9 * close) * (0.26 + 0.34 * vSea);
  vec3 N = normalize(vec3(slope.x, 1.0, slope.y));
  float depth = vDepth + (n1.b - 0.5) * 0.08;
  // Nông thì ngọc, sâu thì lam đậm
  vec3 body = mix(uW1, uW2, smoothstep(0.03, 0.3, depth));
  body = mix(body, uW3, smoothstep(0.28, 0.66, depth) * (0.45 + 0.55 * vSea));
  float lit = mix(1.0, dot(texture2D(uLight, vAt), uBake), uShade * 0.8);
  // Đầu sóng bạc kéo thành vệt dài theo gió, mép tan dần vào nước
  float streak = texture2D(uNoise, vec2(vP.x * 0.3 + vP.z * 0.11, vP.z * 1.15 - vP.x * 0.42) + vec2(t * 0.02, -t * 0.046)).b;
  float foam = smoothstep(0.62, 0.8, n2.b * 0.62 + n1.b * 0.38 + (n3.b - 0.62) * 0.4 * close) * smoothstep(0.46, 0.72, streak) * vSea * smoothstep(0.3, 0.7, vDepth) * (0.95 - 0.4 * close);
  #ifndef DEEP
    // Lưới nắng dưới đáy, chỉ ở chỗ nông
    float net1 = texture2D(uNoise, vP.xz * 0.3 + slope * 0.06 + t * 0.012).a, net2 = texture2D(uNoise, vP.zx * 0.24 - t * 0.014).a;
    float web = cut(net1 * net2 * 0.7 + min(net1, net2) * 0.3, 0.34) * 0.5;
    body += (uSun * 0.16 + 0.05) * web * (1.0 - smoothstep(0.08, 0.34, depth)) * lit * 1.6;
    // Mép nước viền bọt, rồi hai con sóng chạy vào bờ
    float wobble = n1.b * 1.5 + n2.b * 0.9;
    float edge = 1.0 - cut(vDepth - 0.03 * n2.b, 0.018);
    float way = vDepth * 3.4 + t * 0.16 + wobble * 0.34, roll = fract(way), thin = clamp(fwidth(way), 0.002, 0.2);
    float crest = smoothstep(0.88 - thin, 0.88 + thin, roll) * (1.0 - smoothstep(1.0 - thin * 1.5, 1.0, roll)) * (1.0 - smoothstep(0.12, 0.3, vDepth)) * vSea;
    foam = clamp(foam + edge * (0.6 + 0.4 * vSea) + crest * cut(n2.b + (roll - 0.88) * 1.4, 0.5), 0.0, 1.0);
  #endif
  float fres = pow(1.0 - clamp(dot(N, eye), 0.0, 1.0), 3.0);
  vec3 light = uSun * lit * 0.42 + uSky * 0.62;
  vec3 c = body * light;
  float sheen = clamp(fres * 0.72 + 0.03, 0.0, 0.7);
  float shine = 0.55 + 0.45 * lit;
  c = soi(c, uTurn * shine, uReflect * shine, mix(sheen, bands(sheen, 5.0), 0.3 * near * (1.0 - 0.9 * close)));
  c *= 1.0 + (n3.b - 0.5) * 0.26 * close;
  vec3 H = normalize(uSunDir + eye);
  // Lại gần thì nắng vỡ thành hạt lấp lánh trên từng gợn nhỏ, không loang thành mảng trắng đục
  vec4 n4 = texture2D(uNoise, vP.zx * 1.7 + vec2(-t * 0.07, t * 0.09));
  vec2 facet = slope * 0.5 + (n3.rg - 0.5) * 0.3 * near + (n4.rg - 0.5) * mix(0.7 * near, 0.5, close);
  vec3 flat3 = normalize(vec3(facet.x, 1.0, facet.y));
  float spark = smoothstep(0.12, 1.0, pow(max(dot(flat3, H), 0.0), 300.0)) * 0.85 * lit * (1.0 - 0.7 * smoothstep(0.55, 0.82, eye.y) * (1.0 - close));
  float halo = pow(max(dot(normalize(vec3(slope.x * 0.34, 1.0, slope.y * 0.34)), H), 0.0), 60.0) * lit;      // quầng ngọc dịu đỡ dưới các hạt nắng
  vec3 D = normalize(uDisk + eye);
  float gold = pow(max(dot(flat3, D), 0.0), mix(60.0, 130.0, near)) * mix(1.0, 1.5, near);
  spark += mix(gold, bands(gold, 3.0), 0.25 * near * (1.0 - close)) * 0.35 * (1.0 - 0.85 * smoothstep(0.42, 0.7, eye.y) * (1.0 - near));
  c += (uGlint * spark + uReflect * halo * 0.24) * (0.35 + 0.9 * vSea);
  c = mix(c, light * 0.78 + uReflect * 0.34 + 0.03, foam * 0.92);
  #ifdef DEEP
    float alpha = 1.0;
  #else
    float alpha = mix(0.62, 1.0, smoothstep(0.0, 0.3, vDepth));
    alpha = max(alpha, foam) * smoothstep(-0.05, 0.004, vDepth);
  #endif
  gl_FragColor = vec4(mix(c, uFog, vAir), alpha);
  ${TAIL_F}
}`,
  });
}

/* Biển ngoài: tràn tới chân trời, có vòng bọt và bóng của sa bàn đang nổi trên mặt nước */
export function seaMaterial(look, half, radius) {
  return new THREE.ShaderMaterial({
    uniforms: link(look, { uNear: look.near, uFar: look.far, uLow: look.low, uEdge: look.edge, uReflect: look.reflect, uTurn: look.turn, uGlint: look.glint, uDisk: look.disk, uDiskOn: look.diskOn, uHalo: look.halo, uHaloTint: look.haloTint, uHaloFall: look.haloFall, uScreen: look.screen, uHalf: { value: new THREE.Vector3(half[0], half[1], radius) } }),
    vertexShader: `
varying vec3 vP;
void main() { vec4 P = modelMatrix * vec4(position, 1.0); vP = P.xyz; gl_Position = projectionMatrix * viewMatrix * P; }`,
    fragmentShader: `
uniform sampler2D uNoise;
uniform vec3 uNear, uFar, uLow, uEdge, uReflect, uTurn, uGlint, uSun, uSunDir, uDisk, uHalf, uHaloTint;
uniform vec4 uHalo; uniform vec2 uScreen; uniform float uTime, uShade, uDiskOn, uHaloFall;
varying vec3 vP;
${CRISP}${SHEEN}
float raft(vec2 p) { vec2 q = abs(p) - uHalf.xy + uHalf.z; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - uHalf.z; }
void main() {
  float t = uTime;
  vec3 toEye = cameraPosition - vP; float far = length(toEye); vec3 eye = toEye / far;
  vec4 n1 = texture2D(uNoise, vP.xz * 0.055 + vec2(-t * 0.011, t * 0.004));
  vec4 n2 = texture2D(uNoise, vP.zx * 0.15 + vec2(t * 0.013, t * 0.017));
  vec4 n3 = texture2D(uNoise, vP.xz * 0.47 + vec2(t * 0.032, -t * 0.021));
  float calm = 1.0 - smoothstep(60.0, 190.0, far), close = 1.0 - smoothstep(22.0, 46.0, far);
  vec2 slope = (n1.rg + n2.rg - 1.0 + (n3.rg - 0.5) * 0.8 * close) * 0.75 * (0.25 + 0.75 * calm);
  vec3 N = normalize(vec3(slope.x, 1.0, slope.y));
  float graze = pow(1.0 - clamp(eye.y, 0.0, 1.0), 2.0);
  float swell = smoothstep(0.3, 0.72, n1.b * 0.6 + n2.b * 0.4);
  vec3 c = mix(uNear, uFar, clamp(graze * 0.95 + swell * 0.2 - 0.06, 0.0, 1.0));
  c *= 0.86 + 0.28 * swell;
  c = mix(vec3(dot(c, vec3(0.3, 0.55, 0.15))), c, 1.3 - 0.3 * smoothstep(150.0, 480.0, far));      // gần thì xanh đậm đà, xa dần mới dịu
  float sheen = clamp(pow(1.0 - clamp(dot(N, eye), 0.0, 1.0), 4.0) * 0.9, 0.0, 0.7);
  c = soi(c, uTurn, uReflect, sheen * (1.0 - 0.3 * close));
  c *= 1.0 + (n3.b - 0.5) * 0.2 * close;
  // Đầu sóng bạc, thưa và ngắn
  float crest = smoothstep(0.60, 0.80, n2.b * 0.5 + n1.b * 0.5) * calm * (1.0 - 0.7 * smoothstep(34.0, 76.0, far));
  vec4 n4 = texture2D(uNoise, vec2(vP.x * 0.19 + vP.z * 0.07, vP.z * 0.86 - vP.x * 0.31) + vec2(t * 0.016, -t * 0.041));
  float fine = 1.0 - smoothstep(64.0, 118.0, far);
  crest *= mix(1.0, smoothstep(0.5, 0.74, n4.b) * smoothstep(0.34, 0.6, n3.b) * 1.9, fine);      // nhìn gần: đầu sóng kéo thành vệt bọt dài theo gió, không thành mảng
  c = mix(c, uSun * 0.16 + uReflect * 0.86, clamp(crest, 0.0, 1.0) * 0.72);
  // Gợn nước ở gần: những đường sáng mảnh đan nhau
  float vein = n2.r * 0.62 + n4.g * 0.38, thick = 1.0 + fwidth(vein) * 16.0;      // đường mảnh hơn một điểm ảnh thì nở ra và nhạt đi, không rối thành vân vải
  float ripple = (1.0 - min(1.0, abs(vein - 0.5) * 11.0 / thick)) / thick;
  c += (uReflect * 0.5 + uSun * 0.1) * ripple * ripple * (0.3 + 0.7 * swell) * 0.14 * fine;
  // Bóng của sa bàn trên nước, rồi vòng bọt ôm quanh mạn
  float d = raft(vP.xz);
  vec2 lean = uSunDir.xz / max(uSunDir.y, 0.3);
  float under = smoothstep(1.5, -0.6, raft(vP.xz + lean * 1.5)) * 0.5 + exp(-max(d, 0.0) * 1.1) * 0.38;
  c *= 1.0 - clamp(under, 0.0, 0.72) * uShade * (1.0 - 0.25 * swell);
  float lap = n2.b * 0.24 + n1.b * 0.2 + sin(t * 0.9 + vP.x * 0.7 + vP.z * 0.5) * 0.03;
  float foam = 1.0 - cut(d - lap * 0.45, 0.095);
  float ring = smoothstep(0.03, 0.0, abs(fract(d * 0.55 - t * 0.1 + lap * 0.9) - 0.5) - 0.012) * (1.0 - smoothstep(0.4, 2.6, d)) * smoothstep(0.46, 0.62, n2.b) * 0.4;
  c = mix(c, uSun * 0.34 + uReflect * 0.4, clamp(foam + ring, 0.0, 1.0) * step(0.0, d + 0.3) * 0.9);
  // Đường nắng / đường trăng chạy thẳng về phía người xem
  vec3 D = normalize(uDisk + eye);
  // Ngay dưới chân người xem thì vệt sáng thưa và dịu đi, càng ra xa càng lấp lánh
  vec4 n5 = texture2D(uNoise, vP.zx * 1.5 + vec2(-t * 0.05, t * 0.07));
  vec2 facet = slope * 0.46 + ((n4.rg - 0.5) * 0.42 * fine + (n5.rg - 0.5) * 0.6) * (1.0 - 0.5 * close);      // mặt nước lặng hơn để vệt sáng gom thành một dải, gợn nhỏ bẻ nó thành hạt
  vec3 flat3 = normalize(vec3(facet.x, 1.0, facet.y));
  float path = max(dot(flat3, D), 0.0);
  float halo = pow(max(dot(normalize(vec3(slope.x * 0.34, 1.0, slope.y * 0.34)), D), 0.0), 34.0);
  float lane = uDiskOn * (0.16 + 0.84 * smoothstep(16.0, 64.0, far)) * (1.0 - 0.8 * smoothstep(0.42, 0.74, eye.y));
  vec3 H = normalize(uSunDir + eye);
  // Nhìn từ trên xuống: nắng (trăng) là những vệt mềm nằm theo gợn nước; nhìn ngang: vỡ thành hạt lấp lánh
  float above = smoothstep(0.56, 0.8, eye.y) * (1.0 - close);
  float glow = pow(max(dot(normalize(vec3(slope.x * 0.42, 1.0, slope.y * 0.42)), H), 0.0), 42.0) * smoothstep(0.5, 0.84, n4.b * 0.6 + n3.b * 0.4) * 0.5;
  c += uReflect * halo * lane * 0.34 + uGlint * ((pow(path, 64.0) * 0.36 + pow(path, 460.0) * 1.25) * lane + mix(pow(max(dot(flat3, H), 0.0), 340.0) * 1.3, glow, above) * calm);      // nền sáng dịu, trên đó là những hạt bạc thật sáng
  // Xa dần thì ngả sang màu chân trời, nhưng vẫn sẫm hơn trời một chút để thấy rõ đường chân trời
  c = mix(c, mix(uFar, uLow, 0.55), smoothstep(120.0, 480.0, far) * 0.9);
  // Sương biển dày dần về chân trời, nước tan vào trời; phía có mặt trời (trăng) thì sương cũng sáng lên như trời ở đó
  float toDisk = max(dot(-eye, uDisk), 0.0), ring2 = acos(clamp(dot(-eye, uHalo.xyz), -1.0, 1.0)) * 3.4;
  vec3 veil = uGlint * uDiskOn * (pow(toDisk, 24.0) * 0.16 + pow(toDisk, 220.0) * 0.4) + uHaloTint * uHalo.w * exp(-uHaloFall * ring2) * (1.0 - smoothstep(0.6, 1.0, ring2));
  c = mix(c, uEdge + veil, (1.0 - exp(-max(far - 170.0, 0.0) * 0.0016)) * 0.9);
  vec2 s = gl_FragCoord.xy / uScreen - 0.5;
  c *= 1.0 - dot(s, s) * 0.34;
  gl_FragColor = vec4(c, 1.0);
  ${TAIL_F}
}`,
  });
}

/* Bầu trời: bốn màu từ đỉnh xuống chân trời, quầng sáng quanh mặt trời */
export function skyMaterial(look) {
  return new THREE.ShaderMaterial({
    depthWrite: false, side: THREE.BackSide,
    uniforms: { uTop: look.top, uMid: look.mid, uLow: look.low, uEdge: look.edge, uDisk: look.disk, uDiskOn: look.diskOn, uGlint: look.glint, uScreen: look.screen },
    vertexShader: `
varying vec3 vRay;
void main() { vRay = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.0); gl_Position = p.xyww; }`,
    fragmentShader: `
uniform vec3 uTop, uMid, uLow, uEdge, uDisk, uGlint; uniform vec2 uScreen; uniform float uDiskOn;
varying vec3 vRay;
void main() {
  vec3 ray = normalize(vRay);
  float h = ray.y * 2.6;
  vec3 c = mix(uEdge, uLow, smoothstep(0.0, 0.16, h));
  c = mix(c, uMid, smoothstep(0.1, 0.46, h));
  c = mix(c, uTop, smoothstep(0.36, 1.1, h));
  float s = max(dot(ray, uDisk), 0.0);
  c += uGlint * uDiskOn * (pow(s, 24.0) * 0.16 + pow(s, 220.0) * 0.4);
  vec2 q = gl_FragCoord.xy / uScreen - 0.5;
  c *= 1.0 - dot(q, q) * 0.22;
  gl_FragColor = vec4(c, 1.0);
  ${TAIL_F}
}`,
  });
}

/* Mây bông: tấm ảnh luôn quay mặt về máy quay. Sáng ở phía nắng, ngả màu trời ở phía khuất, viền mỏng thì rực lên */
export function cloudMaterial(look, picture) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,      // đám lật gương không bị coi là mặt sau
    uniforms: link(look, { uCloud: look.cloud, uCloudLow: look.cloudLow, uEdge: look.edge, uOpacity: { value: 1 }, uMap: { value: picture } }),
    vertexShader: `
uniform vec3 uSunDir; varying vec2 vMapUv; varying vec3 vSun; varying float vLat, vXa;
void main() {
  vLat = modelMatrix[0].x < 0.0 ? -1.0 : 1.0;      // bề ngang âm: lật gương, một dáng thành hai
  vMapUv = vec2(0.5 + (uv.x - 0.5) * vLat, uv.y);
  vSun = normalize((viewMatrix * vec4(uSunDir, 0.0)).xyz);
  vec4 P = viewMatrix * vec4(modelMatrix[3].xyz, 1.0);
  P.xy += position.xy * vec2(abs(modelMatrix[0].x), modelMatrix[1].y);
  vXa = max(0.0, 0.8 - 0.8 * exp((P.z + 16.0) * 0.0042));      // mây sát chân trời nhạt dần vào sương
  gl_Position = projectionMatrix * P;
}`,
    fragmentShader: `
uniform sampler2D uMap; uniform vec3 uCloud, uCloudLow, uRim, uEdge; uniform float uOpacity;
varying vec2 vMapUv; varying vec3 vSun; varying float vLat, vXa;
void main() {
  vec4 t = texture2D(uMap, vMapUv);
  vec2 tilt = t.rg * 2.0 - 1.0;
  tilt.x *= vLat;
  vec3 N = vec3(tilt, sqrt(max(0.04, 1.0 - dot(tilt, tilt))));
  float facing = dot(N, vSun), lit = smoothstep(-0.5, 1.0, facing * 0.78 + N.y * 0.46 + 0.1) * mix(0.34, 1.0, t.b);
  vec3 c = mix(uCloudLow, uCloud, lit);
  c += uRim * (1.0 - N.z) * smoothstep(0.0, 0.8, facing) * 0.34 * t.b;
  c = mix(c, uEdge + 0.1 * uCloud, vXa);
  gl_FragColor = vec4(c, t.a * uOpacity);
  ${TAIL_F}
}`,
  });
}

/* Bóng mây trên mặt biển: chính dáng đám mây ấy, nhoè hẳn đi, nằm bẹt trên nước */
export function cloudShadowMaterial(look, picture) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: link(look, { uDeep: look.far, uMap: { value: picture } }),
    vertexShader: `
varying vec2 vMapUv;
void main() { vMapUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `
uniform sampler2D uMap; uniform vec3 uDeep; uniform float uShade;
varying vec2 vMapUv;
void main() {
  vec2 p = (vMapUv - 0.5) * 1.35 + 0.5;
  float a = textureLod(uMap, p, 4.0).a * 0.36;
  a += (textureLod(uMap, p + vec2(0.07, 0.03), 4.0).a + textureLod(uMap, p - vec2(0.07, 0.03), 4.0).a) * 0.18;
  a += (textureLod(uMap, p + vec2(-0.03, 0.1), 4.0).a + textureLod(uMap, p - vec2(-0.03, 0.1), 4.0).a) * 0.14;
  vec2 q = abs(vMapUv * 2.0 - 1.0);
  gl_FragColor = vec4(uDeep * vec3(0.1, 0.2, 0.44), a * smoothstep(1.0, 0.7, max(q.x, q.y)) * 0.6 * uShade);
  ${TAIL_F}
}`,
  });
}

/* ------------------------------------------------------------------ Tính sẵn bóng đổ và độ thoáng
   Chụp sa bàn từ phía mặt trời để biết chỗ nào khuất, rồi in kết quả xuống một tấm ảnh nhìn thẳng từ trên.
   Bốn hướng nắng nằm ở bốn kênh màu của cùng một ảnh. Độ thoáng: làm lại việc đó từ nhiều hướng trời rồi cộng lại. */
export async function bakeLight(renderer, look, { scene, terrain, picture, half, layer, size, detail, skies, rest }) {
  const depth = new THREE.DepthTexture(size, size, THREE.UnsignedIntType);
  depth.compareFunction = THREE.LessEqualCompare;
  depth.minFilter = depth.magFilter = THREE.LinearFilter;
  const eyeTarget = new THREE.WebGLRenderTarget(size, size, { depthTexture: depth, generateMipmaps: false });
  const eye = new THREE.OrthographicCamera(-16.5, 16.5, 16.5, -16.5, 1, 90);
  eye.layers.set(layer);
  const onlyDepth = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide });
  onlyDepth.polygonOffset = true; onlyDepth.polygonOffsetFactor = 1.5; onlyDepth.polygonOffsetUnits = 2;

  const width = Math.round(half[0] * 2 * detail), height = Math.round(half[1] * 2 * detail);
  const make = scale => new THREE.WebGLRenderTarget(Math.round(width * scale), Math.round(height * scale), { depthBuffer: false, generateMipmaps: false });
  const light = make(1), open = make(0.5);
  const top = new THREE.OrthographicCamera(-half[0], half[0], half[1], -half[1], 0.1, 20);
  top.position.set(0, 10, 0); top.up.set(0, 0, -1); top.lookAt(0, 0, 0);
  const toEye = new THREE.Matrix4(), half01 = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
  const print = new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
    uniforms: { uDepth: { value: depth }, uToEye: { value: toEye }, uMask: { value: new THREE.Vector4() }, uSoft: { value: 0 }, uTaps: { value: 1 } },
    vertexShader: `uniform mat4 uToEye; varying vec3 vSeen;
void main() {
  vec4 P = modelMatrix * vec4(position, 1.0);
  P.y = max(P.y, 0.0) + 0.012;
  vSeen = (uToEye * P).xyz;
  gl_Position = projectionMatrix * viewMatrix * P;
}`,
    fragmentShader: `uniform sampler2DShadow uDepth; uniform vec4 uMask; uniform float uSoft, uTaps; varying vec3 vSeen;
void main() {
  float sum = 0.0, spin = fract(sin(dot(gl_FragCoord.xy, vec2(12.99, 78.23))) * 43758.5) * 6.28;
  for (float i = 0.0; i < 24.0; i += 1.0) {
    if (i >= uTaps) break;
    float r = sqrt((i + 0.5) / uTaps) * uSoft, a = i * 2.39996 + spin;
    sum += texture(uDepth, vec3(vSeen.xy + vec2(cos(a), sin(a)) * r, vSeen.z - 0.0009));
  }
  gl_FragColor = uMask * (sum / uTaps);
}`,
  });
  const sheet = new THREE.Scene();
  const ground = new THREE.Mesh(terrain, print);
  sheet.add(ground);
  const before = { target: renderer.getRenderTarget(), auto: renderer.autoClear, color: renderer.getClearColor(new THREE.Color()), alpha: renderer.getClearAlpha() };
  const look4 = new THREE.Vector3();
  const look1 = (dir, target, mask, soft, taps) => {
    look4.set(...dir).normalize();
    eye.position.copy(look4).multiplyScalar(42); eye.up.set(0, Math.abs(look4.y) > 0.98 ? 0 : 1, Math.abs(look4.y) > 0.98 ? 1 : 0); eye.lookAt(0, 0, 0); eye.updateMatrixWorld();
    toEye.multiplyMatrices(half01, eye.projectionMatrix).multiply(eye.matrixWorldInverse);
    scene.overrideMaterial = onlyDepth;
    renderer.autoClear = true;
    renderer.setRenderTarget(eyeTarget);
    renderer.render(scene, eye);
    scene.overrideMaterial = null;
    renderer.autoClear = false;
    print.uniforms.uMask.value.set(...mask); print.uniforms.uSoft.value = soft; print.uniforms.uTaps.value = taps;
    renderer.setRenderTarget(target);
    renderer.render(sheet, top);
  };
  renderer.setClearColor(0x000000, 0);
  for (const target of [light, open]) { renderer.setRenderTarget(target); renderer.clear(); }
  for (let k = 0; k < 4; k++) {
    look1(SUNS[k], light, [0, 1, 2, 3].map(i => +(i === k)), k === 2 ? 0.0036 : 0.0026, 24);
    await rest();
  }
  for (let k = 0; k < skies; k++) {
    // Rải đều các hướng trời, hướng cao nhiều hơn hướng thấp (đúng như ánh trời rọi xuống đất)
    const high = Math.sqrt(1 - (k + 0.5) / skies), flat = Math.sqrt(1 - high * high), around = k * 2.39996;
    look1([Math.cos(around) * flat, Math.max(0.12, high), Math.sin(around) * flat], open, [0, 1, 2, 3].map(i => (i === k % 4 ? 4 / skies : 0)), 0.0016, 2);
    if (k % 4 === 3) await rest();
  }
  // In bức vẽ mặt đất và độ thoáng chung vào một ảnh (màu lưu dạng căn bậc hai cho đỡ mất nét chỗ tối), thêm chút hạt
  const ground2 = new THREE.WebGLRenderTarget(picture.image.width, picture.image.height, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  ground2.texture.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
  const stamp = new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false,
    uniforms: { uMap: { value: picture }, uOpen: { value: open.texture }, uNoise: look.noise, uSize: { value: new THREE.Vector2(half[0] * 2, half[1] * 2) } },
    vertexShader: 'varying vec2 vAt; void main() { vAt = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `uniform sampler2D uMap, uOpen, uNoise; uniform vec2 uSize; varying vec2 vAt;
void main() {
  float grain = texture2D(uNoise, vAt * uSize * 0.9).b;
  gl_FragColor = vec4(sqrt(texture2D(uMap, vAt).rgb * (0.9 + 0.2 * grain)), dot(texture2D(uOpen, vAt), vec4(0.25)));
}`,
  });
  const page = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), stamp), pageScene = new THREE.Scene();
  page.frustumCulled = false; pageScene.add(page);
  renderer.setRenderTarget(ground2);
  renderer.render(pageScene, top);
  renderer.setRenderTarget(before.target); renderer.autoClear = before.auto; renderer.setClearColor(before.color, before.alpha);
  eyeTarget.dispose(); depth.dispose(); print.dispose(); onlyDepth.dispose(); stamp.dispose(); picture.dispose(); page.geometry.dispose();
  look.ground2.value = ground2.texture;
  look.light.value = light.texture; look.open.value = open.texture;
  look.box.value.set(1 / (half[0] * 2), 1 / (half[1] * 2), 0, 0);
}
