'use strict';

const stepPaths = ['bat-dau', 'thu-doan', 'hinh-anh', 'nghe', 'kham-pha', 'ghi-nho', 'ky-uc', 'di-tiep'];
const stationHash = (id, step) => '#cham-' + id + (step ? '/' + stepPaths[step] : '');
const homeHash = () => location.hash.match(/^#cham-[1-5](?:\/[^/]+)?$/);
const resumeKey = 'cham-cua-viet-last-step';
let returnHash = '#memory-map';
let stationOpener = null;
const stationPlayerResets = new WeakMap();

function pauseStationVideos() {
  experience.querySelectorAll('video').forEach(video => video.pause());
  experience.querySelectorAll('iframe').forEach(frame => stationPlayerResets.get(frame)?.());
}

document.addEventListener('click', event => {
  if (experience.open || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const opener = event.target.closest('[data-action="select"], [data-action="open-point"], [data-action="continue"], a[href^="#cham-"]');
  if (!opener || opener.closest('dialog')) return;
  stationOpener = opener;
  if (opener.matches('a')) returnHash = location.hash;
}, true);

function lastStep() {
  try {
    const saved = JSON.parse(localStorage.getItem(resumeKey));
    if (saved && points.some(point => point.id === saved.id) && stepPaths[saved.step]) return saved;
  } catch {}
  return null;
}

function writeStationAddress() {
  const hash = stationHash(currentPoint, currentStep);
  if (location.hash !== hash) history.replaceState(null, '', hash);
  try {
    localStorage.setItem(resumeKey, JSON.stringify({ id: currentPoint, step: currentStep }));
  } catch {}
}

const showOriginalPoint = openPoint;
openPoint = function (id, step = 0, opener = null) {
  if (!points.some(point => point.id === id)) return;
  if (!experience.open && opener) stationOpener = opener;
  if (!homeHash()) {
    returnHash = location.hash;
    history.pushState(null, '', stationHash(id, step));
  }
  showOriginalPoint(id, step);
  writeStationAddress();
  experience.scrollTop = 0;
  $('.station-close', experience)?.focus({ preventScroll: true });
  document.dispatchEvent(new CustomEvent('cv:station-open', { detail: { id } }));
};

function openAddress() {
  const requested = homeHash()?.[0].match(/^#cham-([1-5])(?:\/([a-z-]+))?$/);
  if (requested) {
    const step = Math.max(0, stepPaths.indexOf(requested[2]));
    openPoint(Number(requested[1]), step);
  } else if (experience.open) {
    closeDialog(experience);
  }
}

window.addEventListener('hashchange', openAddress);
experience.addEventListener('close', () => {
  if (experience.open) return;
  if (homeHash()) history.replaceState(null, '', returnHash || location.pathname + location.search);
  pauseStationVideos();
  const opener = stationOpener;
  stationOpener = null;
  if (opener?.isConnected) opener.focus({ preventScroll: true });
  else if (opener?.dataset.id) {
    const className = opener.matches('.map-pin') ? '.map-pin' : '.point-card';
    $(className + '[data-id="' + opener.dataset.id + '"]')?.focus({ preventScroll: true });
  }
});
window.addEventListener('pagehide', pauseStationVideos);

const openOriginalUtility = showUtility;
showUtility = function (title, markup) {
  pauseStationVideos();
  openOriginalUtility(title, markup);
};

const originalStationMarkup = stepMarkup;
function mePhotoGallery() {
  const photos = [
    ['me-tran-thi-lanh-thoi-tre.jpg', 'Mệ Trần Thị Lành thời trẻ.'],
    ['ba-gap-nhom-hoc-sinh.webp', 'Học sinh gặp gỡ và lắng nghe người kể chuyện trong chuyến sưu tầm tư liệu'],
    ['ba-tu-lieu-bang-khen.webp', 'Bằng khen của Ủy ban Nhân dân Cách mạng tỉnh Quảng Trị trong bộ tư liệu được lưu giữ'],
    ['ba-tu-lieu-giay-chung-nhan.webp', 'Những giấy chứng nhận danh hiệu Dũng sĩ trong bộ tư liệu']
  ];
  return interviewArchiveGallery(photos, 'cham-two-me-photo-heading', 'Hình ảnh tư liệu từ cuộc gặp gỡ người kể chuyện',
    'Những tấm ảnh, giấy chứng nhận và kỷ niệm do nhóm dự án sưu tầm, ghi lại. Chọn ảnh để xem nguyên bản.');
}

function quyenPhotoGallery(videoKey) {
  return interviewArchiveGallery(
    [["ong-vo-linh-quyen-chan-dung.webp","Ảnh chân dung ông Võ Linh Quyền."],["ong-vo-linh-quyen-bang-khen.webp","Bằng khen, giấy khen và thiệp mừng thọ của ông Võ Linh Quyền."]],
    `quyen-photo-heading-${videoKey}`, 'Ảnh tư liệu về ông Võ Linh Quyền');
}

function interviewArchiveGallery(photos, headingId, title, intro = '') {
  return `<section class="interview-photo-section interview-photo-section--archive" aria-labelledby="${esc(headingId)}">
    <h4 id="${esc(headingId)}">${esc(title)}</h4>
    ${intro ? `<p>${esc(intro)}</p>` : ''}
    <div class="interview-photo-grid interview-photo-grid--archive">${photos.map(([name, description]) =>
      `<figure class="interview-archive-card"><a href="assets/cham-3-anh-tu-lieu/${name}" target="_blank" rel="noopener noreferrer" aria-label="Xem lớn: ${esc(description)}"><img src="assets/cham-3-anh-tu-lieu/${name}" alt="${esc(description)}" loading="lazy"></a><figcaption>${esc(description)}</figcaption></figure>`).join('')}</div>
  </section>`;
}

const creativeWritingTemplates = [
  {title: 'Bưu thiếp quê hương', file: 'Buu_thiep_que_huong.txt', hint: 'Viết 50–80 chữ gửi một người bạn. Chọn một hình ảnh hoặc kỷ niệm ở Cửa Việt và kể vì sao bạn nhớ.', fields: ['Lời nhắn trên bưu thiếp']},
  {title: 'Phóng viên làng biển', file: 'Phong_vien_lang_bien.txt', hint: 'Chọn một người bạn muốn phỏng vấn và viết ba câu hỏi mở để người ấy kể lại trải nghiệm của mình.', fields: ['Câu hỏi 1', 'Câu hỏi 2', 'Câu hỏi 3']},
  {title: 'Một phút giới thiệu Cửa Việt', file: 'Mot_phut_gioi_thieu_Cua_Viet.txt', hint: 'Viết lời dẫn để đọc trong khoảng một phút. Đọc thử thành tiếng để chọn chi tiết đáng nhớ nhất.', fields: ['Mở đầu – Chào và giới thiệu chủ đề', 'Nội dung – Kể một câu chuyện hoặc giới thiệu một địa điểm', 'Kết – Gửi lời mời hoặc thông điệp']}
];

const creativeStorageKey = index => 'cham-cua-viet-creative-' + index;
function readCreativeEntry(index) {
  try { return JSON.parse(localStorage.getItem(creativeStorageKey(index))); }
  catch { return null; }
}
function creativeEntryMarkup(entry, template) {
  if (!entry) return '';
  return `<h3>Bài đã lưu</h3><p><strong>Họ và tên:</strong> ${esc(entry.name)}</p>
    ${template.fields.map((label, i) => `<p><strong>${esc(label)}</strong><br>${esc(entry.answers[i]).replace(/\n/g, '<br>')}</p>`).join('')}`;
}
document.addEventListener('click', event => {
  const button = event.target.closest('button[data-creative-template]');
  if (!button) return;
  const index = Number(button.dataset.creativeTemplate);
  const template = creativeWritingTemplates[index];
  if (!template) return;
  const saved = readCreativeEntry(index);
  showUtility(template.title, `<p>${template.hint}</p>
    <form class="note-form" data-creative-writing="${index}">
      <label for="creative-author">Họ và tên</label>
      <input id="creative-author" name="author" type="text" maxlength="100" autocomplete="name" value="${esc(saved?.name ?? '')}" required>
      ${template.fields.map((label, field) => `<label for="creative-${index}-${field}">${label}</label>
        <textarea id="creative-${index}-${field}" rows="${index === 0 ? 5 : 3}" maxlength="2000" required>${esc(saved?.answers?.[field] ?? '')}</textarea>`).join('')}
      <button class="btn btn-primary" type="submit">Lưu bài</button>
      <button class="btn btn-outline" type="submit" value="download">Tải bài về (.txt)</button>
      <p>Họ tên và bài viết được lưu riêng trên trình duyệt này.</p>
      <p role="status"></p>
    </form><section data-creative-saved>${creativeEntryMarkup(saved, template)}</section>`);
});
document.addEventListener('submit', event => {
  const form = event.target;
  if (!form.matches('[data-creative-writing]')) return;
  event.preventDefault();
  const index = Number(form.dataset.creativeWriting);
  const template = creativeWritingTemplates[index];
  const fields = [...form.querySelectorAll('textarea')];
  const answers = fields.map(field => field.value.trim());
  const status = form.querySelector('[role="status"]');
  const name = form.elements.author.value.trim();
  if (!name) {
    status.textContent = 'Hãy nhập họ và tên.';
    form.elements.author.focus();
    return;
  }
  const emptyIndex = answers.findIndex(answer => !answer);
  if (emptyIndex >= 0) {
    status.textContent = 'Hãy điền các mục còn trống trước khi tiếp tục.';
    fields[emptyIndex].focus();
    return;
  }
  if (index === 0) {
    const wordCount = answers[0].match(/[\p{L}\p{N}]+(?:[-’'][\p{L}\p{N}]+)*/gu)?.length || 0;
    if (wordCount < 50 || wordCount > 80) {
      status.textContent = `Bài có ${wordCount} chữ. Hãy chỉnh về 50–80 chữ trước khi tiếp tục.`;
      fields[0].focus();
      return;
    }
  }
  if (event.submitter?.value !== 'download') {
    const entry = { name, answers };
    try {
      localStorage.setItem(creativeStorageKey(index), JSON.stringify(entry));
      form.nextElementSibling.innerHTML = creativeEntryMarkup(entry, template);
      status.textContent = 'Đã lưu bài.';
    } catch {
      status.textContent = 'Trình duyệt không cho lưu bài. Bạn có thể tải bài về.';
    }
    return;
  }
  const content = [template.title, 'Họ và tên: ' + name, ...answers.map((answer, i) => template.fields[i] + '\n' + answer)].join('\n\n');
  const url = URL.createObjectURL(new Blob([content], {type: 'text/plain;charset=utf-8'}));
  const link = document.createElement('a');
  link.href = url;
  link.download = template.file;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  status.textContent = 'Đã yêu cầu tải bài.';
});

const geographicTopics = [
  ['Sông Thạch Hãn', 'Dòng sông dẫn nước từ đất liền về Cửa Việt rồi đổ ra biển Đông. Đường thủy gắn vùng cửa biển với các địa bàn ở phía trong.', {
    src: 'assets/toan-canh-cua-viet.webp',
    width: 1440,
    height: 704,
    caption: 'Cửa sông Thạch Hãn tại Cửa Việt nhìn từ trên cao.'
  }],
  ['Cảng Cửa Việt', 'Vị trí ở cửa sông giúp cảng kết nối vận tải đường biển, vận chuyển hàng hóa và dịch vụ phục vụ kinh tế địa phương.', {
    src: 'assets/bao-chi/congluan-ho-dan-song-mon.webp',
    width: 1000,
    height: 586,
    caption: 'Hoạt động bốc xếp hàng hóa tại cảng Cửa Việt.',
    source: 'https://congluan.vn/quang-tri-hang-chuc-ho-dan-song-mon-vi-du-an-mo-rong-cang-cua-viet-post326674.html',
    credit: 'V.T / Nhà báo và Công luận'
  }],
  ['Biển Đông và cư dân ven biển', 'Khai thác thủy sản, dịch vụ và du lịch là những hoạt động giúp nhận ra nhịp sống hôm nay ở vùng cửa biển.', {
    src: 'assets/nhip-song-ben-ca.webp',
    width: 1200,
    height: 800,
    caption: 'Người dân đưa cá lên bờ tại cảng cá Bắc Cửa Việt.',
    source: 'https://vov.vn/kinh-te/ngu-dan-quang-tri-ron-rang-phien-bien-cuoi-nam-post1148171.vov',
    credit: 'VOV'
  }]
];
const geographyTimeline = [
  ['Thời chúa Nguyễn', 'Năm 1558, đoàn thuyền của Nguyễn Hoàng đi qua Cửa Việt trước khi ông lập dinh ở Ái Tử. Từ cửa biển này, thuyền bè có thể theo sông Thạch Hãn vào sâu trong đất liền.', null,
    { text: 'Ngô Thanh Long, “Chúa Nguyễn Hoàng... Hành trình “vạn đại””, Báo Quảng Trị', url: 'https://baoquangtri.vn/dat-va-nguoi-quang-tri/202509/chua-nguyen-hoang-hanh-trinh-van-dai-8682141/' }],
  ['Thời kỳ chiến tranh', 'Trong chiến tranh, cảng Cửa Việt giữ vị trí quan trọng trên tuyến đường thủy nối biển với vùng đất phía trong. Cuối tháng 1/1973, nơi đây diễn ra trận Cửa Việt, một dấu mốc trong lịch sử Quảng Trị.', null,
    { text: 'Nguyễn Xuân Vượng, “Trận Cửa Việt, trước và sau ngày ký Hiệp định Paris 27/01/1973”, Cục Văn thư và Lưu trữ nhà nước', url: 'https://www.archives.org.vn/gioi-thieu-tai-lieu-nghiep-vu/tran-cua-viet-truoc-va-sau-ngay-ky-hiep-dinh-paris-27-1-1973.htm' }],
  ['Từ thời kỳ đổi mới đến nay', 'Sau mỗi chuyến biển, ngư dân đưa hải sản về bến bán cho thương lái. Cùng với nghề cá, vận tải biển và du lịch mở thêm cơ hội làm ăn cho người dân Cửa Việt.']
];

function chamTwoLocalHistory() {
  const heritageRegister = 'https://vbpl.vn/FileData/TW/Lists/vbpq/Attachments/119717/VanBanGoc_nq17.pdf';
  const places = [
    {
      title: 'Rú Hoàng Hà — địa danh trong ký ức kháng chiến',
      id: 'ru-hoang-ha',
      record: 'Lý lịch di tích Rú Hoàng Hà',
      pdf: 'assets/ho-so-di-tich/ru-hoang-ha.pdf',
      text: 'Rú Hoàng Hà được ghi nhận là di tích lịch sử tại xã Gio Việt cũ trong danh mục của HĐND tỉnh Quảng Trị. Bài viết của Báo Quân đội nhân dân về Cửa Việt năm 1968 cũng nhắc đến khu rú và làng Hoàng Hà. Địa danh này mở thêm một góc nhìn về lịch sử vùng cửa biển trước dấu mốc năm 1973.',
      sources: [
        ['Báo Quân đội nhân dân — Quyết chiến bên bờ sông Cửa Việt', 'https://www.qdnd.vn/phong-su-dieu-tra/phong-su/quyet-chien-ben-bo-song-cua-viet-449178']
      ]
    },
    {
      title: 'Bến thuyền làng Mai Xá',
      record: 'Lý lịch di tích Bến thuyền làng Mai Xá',
      pdf: 'assets/ho-so-di-tich/ben-thuyen-lang-mai-xa.pdf',
      text: 'Bến đò Mai Xá gắn với đời sống và những chuyến qua sông của người dân. Trong những năm 1947–1952, bà Nguyễn Thị Xinh làm nhiệm vụ đưa đón cán bộ, bộ đội tại đây; những chuyến đò còn chở người dân đi sản xuất, mua bán. Đến năm 1972, bến đò là nơi chuyển hàng tiếp tế và đón thương binh từ chiến trường Quảng Trị. Hồ sơ di tích còn ghi nhận đây là điểm tiếp chuyển người và hàng cho tuyến chi viện Trường Sơn – đường Hồ Chí Minh.',
      sources: [
        ['Hội Liên hiệp Phụ nữ Việt Nam — Những cô gái “đưa đò” trên dòng Thạch Hãn', 'https://www.hoilhpn.org.vn/en_US/web/guest/tin-chi-tiet/-/chi-tiet/nhung-co-gai-quot-%C4%91ua-%C4%91o-quot-tren-dong-thach-han-18381-101.html'],
        ['Báo Quân đội nhân dân — Hào hùng bến đò Mai Xá', 'https://www.qdnd.vn/chinh-tri/tiep-lua-truyen-thong/hao-hung-ben-do-mai-xa-780287']
      ]
    },
    {
      title: 'Nhà thờ họ Lê',
      pdf: 'assets/ho-so-di-tich/nha-tho-ho-le.pdf',
      record: 'Lý lịch di tích cấp tỉnh Nhà thờ họ Lê (2021)',
      text: 'Nhà thờ họ Lê ở thôn Hoàng Hà là nơi thờ tự và sinh hoạt của dòng họ. Theo hồ sơ, chi bộ Linh Hà được thành lập tại đây ngày 10 tháng 1 năm 1946. Công trình được xếp hạng di tích lịch sử cấp tỉnh năm 1996.',
      sources: [['Danh mục di tích của HĐND tỉnh Quảng Trị, Phụ lục III (PDF, trang 12)', heritageRegister + '#page=12']]
    },
    {"title":"Đình làng Mai Xá Chánh","pdf":"assets/ho-so-di-tich/dinh-lang-mai-xa.pdf","text":"Đình làng Mai Xá Chánh là nơi thờ tự và sinh hoạt chung của cư dân làng Mai Xá. Hồ sơ giải thích tên Mai Xá Chánh dùng để phân biệt làng gốc với Mai Xá Thị, còn gọi là Phường Hàng. Câu chuyện tên làng cho thấy cách người dân gìn giữ ký ức về quá trình lập làng.","record":"Lý lịch di tích Đình làng Mai Xá"},
    {"title":"Miếu Mộc Bài","pdf":"assets/ho-so-di-tich/mieu-moc-bai.pdf","text":"Miếu Mộc Bài là nơi thờ thành hoàng làng Nhĩ Trung. Theo hồ sơ, chi bộ xã Linh Phùng thành lập tại đây vào tháng 6 năm 1946. Trong giai đoạn 1968–1970, địa điểm này còn gắn với hoạt động hội họp và cất giữ tài liệu của lực lượng địa phương.","record":"Lý lịch di tích cấp tỉnh Miếu Mộc Bài (2022)"},
    {"title":"Địa điểm Đồn Nhĩ Hạ","pdf":"assets/ho-so-di-tich/don-nhi-ha.pdf","text":"Đồn Nhĩ Hạ là đồn do quân đội Pháp xây dựng tại thôn Nhĩ Hạ. Hồ sơ ghi lại cuộc tập kích đồn vào tháng 6 năm 1953 của du kích xã và bộ đội địa phương huyện Gio Linh.","record":"Lý lịch di tích cấp tỉnh Địa điểm Đồn Nhĩ Hạ (2021)"},
    {"title":"Vụ thảm sát làng Tân Minh","pdf":"assets/ho-so-di-tich/lang-tan-minh.pdf","text":"Hồ sơ ghi lại vụ thảm sát xảy ra ngày 15 tháng 10 năm 1947 và những mất mát của người dân làng Tân Minh. Tư liệu cũng kể về nguồn gốc của làng, vốn là xóm Lại An Đông, và quá trình hình thành tên gọi Tân Minh.","record":"Lý lịch di tích Vụ thảm sát làng Tân Minh"},
    {"title":"Lòi Thị","pdf":"assets/ho-so-di-tich/loi-thi.pdf","text":"Lòi Thị nằm phía đông khu dân cư thôn Tân Minh. Nơi đây ghi dấu sự kiện ngày 2 tháng 5 năm 1957, khi một cuộc họp của chi bộ xã Gio Mỹ bị phát hiện. Hồ sơ ghi lại việc Bí thư chi bộ Nguyễn Đăng Lam cầm chân lực lượng bao vây để đồng đội thoát ra.","record":"Lý lịch di tích cấp tỉnh Lòi Thị (2022)"},
    {"title":"Địa điểm ghi dấu trận chống càn thôn Diêm Hà","pdf":"assets/ho-so-di-tich/tran-chong-can-diem-ha.pdf","text":"Ngày 18 tháng 8 năm 1964, du kích xã Gio Hải chặn cuộc càn vào thôn Diêm Hà. Hồ sơ nêu ý nghĩa của trận đánh đối với việc bảo vệ người dân và lực lượng cách mạng ở vùng đông Gio Linh.","record":"Lý lịch di tích cấp tỉnh Địa điểm ghi dấu trận chống càn thôn Diêm Hà (2022)"},
    {
      title: 'Địa điểm trận đánh tàu Xóm Vụng',
      id: 'tran-danh-tau-xom-vung',
      pdf: 'assets/ho-so-di-tich/tran-danh-tau-xom-vung.pdf',
      record: 'Lý lịch di tích cấp tỉnh Địa điểm trận đánh tàu Xóm Vụng (2021)',
      text: 'Hồ sơ ghi lại sự kiện ngày 3 tháng 10 năm 1968 tại Xóm Vụng, Cửa Việt. Tài liệu giới thiệu địa điểm, bối cảnh lịch sử và có ảnh khảo sát di tích.'
    },
    {"title":"Địa điểm lưu niệm trận địa Xóm Phường","pdf":"assets/ho-so-di-tich/tran-dia-xom-phuong.pdf","text":"Trận địa nằm ở Xóm Phường, thôn Nhĩ Trung, thuộc xã Gio Thành theo địa danh trong hồ sơ. Ngày 6 tháng 5 năm 1968, trận đánh tại đây gắn với nỗ lực bảo vệ vùng giải phóng và tuyến vận tải thủy Cửa Việt – Đông Hà.","record":"Lý lịch di tích Địa điểm lưu niệm trận địa Xóm Phường (2019)"},
    {"title":"Địa điểm Trại tập trung Cửa Việt","pdf":"assets/ho-so-di-tich/trai-tap-trung-cua-viet.pdf","text":"Từ năm 1966 đến năm 1972, khu vực phía bắc cảng Cửa Việt, trải từ thôn Long Hà đến cảng, được dùng để dồn dân vào sinh sống tập trung. Hồ sơ ghi lại điều kiện sinh hoạt dưới sự kiểm soát và hoạt động bí mật của lực lượng cách mạng địa phương.","record":"Lý lịch di tích cấp tỉnh Địa điểm Trại tập trung Cửa Việt (2023)"}
  ];
  return `<section class="cham-two-local-history" aria-labelledby="cham-two-local-history-title">
    <h3 class="history-section-heading" id="cham-two-local-history-title"><span class="history-section-number">2.</span> <span>Những địa chỉ lưu giữ lịch sử Cửa Việt</span></h3>
    <p>Dấu ấn địa phương còn nằm ở bến đò, khu rú và công trình của làng. Mỗi địa danh lưu giữ một câu chuyện về người dân nơi đây.</p>
    <div class="history-place-grid">${places.map(place => `<div data-history-place="${esc(place.id || '')}">
      <button type="button" class="history-place-button" data-open-history aria-haspopup="dialog">
        <span>${esc(place.title)}</span><svg class="icon" aria-hidden="true"><use href="#i-arrow"/></svg>
      </button>
      <div data-history-body hidden>
      <p>${esc(place.text)}</p>
      ${place.record ? `<p class="source-note">Hồ sơ: ${esc(place.record)}.</p>` : ''}
      ${place.sources?.length ? `<p class="source-note">Nguồn: ${place.sources.map(([label, url]) => `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)}</a>`).join(' · ')}</p>` : ''}
      ${place.pdf ? `<div data-history-pdf="${esc(place.pdf)}"><p role="status">Đang chuẩn bị các trang hồ sơ…</p></div>` : ''}
      </div>
    </div>`).join('')}</div>
    <p class="source-note">Tư liệu do Phòng Văn hóa – Xã hội xã Cửa Việt cung cấp.</p>
  </section>`;
}

function showHistoryPlace(place) {
  const title = place.querySelector('[data-open-history]').textContent.trim();
  const body = place.querySelector('[data-history-body]');
  showUtility(esc(title), body.innerHTML);
  const viewer = utility.querySelector('[data-history-pdf]');
  if (viewer) renderHistoryPdf(viewer);
}

experience.addEventListener('click', event => {
  const button = event.target.closest('[data-open-history]');
  if (button) showHistoryPlace(button.closest('[data-history-place]'));
});

utility.addEventListener('close', () => {
  if (!utility.open && utility.querySelector('[data-history-pdf]')) {
    utility.querySelector('#utility-content').replaceChildren();
  }
});

const requestedHistoryPdf = new URLSearchParams(location.search).get('ho-so');
const directHistoryPdf = requestedHistoryPdf === 'mai-xa' ? 'ben-thuyen-lang-mai-xa' : requestedHistoryPdf;
if (directHistoryPdf && /^[a-z0-9-]+$/.test(directHistoryPdf)) {
  const openHistoryPdf = () => {
    const details = document.querySelector(`[data-history-place="${directHistoryPdf}"], [data-history-place]:has([data-history-pdf="assets/ho-so-di-tich/${directHistoryPdf}.pdf"])`);
    if (!details) return;
    historyPdfObserver.disconnect();
    requestAnimationFrame(() => {
      if (details.isConnected) showHistoryPlace(details);
    });
  };
  const historyPdfObserver = new MutationObserver(openHistoryPdf);
  historyPdfObserver.observe(document.getElementById('experience-content'), { childList: true, subtree: true });
  openHistoryPdf();
}

let historyPdfModule;

/* Word export: read the normalized PDF locally, OCR scanned pages in Vietnamese. */
let historyWordOcrLibrary;
function loadHistoryWordOcr() {
  if (window.Tesseract) return Promise.resolve(window.Tesseract);
  historyWordOcrLibrary ??= new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js';
    script.onload = () => window.Tesseract ? resolve(window.Tesseract) : reject(new Error('OCR unavailable'));
    script.onerror = () => { script.remove(); reject(new Error('OCR unavailable')); };
    document.head.append(script);
  }).catch(error => { historyWordOcrLibrary = undefined; throw error; });
  return historyWordOcrLibrary;
}

function historyWordRotation(pdfUrl, page, number) {
  return ((pdfUrl.includes('/lang-tan-minh.pdf') && (number === 3 || number === 7)) ||
    (pdfUrl.includes('/don-nhi-ha.pdf') && number === 11)) ? 180 : page.rotate;
}

function addHistoryWordTools(viewer, pdfUrl) {
  if (viewer.querySelector('.history-word-tools')) return;
  const tools = document.createElement('div');
  tools.className = 'history-word-tools';
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'btn btn-outline';
  button.textContent = 'Xuất Word (.docx)';
  const pdfLink = document.createElement('a');
  pdfLink.className = 'btn btn-outline';
  pdfLink.href = pdfUrl;
  pdfLink.target = '_blank';
  pdfLink.rel = 'noopener noreferrer';
  pdfLink.textContent = 'PDF công khai';
  const progress = document.createElement('p');
  progress.className = 'source-note';
  progress.setAttribute('role', 'status');
  progress.textContent = 'Word nhận dạng chữ tiếng Việt từ bản scan, có thể cần đối chiếu lại với PDF. Tài liệu dài sẽ xử lý lâu hơn.';
  tools.append(button, pdfLink, progress);
  viewer.prepend(tools);
  button.addEventListener('click', async () => {
    button.disabled = true;
    const oldLink = tools.querySelector('[data-word-download]');
    if (oldLink) { URL.revokeObjectURL(oldLink.href); oldLink.remove(); }
    let worker, pdf;
    try {
      progress.textContent = 'Đang chuẩn bị công cụ xuất Word…';
      const lib = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/legacy/build/';
      const [pdfjs, word] = await Promise.all([
        import(lib + 'pdf.min.mjs'),
        import('https://cdn.jsdelivr.net/npm/docx@9.5.1/+esm')
      ]);
      pdfjs.GlobalWorkerOptions.workerSrc = lib + 'pdf.worker.min.mjs';
      pdf = await pdfjs.getDocument(pdfUrl).promise;
      const children = [];
      let uncertain = 0;
      const title = utility.querySelector('h2, h3')?.textContent?.trim() || 'Hồ sơ di tích Cửa Việt';
      const paragraph = (text, options = {}) => new word.Paragraph({
        children: [new word.TextRun({ text, font: 'Times New Roman', size: 26 })],
        spacing: { after: 80, line: 280 }, ...options
      });
      children.push(paragraph(title, { heading: word.HeadingLevel.HEADING_1 }));
      children.push(paragraph('Bản trích xuất tự động từ PDF công khai, không kèm chữ ký tay. Vui lòng đối chiếu với PDF khi sử dụng làm tư liệu.'));
      for (let number = 1; number <= pdf.numPages; number++) {
        if (!viewer.isConnected) return;
        progress.textContent = 'Đang xử lý trang ' + number + '/' + pdf.numPages + '…';
        const page = await pdf.getPage(number);
        const extracted = await page.getTextContent();
        let text = extracted.items.map(item => (item.str || '') + (item.hasEOL ? '\n' : ' ')).join('').trim();
        let canvas;
        if (text.replace(/\s/g, '').length < 35 || text.includes('\uFFFD')) {
          if (!worker) {
            progress.textContent = 'Đang tải bộ nhận dạng tiếng Việt…';
            const ocr = await loadHistoryWordOcr();
            worker = await ocr.createWorker('vie+eng', 1);
          }
          if (!viewer.isConnected) return;
          progress.textContent = 'Đang nhận dạng chữ trang ' + number + '/' + pdf.numPages + '…';
          const rotation = historyWordRotation(pdfUrl, page, number);
          const base = page.getViewport({ scale: 1, rotation });
          const viewport = page.getViewport({ scale: Math.min(3, 2400 / Math.max(base.width, base.height)), rotation });
          canvas = document.createElement('canvas');
          canvas.width = Math.ceil(viewport.width);
          canvas.height = Math.ceil(viewport.height);
          await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise;
          const recognized = await worker.recognize(canvas);
          text = recognized.data.text.trim();
          if (!text || recognized.data.confidence < 75) uncertain++;
        }
        children.push(paragraph('Trang ' + number + ' (PDF)', {
          heading: word.HeadingLevel.HEADING_2,
          pageBreakBefore: number > 1
        }));
        if (text) {
          for (const line of text.replace(/\r/g, '').split('\n')) {
            if (line.trim()) children.push(paragraph(line.trim()));
          }
        } else {
          children.push(paragraph('[Không nhận dạng được chữ. Xem ảnh trang PDF bên dưới.]'));
          if (canvas) {
            const png = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
            if (png) {
              const factor = Math.min(560 / canvas.width, 780 / canvas.height);
              children.push(new word.Paragraph({ children: [new word.ImageRun({
                type: 'png', data: new Uint8Array(await png.arrayBuffer()),
                transformation: { width: Math.round(canvas.width * factor), height: Math.round(canvas.height * factor) }
              })] }));
            }
          }
        }
        if (canvas) { canvas.width = 0; canvas.height = 0; }
        page.cleanup();
      }
      if (!viewer.isConnected) return;
      const doc = new word.Document({
        title, creator: 'CHẠM CỬA VIỆT',
        sections: [{ properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1134, bottom: 1134, left: 1134, right: 1134 } } }, children }]
      });
      const blob = await word.Packer.toBlob(doc);
      if (!viewer.isConnected) return;
      const link = document.createElement('a');
      link.className = 'btn btn-primary';
      link.dataset.wordDownload = 'true';
      link.href = URL.createObjectURL(blob);
      link.download = viewer.dataset.historyPdf.split('/').pop().replace(/\.pdf$/i, '.docx');
      link.textContent = 'Tải file Word';
      tools.insertBefore(link, progress);
      progress.textContent = 'Đã tạo Word từ ' + pdf.numPages + ' trang.' +
        (uncertain ? ' Có ' + uncertain + ' trang nhận dạng chưa chắc chắn. Vui lòng đối chiếu với PDF công khai.' : ' Vui lòng đối chiếu nội dung với PDF công khai.');
      const cleanup = () => URL.revokeObjectURL(link.href);
      utility.addEventListener('close', cleanup, { once: true });
    } catch (error) {
      console.error('History Word export:', error);
      if (viewer.isConnected) progress.textContent = 'Chưa xuất được Word. Kiểm tra kết nối mạng rồi thử lại.';
    } finally {
      if (worker) await worker.terminate().catch(() => {});
      if (pdf) await pdf.destroy().catch(() => {});
      button.disabled = false;
    }
  });
}


