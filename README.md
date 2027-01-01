# CHẠM CỬA VIỆT

Website giáo dục lịch sử, văn hóa và con người Cửa Việt (Quảng Trị) qua 5 điểm chạm tương tác.

- Trang chính: https://chamcuaviet.site
- Trang tĩnh (HTML/CSS/JS thuần), triển khai bằng GitHub Pages (`CNAME`, `.nojekyll`).
- Bảng ký ức chung dùng Firebase (Anonymous Auth + Firestore, quy tắc ở `firestore.rules`).
- Thống kê tùy chọn bằng Umami Cloud, chỉ chạy khi khách đồng ý (xem `HUONG_DAN_THONG_KE.md`).
- Nguồn ảnh: xem `nguon-anh.html` và `photo-sources-audit.md`.

## Tiếng Việt và English

- Chọn ngôn ngữ ở nút quả địa cầu trên thanh đầu trang. Trang mặc định dùng tiếng Việt và nhớ lựa chọn trong trình duyệt. Có thể chia sẻ liên kết với `?lang=en` hoặc `?lang=vi` trước phần `#cham-...`.
- Khi sửa chữ trên trang, cập nhật cả khóa tiếng Việt và bản dịch trong `english.json`. Mỗi khóa tương ứng một đoạn chữ giữa các thẻ hoặc một thuộc tính hiển thị, với khoảng trắng liên tiếp gộp thành một dấu cách. Thông báo có số đếm thay đổi được xử lý trong `language.js`.
- Bản dịch tải từ chính website khi chọn English. Đặt `translate="no"` trên phần chứa nội dung do người xem viết. Giữ nguyên tên dự án, tên riêng, bản ghi âm, video và hồ sơ gốc.
- Khi kiểm tra, thử cả bản đồ 2D và 3D, chuyển qua lại giữa hai ngôn ngữ, tìm “bridge”, trả lời câu hỏi, mở hộ chiếu, tải lại trang và lọc nguồn ảnh theo Chạm.

## Thế giới 3D (sa bàn Cửa Việt)

- Phía sau toàn trang là một sa bàn 3D Cửa Việt dựng bằng mã (three.js tự lưu trong `vendor/three/`, không dùng CDN):
  sông Thạch Hãn đổ ra biển, hai bờ, cầu, cảng cá, đài tưởng niệm, rừng phi lao, làng. Vị trí mang tính minh họa.
- Khi cuộn, camera bay quanh sa bàn theo từng phần; nắng đi từ buổi sáng tới hoàng hôn. Ở "Bản đồ ký ức",
  5 cột mốc Chạm bấm được (mở đúng nội dung Chạm), có thể kéo để xoay sa bàn.
- Khi còn cách khung bản đồ khoảng một màn hình, trang tải song song Three.js và mã dựng cảnh.
  Trong lúc chờ, ảnh xem trước của sa bàn có đủ 5 điểm Chạm và dùng chung bộ lọc với bản đồ.
  Ảnh biển đầu trang ngả xuống thành mặt sa bàn (xem `mo-man.*`), rồi làng và cột mốc mọc lên. Cuộn ngược thì cảnh lùi về.
  Nếu thiết bị bật chế độ giảm chuyển động, sa bàn hiện đầy đủ ngay khi sẵn sàng.
  Máy không hỗ trợ WebGL2 hoặc gặp lỗi tải cảnh sẽ dùng bản đồ 2D.
- Khi trình chiếu: thêm `?3d=1` (luôn bật, kể cả máy không có card đồ họa) hoặc `?3d=0` (luôn tắt) vào địa chỉ.
- Nút "Bay 5 Chạm" trên bản đồ đưa camera qua 5 điểm Chạm, mỗi điểm dừng lại vài giây kèm lời giới thiệu.

## Mở màn, dòng sông ký ức, lớp học và hộ chiếu

- Nạp cùng trang chủ: `mo-man.*` (phần mở màn), `dong-song.*` (tám mốc trên sông Thạch Hãn), `nang-tam.*` (nút bấm và lời gọi tới các phần còn lại).
- Chỉ tải khi người xem mở tới: `phim-mot-phut.*` (phim một phút), `tieng-song.js` (tiếng sóng tạo bằng mã, không có tệp âm thanh), `trinh-chieu.*` (trình chiếu và phiếu học tập), `ho-chieu.*` (hộ chiếu), `bien-den.*` (biển đèn ký ức). `man-lon.*` là khung toàn màn hình và lệnh in dùng chung; `in-an.css` là kiểu cho bản in.
- Mở thẳng một bài chiếu: thêm `?trinh-chieu=3` vào địa chỉ (số từ 1 tới 5, `0` là trang chọn bài).
- Câu hỏi, lời dẫn và chú thích ảnh trong bài chiếu lấy từ `questionBanks`, `points` và `photo-catalog.js`, nên chỉ cần sửa ở đó. Thứ tự các trang của từng bài nằm ở đầu `trinh-chieu.js`.
- Mã QR trong bài chiếu, phiếu học tập và hộ chiếu tạo sẵn cho `https://chamcuaviet.site`. Đổi tên miền thì phải tạo lại.
- Hộ chiếu lưu tên và ngày đóng dấu trong trình duyệt của người xem (khóa `cham_cua_viet_ho_chieu_v1`), không gửi đi đâu. Biển đèn chỉ đọc những ký ức đã hiện công khai trên Bảng ký ức chung.

