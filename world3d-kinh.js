/* CHẠM CỬA VIỆT — Kính biển (dùng trong world3d-scene.js)
 *
 * Những khung nội dung nổi trên cảnh 3D là các tấm kính thật, vẽ ngay trong cảnh chứ không nhờ trình duyệt làm mờ nền:
 *   1. Biển và sa bàn được vẽ vào một mặt riêng, làm mịn mép, rồi mới đưa lên màn hình.
 *   2. Hình đó thu nhỏ rồi làm mờ (làm ở cỡ 1/4, 1/8, 1/16 nên rất nhẹ), nhuộm sẵn màu kính.
 *   3. Mỗi khung là một tấm kính dày: giữa thì mờ và ngả xanh, mép vát thì bẻ cong cảnh thật, tách màu, bắt sáng theo
 *      hướng mặt trời và theo con trỏ. Dưới tấm kính có cạnh dày, bóng đổ và vệt sáng lọt qua.
 *      Lòng kính phẳng chỉ cần đọc hình đã nhuộm; phần tính nhiều chỉ chạy ở mép, và lúc mặt kính đang gợn.
 * Chữ vẫn là chữ của trang, nằm phía trên. Máy không dùng được thì mot-ngay.css có kiểu kính thay thế (backdrop-filter).
 */
import * as THREE from './vendor/three/three.module.min.js';

/* Những khung được vẽ thành kính.
   vat: bề rộng mép vát · cong: mép bẻ cong cảnh tới đâu · day: bề dày lộ ra phía dưới (đều tính bằng px của trang) */
const PANES = [
  { chon: '.map-section .filters', vat: 15, cong: 26, day: 4 },
  { chon: '.map-section .search', vat: 15, cong: 26, day: 4 },
  { chon: '.journey-editorial', vat: 24, cong: 58, day: 9 },
  { chon: '.map-section .map-footnote', vat: 16, cong: 30, day: 4 },
  { chon: '.map-mode-switch', vat: 15, cong: 26, day: 4 },
  { chon: '.world-map-tod', vat: 15, cong: 26, day: 4 },
  { chon: '.world-map-tools', vat: 15, cong: 26, day: 4 },
  { chon: '.world-tour-hud', vat: 18, cong: 36, day: 7 },
  { chon: '#points', vat: 24, cong: 52, day: 8 },
  { chon: '#stories .story-layout', vat: 30, cong: 78, day: 12 },
  { chon: '#gallery', vat: 30, cong: 78, day: 12 },
  { chon: '.creation.creative-launch', vat: 30, cong: 78, day: 12 },
  { chon: '#community-board', vat: 30, cong: 78, day: 12 },
  { chon: '#passport .passport-banner', vat: 30, cong: 78, day: 12 },
  { chon: '#about', vat: 30, cong: 78, day: 12 },
  { chon: 'footer.footer', vat: 26, cong: 64, day: 9 },
  // Cửa sổ mở ra: nằm trên cùng, nhiều chữ nên lòng kính đặc và lặng hơn ("dac": 0 trong như nước, 1 đặc hẳn)
  { chon: 'dialog:not(.man-lon)', vat: 32, cong: 92, day: 13, dac: .6, cua: true },
];
const MAX = 20, VIEN = 74;      // VIEN: chừa quanh tấm kính cho bóng đổ
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

const FULL = `
in vec2 position;
out vec2 vUv;
void main() { vUv = position * .5 + .5; gl_Position = vec4(position, 0., 1.); }`;
const HEAD = 'precision highp float;\nin vec2 vUv;\nout vec4 mau;\nuniform sampler2D uAnh;\nuniform vec2 uO;\n';
// Từ hình đầy đủ xuống 1/4: bốn lượt đọc, mỗi lượt trung bình sẵn 2×2 điểm
const QUARTER = `${HEAD}void main() {
  mau = vec4((texture(uAnh, vUv + uO).rgb + texture(uAnh, vUv - uO).rgb + texture(uAnh, vUv + vec2(uO.x, -uO.y)).rgb + texture(uAnh, vUv - vec2(uO.x, -uO.y)).rgb) * .25, 1.);
}`;
const DOWN = `${HEAD}void main() {
  vec3 c = texture(uAnh, vUv).rgb * 4.;
  c += texture(uAnh, vUv - uO).rgb + texture(uAnh, vUv + uO).rgb + texture(uAnh, vUv + vec2(uO.x, -uO.y)).rgb + texture(uAnh, vUv - vec2(uO.x, -uO.y)).rgb;
  mau = vec4(c / 8., 1.);
}`;
const UP = `${HEAD}void main() {
  vec3 c = texture(uAnh, vUv + vec2(-uO.x * 2., 0.)).rgb + texture(uAnh, vUv + vec2(uO.x * 2., 0.)).rgb + texture(uAnh, vUv + vec2(0., uO.y * 2.)).rgb + texture(uAnh, vUv + vec2(0., -uO.y * 2.)).rgb;
  c += (texture(uAnh, vUv + uO).rgb + texture(uAnh, vUv - uO).rgb + texture(uAnh, vUv + vec2(uO.x, -uO.y)).rgb + texture(uAnh, vUv + vec2(-uO.x, uO.y)).rgb) * 2.;
  mau = vec4(c / 12., 1.);
}`;