async function renderHistoryPdf(viewer) {
  const status = viewer.querySelector('[role="status"]');
  const pages = document.createElement('div');
  const pdfUrl = viewer.dataset.historyPdf.replace('assets/ho-so-di-tich/', 'assets/ho-so-di-tich/scan-chuan/') + '?v=20270102-hoso-cong-khai';
  addHistoryWordTools(viewer, pdfUrl);
  viewer.append(pages);
  try {
    const library = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/legacy/build/';
    historyPdfModule ??= import(library + 'pdf.min.mjs').catch(error => {
      historyPdfModule = undefined;
      throw error;
    });
    const pdfjs = await historyPdfModule;
    pdfjs.GlobalWorkerOptions.workerSrc = library + 'pdf.worker.min.mjs';
    const pdf = await pdfjs.getDocument(pdfUrl).promise;
    for (let number = 1; number <= pdf.numPages; number++) {
      if (!viewer.isConnected) break;
      const page = await pdf.getPage(number);
      // The scan image in these specific pages is inverted; the PDF normally
      // already carries /Rotate 180. Explicitly preserve the correction in PDF.js
      // even if an earlier copy without rotation metadata was cached.
      const knownInverted = (pdfUrl.includes('/lang-tan-minh.pdf') && (number === 3 || number === 7)) ||
        (pdfUrl.includes('/don-nhi-ha.pdf') && number === 11);
      const rotation = knownInverted ? 180 : page.rotate;
      const original = page.getViewport({ scale: 1, rotation });
      const width = Math.min((viewer.clientWidth || 700) * Math.min(devicePixelRatio, 2), 1200);
      const viewport = page.getViewport({ scale: width / original.width, rotation });
      const canvas = document.createElement('canvas');
      canvas.width = Math.ceil(viewport.width);
      canvas.height = Math.ceil(viewport.height);
      canvas.className = 'trang-ho-so';
      canvas.setAttribute('role', 'img');
      canvas.setAttribute('aria-label', 'Trang ' + number + ' trên ' + pdf.numPages);
      await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise;
      pages.append(canvas);
      page.cleanup();
    }
    await pdf.destroy();
    status.remove();
  } catch (error) {
    pages.replaceChildren();
    status.textContent = 'Chưa tải được các trang hồ sơ. Vui lòng thử lại.';
    const retry = document.createElement('button');
    retry.type = 'button';
    retry.className = 'btn btn-outline';
    retry.textContent = 'Tải lại nội dung';
    retry.addEventListener('click', () => {
      pages.remove();
      status.textContent = 'Đang chuẩn bị các trang hồ sơ…';
      renderHistoryPdf(viewer);
    }, { once: true });
    pages.append(retry);
  }
}

