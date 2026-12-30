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
  Lần cuộn đầu tiên làm địa hình, làng và cột mốc hiện dần. Cuộn ngược không dựng lại từ đầu.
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

## Chạy thử trên máy

```bash
python3 -m http.server 8000
```

Mở http://localhost:8000.