// Chất kính: sáng tối của cảnh phía sau đọc thành các sắc xanh, chỉ giữ lại một phần màu thật
const TINT = `
uniform sampler2D uNhieu;
uniform vec2 uMan;
uniform float uPx, uTime, uDem;
const vec3 SANG = vec3(.2126, .7152, .0722);
vec3 nhuom(vec3 c, float giu) {
  float sang = dot(c, SANG);
  vec3 xanh = mix(mix(vec3(.01, .17, .46), vec3(.09, .48, .92), smoothstep(.02, .85, sang)), mix(vec3(.02, .12, .44), vec3(.12, .43, .95), smoothstep(.0, .7, sang)), uDem);
  return mix(xanh, c, giu);
}
float anhNuoc(vec2 at) {
  vec2 luoi = at / (uPx * 640.);
  return textureLod(uNhieu, luoi + vec2(uTime * .009, -uTime * .006), 2.2).a * textureLod(uNhieu, luoi * 1.37 - vec2(uTime * .007, uTime * .004), 2.2).a;
}
// Ánh nước lay nhẹ trong lòng kính, sáng hơn ở phía trên. Chỗ nền quá sáng (cát, mây, bọt sóng) thì nén lại để chữ trắng luôn rõ
vec3 longKinh(vec3 c, float anh, float cao, float dac, float tran) {
  c = mix(c, mix(vec3(.02, .2, .58), vec3(.015, .1, .38), uDem), dac);
  c += vec3(.2, .66, 1.) * (anh * mix(.2, .13, uDem) * (1. - dac * .6) + .08 * cao * cao);
  float sang = dot(c, SANG);
  return sang > tran ? c * (tran + .15 * (1. - exp(-(sang - tran) / .15))) / sang : c;
}`;
// Nhuộm sẵn màu kính lên hình đã mờ; vệt ánh nước để riêng ở kênh thứ tư
const DYE = `${HEAD}${TINT}
void main() { mau = vec4(nhuom(texture(uAnh, vUv).rgb, .17), anhNuoc(vUv * uMan)); }`;

