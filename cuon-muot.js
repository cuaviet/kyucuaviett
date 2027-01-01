/* CHẠM CỬA VIỆT · Cuộn mượt
 * 1. Đo chiều cao thanh trên cùng để ảnh đầu trang tràn ra phía sau nó (--lg-header-h).
 * 2. Gắn lớp "is-scrolling" khi trang đang cuộn.
 * 3. Con lăn chuột: mỗi nấc không nhảy một khúc nữa mà trôi êm rồi dừng, nên cảnh 3D phía sau cũng lướt liền mạch.
 *    Chỉ áp dụng cho chuột có nấc. Bàn di, màn cảm ứng, bàn phím và thanh cuộn vẫn theo trình duyệt.
 * 4. window.cuonMuot: nơi khác nhờ trang trôi tới một chỗ. Đang lăn dở mà trôi tiếp thì giữ nguyên đà, không dừng rồi mới đi
 *    (mo-man.js dùng để diễn nốt màn mở đầu).
 */
(() => {
  'use strict';
  const root = document.documentElement;

  /* 1. Chiều cao thanh trên cùng */
  const header = document.querySelector('.site-header');
  let known = -1;
  function measure() {
    const style = getComputedStyle(header);
    const height = Math.round(header.offsetHeight + parseFloat(style.marginTop) + parseFloat(style.marginBottom));
    if (height === known) return;
    known = height;
    root.style.setProperty('--lg-header-h', `${height}px`);
  }
  if (header) {
    measure();
    let job = 0;
    new ResizeObserver(() => { job ||= requestAnimationFrame(() => { job = 0; measure(); }); }).observe(header);
  }

  /* 2. Đang cuộn */
  let still = 0;
  addEventListener('scroll', () => {
    if (!still) root.classList.add('is-scrolling');
    clearTimeout(still);
    still = setTimeout(() => { still = 0; root.classList.remove('is-scrolling'); }, 160);
  }, { passive: true });

  /* 3. Con lăn chuột. Hai lần làm mềm nối nhau: lúc bắt đầu không giật, lúc hết đà không khựng. */
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const SOFT = 112, START = 38;      // mili giây: đà dài bao lâu, và vào đà êm tới đâu
  const PUSH = 120, LAND = 480;      // trôi tới một chỗ: lấy đà, và hãm lại khi gần tới (LAND = 4 × PUSH thì không trôi quá)
  let frame = 0, last = 0, turned = 0;
  let at = 0, mid = 0, goal = 0, speed = 0, end = 0;   // speed: px mỗi mili giây, dấu + là đi xuống
  let trip = null, onward = null;

  const clamp = value => Math.max(0, Math.min(end, value));
  const stop = () => { cancelAnimationFrame(frame); frame = 0; speed = 0; trip = null; };
  const begin = () => {
    if (frame) return;
    end = root.scrollHeight - innerHeight;
    at = mid = goal = scrollY;
    speed = 0;
    last = performance.now() - 8;
    frame = requestAnimationFrame(step);
  };

  function step(now) {
    // Trang bị dời bởi thứ khác (bấm liên kết, kéo thanh cuộn, phím): nhường ngay
    if (Math.abs(scrollY - at) > 3) return stop();
    const time = Math.max(1, Math.min(50, now - last)), before = at;
    last = now;
    let done = false;
    if (trip) {
      const left = clamp(trip.to()) - at;
      speed += (Math.max(-trip.top, Math.min(trip.top, left / LAND)) - speed) * (1 - Math.exp(-time / PUSH));
      at += speed * time;
      done = Math.abs(left) < 1.2 || Math.abs(clamp(at) - at) > 1;
      if (done) at = Math.abs(left) < 4 ? before + left : clamp(at);
    } else {
      mid += (goal - mid) * (1 - Math.exp(-time / SOFT));
      at += (mid - at) * (1 - Math.exp(-time / START));
      speed = (at - before) / time;
      done = Math.abs(goal - at) < .6;
      if (done) at = goal;
      // Tay đã rời con lăn và đà sắp hết: hỏi xem có chỗ nào cần trôi tiếp tới không
      if (onward && now - turned > 90 && (done || Math.abs(goal - at) < 46)) {
        const next = onward(goal, Math.sign(goal - at) || Math.sign(at - before));
        if (next) { trip = next; done = false; }
      }
    }
    scrollTo({ top: at, behavior: 'instant' });
    if (Math.abs(scrollY - at) > 2) at = mid = scrollY;
    if (!done) { frame = requestAnimationFrame(step); return; }
    const after = trip?.done;
    stop();
    after?.();
  }

  // Con trỏ đang ở trong một khung tự cuộn được theo hướng đó thì để khung ấy cuộn
  function ownScroll(target, down) {
    for (let el = target; el instanceof Element && el !== document.body && el !== root; el = el.parentElement) {
      if (el.localName === 'dialog') return true;
      if (el.scrollHeight <= el.clientHeight + 1) continue;
      if (!/auto|scroll/.test(getComputedStyle(el).overflowY)) continue;
      if (down ? el.scrollTop + el.clientHeight < el.scrollHeight - 1 : el.scrollTop > 0) return true;
    }
    return false;
  }

  // Chuột có nấc hay bàn di? Người xem phóng to thu nhỏ trang thì mọi con số đổi theo, chỉ tỉ lệ giữa hai cách ghi là
  // giữ nguyên: chuột là 100/120 cho 3 dòng mỗi nấc (1/3,6 cho mỗi dòng), bàn di luôn là 1 hoặc 1/3.
  function notched(event) {
    const notch = Math.abs(event.wheelDeltaY), lines = Math.abs(event.deltaY) / notch * 3.6;
    if (!notch || event.deltaMode) return false;
    return notch % 120 === 0 || (notch >= 24 && lines > .9 && Math.abs(lines - Math.round(lines)) < .06);
  }

  addEventListener('wheel', event => {
    if (event.defaultPrevented || event.ctrlKey || event.shiftKey || event.deltaX || calm.matches || !notched(event)) return stop();
    if (getComputedStyle(document.body).overflowY === 'hidden' || getComputedStyle(root).overflowY === 'hidden') return stop();
    if (ownScroll(event.target, event.deltaY > 0)) return stop();
    event.preventDefault();
    begin();
    if (trip) { trip = null; mid = at + speed * START; goal = at + speed * SOFT; }   // đang tự trôi: lấy luôn đà đó
    goal = clamp(goal + event.deltaY);
    turned = performance.now();
  }, { passive: false });
  addEventListener('pointerdown', stop, { passive: true });
  addEventListener('touchstart', stop, { passive: true });
  addEventListener('keydown', stop, { passive: true });

  /* 4. Trôi tới một chỗ */
  window.cuonMuot = {
    // to: hàm trả về vị trí cần tới; top: nhanh nhất bao nhiêu px mỗi mili giây; done: làm gì khi tới nơi
    toi(to, top, done) { begin(); trip = { to, top, done }; },
    // hàm được hỏi mỗi khi con lăn sắp hết đà: trả về { to, top, done } nếu muốn trang trôi tiếp, không thì null
    tiep(ask) { onward = ask; },
    dung: stop,
    // cảnh 3D gọi trước khi tính góc máy: trang nhích xong rồi cảnh mới vẽ, hai bên luôn cùng một hình
    nhip(now) { if (frame && now !== last) { cancelAnimationFrame(frame); step(now); } },
    get dangTroi() { return !!trip; },
    get dangLan() { return !!frame && !trip; },
  };
})();
