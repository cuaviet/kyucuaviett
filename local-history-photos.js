function placeStationPhotos(fragment, headingText, gallery, before) {
  if (before) {
    before.insertAdjacentHTML('beforebegin', gallery);
    return;
  }
  const headings = [...fragment.querySelectorAll('h3, h4')];
  const heading = headings.find(item => item.textContent.includes(headingText)) || headings[0];
  if (!heading) return;
  const introduction = heading.nextElementSibling;
  const anchor = introduction?.matches('p') ? introduction : heading;
  anchor.insertAdjacentHTML('afterend', gallery);
}

(() => {
  const books = {
    hai: "Lịch sử Đảng bộ và nhân dân xã Gio Hải (1930–2010)",
    viet: "Lịch sử Đảng bộ và nhân dân xã Gio Việt (1930–2018)",
    mai: "Lịch sử Đảng bộ và nhân dân xã Gio Mai (1930–2010)"
  };
  const groups = [

  [
    2,
    4,
    "Hoạt động kháng chiến ở Gio Hải",
    [
      [
        2,
        "Anh hùng Nguyễn Ngọc Lê thao tác chế tạo mìn.",
        "hai"
      ],
      [
        3,
        "Du kích Gio Hải thu chiến lợi phẩm sau trận đánh.",
        "hai"
      ],
      [
        4,
        "Du kích Gio Hải chuẩn bị cho cuộc đấu tranh chính trị.",
        "hai"
      ],
      [
        5,
        "Bia tưởng niệm các liệt sĩ và đồng bào hy sinh trong trận bom B52 ở thôn Điềm Hà Hạ.",
        "hai"
      ]
    ]
  ],
  [
    2,
    4,
    "Gio Mai trong những năm kháng chiến",
    [
      [
        13,
        "Hình ảnh làng xóm bốc cháy trong tư liệu Gio Mai.",
        "mai"
      ],
      [
        17,
        "Đội thuyền vận chuyển phục vụ chiến dịch giải phóng Quảng Trị.",
        "mai"
      ],
      [
        20,
        "Tư liệu về trận địa Bạch Đằng trên tuyến đường thủy Cửa Việt – Đông Hà.",
        "mai"
      ],
      [
        21,
        "Lực lượng địa phương và Đặc công Lữ đoàn 126 Hải quân.",
        "mai"
      ],
      [
        22,
        "Ban chỉ huy kiểm tra công tác xây dựng trận địa.",
        "mai"
      ],
      [
        23,
        "Công tác chuẩn bị trước khi bước vào chiến dịch.",
        "mai"
      ]
    ]
  ],
  [
    3,
    4,
    "Ký ức chiến tranh",
    [
      [
        6,
        "Chân dung Anh hùng Trương Quang Thọ.",
        "hai"
      ],
      [
        16,
        "Lãnh đạo xã họp bàn công tác phục vụ chiến dịch giải phóng Thành cổ Quảng Trị.",
        "mai"
      ],
      [
        18,
        "Cán bộ, du kích xã Gio Hải tham gia phục vụ chiến dịch bảo vệ Thành cổ Quảng Trị.",
        "mai"
      ],
      [
        19,
        "Cảnh hướng dẫn đồng đội sử dụng vũ khí trong tư liệu Gio Mai.",
        "mai"
      ]
    ]
  ],
  [
    4,
    4,
    "Văn hóa tri ân",
    [
      [
        7,
        "Đồng chí Nguyễn Phú Trọng, Ủy viên Bộ Chính trị, Chủ tịch Quốc hội, về thăm và làm việc tại xã Gio Hải (nay thuộc xã Cửa Việt).",
        "hai"
      ],
      [
        8,
        "Đồng chí Trần Đức Lương, Ủy viên Bộ Chính trị, Chủ tịch nước, về thăm và tặng quà Mẹ Việt Nam anh hùng Bùi Thị Con, xã Gio Hải, ngày 25/4/2003.",
        "hai"
      ],
      [null, "Thế hệ trẻ dâng hương tưởng niệm, tri ân các anh hùng liệt sĩ – tiếp nối truyền thống “Uống nước nhớ nguồn”.", "Ảnh tư liệu do nhóm dự án cung cấp", { src: "assets/cham-4-doi-song/hoc-sinh-dang-huong.webp", crop: "incense" }],
      [null, "Học sinh chụp ảnh lưu niệm cùng các đại biểu tại Đài chiến thắng Cửa Việt.", "Ảnh tư liệu do nhóm dự án cung cấp", { src: "assets/cham-4-doi-song/hoc-sinh-tai-dai-chien-thang-cua-viet.jpg", crop: "memorial" }]
    ]
  ],
  [
    4,
    4,
    "Nghề biển và sinh hoạt cộng đồng",
    [
      [
        10,
        "Ngư dân làm việc bên mẻ cá và ngư cụ.",
        "shared"
      ],
      [
        11,
        "Mẻ cá trong lưới kéo trên biển.",
        "viet"
      ],
      [
        12,
        "Thuyền trang trí cờ trong sinh hoạt cộng đồng trên mặt nước.",
        "viet"
      ],
      [null,"Khu neo đậu tránh trú bão kết hợp cảng cá Bắc Cửa Việt, tháng 5/2025.","Nguyên Lý, TTXVN",{"src":"assets/bao-chi/ttxvn-ha-tang-cang-ca-bac-cua-viet.jpg","url":"https://vnanet.vn/vi/anh/anh-thoi-su-trong-nuoc-1014/quang-tri-gap-rut-hoan-thanh-cac-du-an-ha-tang-nghe-ca-8062109.html"}]
    ]
  ]
];
  const planningNotes = {
  "1": {
    "step": 0,
    "title": "Đọc thêm · Địa hình vùng cửa biển",
    "text": [
      "Tài liệu quy hoạch mô tả phạm vi nghiên cứu khoảng 5.086 ha, với hơn 10 km bờ biển ở phía đông bắc và xã Nam Cửa Việt ở phía đông nam. Khu vực ven biển có bãi cát, cồn cát, còn phía tây có vùng đồng bằng thấp phục vụ sản xuất nông nghiệp và nuôi trồng thủy sản.",
      "Địa hình thấp ở cửa sông khiến việc thoát lũ và bảo vệ bờ trước xói lở trở thành những nội dung cần tính đến trong quy hoạch."
    ],
    "pages": "5–6"
  },
  "4": {
    "step": 4,
    "title": "Đọc thêm · Nghề cá và du lịch biển",
    "text": [
      "Phần hiện trạng của tài liệu ghi nhận hơn 250 tàu cá công suất lớn, với sản lượng khai thác trên 15.000 tấn mỗi năm. Cảng cá Cửa Việt được giới thiệu là nơi phục vụ nghề cá và neo đậu tránh trú bão.",
      "Tài liệu cũng ghi nhận du lịch biển thu hút hơn 600.000 lượt khách mỗi năm và có tính mùa vụ rõ. Đây là số liệu hiện trạng được nêu trong tài liệu."
    ],
    "pages": "8"
  },
  "5": {
    "step": 4,
    "title": "Cửa Việt xanh · Định hướng đến năm 2050",
    "text": [
      "Báo cáo định hướng phát triển du lịch và dịch vụ ven biển gắn với bãi tắm, công viên và lối tiếp cận biển cho cộng đồng. Dọc đoạn sông qua Cửa Việt, tài liệu đề xuất bố trí không gian sinh hoạt và dịch vụ ở vị trí phù hợp, đồng thời bảo vệ bờ sông và duy trì đường thoát lũ.",
      "Trong danh mục ưu tiên 2025–2030, báo cáo đề xuất cải thiện thoát nước, thu gom và xử lý nước thải, bổ sung cây xanh và không gian công cộng ven biển."
    ],
    "prompt": "Nếu làm một bản đồ «Cửa Việt xanh», bạn sẽ đánh dấu nơi nào cần thêm lối xuống biển, bóng mát hoặc điểm thu gom rác? Hãy giải thích lựa chọn của mình.",
    "pages": "24, 28, 40–41"
  }
};
  const planningNotice = "https://cuaviet.quangtri.gov.vn/chi-tiet-tin/-/view-article/1/1755510086227/1793781453660";

  function addPlanningNote(markup, pointId) {
    const note = planningNotes[pointId];
    if (!note || note.step !== currentStep) return markup;

    const paragraphs = note.text.map(text => `<p>${esc(text)}</p>`).join('');
    const prompt = note.prompt ? `<p><strong>Gợi ý cho bạn</strong><br>${esc(note.prompt)}</p>` : '';
    const section = `<section class="info-box" aria-labelledby="local-planning-${pointId}">
      <h4 id="local-planning-${pointId}">${esc(note.title)}</h4>
      ${paragraphs}${prompt}
      <p class="source-note">Nguồn: <cite>Báo cáo quy hoạch chung xã Cửa Việt đến năm 2050</cite>, tr. ${esc(note.pages)}.
        <a href="${planningNotice}" target="_blank" rel="noopener noreferrer">Thông tin hội nghị lấy ý kiến của UBND xã</a>.</p>
    </section>`;
    if (pointId === 5) {
      const survey = '<button class="btn btn-primary" data-action="step" data-step="7" data-open-survey>';
      if (markup.includes(survey)) return markup.replace(survey, section + survey);
    }
    const climate = pointId === 1 ? `<section class="info-box" aria-labelledby="local-climate-1">
      <h4 id="local-climate-1">Đọc thêm · Khí hậu vùng cửa biển</h4>
      <p>Cửa Việt có khí hậu nhiệt đới gió mùa. Vào mùa hè, gió Tây Nam có thể mang theo thời tiết khô nóng. Mưa tập trung vào những tháng cuối năm. Khi có bão hoặc áp thấp nhiệt đới, mưa lớn và sóng mạnh có thể làm gián đoạn việc ra khơi và gây ngập ở những vùng thấp ven sông.</p>
      <p class="source-note"><a href="https://quangtriclimate.vn/baocaokhihau/danhgiakhqtri/" target="_blank" rel="noopener noreferrer">Nguồn: Đánh giá khí hậu tỉnh Quảng Trị</a>.</p>
    </section>` : '';
    return markup + `<div class="station-body">${section}${climate}</div>`;
  }

  const originalMarkup = stepMarkup;

  stepMarkup = function (point) {
    const markup = addPlanningNote(originalMarkup(point), point.id);
    const matches = groups.filter(([id, step]) => id === point.id && step === currentStep);
    if (!matches.length) return markup;

    const template = document.createElement('template');
    template.innerHTML = markup;
    const headings = {
      'Tàu thuyền trong tư liệu địa phương': 'Cửa Việt xưa và nay',
      'Hoạt động kháng chiến ở Gio Hải': 'địa bàn có vị trí chiến lược',
      'Gio Mai trong những năm kháng chiến': 'Những địa chỉ lưu giữ lịch sử',
      'Ký ức chiến tranh': 'Ký ức chiến tranh',
      'Văn hóa tri ân': 'Văn hóa tri ân',
      'Nghề biển và sinh hoạt cộng đồng': 'Khai thác và dịch vụ nghề cá'
    };
    for (const [, , title, photos] of matches) {
      const figures = photos.map(([id, caption, book, article]) => {
        const src = article?.src || 'assets/tu-lieu-dia-phuong/Cua_Viet_' + two(id) + '.jpg';
        const source = book === 'shared'
          ? 'Nguồn tư liệu: ' + books.viet + ' và ' + books.mai + '.'
          : 'Nguồn: ' + books[book] + '.';
        return `<figure class="station-monument" data-original-caption>
          <a href="${src}" target="_blank" rel="noopener" aria-label="Mở ảnh lớn: ${esc(caption)}">
            <img src="${src}" alt="${esc(caption)}" loading="lazy" decoding="async" ${article?.crop ? `class="tribute-crop tribute-crop--${article.crop}"` : 'style="height:auto;object-fit:contain"'}>
          </a>
          <figcaption>${esc(caption)} <small class="photo-reference">${article?.url ? `<a href="${esc(article.url)}" target="_blank" rel="noopener noreferrer">${esc(book)}</a>` : esc(article ? book : source)}</small></figcaption>
        </figure>`;
      }).join('');
      const before = title === 'Văn hóa tri ân' ? template.content.querySelector('[data-tribute-message]') : null;
      placeStationPhotos(template.content, headings[title], '<div class="station-gallery">' + figures + '</div>', before);
    }
    return template.innerHTML;
  };
})();
