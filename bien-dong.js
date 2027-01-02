/* CHẠM CỬA VIỆT · Mặt biển ở chân màn mở đầu
 *
 * Nửa trái của ảnh phi lao vốn là phần nối thêm: một dải sóng đứng yên và một khoảng cát trống. Tệp này vẽ đè lên đó
 * một vùng nước xanh ngọc đang động: sóng lừng đi vào bờ, nước liếm lên cát rồi rút, để lại bọt và cát ướt.
 *   - Nước chỉ phủ nửa trái và men theo mũi cát có hàng phi lao; biển thật, cây, thuyền ở nửa phải giữ nguyên.
 *   - Một canvas WebGL nhỏ ở đáy ảnh, 30 hình một giây, chỉ chạy khi đầu trang đang đứng yên trên màn hình.
 *   - Lúc cuộn, mặt nước dừng lại và ngả xuống cùng tấm ảnh (mo-man.css: lớp .mat-bien dùng chung chuyển động mo-tam).
 *   - Giảm chuyển động: chỉ vẽ một hình tĩnh. Điện thoại, máy không có WebGL: giữ nguyên ảnh.
 */
(() => {
  'use strict';
  const hero = document.querySelector('.hero.hero-v2');
  const frame = hero?.querySelector('.cover-frame'), photo = hero?.querySelector('.hero-photo');
  if (!frame || !photo || !matchMedia('(min-width: 901px) and (pointer: fine)').matches || navigator.connection?.saveData) return;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const HORIZON = 1499, TOP = HORIZON - 4;       // đường chân trời trong ảnh gốc 4000 × 1800

  const VERTEX = '#version 300 es\nvoid main(){ vec2 p = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1.; gl_Position = vec4(p, 0., 1.); }';
  const FRAGMENT = `#version 300 es
precision highp float;
uniform vec3 uAnh;                                // góc trên trái của canvas trong ảnh gốc, số px ảnh gốc ứng với một px canvas
uniform vec2 uCo;
uniform float uGio;
uniform sampler2D uVan;                           // vân sóng tính sẵn: đỏ gợn thưa, lục gợn nhiều tầng, lam lưới bọt, đục gợn dày
out vec4 mau;
float gon(vec2 p) { return texture(uVan, p / 16.).r; }
float nhieu(vec2 p) { return texture(uVan, p / 8.).g; }
float luoi(vec2 p) { return texture(uVan, p / 12.).b; }
// Mép nước lặng: bờ phải của vùng nước ứng với mỗi hàng ngang của ảnh
float bo(float y) { float k = clamp((1800. - y) / 232., 0., 1.); return 1800. + 250. * k + 760. * pow(k, 3.2); }

void main() {
  vec2 p = uAnh.xy + vec2(gl_FragCoord.x, uCo.y - gl_FragCoord.y) * uAnh.z;
  float dy = p.y - ${HORIZON}., phai = 1. - smoothstep(2240., 2760., p.x - (p.y - 1560.) * .9);      // bên phải nhường chỗ cho biển thật
  if (dy < 0. || phai <= 0.) { mau = vec4(0); return; }
  float sau = max(dy, 1.2), xa = 900. / sau;                     // khoảng cách tới người xem
  vec2 w = vec2((p.x - 2000.) / sau, xa);                        // chỗ này trên mặt biển
  float net = smoothstep(5., 70., dy);                          // càng xa càng ít chi tiết, khỏi lấm tấm
  float d = (bo(p.y) - p.x) / sau;                               // cách mép nước lặng bao xa (dương: dưới nước)
  float doc = xa * .9 + w.x * .25;                               // đi dọc theo bờ
  float vien = fwidth(d) * 1.2 + .004;

  // Nước liếm lên cát: ba đợt so le, mỗi đợt một hình khác
  float muc = d + .05 * sin(uGio * .9 + doc * 1.3), rut = 0., mep = 1e3, bot = 0., uot = 0.;
  if (d < 2.4) {
    vec2 le = textureLod(uVan, vec2(doc * .55, 3.3) / 16., 0.).rg;
    for (int i = 0; i < 3; i++) {
      float lech = (i == 0 ? le.x : i == 1 ? le.y : 1. - le.x) * .32, nhip = uGio / 8.4 + float(i) / 3. + lech, ky = floor(nhip), pha = nhip - ky;
      float len = pha < .3 ? sin(pha / .3 * 1.5708) : pow(max(0., cos((pha - .3) / .7 * 1.5708)), 1.25);
      float to = textureLod(uVan, vec2(doc * 1.25 + ky * 3.17, ky * 1.9 + float(i) * 5.) / 16., 0.).r;
      vec2 nho = textureLod(uVan, vec2(doc * 7., ky * 1.7 + float(i) * 3.) / 16., 0.).ra;
      float hinh = .28 + .72 * to + .1 * nho.x + .035 * nho.y;
      float toi = .92 * hinh * len - .05, tu = d + toi;
      muc = max(muc, tu);
      float moi = 1. - smoothstep(.3, .95, pha), trong_ = step(0., tu);      // bọt mới thì trắng, rút ra thì tan
      bot = max(bot, moi * exp(-max(tu, 0.) * 17.) * trong_);
      rut = max(rut, moi * exp(-max(tu, 0.) * 2.6) * trong_);
      uot = max(uot, smoothstep(-.03, .16, d + .92 * hinh * max(len, smoothstep(1.3, .3, pha) * .97)) * smoothstep(1.02, .6, pha));
      mep = min(mep, abs(tu));
    }
  }
  float nuoc = smoothstep(0., vien, muc), sauNuoc = max(d, 0.);

  // Màu nước: trong ở chỗ cạn, ngọc, rồi xanh thẳm ra xa
  float q = 1. - exp(-sauNuoc * .62);
  vec3 can = vec3(.50, .93, .93), ngoc = vec3(.09, .74, .88), tham = vec3(.04, .42, .82), khoi = vec3(.12, .40, .74);
  vec3 c = mix(can, ngoc, smoothstep(0., .42, q));
  c = mix(c, tham, smoothstep(.36, .97, q));
  c = mix(c, khoi, smoothstep(44., 8., dy));

  // Sóng lừng đi vào bờ: lưng sóng sáng, chân sóng tối, ngọn vỡ thành bọt
  float cong = gon(vec2(doc * .35, uGio * .05)) * 1.3, u = sauNuoc * .78 + cong + uGio * .16, lung = .5 + .5 * cos(6.2832 * u);
  float vung = smoothstep(.15, .9, sauNuoc) * smoothstep(.42, .10, fwidth(u));        // sóng dày hơn một px thì thôi, khỏi thành vằn
  float gonNho = (nhieu(w * vec2(2.3, 3.4) + vec2(uGio * .16, uGio * .22)) - .47) * smoothstep(50., 140., dy);
  float gonVua = (nhieu(w * vec2(.8, 1.3) - vec2(uGio * .07, 0.)) - .47) * smoothstep(20., 80., dy);
  float gonXa = gon(vec2(p.x * .006 + uGio * .10, dy * .55 - uGio * .16)) + gon(vec2(p.x * .017 - uGio * .16, dy * .9 + uGio * .12)) - 1.;     // vệt dài ngoài khơi
  c += (pow(lung, 5.) * .20 - pow(1. - lung, 3.) * .07) * vung;
  c += (gonNho * .38 + gonVua * .28) * smoothstep(0., .3, sauNuoc + .12) + gonXa * .055 * smoothstep(110., 30., dy);
  float dot_ = floor(u + .5), song = pow(lung, 9.) * vung * smoothstep(7., 2.4, sauNuoc) * smoothstep(.50, .74, textureLod(uVan, vec2(doc * .85 + dot_ * 3.7, dot_ * 1.3) / 16., 0.).r);

  // Nắng: vân sáng dưới đáy chỗ cạn, lấp lánh trên mặt
  vec2 day = w * vec2(3.4, 4.2) + gonVua * 1.8;
  float van = luoi(day + uGio * vec2(.17, .11)) + luoi(day * 1.21 + 4.7 - uGio * vec2(.13, .19));
  c += smoothstep(.34, .04, van) * .34 * net * (1. - q) * smoothstep(.02, .22, sauNuoc);
  vec2 hat = vec2(p.x * .05, pow(dy, .62) * 2.6);               // hạt nắng giữ cỡ vừa mắt ở mọi khoảng cách, dồn về phía mặt trời
  float lap = gon(hat * vec2(1., 1.9) + uGio * vec2(.5, .9)) * gon(hat * vec2(1.7, 1.2) - uGio * vec2(.7, .5));
  float nang = .25 + .75 * smoothstep(1500., 300., abs(p.x - 1500. - dy * 1.2));
  c += smoothstep(.50, .78, lap) * (.30 + .9 * pow(lung, 3.)) * nang * smoothstep(8., 40., dy) * smoothstep(.3, 1.2, sauNuoc);

  // Bọt: mép trắng, lưới bọt tan dần phía sau
  float lo = smoothstep(.34, .03, luoi(w * vec2(5.2, 6.4) + vec2(0., uGio * .12) + gonNho * 1.4));
  float trang = clamp(bot * (1.02 + .5 * gonNho) + rut * lo * .66 + song * (.35 + lo * .75), 0., 1.);
  trang *= mix(.55, 1., net);

  float a = mix(.38, 1., smoothstep(0., .30, q));                // chỗ cạn nhìn thấy cát
  c = mix(vec3(.74, .95, .97), c, smoothstep(0., .10, sauNuoc)); // màng nước mỏng trên cát phản chiếu trời
  c = mix(c, vec3(1), trang);
  a = max(a, trang) * nuoc;
  // Cát ướt và bóng mảnh dưới mép nước
  float am = (uot * .22 + exp(-mep * 26.) * .10) * (1. - nuoc) * (1. - a);
  mau = vec4(c * a + vec3(.20, .30, .36) * am, a + am) * phai * smoothstep(0., 3., dy);
}`;

  // Vân sóng: một tấm 256 × 256 lặp lại được, tính một lần. Vẽ từng hình chỉ còn việc tra tấm này nên card đồ hoạ yếu vẫn theo kịp.
  function grain(size = 256) {
    let seed = 20270101;
    const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    const field = n => Float32Array.from({ length: n * n }, rand), ease = t => t * t * (3 - 2 * t);
    const wave = (cells, n, x, y) => {
      const i = Math.floor(x), j = Math.floor(y), a = ease(x - i), b = ease(y - j), at = (p, q) => cells[(q % n) * n + p % n];
      return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b;
    };
    const wide = field(16), dense = field(64), layers = [8, 16, 32, 64].map(n => [field(n), n]), webX = field(12), webY = field(12), out = new Uint8Array(size * size * 4);
    for (let y = 0, k = 0; y < size; y++) for (let x = 0; x < size; x++, k += 4) {
      const u = x / size, v = y / size;
      let sum = 0, part = 0.5, near = 9, next = 9;
      for (const [cells, n] of layers) { sum += part * wave(cells, n, u * n, v * n); part /= 2; }
      const gx = u * 12, gy = v * 12, ci = Math.floor(gx), cj = Math.floor(gy);
      for (let j = cj - 1; j <= cj + 1; j++) for (let i = ci - 1; i <= ci + 1; i++) {
        const cell = ((j + 12) % 12) * 12 + (i + 12) % 12, far = Math.hypot(i + 0.1 + 0.8 * webX[cell] - gx, j + 0.1 + 0.8 * webY[cell] - gy);
        if (far < near) { next = near; near = far; } else if (far < next) next = far;
      }
      out[k] = 255 * wave(wide, 16, u * 16, v * 16);
      out[k + 1] = 255 * sum;
      out[k + 2] = 255 * Math.min(1, next - near);
      out[k + 3] = 255 * wave(dense, 64, u * 64, v * 64);
    }
    return out;
  }

  const shelf = document.createElement('div');
  shelf.className = 'mat-bien';
  shelf.setAttribute('aria-hidden', 'true');
  const canvas = document.createElement('canvas');
  shelf.append(canvas);
  let gl = null, place = null, last = 0, clock = 7.5, frameId = 0, seen = true;

  function start() {
    gl = canvas.getContext('webgl2', { alpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'low-power', failIfMajorPerformanceCaveat: true });
    if (!gl) return;
    const program = gl.createProgram();
    for (const [type, text] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, text);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    const parallel = gl.getExtension('KHR_parallel_shader_compile');
    const ready = () => {                         // chờ card đồ hoạ dịch xong, không bắt trang đứng đợi
      if (parallel && !gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR)) { setTimeout(ready, 60); return; }
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { console.warn('Mặt biển đầu trang:', gl.getProgramInfoLog(program) || gl.getError()); return; }
      gl.useProgram(program);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 256, 256, 0, gl.RGBA, gl.UNSIGNED_BYTE, grain());
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      const slant = gl.getExtension('EXT_texture_filter_anisotropic');       // mặt nước nhìn rất xiên: lọc theo hướng cho khỏi nhòe
      if (slant) gl.texParameteri(gl.TEXTURE_2D, slant.TEXTURE_MAX_ANISOTROPY_EXT, 4);
      place = { photo: gl.getUniformLocation(program, 'uAnh'), size: gl.getUniformLocation(program, 'uCo'), time: gl.getUniformLocation(program, 'uGio') };
      (frame.querySelector('.mo-tam-sach') || frame.querySelector('.cover-image')).after(shelf);
      measure();
      const size = new ResizeObserver(measure);
      size.observe(hero);
      size.observe(photo);                        // ảnh được đặt lại theo bề rộng tên trang
      new MutationObserver(measure).observe(photo, { attributes: true, attributeFilter: ['style', 'class'] });
      new IntersectionObserver(entries => { seen = entries.at(-1).isIntersecting; wake(); }).observe(hero);
      for (const [target, type] of [[window, 'scroll'], [document, 'visibilitychange']]) target.addEventListener(type, wake, { passive: true });
      calm.addEventListener('change', wake);
      draw();
      shelf.classList.add('co-song');
      wake();
    };
    ready();
  }

  let map = null;
  function measure() {
    if (!photo.classList.contains('is-placed')) { shelf.hidden = true; map = null; return; }
    const W = hero.offsetWidth, H = hero.offsetHeight, s = photo.offsetWidth / 4000, left = photo.offsetLeft, top = H - 1800 * s + TOP * s;
    shelf.hidden = false;
    shelf.style.setProperty('--bien-tren', `${top.toFixed(1)}px`);
    shelf.style.height = `${(H - top).toFixed(1)}px`;
    const wide = Math.min(W, left + 2900 * s);    // quá chỗ này là biển thật trong ảnh
    shelf.style.width = `${wide.toFixed(1)}px`;
    const sharp = Math.min(1, devicePixelRatio || 1), w = Math.round(wide * sharp), h = Math.round((H - top) * sharp);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }
    map = { x: -left / s, k: 1 / (s * sharp) };
    draw();
  }
  function draw() {
    if (!map || !place) return;
    gl.uniform3f(place.photo, map.x, TOP, map.k);
    gl.uniform2f(place.size, canvas.width, canvas.height);
    gl.uniform1f(place.time, clock);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  const resting = () => seen && scrollY < 4 && !document.hidden && !calm.matches && map && !document.querySelector('dialog[open], .phim');
  function tick(now) {
    frameId = 0;
    if (!resting()) { last = 0; return; }
    frameId = requestAnimationFrame(tick);
    if (last && now - last < 30) return;
    clock += last ? Math.min(0.05, (now - last) / 1000) : 0;
    last = now;
    draw();
  }
  function wake() { if (!frameId && place && resting()) frameId = requestAnimationFrame(tick); }
  document.addEventListener('close', () => setTimeout(wake, 60), true);       // vừa đóng cửa sổ: nước chảy tiếp

  // Ảnh biển hiện ra là dựng nước ngay, không đợi cả trang tải xong
  const idle = () => ('requestIdleCallback' in window ? requestIdleCallback(start, { timeout: 500 }) : setTimeout(start, 200));
  if (photo.complete) idle(); else photo.addEventListener('load', idle, { once: true });
})();