/* Chạm 05: form ảnh là nội dung chính của từng mục, không cần JavaScript bổ sung để vẽ lên. */
function chamFivePhotoForm(category) {
  return `<div class="creative-photo-area" data-photo-category="${category}">
    <form class="creative-photo-form" data-photo-category="${category}">
      <label for="creative-photo-file-${category}">Tải ảnh lên</label>
      <input id="creative-photo-file-${category}" type="file" name="photo" accept="image/jpeg,image/png,image/webp" required>
      <div class="creative-photo-preview" aria-live="polite"></div>
      <label for="creative-photo-caption-${category}">Ghi chú dưới ảnh</label>
      <textarea id="creative-photo-caption-${category}" name="caption" rows="3" minlength="5" maxlength="220" required placeholder="Viết vài dòng về hình ảnh của bạn…"></textarea>
      <label class="creative-photo-consent"><input type="checkbox" name="consent" required>
        <span>Tôi đồng ý chia sẻ ảnh sau khi giáo viên duyệt.</span>
      </label>
      <p class="creative-photo-tip">Ảnh JPG, PNG hoặc WebP, tối đa 12 MB trước khi nén. Không đăng ảnh người khác nếu chưa được đồng ý.</p>
      <input class="creative-photo-trap" name="website" type="text" tabindex="-1" autocomplete="off" aria-hidden="true">
      <button class="btn btn-primary creative-photo-submit" type="submit" disabled>Lưu ảnh và ghi chú</button>
      <p class="creative-photo-status" role="status">Đang kiểm tra kết nối lưu ảnh trực tuyến…</p>
    </form>
    <div class="creative-photo-gallery">
      <h4>Ảnh đã được chia sẻ</h4>
      <div class="creative-photo-items" data-photos-gallery="${category}"></div>
      <div class="creative-photo-personal" data-photos-mine="${category}"></div>
    </div>
  </div>`;
}

