/* Dọn phần đọc của năm Chạm trước khi đưa vào cửa sổ (chạy sau app.js, navigation.js và hai tệp bổ sung ảnh):
   - khai kích thước ảnh: trình duyệt giữ sẵn chỗ, nội dung không nhảy khi ảnh tải dần;
   - xếp ảnh thành hàng cao bằng nhau, ảnh nào cũng đúng khuôn hình thật, không còn dải trống hai bên;
   - đánh dấu dòng thời gian, câu thông điệp, tiêu đề trùng tên Chạm để cua-so.css vẽ;
   - tiêu đề xuống dòng không tách đôi từ ghép ("dịch / vụ").
   Chữ và chú thích giữ nguyên văn. */
(() => {
  'use strict';
  const sizes = {"assets/bao-chi/baochinhphu-vu-ca-nam.webp":[1280,853],"assets/bao-chi/congluan-di-doi-ho-dan.webp":[1000,563],"assets/bao-chi/congluan-ho-dan-song-mon.webp":[1000,586],"assets/bao-chi/dai-chien-thang-ton-tao-baolaichau.webp":[1280,905],"assets/bao-chi/dantri-nha-dan-ven-bien.webp":[1020,680],"assets/bao-chi/thanhnien-vo-van-dung.webp":[1200,751],"assets/bao-chi/ttxvn-ngu-dan-thu-nhap-cao.webp":[665,459],"assets/bao-chi/tuoitre-cau-ngu-1.webp":[960,640],"assets/bao-chi/tuoitre-cau-ngu-2.webp":[960,640],"assets/bao-chi/tuoitre-dong-thuyen-tat-nien.webp":[960,640],"assets/bao-chi/vov-chuan-bi-ngu-cu.webp":[1200,674],"assets/bao-chi/xanhx-ruoc-bien.webp":[1280,720],"assets/tu-lieu-dia-phuong/Cua_Viet_02.jpg":[1280,924],"assets/tu-lieu-dia-phuong/Cua_Viet_03.jpg":[1280,947],"assets/tu-lieu-dia-phuong/Cua_Viet_04.jpg":[1280,863],"assets/tu-lieu-dia-phuong/Cua_Viet_05.jpg":[1280,960],"assets/tu-lieu-dia-phuong/Cua_Viet_06.jpg":[1280,904],"assets/tu-lieu-dia-phuong/Cua_Viet_07.jpg":[1280,960],"assets/tu-lieu-dia-phuong/Cua_Viet_08.jpg":[1280,933],"assets/tu-lieu-dia-phuong/Cua_Viet_09.jpg":[1280,805],"assets/tu-lieu-dia-phuong/Cua_Viet_10.jpg":[1280,868],"assets/tu-lieu-dia-phuong/Cua_Viet_11.jpg":[1280,751],"assets/tu-lieu-dia-phuong/Cua_Viet_12.jpg":[1280,818],"assets/tu-lieu-dia-phuong/Cua_Viet_13.jpg":[1280,957],"assets/tu-lieu-dia-phuong/Cua_Viet_16.jpg":[1280,968],"assets/tu-lieu-dia-phuong/Cua_Viet_17.jpg":[1280,1013],"assets/tu-lieu-dia-phuong/Cua_Viet_18.jpg":[1280,955],"assets/tu-lieu-dia-phuong/Cua_Viet_19.jpg":[1280,903],"assets/tu-lieu-dia-phuong/Cua_Viet_20.jpg":[1280,949],"assets/tu-lieu-dia-phuong/Cua_Viet_21.jpg":[1280,987],"assets/tu-lieu-dia-phuong/Cua_Viet_22.jpg":[1280,951],"assets/tu-lieu-dia-phuong/Cua_Viet_23.jpg":[1280,922],"assets/tu-lieu-doan-126/211.webp":[1800,1200],"assets/tu-lieu-doan-126/30.webp":[1779,1132],"assets/tu-lieu-doan-126/32.webp":[1800,1241],"assets/tu-lieu-doan-126/33.webp":[1145,1800],"assets/tu-lieu-doan-126/50.webp":[1350,1800],"assets/tu-lieu-doan-126/51.webp":[1322,1800],"assets/bao-chi/ttxvn-ha-tang-cang-ca-bac-cua-viet.jpg":[665,417],"assets/cang-ca.webp":[1300,866],"assets/cham-1-toan-canh-cua-viet.webp":[1920,1079],"assets/cham-2-bien-cua-viet-hien-nay.jpg":[1746,812],"assets/cham-2-tran-cua-viet-1973.jpg":[627,352],"assets/cham-3-anh-tu-lieu/ba-gap-nhom-hoc-sinh.webp":[967,1280],"assets/cham-3-anh-tu-lieu/ba-tu-lieu-bang-khen.webp":[1280,901],"assets/cham-3-anh-tu-lieu/ba-tu-lieu-giay-chung-nhan.webp":[1280,967],"assets/cham-3-anh-tu-lieu/me-tran-thi-lanh-thoi-tre.jpg":[2048,1411],"assets/cham-3-anh-tu-lieu/ong-vo-linh-quyen-bang-khen.webp":[1152,1536],"assets/cham-3-anh-tu-lieu/ong-vo-linh-quyen-chan-dung.webp":[1152,1536],"assets/cham-3-steel-cv.webp":[640,458],"assets/cham-3-wood-cv.webp":[1250,703],"assets/cham-4-doi-song/hoc-sinh-dang-huong.webp":[1100,619],"assets/cham-4-doi-song/hoc-sinh-tai-dai-chien-thang-cua-viet.jpg":[870,1280],"assets/cham-4-doi-song/nha-hang-sky-garden.webp":[1600,1200],"assets/cham-4-doi-song/nha-hang-yen-ly-chang-vang.webp":[1321,1191],"assets/cham-4-doi-song/van-nghe-bien-dao.webp":[1600,903],"assets/cham-4-doi-song/van-nghe-mua-hoa.webp":[1600,900],"assets/cho-ca.webp":[1300,872],"assets/cua-viet-keo-luoi-rung.jpg":[1181,791],"assets/cua-viet-u-chuop-nuoc-mam.avif":[1000,601],"assets/tau-thuyen.webp":[1200,800],"assets/tu-lieu-62.webp":[1000,668]};
  const previous = stepMarkup;
  const RONG = 3.3;      // một hàng ảnh đẹp nhất khi rộng chừng 3,3 lần chiều cao
  const make = (tag, name) => { const el = document.createElement(tag); el.className = name; return el; };
  // Từ ghép hay gặp trong tiêu đề: các tiếng luôn đứng chung một dòng
  const GHEP = new RegExp('(^|[^\\p{L}])(' + [
    'Cửa Việt|Thạch Hãn|Quảng Trị|Biển Đông|Hải quân|Đặc công|Việt Nam|Cộng hòa|Hiệp định',
    'cư dân|người dân|ngư dân|học sinh|du khách|người trẻ|con người|thế hệ|nhân chứng|cộng đồng',
    'ven biển|vùng biển|cửa biển|cửa sông|dòng sông|bãi biển|làng biển|biển cả|làng quê|quê hương|địa phương|không gian',
    'thời kỳ|thời gian|năm tháng|tương lai|hôm nay|chiến tranh|chiến thắng|kháng chiến|hòa bình|đổi mới|sáp nhập|mục tiêu|phát triển|bền vững',
    'lịch sử|dấu ấn|địa bàn|địa chỉ|địa lí|địa hình|khí hậu|vị trí|chiến lược|quan trọng|ý nghĩa|sự kiện|tư liệu|lữ đoàn|cung cấp|lưu giữ|ký ức',
    'nhịp cầu|nối đôi bờ|mở lối|thuyền gỗ|vỏ thép|khám phá|câu chuyện|kể chuyện|câu hỏi|hồn quê|gắn bó|sóng nước|nếp sống|tình người|cứu nạn',
    'văn hóa|giá trị|trao truyền|gợi ý|ghi chú|thông điệp|chia sẻ|cảm nhận|hành trình|tiếp nối|tiếp theo|nhịp sống|cuộc sống|đời sống',
    'cảng cá|bến cá|chợ cá|nghề cá|nghề biển|nghề nghiệp|thước phim|ngư cụ|hoạt động|truyền thống|kinh tế|sinh kế|khai thác|dịch vụ|chế biến|thủy sản|sản phẩm',
    'thương mại|du lịch|trồng trọt|chăn nuôi|nuôi trồng|khoa học|công nghệ|việc làm|hỗ trợ|lễ hội|cầu ngư|niềm tin|khát vọng|mong ước|phong tục|tập quán|nét đẹp',
    'tri thức|tri ân|dân gian|kinh nghiệm|ẩm thực|hương vị|giáo dục|văn nghệ|bình dị|trân trọng|góc nhìn|sáng tạo|ống kính|sắc màu|nghệ thuật|hình ảnh|bức ảnh',
    'điểm hẹn|định hướng|vận dụng|vai trò|nổi bật|đặc điểm|quan sát|thử đoán|phỏng vấn',
  ].join('|') + ')(?![\\p{L}])', 'giu');
  const plain = text => text.normalize('NFC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

  /* Khung kính quanh một ảnh: có sẵn liên kết thì dùng luôn, chưa có thì bọc thêm để ảnh nào cũng bấm phóng to được */
  function frame(figure) {
    const img = figure.querySelector('img');
    if (!img || figure.querySelector('video, iframe, .yt-facade, .station-panorama')) return 0;
    const ratio = img.getAttribute('width') / img.getAttribute('height');
    if (!(ratio > 0)) return 0;
    let link = img.closest('a');
    if (!link) {
      link = document.createElement('a');
      link.href = img.getAttribute('src');
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      img.before(link);
    }
    link.append(img);
    link.classList.add('o-anh');
    link.removeAttribute('title');
    link.setAttribute('aria-label', 'Xem ảnh lớn: ' + img.alt);
    img.removeAttribute('style');
    img.classList.remove('tribute-crop', 'tribute-crop--incense', 'tribute-crop--memorial');
    figure.style.setProperty('--ti-le', ratio.toFixed(4));
    figure.classList.toggle('dung', ratio < 1);
    return ratio;
  }

  /* Chia ảnh thành hàng, mỗi hàng nhiều nhất ba ảnh, sao cho các hàng cao gần bằng nhau */
  function rows(ratios) {
    const best = [0], from = [0];
    for (let end = 1; end <= ratios.length; end++) {
      best[end] = Infinity;
      for (let start = Math.max(0, end - 3); start < end; start++) {
        const wide = ratios.slice(start, end).reduce((sum, ratio) => sum + ratio, 0), cost = best[start] + (wide - RONG) ** 2;
        if (cost < best[end]) { best[end] = cost; from[end] = start; }
      }
    }
    const cuts = [];
    for (let end = ratios.length; end > 0; end = from[end]) cuts.unshift([from[end], end]);
    return cuts;
  }

  function arrange(gallery) {
    const figures = [...gallery.children];
    if (!figures.length) { gallery.remove(); return; }
    if (figures.some(figure => figure.tagName !== 'FIGURE')) return;
    // Phim nằm lẫn trong hàng ảnh: cho xuống dưới, chạy hết bề ngang
    const films = figures.filter(figure => figure.querySelector('video, iframe')), photos = figures.filter(figure => !films.includes(figure));
    if (!photos.length) { gallery.className = 'station-video doi-phim'; return; }
    const ratios = photos.map(frame);
    if (ratios.includes(0)) return;
    gallery.classList.remove('station-craft-photos', 'station-food-photos', 'tl126-monument-pair');
    gallery.classList.add('hang-anh');
    gallery.classList.toggle('vuot', photos.length > 2);      // điện thoại: từ ba ảnh trở lên thì vuốt ngang
    for (const [start, end] of rows(ratios)) {
      const row = make('div', 'hang');
      row.append(...photos.slice(start, end));
      gallery.append(row);
    }
    if (!films.length) return;
    const screen = make('div', 'station-video');
    screen.append(...films);
    gallery.after(screen);
  }

  /* Bảng "chủ đề | ảnh" ở Chạm 04 thành các thẻ ảnh có tên chủ đề */
  function cards(table) {
    const lines = [...table.querySelectorAll('tbody tr')].map(line => [line.querySelector('th'), line.querySelector('td a:has(> img)')]);
    if (!lines.length || lines.some(([name, link]) => !name || !link)) return;
    const gallery = make('div', 'station-gallery the-chu-de');
    for (const [name, link] of lines) {
      const figure = document.createElement('figure'), title = make('p', 'chu-de');
      title.append(...name.childNodes);
      figure.append(link, title);
      gallery.append(figure);
    }
    table.replaceWith(gallery);
  }

  /* Gom các mốc đứng liền nhau thành một dòng thời gian */
  function timelines(root) {
    for (const first of root.querySelectorAll('.timeline-entry')) {
      if (first.closest('.dong-thoi-gian') || !first.nextElementSibling?.matches('.timeline-entry')) continue;
      const line = make('div', 'dong-thoi-gian');
      first.before(line);
      while (line.nextElementSibling?.matches('.timeline-entry')) line.append(line.nextElementSibling);
    }
    for (const topics of root.querySelectorAll('.station-topics')) {
      if (/thời kỳ/i.test(topics.previousElementSibling?.textContent || '') && !topics.querySelector('figure')) topics.classList.add('dong-thoi-gian');
    }
  }

  /* Bước "Ký ức của bạn": các câu hỏi gợi mở gom vào một ô, câu "Gợi ý thông điệp" thành lời trích */
  function reflections(root) {
    const asks = el => Boolean(el?.matches('p, li')) && !el.children.length && el.textContent.trim().endsWith('?');
    for (const first of root.querySelectorAll('.station-body > p')) {
      if (!first.parentNode || !asks(first) || !asks(first.nextElementSibling) || !asks(first.nextElementSibling.nextElementSibling)) continue;
      const list = make('ul', 'info-box cau-hoi-mo goi-y');
      first.before(list);
      while (asks(list.nextElementSibling)) {
        const item = document.createElement('li');
        item.append(...list.nextElementSibling.childNodes);
        list.nextElementSibling.remove();
        list.append(item);
      }
    }
    for (const list of root.querySelectorAll('.station-body > ul:not(.goi-y)')) {
      if (list.children.length && [...list.children].every(asks)) list.className = 'info-box cau-hoi-mo goi-y';
    }
    for (const heading of root.querySelectorAll('.station-body > h4')) {
      const quote = heading.nextElementSibling;
      if (!/^Gợi ý thông điệp/.test(heading.textContent.trim()) || quote?.tagName !== 'P') continue;
      const box = make('section', 'loi-nhan');
      heading.before(box);
      box.append(heading, quote);
      quote.textContent = quote.textContent.trim().replace(/^"([\s\S]*)"$/, '“$1”');
    }
  }

  function photos(root) {
    for (const img of root.querySelectorAll('img:not([width])')) {
      const size = sizes[(img.getAttribute('src') || '').split('?')[0]];
      if (size) { img.setAttribute('width', size[0]); img.setAttribute('height', size[1]); }
    }
    for (const table of root.querySelectorAll('.station-table--photos')) cards(table);
    for (const gallery of root.querySelectorAll('.station-gallery, .tl126-grid, .interview-photo-grid')) arrange(gallery);
  }
  window.coAnh = path => sizes[(path || '').split('?')[0]];      // xem-anh.js hỏi cỡ thật của ảnh trước khi tải
  window.xepAnh = photos;      // navigation.js gọi lại cho nhóm ảnh chèn sau khi danh sách phim tải xong

  stepMarkup = function (point) {
    const template = document.createElement('template');
    template.innerHTML = previous.apply(this, arguments);
    const root = template.content;
    photos(root);
    // Ảnh đứng một mình giữa bài; ảnh mở đầu một Chạm đã có khuôn riêng
    for (const figure of root.querySelectorAll('.station-monument')) {
      if (figure.parentNode !== root && !figure.closest('.hang-anh') && frame(figure)) figure.classList.add('anh-don');
    }
    timelines(root);
    if (currentStep === 6) reflections(root);
    for (const text of root.querySelectorAll('p')) {
      const lead = text.firstElementChild;
      if (lead?.tagName === 'STRONG' && /^Thông điệp/.test(lead.textContent.trim())) text.classList.add('loi-nhan');
    }
    for (const heading of root.querySelectorAll('.station-body > h4')) {
      if (!/^Câu hỏi khám phá/.test(heading.textContent.trim())) continue;
      const box = make('section', 'info-box cau-hoi-mo');
      heading.before(box);
      box.append(heading);
      while (box.nextElementSibling?.tagName === 'P') box.append(box.nextElementSibling);
    }
    // Gạch ngang luôn đi liền chữ đứng trước, không rớt xuống đầu dòng
    const texts = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    while (texts.nextNode()) if (/ [–—] /.test(texts.currentNode.data)) texts.currentNode.data = texts.currentNode.data.replace(/ ([–—]) /g, '\u00a0$1 ');
    for (const heading of root.querySelectorAll('h3, h4, summary, .chu-de, .next-point b, .next-point strong')) {
      const words = document.createTreeWalker(heading, NodeFilter.SHOW_TEXT);
      while (words.nextNode()) {
        const text = words.currentNode;
        const glued = text.data
          .replace(GHEP, (all, before, pair) => before + pair.replace(/ /g, '\u00a0'))
          .replace(/^(\s*(?:\d+|[a-g])\.) /, '$1\u00a0')
          .replace(/ · /g, '\u00a0· ');
        if (glued !== text.data) text.data = glued;
      }
    }
    const title = root.querySelector('h3');
    if (title && point && plain(title.textContent) === plain(point.title)) title.classList.add('trung-ten');
    return template.innerHTML;
  };
})();