// Lưới của một tấm: các ô viền quanh và ô lòng ở giữa. Mặt kính đang gợn thì các ô viền ôm trọn cả tấm.
const COPY = `${HEAD}void main() { mau = vec4(texelFetch(uAnh, ivec2(gl_FragCoord.xy), 0).rgb, 1.); }`;
/* Làm mịn mép cho hình vẽ không khử răng cưa: chỗ sáng tối đổi gắt thì trộn dọc theo mép */
const EDGE = `${HEAD}
const vec3 SANG = vec3(.299, .587, .114);
void main() {
  vec3 giua = texture(uAnh, vUv).rgb;
  float m = dot(giua, SANG);
  vec4 g = vec4(dot(texture(uAnh, vUv + vec2(-uO.x, uO.y)).rgb, SANG), dot(texture(uAnh, vUv + uO).rgb, SANG), dot(texture(uAnh, vUv - uO).rgb, SANG), dot(texture(uAnh, vUv + vec2(uO.x, -uO.y)).rgb, SANG));
  float thap = min(m, min(min(g.x, g.y), min(g.z, g.w))), cao = max(m, max(max(g.x, g.y), max(g.z, g.w)));
  mau = vec4(giua, 1.);
  if (cao - thap < max(.05, cao * .14)) return;
  vec2 huong = vec2(-(g.x + g.y) + (g.z + g.w), (g.x + g.z) - (g.y + g.w));
  float bot = max((g.x + g.y + g.z + g.w) * .03125, .0078125);
  huong = clamp(huong / (min(abs(huong.x), abs(huong.y)) + bot), -8., 8.) * uO;
  vec3 a = .5 * (texture(uAnh, vUv - huong / 6.).rgb + texture(uAnh, vUv + huong / 6.).rgb);
  vec3 b = a * .5 + .25 * (texture(uAnh, vUv - huong * .5).rgb + texture(uAnh, vUv + huong * .5).rgb);
  float l = dot(b, SANG);
  mau.rgb = l < thap || l > cao ? a : b;
}`;
const PANE_V = `
in vec2 position;
in vec4 aKhung, aDang, aThem;
uniform vec2 uMan;
uniform float uPx;
out vec2 vP;
flat out vec4 vKhung, vDang, vThem;
void main() {
  vec2 trong = aThem.w > .5 ? vec2(0.) : max(aKhung.zw - aDang.x - 1., 0.);
  vP = sign(position) * mix(trong, aKhung.zw + ${VIEN.toFixed(1)} * uPx, step(1.5, abs(position)));
  vKhung = aKhung; vDang = aDang; vThem = aThem;
  gl_Position = vec4((aKhung.xy + vP) / uMan * 2. - 1., 0., 1.);
}`;
const PANE_HEAD = `
precision highp float;
in vec2 vP;
flat in vec4 vKhung, vDang, vThem;   // tâm, nửa bề · bo góc, độ hiện, tuổi (giây), bề vát · bẻ cong, bề dày, độ đặc, đang gợn
out vec4 mau;
uniform vec3 uTro;                   // con trỏ: vị trí, độ sáng
${TINT}
float quang(vec2 at) { at -= uTro.xy; return exp(-dot(at, at) / (2. * 210. * 210. * uPx * uPx)) * uTro.z; }`;
// Lòng kính phẳng
const CORE_F = `${PANE_HEAD}
uniform sampler2D uLong;
void main() {
  vec2 at = vKhung.xy + vP;
  vec4 san = texture(uLong, at / uMan);
  vec3 c = longKinh(san.rgb, san.a, smoothstep(-vKhung.w, vKhung.w, vP.y), vThem.z, .28);
  mau = vec4(c + vec3(.25, .72, 1.) * quang(at) * .1, 1.) * vDang.y;
}`;
// Mép vát, cạnh dày, bóng đổ, gợn nước
const PANE_F = `${PANE_HEAD}
uniform sampler2D uCanh, uMo;
uniform vec4 uGon;                   // gợn nước chỗ vừa bấm: vị trí, bán kính, độ mạnh
uniform vec3 uVienSang, uTroi;

float khung(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return min(max(q.x, q.y), 0.) + length(max(q, 0.)) - r; }
vec3 canh(vec2 p) { return texture(uCanh, p / uMan).rgb; }
vec3 mo(vec2 p) { return texture(uMo, p / uMan).rgb; }

void main() {
  vec2 b = vKhung.zw, p = vP, at = vKhung.xy + p;
  float r = vDang.x, d = khung(p, b, r), day = vThem.y;
  // Cạnh dưới của tấm kính: cùng hình, tụt xuống đúng bề dày
  float canhDuoi = khung(p + vec2(0., day), b, r);
  // Bóng đổ: lùi xuống dưới, tan dần; giữa bóng có chút sáng xanh lọt qua kính
  float xa = max(khung(p + vec2(0., day + 20. * uPx), b, r), 0.) / (30. * uPx);
  float bong = exp(-xa * xa * 1.3) * .5;
  vec3 mauBong = mix(vec3(.01, .07, .25), vec3(.05, .55, .8), exp(-xa * 2.4) * .24);
  if (min(d, canhDuoi) > 1.5 * uPx) {
    if (bong < .004) discard;
    mau = vec4(mauBong * bong, bong) * vDang.y;
    return;
  }

  vec2 q = abs(p) - b + r, n = q.x > 0. && q.y > 0. ? normalize(q) : q.x > q.y ? vec2(1., 0.) : vec2(0., 1.);
  n *= vec2(p.x < 0. ? -1. : 1., p.y < 0. ? -1. : 1.);
  float x = clamp(1. + d / vDang.w, 0., 1.), cong = 1. - sqrt(max(0., 1. - x * x));
  vec2 lech = -n * cong * vThem.x;

  // Gợn nước chạy qua mặt kính: lúc tấm kính vừa bung ra, và ở chỗ vừa bấm
  float tuoi = vDang.z, song = 0.;
  vec2 tam = vec2(0., b.y * .35), huong = p - tam;
  float cach = length(huong), vong = cach - tuoi * 1500. * uPx, rong = 70. * uPx;
  float manh = exp(-vong * vong / (2. * rong * rong)) * max(0., 1. - tuoi / 1.5);
  song += manh;
  lech += huong / max(cach, 1.) * sin(vong / (26. * uPx)) * manh * 20. * uPx;
  huong = at - uGon.xy; cach = length(huong); vong = cach - uGon.z; rong = 26. * uPx;
  manh = exp(-vong * vong / (2. * rong * rong)) * uGon.w;
  song += manh;
  lech += huong / max(cach, 1.) * sin(vong / (11. * uPx)) * manh * 15. * uPx;

  vec3 c = mo(at + lech);
  float net = max(smoothstep(.12, .85, x) * .92, min(song, 1.) * .45);
  if (net > .01) {
    // Sát mép, nhiều điểm của cảnh dồn vào một điểm của kính: đọc rải bốn chỗ rồi gộp, kẻo đèn và nắng trên nước vỡ thành lốm đốm
    vec2 tach = n * (cong * vThem.x * .09 + .33 * min(x / sqrt(1.03 - x * x) * vThem.x / vDang.w, 9.) * uPx);
    vec3 a1 = canh(at + lech - tach * 1.5), a2 = canh(at + lech - tach * .5), a3 = canh(at + lech + tach * .5), a4 = canh(at + lech + tach * 1.5);
    c = mix(c, vec3((a1.r + a2.r) * .5, (a2.g + a3.g) * .5, (a3.b + a4.b) * .5), net * (1. - .4 * smoothstep(.8, 1., x)));
  }
  c = longKinh(nhuom(c, .17 + .43 * cong), anhNuoc(at), smoothstep(-b.y, b.y, p.y), vThem.z * (1. - cong), mix(.28, .54, cong));

  // Mép vát soi bầu trời, rồi viền sáng mảnh: sáng nhất phía mặt trời, sáng lại lần nữa ở góc đối diện
  c = mix(c, mo(at + n * 190. * uPx) * .55 + uTroi * .5, pow(x, 3.) * .34);
  vec2 nang = normalize(vec2(-.52, .85));
  float k1 = max(dot(n, nang), 0.), k2 = max(-dot(n, nang), 0.);
  float vien = smoothstep(-2.3 * uPx, -.5 * uPx, d), trong = smoothstep(.0, .55, x) * (1. - smoothstep(.55, 1., x));
  float gan = quang(at);
  c = mix(c, c * vec3(.5, .78, 1.02) + vec3(0., .02, .07), .55 * trong * (1. - k1 * .7));
  c += uVienSang * (pow(x, 7.) * (.1 + .46 * k1 * k1 + .2 * k2 * k2) + vien * (.26 + .8 * k1 * k1 * k1 + .42 * pow(k2, 4.) + gan * .9));
  c += vec3(.25, .72, 1.) * gan * (.1 + .22 * x);
  // Vệt sáng quét chéo một lần khi tấm kính hiện ra; đầu sóng cũng ánh lên
  float cheo = (p.x + p.y * .7) / (b.x + b.y * .7), quet = tuoi * 2.3 - 1.5;
  c += uVienSang * exp(-pow((cheo - quet) * 7., 2.)) * .2 * step(tuoi, 1.6);
  c += vec3(.5, .9, 1.) * song * .1;

  // Cạnh dày phía dưới: cảnh bị bẻ mạnh, sáng ở hai đường gờ
  float mat = smoothstep(.7 * uPx, -.7 * uPx, d);
  if (mat < 1.) {
    float sau = clamp(-canhDuoi / max(day, 1.), 0., 1.);                       // 1: sát mặt trước, 0: sát đáy
    vec2 sat = at + vec2(0., 46. * uPx) * (1.2 - sau);
    vec3 day3 = (canh(sat) + canh(sat + vec2(1.6, 2.6) * uPx) + canh(sat + vec2(-1.6, -2.6) * uPx)) * vec3(.42, .78, 1.) * .27 + vec3(.02, .1, .2);
    day3 = mix(day3, vec3(.55, .93, 1.), smoothstep(.62, 1., sau) * .5 + smoothstep(.34, 0., sau) * .42);
    c = mix(day3, c, mat);
  }
  float phu = max(mat, smoothstep(.7 * uPx, -.7 * uPx, canhDuoi));
  mau = vec4(mix(mauBong * bong, c, phu), phu + bong * (1. - phu)) * vDang.y;
}`;