const creativeTopics = [
  ['Cửa Việt qua ống kính trẻ', 'Chọn một góc quê hương hoặc một việc người trẻ đang góp sức. Chụp ảnh và ghi địa điểm, thời gian, câu chuyện bạn muốn lưu giữ.'],
  ['Cửa Việt qua sắc màu nghệ thuật', 'Vẽ tranh, viết thơ hoặc dùng công cụ số làm poster, đồ họa thông tin về lịch sử, con người Cửa Việt. Ghi nguồn tư liệu đã sử dụng.'],
  ['Cửa Việt – Điểm hẹn du lịch', 'Đề xuất một trải nghiệm về cảnh quan, văn hóa hoặc ẩm thực. Ghi rõ ai có thể tham gia và cần chuẩn bị gì.'],
  ['Cửa Việt xanh trong tương lai', 'Chọn một việc bạn có thể cùng lớp hoặc cộng đồng thực hiện: giảm rác nhựa, giữ bờ biển sạch, tái sử dụng vật liệu. Ghi việc đã làm và kết quả quan sát được.']
];

function topicMarkup(items) {
  return '<div class="station-topics">' + items.map(([title, description, photo, ref]) => {
    let figure = '';
    if (photo) {
      const src = esc(photo.src);
      const caption = esc(photo.caption);
      const credit = photo.source
        ? ` · <a href="${esc(photo.source)}" target="_blank" rel="noopener noreferrer">${esc(photo.credit)}</a>`
        : '';
      figure = `<figure class="station-monument">
        <a href="${src}" target="_blank" rel="noopener noreferrer" aria-label="Xem ảnh lớn: ${caption}">
          <img src="${src}" width="${photo.width}" height="${photo.height}" alt="${caption}" loading="lazy" decoding="async" referrerpolicy="no-referrer"${photo.fallback ? ` onerror="this.onerror=null;this.parentElement.href='${esc(photo.fallback)}';this.width=1200;this.height=675;this.src='${esc(photo.fallback)}'"` : ''}>
        </a>
        <figcaption>${caption}${credit}</figcaption>
      </figure>`;
    }
    const note = ref ? `<p class="source-note">Nguồn: <a href="${esc(ref.url)}" target="_blank" rel="noopener noreferrer">${esc(ref.text)}</a>${(ref.extra || []).map(item => ` · <a href="${esc(item.url)}" target="_blank" rel="noopener noreferrer">${esc(item.text)}</a>`).join('')}</p>` : '';
    return `<section><h4>${esc(title)}</h4><p>${esc(description)}</p>${note}${figure}</section>`;
  }).join('') + '</div>';
}

const chamFourLivelihoodTopics = [
  ['Khai thác và dịch vụ nghề cá', 'Một chuyến biển nối nhiều công việc, từ chuẩn bị ngư cụ, đánh bắt đến thu mua, vận chuyển và bảo quản hải sản. Bài viết của xã ghi nhận 536 tàu thuyền cơ giới và sản lượng khai thác bình quân 10.000–12.500 tấn mỗi năm. Cảng cá còn gắn với các dịch vụ như kho lạnh và sửa chữa tàu thuyền.', null,
    { text: 'Cổng thông tin điện tử xã Cửa Việt — Kinh tế biển và dịch vụ', url: 'https://cuaviet.quangtri.gov.vn/vi/chi-tiet-tin/-/view-article/1/1651217201304/1763356289067' }],
  ['Chế biến thủy sản – Từ bến cá đến sản phẩm', 'Làm nước mắm, hấp và phơi khô hải sản giúp tạo ra những sản phẩm khác nhau từ nguồn nguyên liệu của biển. Bên cạnh kinh nghiệm nghề, cần chú ý vệ sinh, bảo quản và xử lý nước thải để công việc chế biến hài hòa với đời sống khu dân cư. Những hình ảnh bên dưới giúp bạn tìm hiểu các công đoạn này.'],
  ['Thương mại, dịch vụ và du lịch biển', 'Nhà hàng, cơ sở lưu trú và dịch vụ bãi tắm tạo thêm sinh kế ở Cửa Việt và Gio Hải. Bài viết của xã ước tính các bãi tắm và cơ sở dịch vụ đón khoảng 30.000–35.000 lượt khách mỗi năm. Để phục vụ một chuyến du lịch biển, ngư dân cung cấp hải sản, người thu mua và vận chuyển đưa nguyên liệu đến các nhà hàng, nhân viên chế biến và phục vụ món ăn, các cơ sở lưu trú đón tiếp và chăm sóc khách. Người dân và các hộ kinh doanh còn tham gia vệ sinh khu vực dịch vụ, thu gom rác, giữ cảnh quan bãi biển sạch đẹp. Sự phối hợp giữa các công việc này tạo thêm sinh kế cho cộng đồng và góp phần phát triển du lịch bền vững.', null,
    { text: 'Cổng thông tin điện tử xã Cửa Việt — Tiềm năng kinh tế biển, bãi biển Cửa Việt và Gio Hải', url: 'https://cuaviet.quangtri.gov.vn/vi/chi-tiet-tin/-/view-article/1/1651217201304/1763356289067', extra: [{ text: 'Sở Văn hóa, Thể thao và Du lịch Quảng Trị — Khởi động mùa dịch vụ, du lịch biển 2026', url: 'https://svhttdl.quangtri.gov.vn/chi-tiet/-/view-article/1/1647938258475/1775103967702' }, { text: 'Báo Quảng Trị — An toàn thực phẩm mùa du lịch biển', url: 'https://baoquangtri.vn/suc-khoe/202607/an-toan-thuc-pham-mua-du-lich-bien-01a4c5f/' }] }],
  ['Trồng trọt, chăn nuôi và nuôi trồng thủy sản', 'Nhịp sống địa phương còn có hoạt động trồng trọt, chăn nuôi và nuôi trồng thủy sản. Hãy tìm hiểu công việc theo mùa của một hộ dân: họ chăm sóc cây trồng hoặc vật nuôi thế nào, sản phẩm được tiêu thụ ở đâu và cần làm gì để bảo vệ môi trường.', null,
    { text: 'Cổng thông tin điện tử xã Cửa Việt — Hoạt động sản xuất nông nghiệp và thủy sản', url: 'https://cuaviet.quangtri.gov.vn/chi-tiet-tin/-/view-article/1/1651217201304/1764819957093' }],
  ['Công nghệ hỗ trợ đời sống và nghề biển', 'Bộ đàm giúp tàu thuyền liên lạc; thiết bị định vị hỗ trợ xác định vị trí khi đi biển. Những công cụ này bổ sung cho kinh nghiệm của ngư dân về gió, sóng và thời tiết. Khi phỏng vấn, bạn có thể hỏi một thiết bị đã thay đổi cách làm việc như thế nào và người sử dụng học kỹ năng đó từ đâu.']
];

