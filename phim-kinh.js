/* Phim trong năm Chạm: ảnh bìa để trọn khung, một giọt kính lớn ở giữa để bấm phát.
   Chưa phát thì không có dải nút đen của trình duyệt che chân ảnh; phát rồi thanh điều khiển quen thuộc mới hiện.
   Chạy sau kich-thuoc-anh.js; navigation.js gọi lại khungPhim() cho các phim nạp từ media-catalog.json. */
(() => {
  'use strict';
  const dialog = document.getElementById('experience-dialog');
  if (!dialog) return;

  function dress(root) {
    for (const video of root.querySelectorAll('video[controls]')) {
      if (video.closest('.khung-phim')) continue;
      const holder = video.parentElement || root, stage = document.createElement('div');
      stage.className = 'khung-phim';
      video.before(stage);
      stage.append(video);
      video.removeAttribute('style');
      video.removeAttribute('controls');
      // Phim lời kể đã có nút riêng (kèm báo lỗi, phát lại): đưa chính nút ấy vào giữa khung
      let button = holder.querySelector('.video-toggle');
      if (button) {
        const bar = button.closest('.video-toolbar');
        button.className = 'video-toggle nut-phat';
        stage.append(button);
        if (bar && !bar.childElementCount) bar.remove();
      } else {
        button = document.createElement('button');
        button.type = 'button';
        button.className = 'nut-phat';
        button.dataset.phat = '';
        button.textContent = 'Phát video';
        stage.append(button);
      }
    }
  }
  window.khungPhim = dress;

  const previous = stepMarkup;
  stepMarkup = function () {
    const template = document.createElement('template');
    template.innerHTML = previous.apply(this, arguments);
    dress(template.content);
    return template.innerHTML;
  };

  dialog.addEventListener('click', event => {
    const stage = event.target.closest?.('.khung-phim');
    if (!stage) return;
    const video = stage.querySelector('video');
    if (event.target.closest('[data-phat]')) video.play().catch(() => { video.controls = true; });
    else if (event.target === video && !video.controls) stage.querySelector('.nut-phat')?.click();
  });
  // Sự kiện của phim không nổi lên trên, nên nghe ở lượt đi xuống
  for (const name of ['play', 'pause', 'ended', 'error']) {
    dialog.addEventListener(name, event => {
      const video = event.target, stage = video.closest?.('.khung-phim');
      if (!stage) return;
      if (name === 'play') video.controls = true;
      stage.classList.toggle('dang-phat', name === 'play');
    }, true);
  }
})();
