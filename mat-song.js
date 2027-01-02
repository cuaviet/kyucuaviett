/* CHẠM CỬA VIỆT · Mặt nước của Dòng sông ký ức (dong-song.js gọi tới khi người xem sắp đến phần này)
 *
 * Nền chữ của tám mốc thời gian là mặt sông nhìn từ trên xuống, nước chảy thật:
 *   - Dưới nước là chính tấm ảnh của mốc đang đọc, đã nhoè và ngả xanh (dong-song.js làm sẵn), bị gợn nước bẻ cong.
 *   - Vân nắng đan dưới đáy, vệt nước trôi về phía biển. Cuộn trang thì mặt nước trôi theo cùng khúc sông.
 *   - Thuyền đi tới đâu, nước rẽ ra hai bên tới đó; dừng đọc thì nước lặng dần.
 *   - Một đàn cá bơi theo người đọc, dạt ra khi có chuột hay ngón tay tới gần.
 *   - Rê chuột hay chạm tay lên nước thì có vòng sóng lan ra.
 * Một canvas WebGL nhỏ, lúc đứng yên chỉ vẽ 30 hình một giây và chỉ chạy khi phần này đang ở trên màn hình.
 * Không có WebGL, máy yếu, giảm chuyển động: giữ nền chữ tĩnh như cũ.
 */