function chamFourDiscoveryMarkup(point) {
  // Giữ ảnh và tư liệu văn hóa, bổ sung bối cảnh kinh tế và đời sống hiện nay.
  const overview = `<h3>Nhịp sống làng biển – Sinh kế, văn hóa và con người</h3>
    <p>Nhịp sống Cửa Việt được tạo nên bởi nhiều công việc và sinh hoạt nối tiếp nhau. Từ chuyến biển, cơ sở chế biến đến cửa hàng, dịch vụ du lịch và hoạt động nông nghiệp, mỗi góc nhìn giúp ta hiểu thêm cách người dân làm ăn và gắn bó với quê hương.</p>
    <h4 class="history-section-heading"><span class="history-section-number">1.</span> <span>Kinh tế và sinh kế</span></h4>${topicMarkup(chamFourLivelihoodTopics)}
    <h4 class="history-section-heading"><span class="history-section-number">2.</span> <span>Văn hóa và đời sống cộng đồng</span></h4>`;
  const communityLife = `<p>Nếp sống văn minh còn thể hiện trong việc cưới, việc tang và sinh hoạt xóm giềng: tổ chức phù hợp, tiết kiệm, giữ vệ sinh, tôn trọng người xung quanh và gìn giữ những phong tục tốt đẹp. Theo bạn, một gia đình hoặc học sinh có thể góp phần bằng việc làm cụ thể nào?</p>`;
  const contemporaryLife = `<h4>Giáo dục và văn nghệ trong đời sống hôm nay</h4>
    <p>Cùng với sự phát triển kinh tế – xã hội, giáo dục và các hoạt động văn hóa, văn nghệ giữ vai trò quan trọng trong việc nâng cao dân trí, bồi dưỡng nhân cách, làm phong phú đời sống tinh thần và xây dựng môi trường văn hóa lành mạnh trên địa bàn xã Cửa Việt.</p>
    <p>Phát huy truyền thống hiếu học của quê hương, hệ thống giáo dục địa phương hiện được tổ chức thành 04 đơn vị: Trường Mầm non, Trường Tiểu học, Trường Trung học cơ sở và Trường THCS&amp;THPT Cửa Việt (trực thuộc Sở Giáo dục và Đào tạo). Bên cạnh nhiệm vụ nâng cao chất lượng giáo dục toàn diện, các nhà trường chú trọng giáo dục truyền thống cách mạng, lịch sử, văn hóa địa phương, bồi dưỡng tình yêu quê hương và ý thức trách nhiệm cho thế hệ trẻ.</p>
    <p>Trong đời sống cộng đồng, các hoạt động văn hóa, văn nghệ quần chúng, giao lưu nghệ thuật, biểu diễn ca múa nhạc trong các dịp lễ, hội và sự kiện của địa phương góp phần tạo nên không khí vui tươi, phấn khởi, tăng cường tình đoàn kết và sự gắn kết giữa các thế hệ. Những lời ca, điệu múa không chỉ phản ánh đời sống lao động, tình yêu biển cả và quê hương mà còn thể hiện niềm tự hào về truyền thống lịch sử, bản sắc văn hóa của vùng đất Cửa Việt.</p>
    <p>Sự kết hợp giữa giáo dục trong nhà trường và các hoạt động văn hóa, văn nghệ trong cộng đồng tạo điều kiện để thế hệ trẻ tiếp cận những giá trị truyền thống một cách sinh động, gần gũi và sáng tạo; từ đó nâng cao ý thức gìn giữ, phát huy bản sắc văn hóa địa phương trong thời kỳ đổi mới và hội nhập.</p>
    <p>Giáo dục vun đắp tri thức, văn hóa nuôi dưỡng tâm hồn, văn nghệ lan tỏa những giá trị tốt đẹp. Tất cả góp phần xây dựng con người Cửa Việt giàu bản lĩnh, nhân ái, năng động, sáng tạo và có khát vọng cống hiến, chung sức xây dựng quê hương ngày càng giàu đẹp, văn minh và phát triển bền vững.</p>
    <div class="station-gallery"><figure class="station-monument"><a href="assets/cham-4-doi-song/van-nghe-mua-hoa.webp" target="_blank" rel="noopener noreferrer" aria-label="Xem ảnh lớn: Tiết mục múa tập thể trong chương trình văn hóa và du lịch Quảng Trị."><img src="assets/cham-4-doi-song/van-nghe-mua-hoa.webp" alt="Tiết mục múa tập thể trong chương trình văn hóa và du lịch Quảng Trị." loading="lazy" decoding="async"></a><figcaption>Tiết mục múa tập thể trong chương trình văn hóa và du lịch Quảng Trị.</figcaption></figure><figure class="station-monument"><a href="assets/cham-4-doi-song/van-nghe-bien-dao.webp" target="_blank" rel="noopener noreferrer" aria-label="Xem ảnh lớn: Tiết mục hát và múa minh họa về biển đảo quê hương."><img src="assets/cham-4-doi-song/van-nghe-bien-dao.webp" alt="Tiết mục hát và múa minh họa về biển đảo quê hương." loading="lazy" decoding="async"></a><figcaption>Tiết mục hát và múa minh họa về biển đảo quê hương.</figcaption></figure></div>
    <p><strong>Thông điệp</strong><br>Vun đắp tri thức – Nuôi dưỡng tâm hồn – Lan tỏa bản sắc quê hương.</p>
    <div class="read-prompt"><strong>Dừng lại một chút:</strong><p>${esc(point.prompt)}</p><p>Chọn hai công việc thuộc hai lĩnh vực khác nhau ở Cửa Việt. Chúng liên quan với nhau thế nào? Bạn muốn hỏi người làm nghề điều gì?</p></div>`;
  const markup = originalStationMarkup(point)
    .replace(/<h3>[^<]*<\/h3>/, overview)
    .replace(/<h4>(?:[a-z]\. |\d+\. )?Phong tục tập quán – Nét đẹp trong đời sống cộng đồng<\/h4>/, match => match + communityLife)
    .replace(/<\/div>$/, contemporaryLife + '</div>');
  const template = document.createElement('template');
  template.innerHTML = markup;
  const processingHeading = [...template.content.querySelectorAll('.station-topics > section > h4')]
    .find(heading => heading.textContent.trim() === 'Chế biến thủy sản – Từ bến cá đến sản phẩm');
  const craftGallery = template.content.querySelector('.station-craft-photos');
  if (processingHeading && craftGallery) {
    const processingPhotos = craftGallery.querySelectorAll(
      'figure:has(img[src="assets/cua-viet-u-chuop-nuoc-mam.avif"]), figure:has(img[src="assets/bao-chi/congluan-di-doi-ho-dan.webp"])'
    );
    if (processingPhotos.length === 2) {
      const processingGallery = craftGallery.cloneNode(false);
      processingGallery.append(...processingPhotos);
      processingHeading.parentElement.append(processingGallery);
    }
  }
  // Chuyển ảnh chế biến trước khi bỏ tiểu mục nghề truyền thống.
  const cultureHeading = [...template.content.querySelectorAll('h4')]
    .find(heading => /Nghề truyền thống Cửa Việt/.test(heading.textContent));
  if (cultureHeading) {
    let nextHeading = cultureHeading.nextElementSibling;
    while (nextHeading && !nextHeading.matches('h4')) nextHeading = nextHeading.nextElementSibling;
    if (nextHeading && nextHeading.textContent.includes('Lễ hội cầu ngư')) {
      const removedSection = document.createRange();
      removedSection.setStartBefore(cultureHeading);
      removedSection.setEndBefore(nextHeading);
      removedSection.deleteContents();
    }
  }
  const tourismHeading = [...template.content.querySelectorAll('.station-topics > section > h4')]
    .find(heading => heading.textContent.trim() === 'Thương mại, dịch vụ và du lịch biển');
  tourismHeading?.parentElement.insertAdjacentHTML('beforeend', "<div class=\"station-gallery\"><figure class=\"station-monument\"><a href=\"assets/cham-4-doi-song/nha-hang-yen-ly-chang-vang.webp\" target=\"_blank\" rel=\"noopener noreferrer\" aria-label=\"Xem ảnh lớn: Nhà hàng Yến Ly lúc chạng vạng, một góc dịch vụ ẩm thực ở Cửa Việt.\"><img src=\"assets/cham-4-doi-song/nha-hang-yen-ly-chang-vang.webp\" alt=\"Nhà hàng Yến Ly lúc chạng vạng, một góc dịch vụ ẩm thực ở Cửa Việt.\" loading=\"lazy\" decoding=\"async\"></a><figcaption>Nhà hàng Yến Ly lúc chạng vạng, một góc dịch vụ ẩm thực ở Cửa Việt.</figcaption></figure><figure class=\"station-monument\"><a href=\"assets/cham-4-doi-song/nha-hang-sky-garden.webp\" target=\"_blank\" rel=\"noopener noreferrer\" aria-label=\"Xem ảnh lớn: Mặt tiền nhà hàng Sky Garden Cửa Việt.\"><img src=\"assets/cham-4-doi-song/nha-hang-sky-garden.webp\" alt=\"Mặt tiền nhà hàng Sky Garden Cửa Việt.\" loading=\"lazy\" decoding=\"async\"></a><figcaption>Mặt tiền nhà hàng Sky Garden Cửa Việt.</figcaption></figure><figure class=\"station-monument\" data-original-caption><a href=\"assets/cham-4-doi-song/golden-sea-resort-cua-viet.jpg\" target=\"_blank\" rel=\"noopener noreferrer\" aria-label=\"Xem ảnh lớn: Toàn cảnh Golden Sea Resort gần bãi biển Cửa Việt.\"><img src=\"assets/cham-4-doi-song/golden-sea-resort-cua-viet.jpg\" width=\"1600\" height=\"899\" alt=\"Toàn cảnh Golden Sea Resort gần bãi biển Cửa Việt.\" loading=\"lazy\" decoding=\"async\"></a><figcaption>Toàn cảnh Golden Sea Resort gần bãi biển Cửa Việt.<small class=\"photo-reference\">Ảnh: <a href=\"https://quangbinhtravel.vn/cac-khach-san-resort-bien-cua-viet-tinh-quang-tri.html\" target=\"_blank\" rel=\"noopener noreferrer\">Quảng Bình Travel</a> · <a href=\"https://khachsan.chudu24.com/ks.15228.golden-sea-resort-quang-tri.html\" target=\"_blank\" rel=\"noopener noreferrer\">Thông tin Golden Sea trên Chudu24</a></small></figcaption></figure><figure class=\"station-monument\" data-original-caption><a href=\"assets/cham-4-doi-song/sepon-resort-cua-viet.webp\" target=\"_blank\" rel=\"noopener noreferrer\" aria-label=\"Xem ảnh lớn: Khu hồ bơi tại Sepon Resort ở Cửa Việt.\"><img src=\"assets/cham-4-doi-song/sepon-resort-cua-viet.webp\" width=\"800\" height=\"511\" alt=\"Khu hồ bơi tại Sepon Resort ở Cửa Việt.\" loading=\"lazy\" decoding=\"async\"></a><figcaption>Khu hồ bơi tại Sepon Resort ở Cửa Việt.<small class=\"photo-reference\">Ảnh: <a href=\"https://quangbinhtravel.vn/cac-khach-san-resort-bien-cua-viet-tinh-quang-tri.html\" target=\"_blank\" rel=\"noopener noreferrer\">Quảng Bình Travel</a></small></figcaption></figure></div>");
  const farmingHeading = [...template.content.querySelectorAll('.station-topics > section > h4')]
    .find(heading => heading.textContent.trim() === 'Trồng trọt, chăn nuôi và nuôi trồng thủy sản');
  farmingHeading?.parentElement.insertAdjacentHTML('beforeend', "<div class=\"station-gallery\"><figure class=\"station-monument\"><a href=\"assets/cham-4-nong-nghiep/thu-hoach-lua.jpg\" target=\"_blank\" rel=\"noopener noreferrer\" aria-label=\"Xem ảnh lớn: Người dân thu hoạch lúa trên cánh đồng.\"><img src=\"assets/cham-4-nong-nghiep/thu-hoach-lua.jpg\" alt=\"Người dân thu hoạch lúa trên cánh đồng.\" width=\"1280\" height=\"960\" loading=\"lazy\" decoding=\"async\"></a><figcaption>Người dân thu hoạch lúa trên cánh đồng.</figcaption></figure><figure class=\"station-monument\"><a href=\"assets/cham-4-nong-nghiep/cham-soc-rau.jpg\" target=\"_blank\" rel=\"noopener noreferrer\" aria-label=\"Xem ảnh lớn: Người dân chăm sóc rau trên luống.\"><img src=\"assets/cham-4-nong-nghiep/cham-soc-rau.jpg\" alt=\"Người dân chăm sóc rau trên luống.\" width=\"1280\" height=\"960\" loading=\"lazy\" decoding=\"async\"></a><figcaption>Người dân chăm sóc rau trên luống.</figcaption></figure><figure class=\"station-monument\" data-original-caption><a href=\"assets/bao-chi/tepbac-nuoi-ca-long-be-quang-tri.jpg\" target=\"_blank\" rel=\"noopener noreferrer\" aria-label=\"Xem ảnh lớn: Cho cá ăn tại khu nuôi lồng bè.\"><img src=\"assets/bao-chi/tepbac-nuoi-ca-long-be-quang-tri.jpg\" width=\"530\" height=\"398\" alt=\"Cho cá ăn tại khu nuôi lồng bè.\" loading=\"lazy\" decoding=\"async\"></a><figcaption>Cho cá ăn tại khu nuôi lồng bè.<small class=\"photo-reference\"><a href=\"https://tepbac.com/tin-tuc/full/quang-tri-can-thi-truong-cho-san-pham-ca-long-be-22925.html\" target=\"_blank\" rel=\"noopener noreferrer\">Tép Bạc, theo Tạp chí Thủy sản Việt Nam</a></small></figcaption></figure><figure class=\"station-monument\" data-original-caption><a href=\"assets/bao-chi/bao-quang-tri-bo-giong-cua-viet.webp\" target=\"_blank\" rel=\"noopener noreferrer\" aria-label=\"Xem ảnh lớn: Bò giống hỗ trợ hộ nghèo và hộ cận nghèo ở xã Cửa Việt.\"><img src=\"assets/bao-chi/bao-quang-tri-bo-giong-cua-viet.webp\" width=\"1920\" height=\"1281\" alt=\"Người dân cho bò ăn cỏ.\" loading=\"lazy\" decoding=\"async\"></a><figcaption>Bò giống hỗ trợ hộ nghèo và hộ cận nghèo ở xã Cửa Việt.<small class=\"photo-reference\"><a href=\"https://baoquangtri.vn/kinh-te/202512/nong-dan-xa-cua-viet-thay-doi-tu-duy-san-xuat-13e7aec/\" target=\"_blank\" rel=\"noopener noreferrer\">Ảnh: B.B – Báo Quảng Trị</a></small></figcaption></figure></div>");
  const technologyHeading = [...template.content.querySelectorAll('.station-topics > section > h4')]
    .find(heading => heading.textContent.trim() === 'Công nghệ hỗ trợ đời sống và nghề biển');
  technologyHeading?.parentElement.insertAdjacentHTML('beforeend', "<div class=\"station-gallery\"><figure class=\"station-monument\" data-original-caption><a href=\"assets/bao-chi/tsvn-ngu-dan-tren-tau-ca.jpg\" target=\"_blank\" rel=\"noopener noreferrer\" aria-label=\"Xem ảnh lớn: Ngư dân vận chuyển hải sản trên tàu cá.\"><img src=\"assets/bao-chi/tsvn-ngu-dan-tren-tau-ca.jpg\" width=\"750\" height=\"393\" alt=\"Ngư dân vận chuyển hải sản trên tàu cá.\" loading=\"lazy\" decoding=\"async\"></a><figcaption>Ngư dân vận chuyển hải sản trên tàu cá.<small class=\"photo-reference\"><a href=\"https://thuysanvietnam.com.vn/ngu-dan-quang-tri-doi-moi-cong-nghe-de-thich-ung-bien-doi-khi-hau/\" target=\"_blank\" rel=\"noopener noreferrer\">VietNamNet, đăng lại trên Tạp chí Thủy sản Việt Nam</a></small></figcaption></figure><figure class=\"station-monument\" data-original-caption><a href=\"assets/bao-chi/tmo-boc-do-ca-tai-ben.jpg\" target=\"_blank\" rel=\"noopener noreferrer\" aria-label=\"Xem ảnh lớn: Ngư dân bốc dỡ cá từ tàu lên bến.\"><img src=\"assets/bao-chi/tmo-boc-do-ca-tai-ben.jpg\" width=\"750\" height=\"422\" alt=\"Ngư dân bốc dỡ cá từ tàu lên bến.\" loading=\"lazy\" decoding=\"async\"></a><figcaption>Ngư dân bốc dỡ cá từ tàu lên bến.<small class=\"photo-reference\"><a href=\"https://thiennhienmoitruong.vn/ngu-dan-quang-tri-doi-moi-cong-nghe-trong-khai-thac-thuy-san.html\" target=\"_blank\" rel=\"noopener noreferrer\">LA, Tạp chí Thiên nhiên và Môi trường</a></small></figcaption></figure></div>");
  const sectionStart = '<h4 class="history-section-heading">';
  return template.innerHTML.split(sectionStart).map((section, index) => {
    if (index === 0) return section;
    let letter = 0;
    return section.replace(/<h4>([^<]+)<\/h4>/g, (match, heading) => {
      const title = heading.replace(/^(?:[a-zđ]|\d+)\.\s*/i, '');
      return '<h4>' + String.fromCharCode(97 + letter++) + '. ' + title + '</h4>';
    });
  }).join(sectionStart);
}

