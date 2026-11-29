/* "Bản đồ thật" trong khung Bản đồ ký ức: bản đồ 3D từ dữ liệu Google (ảnh vệ tinh thật phủ địa hình).
 * Điền MỘT trong hai (để trống cả hai thì trang chỉ dùng sa bàn minh hoạ như trước):
 *  - cesiumIonToken: mã truy cập của tài khoản miễn phí Cesium ion (ion.cesium.com → Access Tokens),
 *    nên giới hạn "Allowed URLs" = https://chamcuaviet.site và chỉ cấp quyền assets:read.
 *  - googleMapsKey: khoá Google Maps Platform (cần tài khoản thanh toán của Google).
 * Các mã này vốn nằm công khai trong trang; giới hạn theo tên miền để người khác không dùng ké được.
 */
window.CHAM_CUA_VIET_MAP = Object.freeze({
  cesiumIonToken: '',
  googleMapsKey: ''
});