const VERTEX = '#version 300 es\nvoid main(){ vec2 p = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1.; gl_Position = vec4(p, 0., 1.); }';
const RINGS = 6, FISH = 11;
const FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D uVan, uTruoc, uSau;             // vân nước tính sẵn; ảnh dưới nước của mốc trước và mốc này
uniform vec2 uCo;                                 // cỡ nền chữ, tính bằng px của trang
uniform float uPx, uGio, uCuon, uTron;            // px canvas trên một px trang, thời gian, đã cuộn tới đâu, hai ảnh trộn tới đâu
uniform vec4 uLoi;                                // luồng lạch thuyền đi: lề trái, bề rộng, chỗ sông ra biển, thuyền đang ở độ cao nào
uniform vec2 uNhanh;                              // thuyền đang chạy nhanh hay đã dừng; xuôi (1) hay ngược (-1)
uniform vec2 uChu;                                // cột chữ: từ đâu tới đâu (nước ở đó lặng hơn cho dễ đọc)
uniform vec3 uCham[${RINGS}];                     // vòng sóng: chỗ chạm, đã lan bao lâu
uniform vec4 uCa[${FISH}];                       // đàn cá: chỗ bơi, hướng bơi, nhịp vẫy đuôi
out vec4 mau;
float luoi(vec2 p) { return texture(uVan, p).b; }
float loi(float y) { float m = clamp((y - uLoi.z + 620.) / 620., 0., 1.); return uLoi.x + uLoi.y * (.5 + (1. - m) * (.27 * sin(y / 330.) + .11 * sin(y / 141. + 1.3))); }
// Một con cá nhìn từ trên xuống: thân thuôn, hai vây, đuôi chẻ, uốn mình theo nhịp bơi. d: cách giữa thân bao xa
float ca(vec2 d, vec2 huong, float nhip, float co) {
  vec2 v = vec2(dot(d, huong), dot(d, vec2(-huong.y, huong.x))) / co;
  float uon = abs(v.y + sin(v.x * 2.2 + nhip) * .17 * smoothstep(.7, -1.3, v.x)), dau = (v.x - .22) / .78;
  float than = dau > 0. ? .30 * sqrt(max(0., 1. - dau * dau)) : .30 * smoothstep(-1.28, .22, v.x);
  than += .17 * smoothstep(.36, .2, v.x) * smoothstep(-.24, .2, v.x);
  float duoi = step(-1.5, v.x) * smoothstep(-.9, -1.02, v.x) * (.04 + (-.9 - v.x) * .66);
  return smoothstep(.12, -.08, uon - max(than, duoi)) * smoothstep(-.07, .05, uon - (-1.2 - v.x) * 1.1) * smoothstep(1.05, .97, v.x) * smoothstep(-1.5, -1.42, v.x);
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, uCo.y * uPx - gl_FragCoord.y) / uPx, q = p + vec2(0., uCuon);
  float t = uGio;
  vec2 lech = vec2(0.);
  float sang = 0.;

  // Nước rẽ sau thuyền: hai cánh sóng xiên ra hai bên, giữa là dòng bọt
  float sau = (uLoi.w - p.y) * uNhanh.y;
  if (sau > -40. && sau < 760.) {
    float x = p.x - loi(q.y), canh = (abs(x) - 9. - sau * .27) / (6. + sau * .055), giua = x / (8. + sau * .05);
    float vao = smoothstep(-26., 20., sau), xa = exp(-sau / 250.), rung = .5 + .5 * sin(sau * .17 + abs(x) * .22 + t * 6.5);
    canh = exp(-canh * canh) * vao * xa;
    giua = exp(-giua * giua) * vao * exp(-sau / 190.);
    float manh = .16 + .84 * uNhanh.x;
    lech += vec2(sign(x) * (canh * 15. + giua * 5.) * (rung - .3), canh * 6. * rung * uNhanh.y) * manh;
    sang += (canh * (.30 + .70 * rung) * .40 + giua * (.35 + .65 * rung) * .24) * manh;
  }
  // Vòng sóng lan từ chỗ chạm
  for (int i = 0; i < ${RINGS}; i++) {
    float a = uCham[i].z;
    if (a < 0. || a > 2.6) continue;
    vec2 h = p - uCham[i].xy;
    float r = length(h), f = r - 10. - a * 170., rong = 22. + a * 20., e = exp(-f * f / (2. * rong * rong)) * exp(-a * 1.35), s = sin(f * .19);
    lech += h / max(r, 1.) * s * e * 22.;
    sang += e * (max(s, 0.) * .46 + .06);
  }

  // Mặt nước: hai lớp gợn trôi lệch nhau, cùng xuôi về biển
  vec4 g1 = texture(uVan, (q - vec2(-5., 30.) * t) / 1040.), g2 = texture(uVan, (q.yx - vec2(19., 7.) * t) / 690. + .31);
  vec2 n = vec2(g1.r + g2.g, g1.g + g2.r) - 1.;
  vec2 o = (p + n * 46. + lech * 2.2) / uCo;
  vec3 c = mix(texture(uTruoc, o).rgb, texture(uSau, o).rgb, uTron);
  c = c * 1.1 + vec3(.0, .022, .055);
  // Chỗ nước nông ngả ngọc lam, chỗ sâu sẫm lại
  vec2 r = mat2(.83, .56, -.56, .83) * (q - vec2(-7., 9.) * t);
  r += 130. * sin(r.yx / 210. + vec2(0., t * .09)) + n * 90.;
  float nong = (texture(uVan, r / 3300. + .41).r + texture(uVan, r.yx / 2300. + .13).g) * .5;
  c = mix(c * vec3(.80, .85, .93), c * vec3(.55, 1.22, 1.08) + vec3(.0, .055, .05), smoothstep(.33, .67, nong));

  // Đàn cá dưới nước
  float yen = 1. - .46 * smoothstep(uChu.x - 60., uChu.x + 40., p.x) * (1. - smoothstep(uChu.y - 40., uChu.y + 90., p.x));
  float bong = 0.;
  for (int i = 0; i < ${FISH}; i++) {
    vec2 d = p + n * 10. + lech * .5 - uCa[i].xy;
    float co = 17. + 9. * fract(float(i) * .381);
    if (dot(d, d) > co * co * 2.6) continue;
    bong = max(bong, ca(d, vec2(cos(uCa[i].z), sin(uCa[i].z)), uCa[i].w, co));
  }
  c = mix(c, c * vec3(.16, .36, .60), bong * .82 * (yen * 1.6 - .6));

  // Vân nắng dưới đáy, chỗ dày chỗ thưa
  vec2 be = n * .034 + lech * .0011;
  float v1 = luoi((q - vec2(3., 19.) * t) / 1120. + be), v2 = luoi((q.yx * 1.23 - vec2(12., -8.) * t) / 1120. + be.yx * 1.2 + .43);
  float soi = exp(-(v1 + v2) * (v1 + v2) * 21.), mang = exp(-min(v1, v2) * 8.5);
  float dam = .30 + .70 * smoothstep(.34, .66, texture(uVan, (q - vec2(0., 11.) * t) / 3100. + .17).g);
  float nang = 1.15 - .45 * smoothstep(0., 1., p.y / uCo.y);      // nắng vào từ phía trên
  c += vec3(.46, .90, 1.) * (soi * .34 + mang * .085) * dam * yen * nang;

  // Vệt nước kéo dài theo dòng chảy, và hạt nắng lấp lánh trên ngọn gợn
  float vet = texture(uVan, vec2(q.x / 330. + n.x * .05, (q.y - t * 46.) / 2300.)).r;
  c += vec3(.35, .75, 1.) * (vet - .5) * .075 * yen;
  float hat = texture(uVan, (q - vec2(-9., 41.) * t) / vec2(560., 430.)).a * texture(uVan, (q.yx + vec2(-23., 13.) * t) / vec2(520., 640.) + .6).a;
  c += vec3(.88, .99, 1.) * smoothstep(.62, .86, hat) * .62 * yen * nang * (.3 + .7 * dam);

  c += vec3(.66, .95, 1.) * sang * .62;
  c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 255.;
  mau = vec4(c, 1.);
}`;

/* Vân nước: một tấm 256 × 256 lặp lại được, tính một lần. Đỏ: gợn thưa · lục: gợn nhiều tầng · lam: lưới nắng · đục: gợn dày */
function grain(size = 256) {
  let seed = 15581972;
  const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const field = n => Float32Array.from({ length: n * n }, rand), ease = t => t * t * (3 - 2 * t), TAU = Math.PI * 2;
  const wave = (cells, n, x, y) => {
    const i = Math.floor(x), j = Math.floor(y), a = ease(x - i), b = ease(y - j), at = (p, q) => cells[(q % n) * n + p % n];
    return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b;
  };
  const N = 11, wide = field(16), dense = field(64), layers = [8, 16, 32, 64].map(n => [field(n), n]), webX = field(N), webY = field(N), out = new Uint8Array(size * size * 4);
  for (let y = 0, k = 0; y < size; y++) for (let x = 0; x < size; x++, k += 4) {
    const u = x / size, v = y / size;
    let sum = 0, part = 0.5, near = 9, next = 9;
    for (const [cells, n] of layers) { sum += part * wave(cells, n, u * n, v * n); part /= 2; }
    // Toạ độ hơi lượn để mép ô thành đường cong, trông như nắng dưới nước chứ không như tổ ong
    const gx = u * N + 0.3 * Math.sin(TAU * (v * 5 + 0.3 * Math.sin(TAU * u * 2))) + 0.14 * Math.sin(TAU * v * 13);
    const gy = v * N + 0.3 * Math.sin(TAU * (u * 5 + 0.3 * Math.sin(TAU * v * 3))) + 0.14 * Math.sin(TAU * u * 11), ci = Math.floor(gx), cj = Math.floor(gy);
    for (let j = cj - 1; j <= cj + 1; j++) for (let i = ci - 1; i <= ci + 1; i++) {
      const cell = ((j + 2 * N) % N) * N + (i + 2 * N) % N, far = Math.hypot(i + 0.08 + 0.84 * webX[cell] - gx, j + 0.08 + 0.84 * webY[cell] - gy);
      if (far < near) { next = near; near = far; } else if (far < next) next = far;
    }
    out[k] = 255 * wave(wide, 16, u * 16, v * 16);
    out[k + 1] = 255 * Math.min(1, sum * 1.07);
    out[k + 2] = 255 * Math.min(1, next - near);
    out[k + 3] = 255 * wave(dense, 64, u * 64, v * 64);
  }
  return out;
}

/* panel: nền chữ · under: phần tử đứng ngay trên mặt nước (bờ sóng) · touch: vùng nghe chuột và ngón tay
   columns(): mép trái và phải của cột chữ, tính theo nền chữ */
export function createRiver({ panel, under, touch, columns }) {
  const canvas = document.createElement('canvas');
  canvas.className = 'ds-nuoc';
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'low-power', failIfMajorPerformanceCaveat: true });
  if (!gl) return null;
  const program = gl.createProgram();
  for (const [type, text] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, text);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);

  const spots = {}, pictures = new Map(), rings = Array.from({ length: RINGS }, () => ({ x: 0, y: 0, born: -9 }));
  let ready = false, dead = false, running = false, last = 0, clock = 20 + Math.random() * 60, frame = 0, drawn = 0;
  let width = 0, height = 0, sharp = 1, view = 0, path = [0, 1, 1e6, 0], pace = 0, goal = 0, moved = 0;
  let before = null, after = null, blend = 1, wanted = -1, ring = 0, trail = null, words = [1e5, 1e5], course = 1, shown = false, scare = null;

  const texture = (unit, source, size) => {
    const made = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, made);
    if (size) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, size, size, 0, gl.RGBA, gl.UNSIGNED_BYTE, source);
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, source);
    if (size) { gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); }
    else {
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, side, gl.MIRRORED_REPEAT);
    }
    return made;
  };
  const parallel = gl.getExtension('KHR_parallel_shader_compile');
  function wait() {                                 // chờ card đồ hoạ dịch xong, không bắt trang đứng đợi
    if (dead) return;
    if (parallel && !gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR)) { setTimeout(wait, 50); return; }
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { console.warn('Mặt nước dòng sông:', gl.getProgramInfoLog(program) || gl.getError()); return; }
    gl.useProgram(program);
    for (const name of ['uVan', 'uTruoc', 'uSau', 'uCo', 'uPx', 'uGio', 'uCuon', 'uTron', 'uLoi', 'uNhanh', 'uChu', 'uCham', 'uCa']) spots[name] = gl.getUniformLocation(program, name);
    texture(0, grain(), 256);
    gl.uniform1i(spots.uVan, 0); gl.uniform1i(spots.uTruoc, 1); gl.uniform1i(spots.uSau, 2);
    under.before(canvas);
    ready = true;
    measure();
    if (wanted >= 0) turn(wanted);
    wake();
  }

  function measure() {
    if (!ready) return;
    width = panel.clientWidth; height = panel.clientHeight;
    if (!width || !height) return;
    const real = devicePixelRatio || 1;
    sharp = Math.min(real, 1) * (width > 760 ? .84 : 1);        // nước mềm nên vẽ nhỏ hơn màn hình một chút vẫn mịn
    const w = Math.round(width * sharp), h = Math.round(height * sharp);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }
    words = columns();
    draw();
  }
  function turn(index) {
    wanted = index;
    const next = pictures.get(index);
    if (!ready || !next || next === after) return;
    before = blend > .5 || !before ? after || next : before;
    after = next;
    blend = before === after ? 1 : 0;
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, before);
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, after);
  }

  /* Đàn cá bơi quanh một điểm lượn chậm, giữ khoảng cách với nhau. Người đọc cuộn đi xa thì cả đàn bơi theo. */
  const school = Array.from({ length: FISH }, (_, i) => ({ x: 0, y: 0, vx: 0, vy: 0, face: 1.5, beat: i * 1.7, own: i * 2.4, out: true }));
  function swim(dt) {
    const room = Math.min(1, width / 900), count = width > 760 ? FISH : 6;
    const hubX = width * (.27 + .2 * Math.sin(clock * .113 + .6)), hubY = view + height * (.58 + .27 * Math.sin(clock * .171));
    school.slice(0, count).forEach(fish => {
      if (fish.out || Math.abs(fish.y - view - height / 2) > height * 1.3) {      // mới tới hay bị bỏ lại xa: bơi vào từ mép gần nhất
        const above = fish.out || fish.y < view;
        Object.assign(fish, { x: hubX + (Math.random() - .5) * 320 * room, y: above ? view - 40 - Math.random() * 140 : view + height + 40 + Math.random() * 140, vx: 0, vy: above ? 80 : -80, face: above ? 1.57 : -1.57, out: false });
      }
      let x = hubX + Math.sin(clock * .29 + fish.own) * 170 * room - fish.x, y = hubY + Math.cos(clock * .23 + fish.own * 1.7) * 130 * room - fish.y;
      const far = Math.hypot(x, y) || 1, speed = Math.min(430, 26 + far * .7);
      x *= speed / far; y *= speed / far;
      for (const other of school) {
        const dx = fish.x - other.x, dy = fish.y - other.y, gap = Math.hypot(dx, dy);
        if (gap && gap < 52) { x += dx / gap * (52 - gap) * 3; y += dy / gap * (52 - gap) * 3; }
      }
      if (scare && clock - scare.born < 1) {
        const dx = fish.x - scare.x, dy = fish.y - scare.y, gap = Math.hypot(dx, dy) || 1;
        if (gap < 150) { x += dx / gap * (150 - gap) * 4.4; y += dy / gap * (150 - gap) * 4.4; }
      }
      const ease = 1 - Math.exp(-dt * 2.4);
      fish.vx += (x - fish.vx) * ease; fish.vy += (y - fish.vy) * ease;
      fish.x += fish.vx * dt; fish.y += fish.vy * dt;
      const turn = Math.atan2(fish.vy, fish.vx) - fish.face;
      fish.face += Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-dt * 4.5));
      fish.beat += dt * (3.4 + Math.hypot(fish.vx, fish.vy) * .08);
    });
  }

  const list = new Float32Array(RINGS * 3), shoal = new Float32Array(FISH * 4);
  function draw() {
    if (!ready || !after || !width) return;
    rings.forEach((r, i) => { list[i * 3] = r.x; list[i * 3 + 1] = r.y - view; list[i * 3 + 2] = clock - r.born; });
    gl.uniform2f(spots.uCo, width, height);
    gl.uniform1f(spots.uPx, sharp);
    gl.uniform1f(spots.uGio, clock);
    gl.uniform1f(spots.uCuon, view);
    gl.uniform1f(spots.uTron, blend * blend * (3 - 2 * blend));
    gl.uniform4f(spots.uLoi, path[0], path[1], path[2], path[3] - view);
    gl.uniform2f(spots.uNhanh, pace, course);
    gl.uniform2f(spots.uChu, words[0], words[1]);
    gl.uniform3fv(spots.uCham, list);
    school.forEach((fish, i) => shoal.set([fish.out ? -999 : fish.x, fish.y - view, fish.face, fish.beat], i * 4));
    gl.uniform4fv(spots.uCa, shoal);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (!shown) { shown = true; panel.classList.add('co-nuoc'); }        // vẽ được rồi mới hiện mặt sông
  }
  const live = () => ready && running && !dead && !document.hidden && !document.querySelector('dialog[open], .phim');
  function tick(now) {
    frame = 0;
    if (!live()) { last = 0; return; }
    frame = requestAnimationFrame(tick);
    const busy = now - moved < 160 || blend < 1;
    if (drawn === now || (!busy && last && now - last < 31)) return;
    step(now);
  }
  function step(now) {
    const dt = last ? Math.min(.05, (now - last) / 1000) : 0;
    last = now; drawn = now;
    clock += dt;
    blend = Math.min(1, blend + dt / 1.1);
    if (now - moved > 90) goal = 0;
    pace += (goal - pace) * (1 - Math.exp(-dt * (goal > pace ? 7 : 1.5)));
    swim(dt);
    draw();
  }
  const wake = () => { if (!frame && live()) frame = requestAnimationFrame(tick); };

  function drop(x, y, gap) {                        // thả một vòng sóng ở chỗ này của mặt nước
    if (!ready || !running) return;
    const box = panel.getBoundingClientRect();
    if (x < box.left || x > box.right || y < box.top || y > box.bottom) { trail = null; return; }
    if (gap && trail && Math.hypot(x - trail[0], y - trail[1]) < gap) return;
    trail = [x, y];
    scare = { x: x - box.left, y: y - box.top + view, born: clock };
    ripple(x - box.left, y - box.top);
  }
  function ripple(x, y) {
    Object.assign(rings[ring], { x, y: y + view, born: clock });
    ring = (ring + 1) % RINGS;
    wake();
  }
  touch.addEventListener('pointermove', event => drop(event.clientX, event.clientY, event.pointerType === 'mouse' ? 92 : 60), { passive: true });
  touch.addEventListener('pointerdown', event => drop(event.clientX, event.clientY, 0), { passive: true });
  document.addEventListener('visibilitychange', wake);
  document.addEventListener('close', () => setTimeout(wake, 60), true);
  canvas.addEventListener('webglcontextlost', () => { dead = true; panel.classList.remove('co-nuoc'); canvas.remove(); });
  wait();

  return {
    measure, ripple,
    photo(index, source) {
      if (dead) return;
      pictures.set(index, texture(3, source));
      if (index === wanted) { turn(index); wake(); }
    },
    show: index => { turn(index); wake(); },
    run(on) { running = on; wake(); },
    // gọi trong cùng khung hình với lúc vẽ khúc sông để nước, thuyền và chữ luôn trôi cùng nhau
    sail(now, top, left, wide, mouth, boat, heading) {
      course = heading;
      if (view !== top && last) goal = Math.min(1, Math.abs(top - view) / 26);
      if (view !== top) moved = now;
      view = top;
      path = [left, wide, mouth, boat];
      if (live() && drawn !== now) step(now);
      wake();
    },
  };
}