let mediaCatalog;
function loadMediaCatalog() {
  if (!mediaCatalog) {
    mediaCatalog = fetch('media-catalog.json?v=20261203-doc-de-hon').then(response => {
      if (!response.ok) throw new Error('Không tải được danh sách video.');
      return response.json();
    }).catch(error => {
      mediaCatalog = null;
      throw error;
    });
  }
  return mediaCatalog;
}

function formatTime(seconds) {
  return Math.floor(seconds / 60) + ':' + two(seconds % 60);
}

// Chú thích dưới từng video: ai kể (thông tin nhóm dự án cung cấp)
const videoCaptions = {
  'cham-1': 'Lời kể của ông Võ Linh Quyền. Nhóm dự án CHẠM CỬA VIỆT thực hiện phỏng vấn.',
  'cham-2': 'Phỏng vấn mệ Trần Thị Lành (bí danh Trần Thị Quyền), du kích từng hoạt động tại xã Cửa Việt (Gio Hải cũ) trong kháng chiến chống Mỹ. Nhóm dự án CHẠM CỬA VIỆT thực hiện phỏng vấn. Những ký ức được mệ chia sẻ là tư liệu quý để thế hệ trẻ tìm hiểu và trân trọng lịch sử quê hương.',
  'cham-2-tu-lieu': '',
  'cham-3-quyen': 'Ký ức chiến tranh qua lời kể của ông Võ Linh Quyền. Nhóm dự án CHẠM CỬA VIỆT thực hiện phỏng vấn.',
  'cham-4': 'Lời kể của bác Bùi Đình Chiến. Nhóm dự án CHẠM CỬA VIỆT thực hiện phỏng vấn.',
  'cham-5': 'Lời kể của bạn Phan Thị Diệu Mơ, học sinh lớp 12A2. Nhóm dự án CHẠM CỬA VIỆT thực hiện phỏng vấn.'
};
const videoTitles = {1: 'Phỏng vấn ông Võ Linh Quyền', 4: 'Phỏng vấn bác Bùi Đình Chiến', 5: 'Phỏng vấn bạn Phan Thị Diệu Mơ'};

function mediaShell(key, title) {
  return `<div class="station-video" data-video="${key}" data-video-title="${esc(title)}"><p role="status">Đang chuẩn bị video…</p></div>`;
}

function initDrivePlayer(container, fileId, title, caption) {
  const fileUrl = `https://drive.google.com/file/d/${fileId}`;
  container.innerHTML = `<figure>
    <div class="drive-video-stage"><button type="button" class="drive-video-play">
      ${icon('play')}<span>Phát video từ Google Drive</span>
    </button></div>
    <div class="video-toolbar"><a class="btn btn-outline" href="${fileUrl}/view" target="_blank" rel="noopener noreferrer">Mở video trên Google Drive ${icon('external')}</a></div>
    <figcaption>${esc(caption)}</figcaption>
  </figure>`;
  const stage = $('.drive-video-stage', container);
  const play = $('.drive-video-play', container);
  play.addEventListener('click', () => {
    const frame = document.createElement('iframe');
    frame.className = 'drive-video-frame';
    frame.src = `${fileUrl}/preview`;
    frame.title = title;
    frame.allow = 'autoplay; fullscreen; picture-in-picture';
    frame.allowFullscreen = true;
    frame.referrerPolicy = 'strict-origin-when-cross-origin';
    // Unmount the cross-origin player to stop playback and make it available again.
    stationPlayerResets.set(frame, () => frame.replaceWith(play));
    stage.replaceChildren(frame);
    frame.focus();
  });
}

// Video YouTube (Chạm 05): chỉ hiện ảnh đại diện; trình phát YouTube (chế độ không cookie) chỉ tải khi người xem bấm phát.
document.addEventListener('click', event => {
  const button = event.target.closest('[data-action="yt-play"]');
  if (!button || !/^[\w-]{11}$/.test(button.dataset.yt || '')) return;
  const frame = document.createElement('iframe');
  frame.className = 'yt-frame';
  frame.src = `https://www.youtube-nocookie.com/embed/${button.dataset.yt}?autoplay=1&rel=0&playsinline=1&hl=vi`;
  frame.title = button.dataset.ytTitle || 'Video trên YouTube';
  frame.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
  // YouTube cần biết trang nhúng (gửi tên miền, không gửi đường dẫn), nếu không sẽ báo “Lỗi 153”.
  frame.referrerPolicy = 'strict-origin-when-cross-origin';
  frame.allowFullscreen = true;
  stationPlayerResets.set(frame, () => frame.replaceWith(button));
  button.replaceWith(frame);
  frame.focus();
});

