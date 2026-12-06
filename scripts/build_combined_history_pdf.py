import io, os, pathlib
import fitz, cv2, numpy as np
ROOT=pathlib.Path('assets/ho-so-di-tich')
items=[('dinh-lang-mai-xa','Đình làng Mai Xá'),('ben-thuyen-lang-mai-xa','Bến thuyền làng Mai Xá'),('lang-tan-minh','Làng Tân Minh'),('nha-tho-ho-le','Nhà thờ họ Lê'),('mieu-moc-bai','Miếu Mộc Bài'),('loi-thi','Lòi Thị'),('ru-hoang-ha','Rú Hoàng Hà'),('don-nhi-ha','Đồn Nhĩ Hạ'),('tran-chong-can-diem-ha','Trận chống càn thôn Diêm Hà'),('tran-dia-xom-phuong','Trận địa Xóm Phường'),('tran-danh-tau-xom-vung','Trận đánh tàu Xóm Vụng'),('trai-tap-trung-cua-viet','Trại tập trung Cửa Việt')]
cv2.setNumThreads(1)
W,H=595.276,841.89
out=fitz.open()
out.new_page(width=W,height=H)
toc=[[1,'Mục lục',1]]
entries=[]
def deskew(rgb):
    g=cv2.cvtColor(rgb,cv2.COLOR_RGB2GRAY)
    small=cv2.resize(g,None,fx=min(1,900/g.shape[1]),fy=min(1,900/g.shape[1]))
    h,w=small.shape
    crop=small[int(.1*h):int(.9*h),int(.12*w):int(.88*w)]
    dark=cv2.threshold(crop,0,255,cv2.THRESH_BINARY_INV+cv2.THRESH_OTSU)[1]
    if cv2.countNonZero(dark)/dark.size<.007: return rgb
    edges=cv2.Canny(crop,40,130)
    lines=cv2.HoughLinesP(edges,1,np.pi/1800,40,minLineLength=int(.11*crop.shape[1]),maxLineGap=14)
    if lines is None:return rgb
    angles=[]
    for x1,y1,x2,y2 in lines.reshape(-1,4):
        a=np.degrees(np.arctan2(y2-y1,x2-x1))
        a=(a+90)%180-90
        if abs(a)<7:angles.append(a)
    if len(angles)<5:return rgb
    a=float(np.median(angles))
    if abs(a)<.35 or abs(a)>6:return rgb
    h,w=rgb.shape[:2]
    mat=cv2.getRotationMatrix2D((w/2,h/2),a,1)
    return cv2.warpAffine(rgb,mat,(w,h),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_CONSTANT,borderValue=(255,255,255))
def enhance(a):
    g=cv2.cvtColor(a,cv2.COLOR_RGB2GRAY)[::8,::8]
    lo=min(65,max(0,float(np.percentile(g,1))-12));hi=max(232,float(np.percentile(g,97)))
    lut=np.uint8(np.round(255*np.clip((np.arange(256)-lo)/(hi-lo),0,1)**1.18))
    a=cv2.LUT(a,lut)
    return cv2.addWeighted(a,1.4,cv2.GaussianBlur(a,(0,0),.65),-.4,0)
for slug,title in items:
    src=fitz.open(ROOT/(slug+'.pdf'))
    start=len(out)+1
    toc.append([1,title,start]);entries.append((title,start,len(src)))
    for i,p in enumerate(src):
        if p.get_text().strip():
            out.insert_pdf(src,from_page=i,to_page=i,links=False)
            continue
        pix=p.get_pixmap(matrix=fitz.Matrix(2.1,2.1),alpha=False)
        a=np.frombuffer(pix.samples,dtype=np.uint8).reshape(pix.height,pix.width,3)
        # The table of contents in the Đồn Nhĩ Hạ record (source page 19) is upside down.
        if slug=='don-nhi-ha' and i==18 and p.rotation==0:
            # Original scan is upside down; preserve a source already rotated by a previous revision.
            # The title of the table appears near the bottom when upside down.
            gray=cv2.cvtColor(a,cv2.COLOR_RGB2GRAY)
            h,w=gray.shape
            dark=gray<160
            # Page number in the top left, rather than bottom right, indicates the inverted scan.
            if dark[int(.03*h):int(.13*h),int(.07*w):int(.22*w)].sum()>dark[int(.87*h):int(.97*h),int(.78*w):int(.93*w)].sum():
                a=cv2.rotate(a,cv2.ROTATE_180)
        a=enhance(deskew(a))
        ok,b=cv2.imencode('.jpg',cv2.cvtColor(a,cv2.COLOR_RGB2BGR),[cv2.IMWRITE_JPEG_QUALITY,85])
        if not ok:raise RuntimeError('Image encoding failed')
        h,w=a.shape[:2]
        page=out.new_page(width=W if w<=h else H,height=H if w<=h else W)
        page.insert_image(page.rect,stream=b.tobytes(),keep_proportion=True)
    print(slug,len(src),flush=True)
    src.close()
page=out[0]
font='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
bold='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
page.insert_font(fontname='Viet',fontfile=font)
page.insert_font(fontname='VietBold',fontfile=bold)
page.draw_rect(fitz.Rect(0,0,W,13),color=None,fill=(.06,.35,.40))
page.insert_text((44,65),'CHẠM CỬA VIỆT',fontname='VietBold',fontsize=13,color=(.06,.35,.40))
page.insert_text((44,98),'HỒ SƠ DI TÍCH CỬA VIỆT',fontname='VietBold',fontsize=23,color=(.05,.17,.23))
page.insert_text((44,123),'12 tài liệu • Bản scan chỉnh lý • Mục lục tương tác',fontname='Viet',fontsize=11,color=(.25,.35,.4))
page.insert_text((44,169),'MỤC LỤC',fontname='VietBold',fontsize=12,color=(.06,.35,.40))
for n,(title,start,count) in enumerate(entries,1):
    y=200+(n-1)*39
    page.insert_text((44,y),f'{n:02d}.  {title}',fontname='Viet',fontsize=11,color=(.09,.20,.27))
    page.insert_text((510,y),str(start),fontname='VietBold',fontsize=11,color=(.06,.35,.40))
    page.draw_line((44,y+11),(551,y+11),color=(.83,.88,.89),width=.5)
    page.insert_link({'kind':fitz.LINK_GOTO,'from':fitz.Rect(40,y-15,554,y+13),'page':start-1,'to':fitz.Point(0,0)})
page.insert_text((44,708),'Nguồn: Hồ sơ do Phòng Văn hóa – Xã hội xã Cửa Việt cung cấp.',fontname='Viet',fontsize=9,color=(.25,.35,.4))
page.insert_text((44,725),'Bản chỉnh lý hình thức, không thay đổi nội dung tài liệu gốc.',fontname='Viet',fontsize=9,color=(.25,.35,.4))
out.set_toc(toc)
out.set_metadata({'title':'CHẠM CỬA VIỆT – Hồ sơ di tích Cửa Việt','author':'CHẠM CỬA VIỆT','subject':'12 hồ sơ; bản scan chỉnh lý'})
target=ROOT/'ho-so-di-tich-cua-viet-tong-hop.pdf'
out.save(target,garbage=4,deflate=True)
print('Completed:',len(out),'pages',target.stat().st_size,'bytes',flush=True)
assert target.stat().st_size<98*1024*1024, 'GitHub file limit'
