(() => {
  'use strict';
  const groups = [
  {
    "title": "Nhân dân và Đặc công Hải quân Đoàn 126 trong kháng chiến",
    "photos": [
      {
        "id": "30",
        "caption": "30. Nhân dân huyện Gio Linh, tỉnh Quảng Trị đưa cán bộ Đoàn 126 qua sông đánh tàu địch.",
        "src": "assets/tu-lieu-doan-126/30.webp"
      },
      {
        "id": "32",
        "caption": "32. Chị Lành, du kích xã Do Hà, Gio Linh, Quảng Trị che dấu cán bộ, chiến sĩ Đoàn 126 tại cơ sở cách mạng tại Gio Linh.",
        "src": "assets/tu-lieu-doan-126/32.webp"
      },
      {
        "id": "33",
        "caption": "33. Tổ du kích xã Gio Linh, Quảng Trị phối hợp với chiến sĩ Đoàn 126 vận chuyển vũ khí đi đánh địch, năm 1968 - 1972.",
        "src": "assets/tu-lieu-doan-126/33.webp"
      }
    ]
  },
  {
    "title": "Di tích và hoạt động tưởng niệm",
    "photos": [
      {
        "id": "50",
        "caption": "50. Bến đò Mai Xá: Trong những năm chống Mỹ, bến đò Mai Xá là nơi bí mật đưa đón cán bộ ra vào hoạt động vùng Triệu Hải từ năm 1967 - 1971. Lực lượng Đặc công thuỷ chọn bến đò làm điểm xuất phát diệt tàu địch trên tuyến Cửa Việt - Cảng Đông Hà, trong đó, trận đánh tiêu biểu ngày 01/02/1968 đã làm nên một “Bạch Đằng trên sông Hiếu”. Đặc biệt trong 81 ngày đêm chiến đấu bảo vệ thành cổ, bến đò, đình làng Mai Xá đã trở thành điểm trung chuyển lương thực, vũ khí của nhân dân Gio Mai, Đoàn 126 và Đoàn 559 phục vụ chiến trường, góp phần tích cực vào thắng lợi chung của chiến dịch năm 1972 và sự nghiệp đấu tranh thống nhất đất nước.",
        "src": "assets/tu-lieu-doan-126/50.webp"
      },
      {
        "id": "51",
        "caption": "51. Đồng chí Phó Đô đốc Nguyễn Văn Tình, Anh hùng LLVTND, nguyên UVBCHTW Đảng, UVĐUQSTW, Bí thư Đảng ủy, Chính ủy Quân chủng Hải quân, nguyên Đoàn trưởng Đoàn 126 cùng các đại biểu và bà con nhân dân huyện Gio Linh tại Đài chiến thắng Cửa Việt, Quảng Trị.",
        "src": "assets/tu-lieu-doan-126/51.webp"
      },
      {
        "id": "211",
        "caption": "211. Các AHLLVTND của Lữ đoàn Đặc công Hải quân 126 kể truyện truyền thống tại Đài chiến thắng Cửa Việt, Quảng Trị.",
        "src": "assets/tu-lieu-doan-126/211.webp"
      }
    ]
  }
];
  const previous = stepMarkup;
  const style = document.createElement('style');
  style.textContent = '.tl126{margin:24px 0}.tl126 h4{margin:16px 0 10px}.tl126-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));gap:16px;align-items:start}.tl126 figure{margin:0;overflow:hidden;border-radius:14px;border:1px solid rgba(40,90,90,.18);background:rgba(255,255,255,.7)}.tl126 figure img{display:block;width:100%;height:auto;max-height:580px;object-fit:contain;background:#f0f3f2}.tl126 figcaption{padding:12px 14px;line-height:1.65;font-size:.92rem;color:#294443}.tl126 figcaption small{display:block;color:#536b6a;margin-top:7px}.tl126 .tl126-history-pair img{aspect-ratio:8/5;object-fit:cover;object-position:center 26%}.tl126-monument-pair{align-items:stretch}.tl126-monument-pair figure img{aspect-ratio:4/3;object-fit:cover;object-position:center}.tl126-monument-pair .tl126-monument-portrait img{object-position:center 74%}';
  document.head.append(style);
  stepMarkup = function(point) {
    const markup = previous.apply(this, arguments);
    if (Number(point.id) !== 2 || currentStep !== 4) return markup;
    const template = document.createElement('template');
    template.innerHTML = markup;
    const placements = [
      ['địa bàn có vị trí chiến lược', ['30', '33']]
    ];
    const photos = groups.flatMap(group => group.photos);
    const photoGrid = (ids, gridClass = '') => {
      const figures = photos.filter(photo => ids.includes(photo.id)).map(photo => {
        const caption = esc(photo.caption.replace(/^\d+\.\s*/, ''));
        return `<figure data-original-caption${ids.includes('33') ? ' class="tl126-history-pair"' : photo.id === '51' ? ' class="tl126-monument-portrait"' : ''}><a href="${photo.src}" target="_blank" rel="noopener noreferrer"><img src="${photo.src}" alt="${caption}" loading="lazy" decoding="async"></a><figcaption>${caption}<small>Ảnh tư liệu số ${photo.id} về Đoàn 126 Đặc công Hải quân, do nhóm nghiên cứu sưu tầm; chú thích theo tư liệu gốc.</small></figcaption></figure>`;
      }).join('');
      return '<div class="tl126 tl126-grid' + gridClass + '">' + figures + '</div>';
    };
    for (const [heading, ids] of placements) {
      placeStationPhotos(template.content, heading, photoGrid(ids));
    }
    const film = template.content.querySelector('[data-video="cham-2-tu-lieu"]');
    film?.insertAdjacentHTML('afterend', photoGrid(['51', '211'], ' tl126-monument-pair'));
    const maiXaPdf = template.content.querySelector('[data-history-pdf="assets/ho-so-di-tich/ben-thuyen-lang-mai-xa.pdf"]');
    maiXaPdf?.insertAdjacentHTML('beforebegin', photoGrid(['50']));
    return template.innerHTML;
  };
})();