export function createGlass(renderer, look) {
  const gl = renderer.getContext(), state = renderer.state;
  const eye = new THREE.Camera(), flat = new THREE.Scene(), stage = new THREE.Scene();
  const raw = (vertexShader, fragmentShader, uniforms, more) => new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3, vertexShader, fragmentShader, uniforms, depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.NoBlending, ...more,
  });
  const triangle = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 3, -1, -1, 3]), 2));
  triangle.boundingSphere = new THREE.Sphere();
  const pass = (f, more) => raw(FULL, f, { uAnh: { value: null }, uO: { value: new THREE.Vector2() }, ...more });
  const quarter = pass(QUARTER), down = pass(DOWN), up = pass(UP), edge = pass(EDGE), copy = pass(COPY);
  const sheet = new THREE.Mesh(triangle, quarter);
  sheet.frustumCulled = false;
  flat.add(sheet);

  /* Mặt riêng để vẽ cảnh 3D. Vẽ thẳng lên màn hình rồi chụp lại thì card đồ hoạ phải khử răng cưa hai lượt, máy yếu hụt hơi ngay.
     Khung hình của trang không có kênh trong suốt nên các mặt này cũng phải là RGB.
     Mỗi nấc vẽ của world3d-scene.js (step) có một mặt riêng vừa khít: net là độ nét; mau là số lần lấy mẫu để khử răng cưa;
     loc là lọc mịn mép sau khi vẽ (nhẹ hơn lấy mẫu nhiều lần, dùng lúc trang đang trôi). */
  const rooms = new Map();
  let width = 0, height = 0, room = null, W = 1, H = 1;
  function makeRoom({ net, mau, loc }) {
    const w = Math.round(width * net), h = Math.round(height * net), many = Math.min(mau, gl.getParameter(gl.MAX_SAMPLES));
    renderer.setRenderTarget(null);
    const r = { w, h, loc, kept: false, handle: gl.createTexture(), shot: new THREE.Texture(), still: gl.createFramebuffer(), open: null, paint: null, depth: null };
    state.activeTexture(gl.TEXTURE0);
    state.bindTexture(gl.TEXTURE_2D, r.handle);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGB8, w, h);
    for (const [name, value] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, name, value);
    Object.assign(renderer.properties.get(r.shot), { __webglInit: true, __webglTexture: r.handle });
    const buffer = (format, slot) => {
      const b = gl.createRenderbuffer();
      gl.bindRenderbuffer(gl.RENDERBUFFER, b);
      if (many) gl.renderbufferStorageMultisample(gl.RENDERBUFFER, many, format, w, h);
      else gl.renderbufferStorage(gl.RENDERBUFFER, format, w, h);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, slot, gl.RENDERBUFFER, b);
      return b;
    };
    gl.bindFramebuffer(gl.FRAMEBUFFER, r.still);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, r.handle, 0);
    r.open = r.still;
    if (many) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, r.open = gl.createFramebuffer());
      r.paint = buffer(gl.RGB8, gl.COLOR_ATTACHMENT0);
    }
    r.depth = buffer(gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT);
    gl.bindRenderbuffer(gl.RENDERBUFFER, null);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('Không tạo được mặt vẽ cho lớp kính');
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    r.stand = new THREE.WebGLRenderTarget(w, h, { depthBuffer: false, colorSpace: THREE.SRGBColorSpace });
    r.stand.isXRRenderTarget = true;        // three.js: tô màu y như khi vẽ thẳng lên màn hình
    renderer.properties.get(r.stand).__webglFramebuffer = r.open;
    r.soft = [4, 8, 16, 8, 4, 4].map(n => new THREE.WebGLRenderTarget(Math.max(2, Math.ceil(w / n)), Math.max(2, Math.ceil(h / n)), { depthBuffer: false }));
    return r;
  }
  function freeRoom(r) {
    for (const f of new Set([r.open, r.still])) gl.deleteFramebuffer(f);
    for (const b of [r.paint, r.depth]) if (b) gl.deleteRenderbuffer(b);
    gl.deleteTexture(r.handle);
    for (const t of r.soft) t.dispose();
  }
  function freeAll() {
    renderer.setRenderTarget(null);
    for (const r of rooms.values()) freeRoom(r);
    rooms.clear();
    room = null;
  }
  function resize(w, h) {
    if (w === width && h === height) return;
    freeAll();
    width = w; height = h;
  }
  /* Bắt đầu một hình: cảnh vẽ vào mặt riêng. Phim chỉ vẽ dải giữa hai vệt đen (band: từ đâu, cao bao nhiêu, tính theo phần màn hình). */
  function begin(step, band) {
    room = rooms.get(step);
    if (!room) {
      // Giữ mặt cho lúc đứng yên và một mặt cho lúc chuyển động, còn lại trả bộ nhớ
      for (const [k, r] of rooms) if (!k.nghi && !step.nghi) { freeRoom(r); rooms.delete(k); }
      rooms.set(step, room = makeRoom(step));
    }
    W = room.w; H = room.h;
    room.kept = false;
    const { stand } = room;
    stand.viewport.set(0, 0, W, H);
    stand.scissorTest = Boolean(band);
    if (band) stand.scissor.set(0, Math.floor(band[0] * H), W, Math.ceil(band[1] * H));
    renderer.setRenderTarget(stand);
    renderer.autoClearColor = false;        // bầu trời phủ kín hình rồi, khỏi tô nền trước
  }
  const blit = (from, to) => {
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, from);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, to);
    gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.NEAREST);
  };
  /* Đưa ảnh đã giữ lên màn hình, có lọc mịn mép nếu nấc vẽ cần. Phải vẽ, đừng chép (blitFramebuffer) thẳng ra màn hình: trình duyệt
     không coi lệnh chép là một lượt vẽ nên tới lượt vẽ sau nó mới xoá khung cũ, cảnh vừa chép thành đen. */
  function show() {
    const clear = renderer.autoClear;
    renderer.autoClear = false;
    sheet.material = room.loc ? edge : copy;
    sheet.material.uniforms.uAnh.value = room.shot;
    sheet.material.uniforms.uO.value.set(1 / W, 1 / H);
    renderer.render(flat, eye);
    renderer.autoClear = clear;
  }
  /* Vẽ xong cảnh: gộp các lần lấy mẫu thành một ảnh giữ lại (các tấm kính đọc ảnh này), rồi đưa lên màn hình */
  function present() {
    const { open, still } = room;
    if (open !== still) blit(open, still);
    gl.bindFramebuffer(gl.FRAMEBUFFER, open);      // trả về đúng chỗ three.js đang nhớ
    renderer.setRenderTarget(null);
    renderer.autoClearColor = true;
    room.kept = true;
    show();
  }
  const u = {
    uCanh: { value: null }, uMo: { value: null }, uLong: { value: null }, uNhieu: look.noise, uMan: { value: new THREE.Vector2(1, 1) }, uPx: { value: 1 },
    uTime: look.time, uDem: { value: 0 }, uTro: { value: new THREE.Vector3() }, uGon: { value: new THREE.Vector4() },
    uVienSang: { value: new THREE.Vector3(1, 1, 1) }, uTroi: { value: new THREE.Vector3(.6, .9, 1) },
  };
  const { uNhieu, uMan, uPx, uTime, uDem } = u, dye = pass(DYE, { uNhieu, uMan, uPx, uTime, uDem });
  const over = { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };
  const rimSkin = raw(PANE_V, PANE_F, u, over), coreSkin = raw(PANE_V, CORE_F, u, over);
  /* Mỗi tấm là lưới 3×3 ô: tám ô viền tô kỹ, ô lòng tô nhanh. Các khung trên trang vẽ chung một lượt, mỗi cửa sổ thêm một lượt
     để tấm mở sau nằm trên tấm mở trước. */
  const rim = [], core = [], line = [-2, -1, 1, 2];
  for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) {
    const x0 = line[i], x1 = line[i + 1], y0 = line[j], y1 = line[j + 1];
    (i === 1 && j === 1 ? core : rim).push(x0, y0, x1, y0, x1, y1, x0, y0, x1, y1, x0, y1);
  }
  const rimShape = new THREE.BufferAttribute(new Float32Array(rim), 2), coreShape = new THREE.BufferAttribute(new Float32Array(core), 2);
  const layers = [MAX, 1, 1, 1].map(max => {
    const data = [0, 1, 2].map(() => new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4).setUsage(THREE.DynamicDrawUsage));
    const parts = [[rimShape, rimSkin], [coreShape, coreSkin]].map(([shape, skin]) => {
      const cells = new THREE.InstancedBufferGeometry();
      cells.setAttribute('position', shape).setAttribute('aKhung', data[0]).setAttribute('aDang', data[1]).setAttribute('aThem', data[2]);
      cells.boundingSphere = new THREE.Sphere();
      const mesh = new THREE.Mesh(cells, skin);
      mesh.frustumCulled = false;
      mesh.renderOrder = stage.children.length;
      stage.add(mesh);
      return mesh;
    });
    return { max, data, parts, n: 0 };
  });

  /* ---------------- Các khung trên trang */
  const known = new Map();
  let list = [], seenY = -1, inView = 0, busy = false;
  const zoneOf = el => el.closest('main > *') || el;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  function measure() {
    list = [];
    for (const spec of PANES) for (const el of document.querySelectorAll(spec.chon)) {
      let pane = known.get(el);
      if (!pane) {
        const zone = zoneOf(el), chain = [];
        for (let e = el; e && e !== document.body; e = e.parentElement) chain.push(getComputedStyle(e));
        known.set(el, pane = { el, spec, zone, chain, wide: 1, tall: 1, vw: 0, vt: 0, born: -1e6, from: null, shut: -1e6, open: false });
      }
      const z = pane.zone.getBoundingClientRect();
      pane.top = z.top + scrollY;
      pane.bottom = z.bottom + scrollY;
      pane.radius = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0;
      list.push(pane);
    }
  }
  // hieu-ung.js báo một khung vừa tới lượt hiện ra: giọt kính bung thành tấm
  const onBirth = event => {
    const pane = known.get(event.target);
    if (!pane) return;
    pane.wide = pane.tall = pane.vw = pane.vt = 0;
    pane.born = performance.now();
  };
  document.addEventListener('cv:kinh-bung', onBirth);
  // Cửa sổ vừa đóng còn mờ dần thêm một nhịp: tấm kính phải theo tới lúc tắt hẳn
  const onShut = event => { const pane = known.get(event.target); if (pane) { pane.shut = performance.now(); pane.open = false; } };
  document.addEventListener('close', onShut, true);

  /* ---------------- Con trỏ: quầng sáng đi theo, chỗ bấm thì gợn */
  const hand = { x: 0, y: 0, tx: 0, ty: 0, on: 0, want: 0 };
  const ring = { x: 0, y: 0, at: -1e6 };
  const onMove = event => {
    if (event.pointerType === 'touch') return;
    if (hand.on < .02) { hand.x = event.clientX; hand.y = event.clientY; }
    hand.tx = event.clientX; hand.ty = event.clientY; hand.want = 1;
  };
  const onLeave = () => { hand.want = 0; };
  const onDown = event => { ring.x = event.clientX; ring.y = event.clientY; ring.at = performance.now(); };
  addEventListener('pointermove', onMove, { passive: true });
  addEventListener('pointerdown', onDown, { passive: true });
  document.documentElement.addEventListener('pointerleave', onLeave);

  const spring = (pane, key, v, goal, dt, w, z) => {
    for (let left = dt; left > 0; left -= .008) {
      const h = Math.min(left, .008);
      pane[v] += ((goal - pane[key]) * w * w - 2 * z * w * pane[v]) * h;
      pane[key] += pane[v] * h;
    }
  };

  function blur() {
    const step = (material, from, w, h, to, size) => {
      material.uniforms.uAnh.value = from;
      material.uniforms.uO.value.set(size / w, size / h);
      sheet.material = material;
      renderer.setRenderTarget(to);
      renderer.render(flat, eye);
    };
    const [a, b, c, d, e, f] = room.soft;
    step(quarter, room.shot, W, H, a, 1);
    step(down, a.texture, a.width, a.height, b, .5);
    step(down, b.texture, b.width, b.height, c, .5);
    step(up, c.texture, c.width, c.height, d, .5);
    step(up, d.texture, d.width, d.height, e, .5);
    step(dye, e.texture, e.width, e.height, f, .5);
    renderer.setRenderTarget(null);
  }

  const gamma = v => Math.pow(clamp(v, 0, 1), 1 / 2.2);
  /* Cảnh vừa vẽ xong: đưa lên màn hình, có tấm kính nào thì vẽ kính lên trên.
     again: cảnh chưa vẽ lại, chỉ đặt kính vào chỗ mới của nó trên hình cảnh vừa rồi (nhẹ hơn nhiều) */
  let drawnAt = 0, deep = 0;
  function draw(now, view, dusk, again = false) {
    const y = scrollY, vh = view.h, px = W / view.w, wave = (now - ring.at) / 1000;
    const dt = clamp((now - drawnAt) / 1000, 0, .4);
    drawnAt = now;
    if (!again) deep = clamp(dusk, 0, 1);
    seenY = y;
    inView = 0; busy = false;
    let n = 0, windows = 0;
    for (const layer of layers) layer.n = 0;
    for (const pane of list) {
      if (pane.spec.cua) {
        const leaving = now - pane.shut < 420;
        if (!pane.el.open && !leaving) continue;
        if (leaving) busy = true;
        if (pane.el.open && !pane.open) {
          // Giọt kính nảy ra từ chỗ vừa bấm rồi lớn thành cửa sổ
          pane.open = true;
          if (!calm.matches) {
            pane.wide = pane.tall = pane.vw = pane.vt = 0;
            pane.born = now;
            pane.from = now - ring.at < 1600 ? { x: ring.x, y: ring.y } : { x: view.w / 2, y: vh * .86 };
          }
        }
      } else if (pane.bottom < y - 60 || pane.top > y + vh + 60) continue;
      inView++;
      let shown = 1;
      for (const style of pane.chain) shown *= +style.opacity;
      if (shown < .01) continue;
      const r = pane.el.getBoundingClientRect();
      // Lật sang ảnh khác khuôn: cửa sổ đang co giãn, kính phải đi theo từng khung hình
      if (pane.spec.cua) {
        if (Math.abs(r.width - pane.rw) > .5 || Math.abs(r.height - pane.rh) > .5) busy = true;
        pane.rw = r.width; pane.rh = r.height;
      }
      if (r.width < 4 || r.bottom < -VIEN || r.top > vh + VIEN) continue;
      let cx = r.left + r.width / 2, cy = r.top + r.height / 2, hw = r.width / 2, hh = r.height / 2;
      let round = Math.min(pane.radius, hw, hh);
      const age = (now - pane.born) / 1000;
      if (age < 2.4) {
        // Giọt kính nở ngang trước, dài ra sau, hơi quá đà rồi lắng lại
        busy = true;
        // Máy vẽ chậm thì mỗi khung bước dài hơn, kính vẫn nở xong đúng lúc chữ nổi lên
        spring(pane, 'wide', 'vw', 1, Math.min(dt, age), 9.5, .66);
        if (age > .1) spring(pane, 'tall', 'vt', 1, Math.min(dt, age - .1), 8, .7);
        const drop = Math.min(64, hw, hh), w = Math.max(0, pane.wide), t = Math.max(0, pane.tall);
        const startY = pane.from ? pane.from.y : Math.min(r.top + Math.min(120, hh), vh * .8);      // thanh mỏng thì bung ngay tại chỗ
        cy = startY + (cy - startY) * t;
        if (pane.from) cx = pane.from.x + (cx - pane.from.x) * w;
        hw = drop + (hw - drop) * w; hh = drop + (hh - drop) * t;
        round = Math.min(hw, hh, round + (drop * 2 - round) * Math.max(0, 1 - Math.min(w, t)));
        shown *= Math.min(1, age * 7);
      }
      const { vat, cong, day } = pane.spec, slim = Math.min(vat, hw, hh);
      // Mặt kính đang gợn (vừa bung ra, hoặc vừa bấm vào gần đó) thì tính kỹ cả tấm; lặng rồi thì chỉ tính kỹ phần mép
      const far = Math.hypot(Math.max(0, Math.abs(ring.x - cx) - hw), Math.max(0, Math.abs(ring.y - cy) - hh));
      const live = age < 1.62 || wave < .9 && far < wave * 520 + 90;
      const layer = layers[pane.spec.cua ? Math.min(++windows, layers.length - 1) : 0];
      if (layer.n >= layer.max) continue;
      const o = layer.n++ * 4, [box, form, extra] = layer.data;
      box.array.set([cx * px, H - cy * px, hw * px, hh * px], o);
      form.array.set([Math.max(round, slim) * px, shown, age, slim * px], o);
      extra.array.set([cong * px, day * px, pane.spec.dac || 0, live ? 1 : 0], o);
      n++;
    }
    // Con trỏ trôi theo tay, hơi trễ
    const ease = 1 - Math.exp(-dt * 11);
    hand.x += (hand.tx - hand.x) * ease; hand.y += (hand.ty - hand.y) * ease;
    hand.on += (hand.want - hand.on) * (1 - Math.exp(-dt * 5));
    if (Math.abs(hand.tx - hand.x) + Math.abs(hand.ty - hand.y) > .6 || Math.abs(hand.want - hand.on) > .01 || wave < .9) busy = n > 0;
    if (again) show(); else present();
    if (!n) return;

    for (const { data, parts, n } of layers) {
      if (n) for (const a of data) a.needsUpdate = true;
      for (const mesh of parts) { mesh.visible = n > 0; mesh.geometry.instanceCount = n; }
    }
    u.uMan.value.set(W, H);
    u.uPx.value = px;
    u.uDem.value = deep;
    u.uCanh.value = room.shot;
    u.uMo.value = room.soft[4].texture;
    u.uLong.value = room.soft[5].texture;
    u.uTro.value.set(hand.x * px, H - hand.y * px, hand.on);
    u.uGon.value.set(ring.x * px, H - ring.y * px, wave * 520 * px, wave < .9 ? (1 - wave / .9) ** 2 : 0);
    const { edge, low } = look;
    u.uVienSang.value.set(.72 + .28 * gamma(edge.value.r), .84 + .16 * gamma(edge.value.g), 1);
    u.uTroi.value.set(gamma(low.value.r), gamma(low.value.g), gamma(low.value.b));
    const clear = renderer.autoClear;
    renderer.autoClear = false;
    if (!again) blur();
    renderer.render(stage, eye);
    renderer.autoClear = clear;
  }

  return {
    resize, measure, begin, present, draw,
    /* Vẽ nháp một lần lúc chưa ai thấy, để lúc tấm kính đầu tiên hiện ra không bị khựng. Gọi sau khi đã vẽ và present(). */
    async warm() {
      const [{ data, parts }] = layers;
      for (const mesh of stage.children) mesh.visible = false;
      for (const mesh of parts) { mesh.visible = true; mesh.geometry.instanceCount = 1; }
      data[0].array.set([2, 2, 1, 1]); data[1].array.set([1, 0, 9, 1]); data[2].array.set([1, 1, 0, 0]);
      renderer.setRenderTarget(room.soft[0]);
      for (const material of [quarter, down, up, dye, edge, copy]) { sheet.material = material; await renderer.compileAsync(flat, eye); renderer.setRenderTarget(room.soft[0]); }
      renderer.setRenderTarget(null);
      await renderer.compileAsync(stage, eye);
      const clear = renderer.autoClear;
      renderer.autoClear = false;
      u.uCanh.value = room.shot; u.uMo.value = room.soft[4].texture; u.uLong.value = room.soft[5].texture;
      blur();
      renderer.render(stage, eye);
      renderer.autoClear = clear;
    },
    redraw(now, view) {
      if (!room?.kept) return false;
      draw(now, view, 0, true);
      return true;
    },
    // Trang vừa trôi, hoặc kính đang động đậy: khung hình này phải vẽ lại để kính đi cùng chữ
    get stale() { return inView > 0 && (busy || scrollY !== seenY); },
    get inView() { return inView; },
    nudge: () => inView > 0 && (Math.abs(hand.tx - hand.x) + Math.abs(hand.ty - hand.y) > .6 || performance.now() - ring.at < 900),
    dispose() {
      document.removeEventListener('cv:kinh-bung', onBirth);
      document.removeEventListener('close', onShut, true);
      removeEventListener('pointermove', onMove);
      removeEventListener('pointerdown', onDown);
      document.documentElement.removeEventListener('pointerleave', onLeave);
      freeAll();
    },
  };
}
