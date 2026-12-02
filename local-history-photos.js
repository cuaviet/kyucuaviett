(() => {
  const books = {
    hai: "Lịch sử Đảng bộ và nhân dân xã Gio Hải (1930–2010)",
    viet: "Lịch sử Đảng bộ và nhân dân xã Gio Việt (1930–2018)",
    mai: "Lịch sử Đảng bộ và nhân dân xã Gio Mai (1930–2010)"
  };
  const groups = [
  [
    1,
    2,
    "Tàu thuyền trong tư liệu địa phương",
    [
      [
        9,
        "Tàu thuyền trên mặt nước ven biển.",
        "shared"
      ]
    ]
  ],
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
        "Tư liệu về trận địa Bạch Đằng trên sông Hiếu.",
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
    3,
    4,
    "Ký ức làng quê",
    [
      [
        7,
        "Đồng chí Nguyễn Phú Trọng thăm và làm việc tại Gio Hải.",
        "hai"
      ],
      [
        8,
        "Đồng chí Trần Đức Lương thăm và tặng quà Mẹ Việt Nam Anh hùng tại Gio Hải.",
        "hai"
      ]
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
      ]
    ]
  ]
];
  const originalMarkup = stepMarkup;

  stepMarkup = function (point) {
    const markup = originalMarkup(point);
    const matches = groups.filter(([id, step]) => id === point.id && step === currentStep);
    if (!matches.length) return markup;

    const sections = matches.map(([, , title, photos]) => {
      const figures = photos.map(([id, caption, book]) => {
        const src = 'assets/tu-lieu-dia-phuong/Cua_Viet_' + two(id) + '.jpg';
        const source = book === 'shared'
          ? 'Ảnh xuất hiện trong hai nhóm tư liệu: ' + books.viet + ' và ' + books.mai + '.'
          : 'Nguồn: ' + books[book] + '.';
        return `<figure class="station-monument">
          <a href="${src}" target="_blank" rel="noopener" aria-label="Mở ảnh lớn: ${esc(caption)}">
            <img src="${src}" alt="${esc(caption)}" loading="lazy" decoding="async" style="height:auto;object-fit:contain">
          </a>
          <figcaption>${esc(caption)} <small class="photo-reference">${esc(source)}</small></figcaption>
        </figure>`;
      }).join('');
      return `<section class="archive-photo-section"><h4>${esc(title)}</h4><div class="station-gallery">${figures}</div></section>`;
    }).join('');
    return markup + `<details class="station-body archive-photo-details" style="margin-top:1rem">
      <summary>Tư liệu từ sách lịch sử địa phương</summary>
      ${sections}
    </details>`;
  };
})();
