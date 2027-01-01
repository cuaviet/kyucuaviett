/* CHẠM CỬA VIỆT — Bức vẽ mặt đất của sa bàn 3D (dùng trong world3d-scene.js).
 *
 * Mặt đất được vẽ như một tấm bản đồ minh hoạ nhìn từ trên xuống (ruộng có luống, bờ ruộng, đường đất, bãi cát,
 * sân nhà, sân cảng…) rồi trải lên địa hình. Nhìn gần vẫn sắc nét, không còn là những mảng màu loang.
 * Vị trí mang tính minh họa.
 */
const lerp = (a, b, t) => a + (b - a) * t;

/* ctx: khung vẽ 2D · s: số điểm ảnh cho một đơn vị sa bàn · g: hình dạng vùng đất (xem chỗ gọi trong world3d-scene.js) */
export function paintGround(ctx, s, g) {
  const { halfW, halfD, coastX, riverZ, riverHalf, noise, hash, rand, roads, houses, mouthX, monument, quays, spit, islet } = g;
  const X = x => (x + halfW) * s, Z = z => (z + halfD) * s;
  const W = halfW * 2 * s, H = halfD * 2 * s;
  ctx.lineJoin = ctx.lineCap = 'round';

  const blobs = new Map();
  const blob = (x, z, r, hex, alpha = 1, squash = 1) => {
    if (!blobs.has(hex)) {
      const c = document.createElement('canvas');
      c.width = c.height = 64;
      const k = c.getContext('2d'), f = k.createRadialGradient(32, 32, 0, 32, 32, 32);
      f.addColorStop(0, hex); f.addColorStop(0.45, `${hex}b0`); f.addColorStop(1, `${hex}00`);
      k.fillStyle = f; k.fillRect(0, 0, 64, 64);
      blobs.set(hex, c);
    }
    ctx.globalAlpha = alpha;
    ctx.drawImage(blobs.get(hex), X(x - r), Z(z - r * squash), r * 2 * s, r * 2 * squash * s);
    ctx.globalAlpha = 1;
  };
  const shape = points => {
    ctx.beginPath();
    points.forEach(([x, z], i) => (i ? ctx.lineTo(X(x), Z(z)) : ctx.moveTo(X(x), Z(z))));
    ctx.closePath();
  };
  const path = points => {
    ctx.beginPath();
    points.forEach(([x, z], i) => (i ? ctx.lineTo(X(x), Z(z)) : ctx.moveTo(X(x), Z(z))));
  };
  // Dải đất chạy dọc bờ biển, tính từ mép nước vào trong (a) tới (b)
  const shoreBand = (a, b, hex, wobble = 0) => {
    const points = [];
    for (let z = -halfD - 0.2; z <= halfD + 0.2; z += 0.12) points.push([coastX(z) - a, z]);
    for (let z = halfD + 0.2; z >= -halfD - 0.2; z -= 0.12) points.push([coastX(z) - b + wobble * (noise(z * 1.7 + 4, b * 3) - 0.5), z]);
    shape(points);
    ctx.fillStyle = hex;
    ctx.fill();
  };
  // Dải dọc hai bờ sông: nửa bề ngang = nửa lòng sông * k + thêm
  const riverBand = (k, extra, hex, wobble = 0, from = -halfW - 0.2, to = mouthX + 2.2) => {
    const north = [], south = [];
    for (let x = from; x <= to; x += 0.1) {
      const c = riverZ(x), h = riverHalf(x) * k + extra;
      north.push([x, c - h - wobble * (noise(x * 1.9, 3 + k) - 0.5)]);
      south.push([x, c + h + wobble * (noise(x * 1.9, 8 + k) - 0.5)]);
    }
    shape([...north, ...south.reverse()]);
    ctx.fillStyle = hex;
    ctx.fill();
  };

  /* Nền cỏ, loang đậm nhạt */
  ctx.fillStyle = '#93cb4e';
  ctx.fillRect(0, 0, W, H);
  const greens = ['#b9df5c', '#7dbd47', '#a3d455', '#64ad45', '#c9e36a', '#86c44a'];
  for (let i = 0; i < 230; i++) blob(lerp(-halfW, halfW, rand()), lerp(-halfD, halfD, rand()), 0.5 + rand() * 1.5, greens[i % greens.length], 0.5, 0.75);

  /* Ruộng lúa: từng thửa uốn theo thế đất, có bờ, có luống; thửa xanh non, thửa chín vàng, thửa đầy nước */
  const warp = (x, z) => [x + 0.5 * (noise(x * 0.33 + 3, z * 0.33) - 0.5), z + 0.42 * (noise(x * 0.37 - 5, z * 0.37 + 9) - 0.5)];
  const crops = [
    ['#a9dc4b', '#8ccb3f', '#5fa838'], ['#6fc64a', '#57b23f', '#3f9438'], ['#c8e85c', '#aed94a', '#7cb53c'],
    ['#ffd84f', '#f4c03a', '#d29a34'], ['#f6e070', '#e6c650', '#c19c3d'], ['#7fdcc9', '#a9ecd9', '#4bb3a6'], ['#4fae4a', '#3c9a44', '#2f7f3f'],
  ];
  const cellW = 1.06, cellD = 0.66;
  const isField = (x, z) => {
    const rz = riverZ(x), rh = riverHalf(x);
    if (x > -1.25) return false;
    if (z > rz + rh + 0.75) return x < -5.5 || x > -3.05;
    return z < rz - rh - 0.75 && x < -6.3 && !(z > -3.35 && z < -2.1);
  };
  for (let i = -14; i < 0; i++) {
    for (let j = -15; j < 15; j++) {
      const shift = (j % 2) * cellW * 0.28;
      const x0 = i * cellW + shift, z0 = j * cellD;
      if (!isField(x0 + cellW / 2, z0 + cellD / 2) || !isField(x0 + 0.1, z0 + 0.06) || !isField(x0 + cellW - 0.1, z0 + cellD - 0.06)) continue;
      const k = hash(i + 91, j + 37), wide = 0.94;
      const a = warp(x0 + cellW * (1 - wide), z0 + cellD * 0.07), b = warp(x0 + cellW * wide, z0 + cellD * 0.07);
      const c = warp(x0 + cellW * wide, z0 + cellD * 0.95), d = warp(x0 + cellW * (1 - wide), z0 + cellD * 0.95);
      const [fill, row, edge] = crops[k < 0.24 ? 0 : k < 0.44 ? 1 : k < 0.6 ? 2 : k < 0.74 ? 3 : k < 0.81 ? 4 : k < 0.91 ? 5 : 6];
      shape([a, b, c, d]);
      ctx.fillStyle = fill; ctx.fill();
      ctx.strokeStyle = edge; ctx.lineWidth = s * 0.05; ctx.stroke();
      ctx.strokeStyle = '#d9e58a'; ctx.lineWidth = s * 0.018; ctx.stroke();
      ctx.strokeStyle = row; ctx.lineWidth = s * 0.026;
      const rows = 7, long = hash(i, j + 5) < 0.7;
      for (let r = 1; r < rows; r++) {
        const t = r / rows;
        const p = long ? [lerp(a[0], d[0], t), lerp(a[1], d[1], t)] : [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
        const q = long ? [lerp(b[0], c[0], t), lerp(b[1], c[1], t)] : [lerp(d[0], c[0], t), lerp(d[1], c[1], t)];
        path([[lerp(p[0], q[0], 0.04), lerp(p[1], q[1], 0.04)], [lerp(p[0], q[0], 0.96), lerp(p[1], q[1], 0.96)]]);
        ctx.stroke();
      }
    }
  }

  /* Bờ sông, động cát, bãi biển */
  riverBand(1.2, 0.34, '#b5c45e', 0.3);
  riverBand(1.16, 0.2, '#e8cf86', 0.16);
  riverBand(1.2, 0.42, '#f6dc97', 0.26, -1.5);
  shoreBand(-0.3, 4.3, '#b9bf62', 0.9);
  shoreBand(-0.3, 3.5, '#cfc874', 0.9);
  for (let i = 0; i < 120; i++) {
    const z = lerp(-halfD, halfD, rand());
    blob(coastX(z) - lerp(1.5, 4.1, rand()), z, 0.25 + rand() * 0.5, ['#e6d38a', '#9fb653', '#7fa84c', '#dccb7c'][i % 4], 0.6);
  }
  shoreBand(-0.6, 1.75, '#f8dc96', 0.5);
  shoreBand(-0.6, 1.25, '#ffe7ab', 0.3);
  shoreBand(-0.6, 0.55, '#fcdc9a', 0.16);
  shoreBand(-0.6, 0.2, '#eec682');
  // Vân cát chạy song song mép sóng
  ctx.lineWidth = s * 0.022;
  for (let k = 0; k < 9; k++) {
    const off = 0.2 + k * 0.15;
    ctx.strokeStyle = k % 2 ? 'rgba(214, 164, 92, .34)' : 'rgba(255, 250, 222, .5)';
    ctx.setLineDash([s * (0.5 + hash(k, 2)), s * (0.2 + hash(k, 7) * 0.7)]);
    const points = [];
    for (let z = -halfD; z <= halfD; z += 0.16) points.push([coastX(z) - off - 0.05 * Math.sin(z * 2.3 + k), z]);
    path(points);
    ctx.stroke();
  }
  ctx.setLineDash([]);

  /* Lòng sông và đáy biển (nhìn thấy qua làn nước nông) */
  riverBand(1.02, 0.02, '#cdbb79');
  riverBand(0.86, 0, '#8fb28a');
  riverBand(0.6, 0, '#5d9a8c');
  shoreBand(-halfW, -0.02, '#f0d797');
  shoreBand(-halfW, -0.5, '#c9dba0');
  shoreBand(-halfW, -1.1, '#8fc9a8');
  shoreBand(-halfW, -2.0, '#4fa3a0');
  for (let i = 0; i < 46; i++) {
    const z = lerp(-halfD, halfD, rand());
    blob(coastX(z) + lerp(0.5, 5.5, rand()), z, 0.2 + rand() * 0.6, i % 3 ? '#3f8f8a' : '#bfe0b4', 0.4);
  }
  for (const b of [spit, islet]) {
    ctx.save();
    ctx.translate(X(b.x), Z(b.z)); ctx.scale(b.rx * s, b.rz * s);
    for (const [r, hex] of [[1.28, '#f0d797'], [1.02, '#ffe7ab'], [0.72, '#fbdd9c']]) { ctx.beginPath(); ctx.arc(0, 0, r * 0.55, 0, 7); ctx.fillStyle = hex; ctx.fill(); }
    ctx.restore();
  }

  /* Sân cảng lát bê tông dọc kè */
  for (const q of quays) {
    ctx.save();
    ctx.translate(X((q.xa + q.xb) / 2), Z((q.za + q.zb) / 2)); ctx.rotate(-q.yaw);
    ctx.fillStyle = '#d5d3d6'; ctx.fillRect(-q.len * s * 0.52, -q.deep * s, q.len * s * 1.04, q.deep * s);
    ctx.strokeStyle = '#f4f1ea'; ctx.lineWidth = s * 0.02;
    for (let k = 1; k < 9; k++) { ctx.beginPath(); ctx.moveTo((-0.5 + k / 9) * q.len * s, -q.deep * s * 0.94); ctx.lineTo((-0.5 + k / 9) * q.len * s, -s * 0.16); ctx.stroke(); }
    ctx.strokeStyle = '#ffc93f'; ctx.lineWidth = s * 0.03; ctx.setLineDash([s * 0.12, s * 0.08]);
    ctx.beginPath(); ctx.moveTo(-q.len * s * 0.5, -s * 0.08); ctx.lineTo(q.len * s * 0.5, -s * 0.08); ctx.stroke(); ctx.setLineDash([]);
    ctx.restore();
  }

  /* Sân nhà: đất nện và mảnh vườn nhỏ */
  houses.forEach(([x, z], i) => {
    blob(x, z, 0.42, '#f0d193', 0.9);
    if (i % 3 === 0) {
      const gx = x + (hash(i, 1) - 0.5) * 0.7, gz = z + (hash(i, 2) - 0.5) * 0.7;
      ctx.save(); ctx.translate(X(gx), Z(gz)); ctx.rotate(hash(i, 3) * 3);
      ctx.fillStyle = '#b98752'; ctx.fillRect(-s * 0.13, -s * 0.09, s * 0.26, s * 0.18);
      ctx.fillStyle = '#5fbf4d'; for (let r = 0; r < 4; r++) ctx.fillRect(-s * 0.115, -s * 0.075 + r * s * 0.043, s * 0.23, s * 0.02);
      ctx.restore();
    }
  });

  /* Đường đi: lề đất, mặt đường sáng, vạch giữa */
  for (const [width, hex, dash] of [[0.36, '#d8b878'], [0.25, '#fff2d2'], [0.02, '#e9ab4e', [0.12, 0.13]]]) {
    ctx.strokeStyle = hex; ctx.lineWidth = s * width;
    if (dash) ctx.setLineDash(dash.map(v => v * s));
    for (const line of roads) { path(line); ctx.stroke(); }
  }
  ctx.setLineDash([]);

  /* Quảng trường đài tưởng niệm */
  for (const [r, hex] of [[0.98, '#d9b56c'], [0.92, '#fff1d4'], [0.74, '#f3c868'], [0.7, '#fff6e2']]) {
    ctx.beginPath(); ctx.arc(X(monument.x), Z(monument.z), r * s, 0, 7); ctx.fillStyle = hex; ctx.fill();
  }

  /* Ngọn cỏ, khóm rau: hàng nghìn nét bút ngắn */
  const tufts = ['#5aa13c', '#c6e86a', '#4b9440', '#e3f08a', '#78bd45'];
  for (let k = 0; k < tufts.length; k++) {
    ctx.strokeStyle = tufts[k]; ctx.lineWidth = Math.max(1, s * 0.016); ctx.globalAlpha = 0.75;
    ctx.beginPath();
    for (let i = 0; i < 900; i++) {
      const x = lerp(-halfW, halfW, rand()), z = lerp(-halfD, halfD, rand());
      if (coastX(z) - x < 1.9 || Math.abs(z - riverZ(x)) < riverHalf(x) * 1.2 + 0.25) continue;
      const px = X(x), pz = Z(z), h = s * (0.03 + rand() * 0.04);
      ctx.moveTo(px - h * 0.5, pz); ctx.lineTo(px - h * 0.2, pz - h); ctx.moveTo(px + h * 0.1, pz); ctx.lineTo(px + h * 0.45, pz - h * 0.8);
    }
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}