### Cảnh ảnh biển ngả xuống thành sa bàn (`mo-man.*`)

- `mo-man.js` tính sẵn vị trí 3D của từng lớp (tấm ảnh, bệ, hàng cây, tên trang) ở 31 mốc cuộn và ghi thành `@keyframes`; `mo-man.css` cho chúng chạy theo thanh cuộn. Trình duyệt chưa hỗ trợ hoạt ảnh theo cuộn, hoặc máy bật giảm chuyển động, thì đầu trang cuộn đi như bình thường.
- Điểm hạ cánh tính theo góc máy của sa bàn. Đổi `FOV`, `SHOTS['#memory-map']`, `ISLAND_BOX`, `HALF_W`, `HALF_D` hay `BASE_Y` trong `world3d-scene.js` thì sửa số tương ứng ở đầu phần "Góc máy của sa bàn" trong `mo-man.js`.
- Ba ảnh `assets/hero/phi-lao-dung-*.webp` (hàng cây đứng riêng), `bien-troi-sau-cay.webp` (biển trời ở chỗ hàng cây) và `phi-lao-bong.webp` (bóng cây) tách từ chính `hero-phi-lao-nen.webp`, vị trí tính theo ảnh gốc 4000×1800: góc trái trên (2100; 360), rộng 1820, cao 1440. Đổi ảnh đầu trang thì phải tách lại.

### Hiệu ứng toàn trang (`hieu-ung.*`)

Cả trang là một cuốn sách nổi bên biển. `hieu-ung.js` gắn lớp `co-hieu-ung` vào thẻ `html` rồi cho từng phần diễn khi cuộn tới:

- Chung: tiêu đề đứng dậy từng chữ, gợn nước ở mọi chỗ chạm, thẻ nghiêng theo chuột, nút hút chuột, thuyền chạy trên vạch tiến trình, dải sóng ba lớp ở chỗ hai phần gặp nhau.
- Đầu trang: hải âu bay, từng cơn gió lay rặng phi lao. Bản đồ: nút lọc thia lia, cột giới thiệu mở ra như cánh cửa, số đếm tăng dần.
- Dòng sông: ảnh xoay vào trong không gian, số năm quay như bánh xe, hoa đăng thả trên sông từ mốc 1972.
- Lắng nghe: bìa sách mở ra. Những góc nhìn: ảnh rơi xuống bàn. Góc sáng tạo: bưu thiếp lật mặt. Bảng ký ức: giấy treo đung đưa. Hộ chiếu: cuốn sổ có bề dày, mở ra đóng đủ 5 dấu. Lớp học: đèn chiếu bật, màn hạ xuống, học sinh nhô lên. Về dự án: ngăn kéo. Kết: hoa đăng bay lên.
- Trong từng Chạm: hộp thoại dựng lên, đổi bước thì lật trang, trả lời đúng hoặc nhận huy hiệu thì có giấy màu. Bài chiếu: trang xoay như mặt khối hộp.

Khi sửa, giữ ba điều: hiệu ứng lúc hiện ra chạy một lần rồi tự dọn sạch (thêm phần tử mới thì gọi `enter(phần tử, 'kiểu')`, kiểu đặt trong `hieu-ung.css`); chỉ dùng `transform` và `opacity` cho thứ chuyển động theo cuộn; thứ bay từ ngoài mép vào không được làm trang rộng ra. Máy chọn giảm chuyển động thì không có hiệu ứng nào. Máy không theo kịp thì tự gắn lớp `nhe-may` để bỏ bớt phần trang trí.

Lúc sa bàn chỉ làm nền mờ sau nội dung, `world3d-scene.js` vẽ nửa nhịp và ở độ nét thấp hơn để nhường sức máy cho các cảnh phía trước.

## Chạy thử trên máy

```bash
python3 -m http.server 8000
```

Mở http://localhost:8000.
