/* Khai báo kích thước (rộng, cao) cho ảnh tư liệu chưa có: trình duyệt giữ sẵn chỗ,
   nội dung không nhảy khi ảnh tải dần lúc cuộn hoặc lúc bấm mục lục Khám phá. */
(() => {
  'use strict';
  const sizes = {"assets/bao-chi/baochinhphu-vu-ca-nam.webp":[1280,853],"assets/bao-chi/congluan-di-doi-ho-dan.webp":[1000,563],"assets/bao-chi/congluan-ho-dan-song-mon.webp":[1000,586],"assets/bao-chi/dai-chien-thang-ton-tao-baolaichau.webp":[1280,905],"assets/bao-chi/dantri-nha-dan-ven-bien.webp":[1020,680],"assets/bao-chi/thanhnien-vo-van-dung.webp":[1200,751],"assets/bao-chi/ttxvn-ngu-dan-thu-nhap-cao.webp":[665,459],"assets/bao-chi/tuoitre-cau-ngu-1.webp":[960,640],"assets/bao-chi/tuoitre-cau-ngu-2.webp":[960,640],"assets/bao-chi/tuoitre-dong-thuyen-tat-nien.webp":[960,640],"assets/bao-chi/vov-chuan-bi-ngu-cu.webp":[1200,674],"assets/bao-chi/xanhx-ruoc-bien.webp":[1280,720],"assets/tu-lieu-dia-phuong/Cua_Viet_02.jpg":[1280,924],"assets/tu-lieu-dia-phuong/Cua_Viet_03.jpg":[1280,947],"assets/tu-lieu-dia-phuong/Cua_Viet_04.jpg":[1280,863],"assets/tu-lieu-dia-phuong/Cua_Viet_05.jpg":[1280,960],"assets/tu-lieu-dia-phuong/Cua_Viet_06.jpg":[1280,904],"assets/tu-lieu-dia-phuong/Cua_Viet_07.jpg":[1280,960],"assets/tu-lieu-dia-phuong/Cua_Viet_08.jpg":[1280,933],"assets/tu-lieu-dia-phuong/Cua_Viet_09.jpg":[1280,805],"assets/tu-lieu-dia-phuong/Cua_Viet_10.jpg":[1280,868],"assets/tu-lieu-dia-phuong/Cua_Viet_11.jpg":[1280,751],"assets/tu-lieu-dia-phuong/Cua_Viet_12.jpg":[1280,818],"assets/tu-lieu-dia-phuong/Cua_Viet_13.jpg":[1280,957],"assets/tu-lieu-dia-phuong/Cua_Viet_16.jpg":[1280,968],"assets/tu-lieu-dia-phuong/Cua_Viet_17.jpg":[1280,1013],"assets/tu-lieu-dia-phuong/Cua_Viet_18.jpg":[1280,955],"assets/tu-lieu-dia-phuong/Cua_Viet_19.jpg":[1280,903],"assets/tu-lieu-dia-phuong/Cua_Viet_20.jpg":[1280,949],"assets/tu-lieu-dia-phuong/Cua_Viet_21.jpg":[1280,987],"assets/tu-lieu-dia-phuong/Cua_Viet_22.jpg":[1280,951],"assets/tu-lieu-dia-phuong/Cua_Viet_23.jpg":[1280,922],"assets/tu-lieu-doan-126/211.webp":[1800,1200],"assets/tu-lieu-doan-126/30.webp":[1779,1132],"assets/tu-lieu-doan-126/32.webp":[1800,1241],"assets/tu-lieu-doan-126/33.webp":[1145,1800],"assets/tu-lieu-doan-126/50.webp":[1350,1800],"assets/tu-lieu-doan-126/51.webp":[1322,1800]};
  const previous = stepMarkup;
  stepMarkup = function () {
    const markup = previous.apply(this, arguments);
    if (!/tu-lieu-dia-phuong|tu-lieu-doan-126|bao-chi\//.test(markup)) return markup;
    const template = document.createElement('template');
    template.innerHTML = markup;
    for (const img of template.content.querySelectorAll('img:not([width])')) {
      const size = sizes[(img.getAttribute('src') || '').split('?')[0]];
      if (size) { img.setAttribute('width', size[0]); img.setAttribute('height', size[1]); }
    }
    return template.innerHTML;
  };
})();