function initPlayer(container) {
  loadMediaCatalog().then(catalog => {
    if (!container.isConnected) return;
    const key = container.dataset.video;
    const clips = catalog[key];
    if (key === 'cham-3-quyen' && (!Array.isArray(clips) || !clips.length)) {
      container.remove();
      return;
    }
    if (!Array.isArray(clips) || !clips.length) throw new Error("Không có video cho điểm chạm này.");
    if (key === 'cham-3-quyen') {
      const oldPhotos = container.previousElementSibling;
      if (oldPhotos && oldPhotos.classList.contains('war-old-media')) oldPhotos.remove();
    }
    if (key === 'cham-3-quyen') {
      const galleryId = `quyen-photo-heading-${key}`;
      if (!document.getElementById(galleryId)) {
        container.insertAdjacentHTML('afterend', quyenPhotoGallery(key));
        window.xepAnh?.(container.nextElementSibling);
      }
    }
    const title = container.dataset.videoTitle;
    if (clips.length === 1 && /^[\w-]{10,100}$/.test(clips[0].driveId || '')) {
      initDrivePlayer(container, clips[0].driveId, title, videoCaptions[key] ?? 'Video do nhóm dự án cung cấp.');
      return;
    }
    const choices = clips.length > 1 ? `<div class="station-chapters" role="group" aria-label="Chọn phần video">${clips.map((clip, i) =>
      `<button type="button" data-chapter="${i}" aria-pressed="${i === 0}">${esc(clip.title || `Phần ${i + 1}`)}<small>${formatTime(clip.start)}–${formatTime(clip.end)}</small></button>`).join('')}</div>` : '';
    container.innerHTML = `<figure>${choices}<video controls playsinline preload="none" aria-label="${esc(title)}">Trình duyệt chưa hỗ trợ phát video.</video>
      <p class="media-notice" role="status" hidden>Video tạm thời chưa tải được. <button type="button" class="btn btn-outline">Thử lại</button></p>
      <div class="video-toolbar"><button type="button" class="btn btn-primary video-toggle">Phát video</button></div>
      <figcaption>${videoCaptions[key] ?? 'Video tư liệu do nhóm dự án cung cấp.'}${clips.length > 1 ? ' Bạn có thể chuyển đến từng phần hoặc phát liên tục từ đầu.' : ''}</figcaption></figure>`;
    const video = $('video', container);
    const notice = $('.media-notice', container);
    const toggle = $('.video-toggle', container);
    window.khungPhim?.(container);
    let currentIndex = 0;
    let playRequest = 0;

    function playSelected() {
      const request = ++playRequest;
      video.play().catch(error => {
        if (request === playRequest && video.isConnected && error.name !== "AbortError") notice.hidden = false;
      });
    }

    function select(index, play = false) {
      const clip = clips[index];
      if (!clip) return;
      playRequest++;
      currentIndex = index;
      video.pause();
      notice.hidden = true;
      const cap = container.querySelector('figcaption');
      cap.querySelector('.poster-note')?.remove();
      if (clip.poster) {
        video.poster = clip.poster;
        const photo = findPhoto(clip.poster);
        if (photo) {
          const note = document.createElement('small');
          note.className = 'photo-reference poster-note';
          note.textContent = 'Ảnh đại diện: ' + photo.caption + ' ' + photo.label;
          cap.append(note);
        }
      }
      else video.removeAttribute('poster');
      video.src = clip.path;
      $$('[data-chapter]', container).forEach((choice, i) => choice.setAttribute('aria-pressed', String(i === index)));
      if (play) playSelected();
    }

    toggle.addEventListener('click', () => {
      if (video.paused) playSelected();
      else video.pause();
    });
    video.addEventListener('play', () => { toggle.textContent = 'Tạm dừng'; });
    video.addEventListener('pause', () => { toggle.textContent = 'Phát video'; });
    select(0);
    video.addEventListener('ended', () => {
      if (currentIndex + 1 < clips.length) select(currentIndex + 1, true);
      else toggle.textContent = 'Phát lại';
    });
    video.addEventListener('error', () => {
      const clip = clips[currentIndex];
      if (clip.fallback && video.getAttribute('src') !== clip.fallback) {
        // Trong thời gian tệp video mới đang được đưa lên, vẫn phát được video cũ.
        video.src = clip.fallback;
        video.load();
        return;
      }
      notice.hidden = false;
    });
    $('button', notice).addEventListener('click', () => select(currentIndex, true));
    $$('[data-chapter]', container).forEach(choice => choice.addEventListener('click', () =>
      select(Number(choice.dataset.chapter))));
  }).catch(() => {
    if (!container.isConnected) return;
    container.innerHTML = '<p class="media-notice" role="status">Danh sách video chưa tải được. <button type="button" class="btn btn-outline">Thử tải lại</button></p>';
    $('button', container).addEventListener('click', () => {
      container.innerHTML = '<p role="status">Đang chuẩn bị video…</p>';
      initPlayer(container);
    });
  });
}

const groupPhotoAlbums = {
  4: [
    ['3959', 'Những đội đua thuyền đi qua dưới chân cầu.'],
    ['4006', 'Thuyền thúng và tàu cá bên bờ.']
  ]
};

function groupPhotoAlbum(id) {
  const figures = groupPhotoAlbums[id].map(([photo, caption]) => {
    const path = 'assets/anh-nhom/img-' + photo + '.webp';
    return `<figure><a href="${path}" target="_blank" rel="noopener noreferrer" aria-label="Xem ảnh lớn: ${esc(caption)}"><img src="${path}" alt="${esc(caption)}" loading="lazy"></a><figcaption>${esc(caption)}</figcaption></figure>`;
  }).join('');
  return `<section class="interview-photo-section" aria-labelledby="group-photo-heading"><h4 id="group-photo-heading">Ảnh trong bộ sưu tập của dự án</h4><p>Chọn ảnh để xem lớn.</p><div class="station-gallery">${figures}</div></section>`;
}

stepMarkup = function (point) {
  const { id } = point;
  if (id === 3 && currentStep === 3) {
    return `<div class="station-body">
      <h3>Nghe người thật kể</h3>
      <div class="station-video"><figure data-original-caption><video poster="media/posters/cham-3-nghe-nguoi-that-ke.webp?v=che-mat-toan-bo" controls playsinline preload="none" aria-label="Phỏng vấn ông Võ Văn Dũng"><source src="media/cham-3-nghe-nguoi-that-ke.mp4?v=che-mat-toan-bo" type="video/mp4">Trình duyệt không hỗ trợ phát video MP4.</video>
      <figcaption>Lời kể của ông Võ Văn Dũng. Nhóm dự án CHẠM CỬA VIỆT thực hiện phỏng vấn.</figcaption></figure></div>
      <div class="station-quicklinks"><a class="btn btn-outline" href="${stationHash(2, 4)}">Đối chiếu tư liệu ở Chạm 02</a></div>
    </div>`;
  }
  if (currentStep === 3 && id === 2) {
    // Chỉ hiển thị đúng video + ảnh chuyển từ Chạm 03; không dùng tư liệu Chạm 02 cũ.
    return `<div class="station-body"><h3>Nghe người thật kể</h3>
      ${mediaShell('cham-2', 'Phỏng vấn mệ Trần Thị Lành (bí danh Trần Thị Quyền)')}
      ${mePhotoGallery()}
      <div class="station-quicklinks"><button class="btn btn-outline" data-action="step" data-step="6">Ghi lại cảm nhận</button><button class="btn btn-outline" data-action="step" data-step="4">Mở phần khám phá</button></div></div>`;
  }
  if (currentStep === 3) {
    return `<div class="station-body"><h3>Nghe người thật kể</h3>
      ${mediaShell('cham-' + id, videoTitles[id] || 'Nghe người thật kể — Chạm ' + two(id))}
      <div class="station-quicklinks"><button class="btn btn-outline" data-action="step" data-step="6">Ghi lại cảm nhận</button><button class="btn btn-outline" data-action="step" data-step="4">Mở phần khám phá</button></div></div>`;
  }
  if (currentStep === 4 && id === 1) {
    return `<div class="station-body"><h3>Nơi dòng sông gặp biển</h3><p>Cửa Việt nằm ở phía đông Quảng Trị, nơi sông Thạch Hãn đổ ra biển Đông. Dòng sông nối các bến cảng với biển và gắn với sinh kế của cư dân hai bên bờ.</p>
      ${topicMarkup(geographicTopics)}
      <h4>Cửa Việt qua các thời kỳ</h4>${topicMarkup(geographyTimeline)}
      <h4>Xã Cửa Việt sau sáp nhập năm 2025</h4>
      <p>Ngày 16/6/2025, Ủy ban Thường vụ Quốc hội ban hành Nghị quyết số 1680/NQ-UBTVQH15. Theo khoản 30 Điều 1, toàn bộ địa bàn và dân cư của thị trấn Cửa Việt, xã Gio Mai và xã Gio Hải được hợp nhất thành xã Cửa Việt. Vì vậy, khi đọc ảnh và sách lịch sử trên website, bạn vẫn gặp tên Gio Mai và Gio Hải trong chú thích tư liệu xưa.</p>
      <p>Sau sáp nhập, xã có hơn 50 km², trên 27.000 người và <button type="button" class="text-btn" data-action="village-list" aria-haspopup="dialog">11 địa bàn dân cư</button>. Theo bài tổng quan của xã, trụ sở UBND xã đặt tại trụ sở cũ của thị trấn Cửa Việt. Hai bãi tắm Cửa Việt và Gio Hải là những điểm du lịch của địa phương.</p>
      <section class="timeline-entry"><h4>Mục tiêu phát triển đến năm 2030</h4>
        <p><strong>Kinh tế.</strong> Xã đặt mục tiêu giá trị sản xuất tăng 8,7–10% mỗi năm và thu ngân sách tăng 10–15% mỗi năm. Trong cơ cấu kinh tế dự kiến, nông – lâm – ngư nghiệp chiếm 30%, công nghiệp – xây dựng 25%, thương mại – dịch vụ – du lịch 45%.</p>
        <p><strong>Đời sống và giáo dục.</strong> Thu nhập bình quân đầu người phấn đấu đạt 90–95 triệu đồng, tỷ lệ hộ nghèo dưới 3% và tỷ lệ trường đạt chuẩn quốc gia từ 65% đến 70%. Mục tiêu tham gia bảo hiểm y tế là trên 96% người dân, bảo hiểm xã hội là trên 60% lao động.</p>
        <p><strong>Môi trường.</strong> Xã hướng tới 95% dân số được dùng nước sạch và ít nhất 98% chất thải rắn sinh hoạt được thu gom.</p>
        <p><strong>Tổ chức địa phương.</strong> Bài tổng quan ghi nhận 28 tổ chức cơ sở Đảng với 834 đảng viên. Đến năm 2030, xã phấn đấu có 95% tổ chức Đảng và trên 90% đảng viên hoàn thành tốt nhiệm vụ, kết nạp 20–25 đảng viên mỗi năm và hoàn thành tốt nhiệm vụ quốc phòng – an ninh.</p>
      </section>
      <p class="source-note">Nguồn: <a href="https://vanban.chinhphu.vn/?docid=214001&amp;pageid=27160" target="_blank" rel="noopener">Nghị quyết số 1680/NQ-UBTVQH15</a> và <a href="https://cuaviet.quangtri.gov.vn/chi-tiet-tin/-/view-article/1/1651216709379/1757301979308" target="_blank" rel="noopener">Tổng quan về xã Cửa Việt</a>.</p>
      <form class="cham-one-discovery-note" id="cham-one-discovery-note-form">
        <h4>Ghi chú của bạn</h4>
        <label for="cham-one-discovery-note-text">Điều gì về Cửa Việt khiến bạn nhớ nhất? Bạn muốn gìn giữ nét đẹp nào của vùng cửa biển?</label>
        <textarea id="cham-one-discovery-note-text" name="note" rows="4" minlength="3" maxlength="800" required placeholder="Viết cảm nhận hoặc chú thích của bạn tại đây…">${esc(state.notes[1]?.text || '')}</textarea>
        <div class="cham-one-discovery-note-actions">
          <button class="btn btn-primary" type="submit">Lưu ghi chú</button>
          <span class="cham-one-discovery-note-count"><span data-cham-one-note-length>${(state.notes[1]?.text || '').length}</span>/800 ký tự</span>
        </div>
        <p class="cham-one-discovery-note-status" role="status" aria-live="polite">${state.notes[1]?.text ? 'Đã có ghi chú được lưu trên thiết bị này. Bạn có thể chỉnh sửa rồi lưu lại.' : 'Ghi chú được lưu trên thiết bị của bạn và có thể xem lại trong Hộ chiếu ký ức.'}</p>
      </form>
      <div class="station-quicklinks"><a class="btn btn-outline" href="${stationHash(2, 4)}">Tìm hiểu lịch sử ở Chạm 02</a></div></div>`;
  }
  if (currentStep === 4 && id === 2) {
    const copy = originalStationMarkup(point).split('<section class="discovery-video">')[0];
    return `${copy}<h3 class="station-film-title">Tư liệu phim do Lữ đoàn Đặc công Hải quân 126 cung cấp</h3>${mediaShell('cham-2-tu-lieu', 'Tư liệu trận Cửa Việt năm 1973')}${chamTwoLocalHistory()}`;
  }
  if (currentStep === 4 && id === 4) return chamFourDiscoveryMarkup(point);
  if (currentStep === 4 && id === 5) {
    // Mở sẵn bốn khu vực tải ảnh; không giấu biểu mẫu trong các thẻ details đóng.
    // Giữ nguyên chức năng lưu ảnh vào Firebase và duyệt của giáo viên.
    return `<div class="station-body cham-five-explore"><h3>Bốn không gian sáng tạo</h3>
      <nav class="station-reading-index" aria-label="Chọn một không gian sáng tạo">${creativeTopics.map(([title], index) =>
        `<button type="button" data-station-jump="cham-five-upload-title-${index}">${two(index + 1)} · ${esc(title)}</button>`).join('')}</nav>
      <p class="cham-five-upload-guide">Chọn một trong bốn chủ đề dưới đây để chia sẻ ảnh hoặc ảnh chụp sản phẩm của bạn, kèm ghi chú về điều đã học và việc đã làm.</p>
      <div class="cham-five-upload-grid">${creativeTopics.map(([title, description], index) =>
        `<section class="cham-five-upload-card" aria-labelledby="cham-five-upload-title-${index}">
          <h4 id="cham-five-upload-title-${index}" tabindex="-1"><span class="cham-five-upload-number">${String(index + 1).padStart(2, '0')}</span> ${esc(title)}</h4>
          <p class="cham-five-upload-description">${esc(description)}</p>
          ${chamFivePhotoForm(index)}
        </section>`).join('')}</div>
      <p>Cửa Việt trong mắt người trẻ còn có trường học, gia đình, di sản và những việc mình có thể góp sức. Tình yêu quê hương có thể bắt đầu từ việc hiểu đúng một câu chuyện, học cách dùng công nghệ và làm một điều có ích.</p>
      <section class="info-box" aria-labelledby="youth-action-heading">
        <h4 id="youth-action-heading">Khoa học, công nghệ và việc làm của bạn</h4>
        <ul>
          <li><strong>Tìm hiểu:</strong> hỏi người dân cách công nghệ hỗ trợ nghề biển hoặc đời sống. Ghi lại lời kể, phân biệt điều đã kiểm chứng với điều cần tìm hiểu thêm.</li>
          <li><strong>Sáng tạo:</strong> dùng công cụ số làm bản đồ ảnh, dòng thời gian hoặc poster giới thiệu quê hương. Ghi nguồn và xin phép trước khi dùng ảnh, lời kể của người khác.</li>
          <li><strong>Hành động:</strong> chọn một việc vừa sức để gìn giữ di sản, bảo vệ môi trường hoặc giúp cộng đồng. Nêu ai cùng làm và cách kiểm tra kết quả.</li>
        </ul>
      </section>
      <button class="btn btn-primary" data-action="step" data-step="7" data-open-survey>Mở phiếu khảo sát ${icon('arrow')}</button>
      <p class="station-source">Mỗi chủ đề có chọn ảnh, xem trước, ghi chú và gửi ảnh để giáo viên duyệt trước khi công khai.</p></div>`;
  }
  const markup = originalStationMarkup(point);
  if (currentStep === 2 && id !== 4 && groupPhotoAlbums[id]) return markup + groupPhotoAlbum(id);
  if (currentStep === 0) {
    return markup + `<div class="station-quicklinks" aria-label="Lối tắt trong chạm"><button class="btn btn-outline" data-action="step" data-step="2">Xem hình ảnh</button><button class="btn btn-outline" data-action="step" data-step="3">Xem video lời kể</button><button class="btn btn-outline" data-action="step" data-step="4">Đọc nội dung</button></div>`;
  }
  return markup;
};

