/* CHẠM CỬA VIỆT · Màn mở đầu (xem mo-man.css)
 * - Đo vị trí dấu nặng của chữ "Chạm" để khung hình khép đúng vào đó khi cuộn.
 * - Chạm hoặc bấm vào ảnh biển: gợn nước lan ra từ đúng chỗ vừa chạm.
 * - Đi bằng phím Tab: cuộn qua hết đoạn khép để nút đang chọn luôn nhìn thấy được.
 * - Trong lúc khép: tạm tắt kính mờ ở những phần đang bị che để máy yếu vẫn cuộn mượt.
 */
(() => {
  'use strict';
  const root = document.documentElement;
  const stage = document.querySelector('.mo-man');
  const hero = stage?.querySelector('.hero');
  const drop = hero?.querySelector('.giot');
  if (!stage || !hero || !drop) return;

  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const canPin = 'ResizeObserver' in window && window.CSS?.supports?.('animation-timeline: scroll()') === true;
  const map = document.querySelector('#memory-map');
  let height = 0, closing = false;

  function measure() {
    const box = hero.getBoundingClientRect();
    const dot = drop.getBoundingClientRect();
    if (!box.width || !box.height) return;
    let x = dot.left - box.left, y = dot.top - box.top;
    // Điện thoại thấp: lúc ảnh được ghim thì tên trang đã trôi lên trên, nên khép về giữa màn hình.
    const pinnedTop = Math.max(0, hero.offsetHeight - innerHeight);
    if (y < pinnedTop + 90) { x = box.width / 2; y = pinnedTop + innerHeight * .4; }
    // Bán kính vừa đủ chạm góc xa nhất: khung hình bắt đầu khép ngay, không có đoạn cuộn "chết".
    const radius = Math.hypot(Math.max(x, box.width - x), Math.max(y, box.height - y));
    stage.style.setProperty('--mo-cao', `${hero.offsetHeight}px`);
    hero.style.setProperty('--mo-x', `${x.toFixed(1)}px`);
    hero.style.setProperty('--mo-y', `${y.toFixed(1)}px`);
    hero.style.setProperty('--mo-r', `${Math.ceil(radius)}px`);
    height = hero.offsetHeight;
    watch();
  }

  // Kính mờ nằm sau khung hình đang khép chưa ai thấy, nhưng máy phải tính lại ở mỗi khung hình (xem .dang-khep).
  function watch() {
    const now = root.classList.contains('co-mo-man') && scrollY > 4 && scrollY < height - 100; // 100px: xem --khep-xong trong mo-man.css
    if (now === closing) return;
    closing = now;
    stage.classList.toggle('dang-khep', now);
    map?.classList.toggle('dang-khep', now);
  }

  if (canPin) {
    const rim = document.createElement('span');
    rim.className = 'mo-vanh';
    rim.setAttribute('aria-hidden', 'true');
    hero.append(rim);
    const sync = () => {
      root.classList.toggle('co-mo-man', !calm.matches);
      measure();
    };
    sync();
    new ResizeObserver(measure).observe(hero);
    document.fonts?.ready.then(measure);
    calm.addEventListener('change', sync);
    addEventListener('scroll', watch, { passive: true });

    // Đi bằng phím Tab: nút vừa chọn không được nằm khuất sau khung hình đang khép.
    // Trình duyệt tự cuộn mượt tới nút đó, nên kiểm lại một lần nữa khi cuộn xong.
    let tabUntil = 0;
    const reveal = () => {
      const target = document.activeElement;
      const start = Math.max(0, hero.offsetHeight - innerHeight), end = hero.offsetHeight;
      if (stage.contains(target)) {
        if (scrollY > start + 4) scrollTo({ top: start, behavior: 'instant' });
      } else if (scrollY < end && stage.compareDocumentPosition(target) & Node.DOCUMENT_POSITION_FOLLOWING) {
        scrollTo({ top: end, behavior: 'instant' });
        if (target.getBoundingClientRect().bottom > innerHeight - 20) target.scrollIntoView({ block: 'center', behavior: 'instant' });
      }
    };
    addEventListener('keyup', event => {
      if (event.key !== 'Tab' || calm.matches) return;
      tabUntil = performance.now() + 4000;
      reveal();
    });
    addEventListener('scrollend', () => { if (performance.now() < tabUntil) reveal(); });
    for (const type of ['wheel', 'pointerdown', 'touchstart']) addEventListener(type, () => { tabUntil = 0; }, { passive: true });
  }

  /* Gợn nước theo ngón tay */
  hero.addEventListener('pointerdown', event => {
    if (calm.matches || event.button > 0 || event.target.closest('a, button, figcaption')) return;
    const box = hero.getBoundingClientRect();
    const ring = document.createElement('span');
    ring.className = 'gon';
    ring.setAttribute('aria-hidden', 'true');
    ring.style.left = `${event.clientX - box.left}px`;
    ring.style.top = `${event.clientY - box.top}px`;
    ring.addEventListener('animationend', () => ring.remove());
    hero.append(ring);
    while (hero.querySelectorAll('.gon').length > 4) hero.querySelector('.gon').remove();
  });
})();
