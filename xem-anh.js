/* Xem ảnh lớn ngay trong tấm kính: bấm một ảnh trong Chạm (hoặc ở "Một khung hình Cửa Việt") rồi lật ảnh trước, ảnh sau
   bằng hai nút, phím mũi tên, dải ảnh nhỏ hoặc vuốt tay. Giữ Ctrl/⌘ khi bấm thì vẫn mở ở thẻ mới như trước. */
(() => {
  'use strict';
  const station = document.getElementById('experience-dialog'), view = document.getElementById('utility-dialog'), content = document.getElementById('utility-content');
  if (!view || !content || typeof showUtility !== 'function') return;

  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let list = [], at = 0, asked = 0, kept = null;
  const part = name => content.querySelector(name);
  const isOpen = () => view.open && Boolean(part('.anh-lon'));

  /* Chú thích đang hiện dưới ảnh ngoài trang (đã kèm nguồn, đã dịch nếu đang xem tiếng Anh): mang nguyên vào cửa sổ */
  const noteOf = el => el ? [...el.childNodes].map(node => node.cloneNode(true)) : null;

  function shape(item) {
    if (item.width && item.height) return [item.width, item.height];
    const known = window.coAnh?.(item.src);
    if (known) { [item.width, item.height] = known; return known; }
    // Ảnh ngoài trang chỉ là bản nhỏ: mượn tỉ lệ của nó, còn cỡ thì tính như ảnh lớn
    const ratio = item.img?.naturalWidth / item.img?.naturalHeight || 1.5;
    return [1600, Math.round(1600 / ratio)];
  }
  function paint(item) {
    const figure = part('.anh-lon'), img = figure.querySelector('img'), [wide, tall] = shape(item);
    figure.style.setProperty('--rong', wide);
    figure.style.setProperty('--ti-le', (wide / tall).toFixed(4));
    figure.classList.toggle('dung', wide < tall);
    img.width = wide;
    img.height = tall;
    img.src = item.src;
    img.alt = item.alt;
    figure.querySelector('figcaption').replaceChildren(...(item.note?.() || [item.alt]));
    part('.lat-dem').textContent = `${at + 1} / ${list.length}`;
    const thumbs = content.querySelectorAll('.dai-anh button');
    thumbs.forEach((thumb, i) => i === at ? thumb.setAttribute('aria-current', 'true') : thumb.removeAttribute('aria-current'));
    const now = thumbs[at], rail = now?.parentElement;
    if (now) rail.scrollTo({ left: now.offsetLeft - (rail.clientWidth - now.offsetWidth) / 2, behavior: calm.matches ? 'auto' : 'smooth' });
  }
  const preload = i => { const item = list[(i + list.length) % list.length]; if (item) new Image().src = item.src; };

  async function go(step, drag = 0) {
    if (list.length < 2) return;
    at = (at + step + list.length) % list.length;
    const ask = ++asked, item = list[at], coming = new Image();
    coming.src = item.src;
    await Promise.race([coming.decode().catch(() => {}), new Promise(done => setTimeout(done, 1200))]);
    if (ask !== asked || !isOpen()) return;
    if (!item.width && coming.naturalWidth) { item.width = coming.naturalWidth; item.height = coming.naturalHeight; }
    const before = view.getBoundingClientRect();
    paint(item);
    preload(at + Math.sign(step));
    if (calm.matches || !view.animate) return;
    const after = view.getBoundingClientRect(), ease = { duration: 560, easing: 'cubic-bezier(.18, .84, .22, 1)' };
    // Tấm kính co giãn theo khuôn ảnh mới, ảnh trượt vào từ phía vừa bấm
    view.animate([{ width: `${before.width}px`, height: `${before.height}px` }, { width: `${after.width}px`, height: `${after.height}px` }], ease);
    part('.anh-lon img').animate([{ opacity: 0, transform: `translateX(${Math.sign(step) * 90 + drag * .2}px) scale(.94)` }, { opacity: 1, transform: 'none' }], ease);
    part('.anh-lon figcaption').animate([{ opacity: 0 }, { opacity: 0, offset: .3 }, { opacity: 1 }], ease);
  }

  function open(items, index, title) {
    list = items;
    at = Math.max(0, index);
    asked++;
    const many = list.length > 1, html = `<figure class="anh-lon" data-original-caption><img alt="" decoding="async" draggable="false"><figcaption></figcaption></figure>
      <div class="lat-anh"${many ? '' : ' hidden'}>
        <button type="button" class="lat-truoc" data-lat="-1" aria-label="Ảnh trước">${icon('arrow')}</button>
        <span class="lat-dem" role="status"></span>
        <button type="button" class="lat-sau" data-lat="1" aria-label="Ảnh sau">${icon('arrow')}</button>
      </div>
      <div class="dai-anh"${many ? '' : ' hidden'}></div>`;
    if (kept) content.insertAdjacentHTML('beforeend', html);
    else showUtility(title, html);
    if (many) part('.dai-anh').append(...list.map((item, i) => {
      const thumb = document.createElement('button'), img = new Image();
      thumb.type = 'button';
      thumb.dataset.toi = i;
      thumb.setAttribute('aria-label', 'Mở ảnh: ' + item.alt);
      img.loading = 'lazy';
      img.decoding = 'async';
      img.alt = '';
      img.src = item.img?.currentSrc || item.src;
      thumb.append(img);
      return thumb;
    }));
    paint(list[at]);
    if (many) { preload(at + 1); preload(at - 1); }
  }

  /* Ảnh trong một bước của Chạm */
  const LINK = '.step-body a:has(> img)';
  const fromLink = link => {
    const img = link.querySelector('img'), path = img.getAttribute('src');
    return { src: path, alt: img.alt, img, link, width: Number(img.getAttribute('width')), height: Number(img.getAttribute('height')), note: () => noteOf(link.closest('figure')?.querySelector(':scope > figcaption')) };
  };
  station?.addEventListener('click', event => {
    const link = event.target instanceof Element && event.target.closest(LINK);
    if (!link || event.defaultPrevented || event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    if (/^(?:https?:|data:|blob:)/i.test(link.querySelector('img').getAttribute('src'))) return;
    event.preventDefault();
    const links = [...station.querySelectorAll(LINK)].filter(el => el.checkVisibility?.() ?? true);
    open(links.map(fromLink), links.indexOf(link), 'Tư liệu Chạm ' + String(currentPoint).padStart(2, '0'));
  });

  /* Ảnh nằm trong hồ sơ một địa danh (Chạm 02): hồ sơ tạm cất đi, xem ảnh xong quay lại đúng trang đang đọc */
  content.addEventListener('click', event => {
    const link = event.target instanceof Element && event.target.closest('a.o-anh');
    if (!link || kept || event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const links = [...content.querySelectorAll('a.o-anh')];
    kept = { nodes: [...content.children], top: view.scrollTop, link };
    for (const node of kept.nodes) node.classList.add('tam-cat');
    open(links.map(fromLink), links.indexOf(link));
    view.scrollTop = 0;
  });
  function giveBack() {
    const { nodes, top, link } = kept;
    kept = null;
    list = [];
    asked++;
    for (const node of [...content.children]) nodes.includes(node) ? node.classList.remove('tam-cat') : node.remove();
    view.scrollTop = top;
    link.focus({ preventScroll: true });
  }
  view.addEventListener('click', event => {
    if (!kept || !(event.target === view || event.target.closest('[data-action="close"]'))) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    giveBack();
  }, true);
  view.addEventListener('cancel', event => { if (kept) { event.preventDefault(); giveBack(); } });

  /* Trang Bảng đối chiếu ảnh đưa sẵn danh sách ảnh của nó */
  window.moXemAnh = open;

  /* Bốn ảnh ở mục "Một khung hình Cửa Việt" (app.js gọi khi bấm) */
  window.xemAnh = (button, sourceOf) => {
    const buttons = [...document.querySelectorAll('#gallery button[data-action="gallery"]')];
    if (!buttons.includes(button)) return false;
    open(buttons.map(el => {
      const img = el.querySelector('img');
      return { src: sourceOf(el), alt: el.dataset.caption || img?.alt || '', img, link: el, width: 0, height: 0, note: () => noteOf(el.closest('.gallery-card')?.querySelector('.image-source-gallery')) };
    }), buttons.indexOf(button), 'Một khung hình Cửa Việt');
    return true;
  };

  content.addEventListener('click', event => {
    const button = event.target instanceof Element && event.target.closest('[data-lat], [data-toi]');
    if (!button || !isOpen()) return;
    const step = button.dataset.lat ? Number(button.dataset.lat) : Number(button.dataset.toi) - at;
    if (step) go(step);
  });
  // Lăn chuột trên dải ảnh nhỏ: dải trôi ngang
  content.addEventListener('wheel', event => {
    const rail = event.target instanceof Element && event.target.closest('.dai-anh');
    if (!rail || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
    event.preventDefault();
    rail.scrollLeft += event.deltaY;
  }, { passive: false });
  addEventListener('keydown', event => {
    if (!isOpen() || event.altKey || event.ctrlKey || event.metaKey) return;
    const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!step) return;
    event.preventDefault();
    go(step);
  });

  /* Vuốt ngang: ảnh đi theo ngón tay, buông ra thì lật */
  let swipe = null;
  content.addEventListener('pointerdown', event => {
    const img = event.target instanceof Element && event.target.closest('.anh-lon img');
    if (!img || list.length < 2 || !event.isPrimary || event.button) return;
    swipe = { img, x: event.clientX, y: event.clientY, id: event.pointerId, moved: 0 };
  });
  addEventListener('pointermove', event => {
    if (!swipe || event.pointerId !== swipe.id) return;
    const dx = event.clientX - swipe.x, dy = event.clientY - swipe.y;
    if (!swipe.moved && Math.abs(dx) < 9) return;
    if (!swipe.moved && Math.abs(dy) > Math.abs(dx)) { swipe = null; return; }
    swipe.moved = dx;
    swipe.img.style.translate = `${dx.toFixed(0)}px 0`;
  }, { passive: true });
  const drop = event => {
    if (!swipe || event.pointerId !== swipe.id) return;
    const { img, moved } = swipe;
    swipe = null;
    if (!moved) return;
    img.style.translate = '';
    if (event.type === 'pointerup' && Math.abs(moved) > 56) go(moved < 0 ? 1 : -1, moved);
    else if (!calm.matches) img.animate([{ translate: `${moved}px 0` }, { translate: '0 0' }], { duration: 320, easing: 'cubic-bezier(.2, .8, .2, 1)' });
  };
  addEventListener('pointerup', drop);
  addEventListener('pointercancel', drop);

  /* Đóng lại: đứng đúng chỗ bức ảnh vừa xem */
  view.addEventListener('close', () => {
    kept = null;
    if (view.open || !part('.anh-lon')) return;
    asked++;
    const link = list[at]?.link;
    list = [];
    if (!link?.isConnected) return;
    requestAnimationFrame(() => {
      link.scrollIntoView({ block: 'nearest', inline: 'center' });
      link.focus({ preventScroll: true });
    });
  });
})();