// Chạm 01 / Khám phá – lưu ghi chú vào chính Hộ chiếu ký ức của người học.
document.addEventListener('input', event => {
  if (event.target.id !== 'cham-one-discovery-note-text') return;
  const count = event.target.closest('form')?.querySelector('[data-cham-one-note-length]');
  if (count) count.textContent = String(event.target.value.length);
});
document.addEventListener('submit', event => {
  const form = event.target;
  if (form.id !== 'cham-one-discovery-note-form') return;
  event.preventDefault();
  const text = form.elements.note.value.trim();
  const status = form.querySelector('.cham-one-discovery-note-status');
  if (text.length < 3 || text.length > 800) {
    status.textContent = 'Vui lòng ghi ít nhất 3 và không quá 800 ký tự.';
    form.elements.note.focus();
    return;
  }
  state.notes[1] = { text: text, at: new Date().toISOString() };
  const saved = persist();
  status.textContent = saved
    ? 'Đã lưu ghi chú vào Hộ chiếu ký ức trên thiết bị này. Bạn có thể chỉnh sửa và lưu lại.'
    : 'Ghi chú chưa thể lưu vào trình duyệt. Hãy kiểm tra chế độ riêng tư hoặc quyền lưu trữ.';
});

const drawExperience = renderExperience;
renderExperience = function (focus = false) {
  pauseStationVideos();
  drawExperience(focus);
  $$('[data-video]', experience).forEach(initPlayer);
};

document.addEventListener('click', event => {
  const button = event.target.closest('[data-action]');
  if (!button) return;
  if (['step', 'project'].includes(button.dataset.action)) {
    writeStationAddress();
    if (button.hasAttribute('data-open-survey')) {
      const survey = $('#station-survey', experience);
      if (survey) {
        survey.querySelector('textarea')?.focus({ preventScroll: true });
        survey.scrollIntoView({ block: 'start' });
      }
    }
  }
  if (button.dataset.action === 'bank-answer') {
    const replacement = `[data-action="bank-answer"][data-q="${button.dataset.q}"][data-value="${button.dataset.value}"]`;
    $(replacement, experience)?.focus({ preventScroll: true });
  }
});
document.addEventListener('click', event => {
  const button = event.target.closest('[data-action="continue"]');
  if (!button) return;
  const saved = lastStep();
  if (!saved) return;
  event.stopImmediatePropagation();
  openPoint(saved.id, saved.step);
}, true);
document.addEventListener('keydown', event => {
  if (event.defaultPrevented && experience.open && event.target.matches('.step-tab')) writeStationAddress();
});

$('#story-shortcuts').innerHTML = '<p>Video lời kể theo điểm chạm</p><ul>' + points.map(point =>
  `<li><a href="${stationHash(point.id, 3)}" aria-label="Video Chạm ${two(point.id)}: ${esc(point.title)}"><span class="shortcut-word">Chạm</span> <span class="shortcut-no">${two(point.id)}</span></a></li>`).join('') + '</ul>';
document.addEventListener('DOMContentLoaded', openAddress, { once: true });

document.addEventListener('click', event => {
  if (!event.target.closest('[data-action="village-list"]')) return;
  showUtility('11 thôn của xã Cửa Việt', `
    <p>Theo Điều 1 trong văn bản được chụp lại, 22 thôn được sắp xếp thành 11 thôn. Bảy thôn hình thành từ các thôn cũ, bốn thôn giữ nguyên.</p>
    <div class="station-table" style="overflow-x:auto"><table>
      <thead><tr><th scope="col">Thôn sau sắp xếp</th><th scope="col">Thôn cũ (số hộ)</th><th scope="col">Số hộ sau sắp xếp</th></tr></thead>
      <tbody>
        <tr><th scope="row">Trung Minh</th><td>Tân&nbsp;Minh&nbsp;(123), Nhĩ&nbsp;Trung&nbsp;(304)</td><td class="so-ho" style="--so:0.419;--thu:0">427</td></tr>
        <tr><th scope="row">Xuân Hoàng</th><td>Hoàng&nbsp;Hà&nbsp;(125), Tân&nbsp;Xuân&nbsp;(333)</td><td class="so-ho" style="--so:0.450;--thu:1">458</td></tr>
        <tr><th scope="row">Gio Việt</th><td>Xuân&nbsp;Ngọc&nbsp;(386), Xuân&nbsp;Lộc&nbsp;(335), Xuân&nbsp;Tiến&nbsp;(297)</td><td class="so-ho" style="--so:1.000;--thu:2">1.018</td></tr>
        <tr><th scope="row">Long Hà An</th><td>Long&nbsp;Hà&nbsp;1&nbsp;(181), Long&nbsp;Hà&nbsp;2&nbsp;(202), Long&nbsp;An&nbsp;(305)</td><td class="so-ho" style="--so:0.676;--thu:3">688</td></tr>
        <tr><th scope="row">Tân Lộc</th><td>Đại&nbsp;Lộc&nbsp;(150), Tân&nbsp;Lợi&nbsp;(247), Hải&nbsp;Lộc&nbsp;(197), Hà&nbsp;Lộc&nbsp;(219)</td><td class="so-ho" style="--so:0.799;--thu:4">813</td></tr>
        <tr><th scope="row">Gio Hải 1</th><td>Thôn&nbsp;4&nbsp;(244), Thôn&nbsp;5&nbsp;(188)</td><td class="so-ho" style="--so:0.424;--thu:5">432</td></tr>
        <tr><th scope="row">Gio Hải</th><td>Thôn&nbsp;6&nbsp;(287), Tân&nbsp;Hải&nbsp;(302)</td><td class="so-ho" style="--so:0.579;--thu:6">589</td></tr>
        <tr><th scope="row">Mai Xá</th><td>Giữ nguyên</td><td class="so-ho" style="--so:0.719;--thu:7">732</td></tr>
        <tr><th scope="row">Mai Đông</th><td>Giữ nguyên</td><td class="so-ho" style="--so:0.427;--thu:8">435</td></tr>
        <tr><th scope="row">Lâm Xuân</th><td>Giữ nguyên</td><td class="so-ho" style="--so:0.460;--thu:9">468</td></tr>
        <tr><th scope="row">Nhĩ Hạ</th><td>Giữ nguyên</td><td class="so-ho" style="--so:0.439;--thu:10">447</td></tr>
      </tbody></table></div>
    <p class="source-note">Nguồn: Điều 1 trong ảnh chụp văn bản do nhóm dự án cung cấp, đăng trên trang CỬA VIỆT 24h. Số hộ tính theo văn bản.</p>`);
});
