'use strict';
const embeddedImages={"coast": "assets/bien-cua-viet.webp", "harbor": "assets/cham-1-toan-canh-cua-viet.webp", "boats": "assets/tu-lieu-22.webp", "fishing": "assets/toan-canh-cua-viet.webp"};
// Ảnh thu nhỏ cho chấm trên bản đồ (hiển thị tối đa 68px), tra theo đường dẫn ảnh gốc.
// Giữ src gốc để phần ghi nguồn ảnh (photo-credits.js) vẫn tra đúng.
const pinImageSrcset={
  "assets/bien-cua-viet.webp": "assets/thumbs/bien-cua-viet-pin.webp 330w, assets/bien-cua-viet.webp 1080w",
  "assets/cham-1-toan-canh-cua-viet.webp": "assets/thumbs/cham-1-toan-canh-cua-viet-pin.webp 391w, assets/cham-1-toan-canh-cua-viet.webp 1920w",
  "assets/toan-canh-cua-viet.webp": "assets/thumbs/toan-canh-cua-viet-pin.webp 353w, assets/toan-canh-cua-viet.webp 1588w",
  "assets/nhip-song-ben-ca.webp": "assets/thumbs/nhip-song-ben-ca-pin.webp 330w, assets/nhip-song-ben-ca.webp 1200w",
  // Chạm 02: ảnh gốc 1900px (433 KB) của Báo Lai Châu; chấm bản đồ chỉ cần bản thu nhỏ 12 KB
  "assets/bao-chi/dai-chien-thang-ton-tao-baolaichau.webp": "assets/thumbs/cham-2-dai-chien-thang-pin.webp 360w, assets/bao-chi/dai-chien-thang-ton-tao-baolaichau.webp 1900w"
};
const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];
const icon = name => `<svg class="icon" aria-hidden="true"><use href="#i-${name}"/></svg>`;
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const two = n => String(n).padStart(2, '0');
const routes = {1:{title:'Dấu ấn lịch sử',short:'LỊCH SỬ',color:'#1f62f0'},2:{title:'Ký ức sống',short:'KÝ ỨC SỐNG',color:'#0a8f72'},3:{title:'Cửa Việt hôm nay',short:'CỬA VIỆT HÔM NAY',color:'#0a8fc4'}};
const intro = 'Chào bạn đến với Chạm Cửa Việt. Có những vùng đất ta nhớ bằng một tấm ảnh. Có những vùng đất ta hiểu hơn qua một câu chuyện. Cửa Việt trong hành trình này là cửa biển, là ký ức lịch sử, là nhịp sống của những con người gắn bó với biển. Bạn có thể bắt đầu từ một bức ảnh, thử trả lời một câu hỏi, rồi viết lại điều khiến mình suy nghĩ. Năm điểm chạm không chỉ là năm lần dừng lại. Đó là năm cơ hội để quan sát kỹ hơn, hỏi nhiều hơn và trân trọng những điều bình dị quanh mình. Hãy chọn một điểm chạm. Câu chuyện tiếp theo đang chờ bạn.';
const sourceUrls = {
 coast:'https://nongnghiepmoitruong.vn/ve-cua-viet-giup-cac-runner-trai-nghiem-bien-xanh-cat-trang-nang-vang-i383664.html',
 fishing:'https://xanhx.vn/media/mot-som-mai-hoi-ha-o-cang-ca-lon-nhat-quang-tri-10719.html',
 boats:'https://vov.vn/tin-24h/ngu-dan-quang-tri-lo-lang-vi-cat-boi-lap-cua-bien-cua-viet-764467.vov',
 harbor:'https://baodautu.vn/quang-tri-co-them-3-cang-bien-duoc-ap-dung-thi-thuc-dien-tu-e-visa-d451059.html'
};
const points = [{"id": 1, "route": 1, "title": "Cửa Việt xưa và nay", "image": "harbor", "x": 34, "y": 16, "desc": "Theo dấu những con thuyền để tìm hiểu cửa sông Thạch Hãn qua hai thời điểm.", "text": ["Cửa Việt là vùng cửa biển nằm ở phía Đông tỉnh Quảng Trị, nơi sông Thạch Hãn đổ ra biển Đông. Sự giao thoa giữa dòng sông và biển đã tạo nên một không gian địa lí đặc trưng, gắn liền với hoạt động giao thông đường thủy, khai thác thủy sản và sinh sống của cộng đồng cư dân ven biển.", "Trải qua thời gian, Cửa Việt từng bước trở thành địa bàn có vai trò quan trọng về kinh tế, giao thông và quốc phòng. Cảng Cửa Việt là đầu mối giao thông đường biển, góp phần kết nối hoạt động vận chuyển hàng hóa và phát triển kinh tế biển của địa phương. Trong những năm tháng chiến tranh, vị trí cửa biển và cảng Cửa Việt còn mang ý nghĩa chiến lược, gắn với nhiều sự kiện lịch sử của Quảng Trị. Ngày nay, Cửa Việt tiếp tục đổi thay với hoạt động cảng biển, nghề cá, dịch vụ và du lịch. Những giá trị tự nhiên, lịch sử và đời sống cộng đồng đã tạo nên bản sắc riêng của vùng đất cửa biển này.", "Cửa ngõ giao thương: Trước thế kỷ XVI, khu vực Cửa Việt nằm ở vùng tiếp giáp hoặc biên giới giữa Đại Việt và vương국 Champa.", "Điểm kết nối hàng hải: Nơi đây sớm là một điểm dừng chân, giao thương hàng hải quan trọng, kết nối các tuyến đường thủy giữa miền Bắc, miền Trung Việt Nam và các nước Đông Nam Á. ", "Khởi nguồn từ cuộc Nam tiến: Năm 1558, Đoan Quốc công Nguyễn Hoàng vào trấn thủ vùng Thuận Hóa, theo đường thủy đi qua Cửa Việt để ngược dòng lên đóng dinh đầu tiên tại Ái Tử (Triệu Phong). ", "Thương cảng sầm uất: Dưới thời các chúa Nguyễn và triều Nguyễn, Cửa Việt (từng mang tên Phó Hội từ đầu thế kỷ XIX) trở thành một bến thuyền, thương điếm và cảng biển tấp nập thuyền buôn trong và ngoài nước. ", "Căn cứ ven biển: Trong cuộc kháng chiến chống thực dân Pháp, Cửa Việt tiếp tục giữ vai trò là một cửa ngõ giao thông đường thủy và địa bàn chiến lược ở chiến trường Bình-Trị-Thiên.", "Tọa độ lửa và căn cứ quân sự: Nằm gần khu phi quân sự (DMZ) vĩ tuyến 17, Cửa Việt trở thành một quân cảng và đầu mối tiếp vận trọng yếu của Mỹ và quân đội Việt Nam Cộng hòa, đồng thời là mục tiêu tấn công táo bạo của lực lượng đặc công và quân giải phóng (nổi bật là các trận đánh gây thiệt hại lớn cho tàu dầu và căn cứ đối phương). ", "Địa chỉ đỏ lịch sử: Cảng Cửa Việt cùng với Tượng đài Chiến thắng Cửa Việt trở thành biểu tượng lịch sử, giáo dục truyền thống cách mạng cho thế hệ hôm nay"], "prompt": "Điều gì khiến bạn ấn tượng nhất về cảnh quan và những đổi thay của Cửa Việt? Bạn mong muốn gìn giữ điều gì?", "q": "“Cửa biển” được hiểu là không gian nào?", "options": ["Nơi dòng sông gặp biển", "Một hồ nước nằm trên núi", "Một tuyến đường trong đô thị"], "correct": 0, "explain": "Cửa biển là nơi dòng sông thông ra biển. Không gian ấy giúp ta kết nối câu chuyện địa lý với lịch sử và đời sống.", "opening": ["Cửa Việt nằm ở phía Đông tỉnh Quảng Trị, nơi sông Thạch Hãn đổ ra biển Đông. Đây là không gian giao thoa giữa sông, biển và đất liền, tạo nên những đặc điểm tự nhiên và điều kiện thuận lợi cho hoạt động giao thông đường thủy, khai thác thủy sản và giao thương.", "Nổi bật trong không gian ấy là cảng Cửa Việt – một đầu mối giao thông đường biển có vai trò quan trọng đối với hoạt động vận chuyển hàng hóa, phát triển kinh tế biển và kết nối vùng. Không chỉ mang giá trị về địa lí và kinh tế, Cửa Việt còn là vùng đất lưu giữ nhiều dấu ấn lịch sử, văn hóa và ký ức của các thế hệ cư dân địa phương."]}, {"id": 2, "route": 1, "title": "Dấu ấn lịch sử Cửa Việt", "image": "coast", "x": 60, "y": 33, "desc": "Một vùng đất, những dấu mốc lịch sử. Đọc tư liệu để hiểu và trân trọng hòa bình.", "text": ["Trong cuộc kháng chiến chống Mỹ, cảng Cửa Việt là đầu mối giao thông đường thủy quan trọng ở Quảng Trị. Với vị trí kết nối đường biển và khu vực nội địa, cảng có ý nghĩa về quân sự, vận chuyển và hậu cần. Vì vậy, khu vực này trở thành địa bàn tranh chấp quyết liệt giữa các lực lượng tham chiến.", "Cuối tháng 1/1973, trong bối cảnh Hiệp định Paris về chấm dứt chiến tranh, lập lại hòa bình ở Việt Nam được ký kết ngày 27/1/1973, quân đội Việt Nam Cộng hòa mở cuộc hành quân mang tên “Tango City” nhằm tái chiếm cảng Cửa Việt.", "Cuộc chiến đấu diễn ra quyết liệt từ ngày 25 đến ngày 31/1/1973. Trước tình hình đó, lực lượng Quân Giải phóng tổ chức phòng ngự, củng cố lực lượng và triển khai phản đột kích.", "Ngày 31/1/1973, lực lượng Quân Giải phóng mở đợt phản đột kích, đánh vào các cụm quân đối phương ở khu vực phía Nam cảng Cửa Việt. Sau những trận chiến đấu quyết liệt, cuộc hành quân “Tango City” bị đánh bại, khu vực cảng Cửa Việt được giữ vững.", "Trận Cửa Việt tháng 1/1973 là một sự kiện quan trọng trong lịch sử đấu tranh của quân và dân Quảng Trị. Chiến thắng góp phần giữ vững vùng giải phóng, bảo vệ địa bàn có ý nghĩa chiến lược và để lại dấu ấn sâu sắc trong lịch sử địa phương.", "Sự kiện cũng nhắc nhở thế hệ hôm nay về tinh thần chiến đấu kiên cường, lòng yêu nước và sự hy sinh của các thế hệ đi trước."], "prompt": "Điều gì khiến bạn ấn tượng về trận Cửa Việt tháng 1/1973? Viết một lời tri ân và một việc bạn có thể làm để gìn giữ ký ức quê hương.", "q": "Để kiểm chứng một chi tiết lịch sử, cách nào phù hợp nhất?", "options": ["Chỉ dựa vào một ảnh phong cảnh hiện tại", "Đối chiếu các nguồn tư liệu có xuất xứ rõ ràng", "Chọn câu chuyện được chia sẻ nhiều nhất"], "correct": 1, "explain": "Nguồn rõ ràng và việc đối chiếu tư liệu giúp ta tìm hiểu lịch sử cẩn trọng, tôn trọng tính chân thực.", "opening": ["Tượng đài Chiến thắng Đặc công Hải quân, tọa lạc tại khu vực Bắc Cửa Việt, tỉnh Quảng Trị.","Công trình được xây dựng nhằm ghi dấu những chiến công anh dũng, tưởng nhớ và tri ân các anh hùng liệt sĩ đã chiến đấu, hy sinh vì độc lập, tự do của Tổ quốc.","Giữa Cửa Việt thanh bình hôm nay, tượng đài là nơi lưu giữ ký ức lịch sử thiêng liêng, nhắc nhở thế hệ trẻ biết trân trọng hòa bình, ghi nhớ công ơn cha anh và tiếp nối truyền thống quê hương."]}, {"id": 3, "route": 2, "title": "Người kể chuyện Cửa Việt", "image": "fishing", "x": 34, "y": 50, "desc": "Ký ức của nhân chứng và người dân. Lắng nghe để nối những thế hệ.", "text": ["Ký ức của một vùng đất có thể được gìn giữ trong gia đình, nhà trường, tư liệu và câu chuyện của những người từng sống ở đó. Lắng nghe người đi trước là một cách để đặt những sự kiện vào trải nghiệm con người.", "Nếu thực hiện phỏng vấn, hãy xin phép trước khi ghi âm, ghi rõ thời điểm và bối cảnh câu chuyện, tôn trọng quyền không trả lời. Lời kể cá nhân có giá trị riêng và cần được đối chiếu khi dùng để xác nhận một chi tiết lịch sử."], "prompt": "Hãy viết một câu hỏi mở mà bạn muốn hỏi người lớn tuổi về Cửa Việt.", "q": "Trước khi ghi âm câu chuyện của một người, bạn cần làm gì?", "options": ["Ghi âm ngay để không bỏ lỡ", "Đăng thông tin của họ trước", "Xin phép và giải thích mục đích sử dụng"], "correct": 2, "explain": "Xin phép, nói rõ mục đích và tôn trọng lựa chọn của người kể là bước đầu để lưu giữ ký ức có trách nhiệm."}, {"id": 4, "route": 2, "title": "Nhịp sống làng biển", "image": "boats", "x": 60, "y": 67, "desc": "Nghề biển, sinh kế và đời sống cộng đồng. Khám phá những điều bình dị bên bờ sóng.", "text": ["Tàu thuyền, ngư cụ, bến cá và người lao động là những chi tiết có thể quan sát trong hình ảnh đời sống miền biển. Mỗi công việc cho thấy mối liên hệ giữa con người và môi trường tự nhiên.", "Thay vì chỉ tìm những điều nổi bật, hãy thử quan sát một vật dụng quen thuộc: chiếc lưới được dùng thế nào, thuyền cần chuẩn bị những gì, một chuyến biển có những công việc nào? Những câu hỏi bình dị có thể mở ra câu chuyện văn hóa và tri thức nghề nghiệp.", "Phóng sự của XANH EWEC ghi lại cảnh cảng cá Cửa Việt bắt đầu hoạt động từ khoảng 4 giờ sáng. Thuyền cập bến, cá được chuyển lên bờ và những người buôn bán bắt đầu công việc.", "Một bức ảnh chợ cá có thể được đọc theo nhiều lớp: ai đang làm việc, họ phối hợp ra sao, sản phẩm đi tiếp đến đâu? Đằng sau một mẻ cá là sự tham gia của nhiều người và những công việc nối tiếp nhau.", "Nhìn vào ảnh khu vực cảng Cửa Việt hôm nay, bạn có thể thấy tàu, mặt nước và các công trình phục vụ hoạt động cảng. Những yếu tố ấy gợi ra câu chuyện về vận chuyển, lao động và kết nối."], "prompt": "Một vật dụng nào trong ảnh khiến bạn muốn nghe người dân giải thích thêm?", "q": "Cách nào giúp bạn hiểu hơn về đời sống làng biển?", "options": ["Quan sát công việc và hỏi người dân với thái độ tôn trọng", "Chỉ chụp ảnh rồi bỏ qua câu chuyện", "Tự suy đoán mọi tập quán từ một tấm ảnh"], "correct": 0, "explain": "Quan sát và đặt câu hỏi tôn trọng giúp bạn hiểu đời sống từ chính những người đang thực hành nó."}, {"id": 5, "route": 3, "title": "Cửa Việt trong mắt người trẻ", "image": "coast", "x": 34, "y": 84, "desc": "Học sinh nhìn nhận và kể lại địa phương. Biến điều đã học thành một sản phẩm của riêng mình.", "text": ["Điều bạn nhớ sau hành trình có thể là đường bờ biển, công việc của ngư dân hoặc một câu hỏi về quá khứ. Viết lại cảm nhận giúp bạn nhận ra điều gì thật sự khiến mình quan tâm.", "Hãy tách hai phần khi viết: điều bạn đã quan sát hoặc đọc được và điều bạn cảm thấy hoặc muốn tìm hiểu tiếp. Bạn có thể chia sẻ sản phẩm học tập với giáo viên; trên trang này, ghi chép được lưu riêng trong trình duyệt của bạn.", "Ảnh Cửa Việt nhìn từ trên cao cho thấy đường bờ cát, những lớp sóng và sự thay đổi màu nước. Một góc nhìn rộng giúp ta nhận ra mối liên hệ giữa bờ và biển, thay vì chỉ tập trung vào một chi tiết.", "Khi đến một không gian biển, chúng ta có thể bắt đầu từ những việc nhỏ: giữ rác của mình, tôn trọng cảnh quan và tuân theo hướng dẫn an toàn tại địa phương. Yêu một nơi cũng là quan tâm đến cách mình hiện diện ở đó."], "prompt": "Viết một điều đã học, một cảm nhận và một câu hỏi bạn muốn tiếp tục khám phá.", "q": "Một ghi chép học tập rõ ràng nên có đặc điểm nào?", "options": ["Gọi mọi cảm nhận cá nhân là sự thật đã kiểm chứng", "Phân biệt điều quan sát được với cảm nhận, câu hỏi riêng", "Chép lại thông tin mà không quan tâm nguồn"], "correct": 1, "explain": "Phân biệt quan sát, nguồn thông tin và cảm nhận giúp ghi chép rõ ràng, đồng thời tạo hướng tìm hiểu tiếp."}];
const steps=['Bạn đang ở đâu?','Thử đoán xem','Chạm qua hình ảnh','Lắng nghe Cửa Việt','Khám phá','Bạn nhớ gì?','Ký ức của bạn','Chọn đường đi tiếp'];
const storageKey='cham_cua_viet_5cham_v1';
let state={stamps:{},notes:{},visited:{}};
try{const saved=JSON.parse(localStorage.getItem(storageKey)||'null');if(saved&&typeof saved==='object'){if(saved.stamps&&typeof saved.stamps==='object')for(const p of points)if(saved.stamps[p.id]===true)state.stamps[p.id]=true;if(saved.notes&&typeof saved.notes==='object')for(const p of points){const n=saved.notes[p.id];if(n&&typeof n.text==='string')state.notes[p.id]={text:n.text.slice(0,800),at:typeof n.at==='string'?n.at:''};}if(saved.visited&&typeof saved.visited==='object')for(const p of points){const visited=saved.visited[p.id];if(Array.isArray(visited))state.visited[p.id]=visited.filter(step=>Number.isInteger(step)&&step>=0&&step<8);}}}catch{}
let filterRoute=0,searchQuery='',selectedPoint=1,currentPoint=1,currentStep=0,speaking=false,toastTimer;
let mapFocusTimer=null,mapReturnId=null,mapFocusOwnerOpen=false;
const quizResponses={guess:{},memory:{}};
const experience=$('#experience-dialog'), utility=$('#utility-dialog');
function persist(){try{localStorage.setItem(storageKey,JSON.stringify(state));return true;}catch{toast('Trình duyệt không cho lưu. Bạn có thể tải nhật ký để giữ tiến trình.');return false;}}
function toast(text){clearTimeout(toastTimer);const el=$('#toast');el.textContent=text;el.classList.add('visible');toastTimer=setTimeout(()=>el.classList.remove('visible'),4000);}
function normalize(text){return text.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/đ/g,'d');}
// Từ khóa tìm kiếm thêm cho từng chạm (lấy từ nội dung bên trong mỗi chạm).
const searchKeywords={
 1:'cảng cảng cá sông Thạch Hãn cửa sông cửa biển hải quân trận 1973 chiến tranh ngư dân tàu thuyền nghề văn hóa du lịch phỏng vấn Võ Linh Quyền',
 2:'cảng sông Thạch Hãn cửa biển chiến tranh kháng chiến trận 1972 1973 du kích mệ Trần Thị Lành Trần Thị Quyền đặc công hải quân Đài chiến thắng Gio Linh Gio Hải hòa bình phỏng vấn tư liệu',
 3:'nhân chứng phỏng vấn lời kể cầu Cửa Việt lễ cầu ngư lễ hội đua thuyền cứu nạn bão Vietship tàu cá lưới rùng câu hò dân ca tín ngưỡng nước mắm hòa bình chiến tranh người trẻ Võ Văn Dũng Võ Linh Quyền Vũ Mạnh Thi',
 4:'nghề truyền thống ngư dân lưới lưới rùng ruốc nước mắm chượp phơi cảng cá bến cá cá cơm chợ ẩm thực bún hến Mai Xá cá trích bác Chiến Bùi Đình Chiến phỏng vấn lễ hội cầu ngư đua thuyền Triệu An Triệu Phong Gio Linh tàu cá',
 5:'học sinh người trẻ sáng tạo bãi biển cửa sông ẩm thực phỏng vấn nghề du lịch Phan Thị Diệu Mơ cổng chào Một thoáng quê hương Truyền hình Quảng Trị'
};
// Match either language, including names entered without Vietnamese tone marks.
const englishKeywords = {
  1: 'Cua Viet then and now history river estuary port coast geography sea transport trade fishing tourism interview',
  2: 'Cua Viet in history battle memorial victory war peace archive sites navy interview',
  3: 'storytellers of Cua Viet local voices living memories bridge interview fishing boats festivals rescue songs culture',
  4: 'life in a fishing village living memories seafood market fishing port food fish sauce culture festival boat racing crafts traditions interview',
  5: 'Cua Viet through young eyes today young people students creative arts photography beach tourism environment interview'
};
function filteredPoints() {
  const query = normalize(searchQuery.trim());
  return points.filter(p => (!filterRoute || p.route === filterRoute) &&
    normalize([p.title, p.desc, routes[p.route].title, searchKeywords[p.id], englishKeywords[p.id]].join(' ')).includes(query));
}
function refresh(){renderPins();renderGrid();renderProgress();}
function awardStamp(id) {
  if (state.stamps[id]) return false;
  state.stamps[id] = true;
  persist();
  refresh();
  return true;
}
function visitStep(id, step) {
  const visited = state.visited[id] ||= [];
  if (!visited.includes(step)) {
    visited.push(step);
    persist();
  }
  // The last step completes the Chạm once all eight steps have been opened.
  return step === 7 && visited.length === 8 && awardStamp(id);
}
function showStampAward(id, newlyEarned = false) {
  const container = $('#stamp-award');
  if (!container) return;
  const total = points.filter(point => state.stamps[point.id]).length;
  const animate = newlyEarned && !matchMedia('(prefers-reduced-motion: reduce)').matches;
  const received = Boolean(state.stamps[id]);
  container.innerHTML = `<div class="stamp-award-dau">${badgeMedal(id, received)}<strong>${received ? 'Đã nhận' : 'Chưa nhận'} huy hiệu Chạm ${two(id)}</strong></div>
    ${received ? '' : '<p>Hãy mở đủ 8 bước rồi quay lại bước này để nhận huy hiệu.</p>'}
    <div class="stamp-award-slots">${points.map(point => `<span class="stamp-award-slot ${state.stamps[point.id] ? 'done' : ''}" role="img" aria-label="Chạm ${two(point.id)}${state.stamps[point.id] ? ', đã nhận huy hiệu' : ''}"><span aria-hidden="true" style="font-size:1.6rem;opacity:${state.stamps[point.id] ? 1 : 0.7}">${badgeSymbol(point.id)}</span>${state.stamps[point.id] ? `<b class="${point.id === id && animate ? 'stamp-imprint' : ''}">${icon('check')}</b>` : ''}</span>`).join('')}</div>
    <p>Hộ chiếu ký ức · <b id="stamp-award-count">${animate ? total - 1 : total}/5</b></p>
    ${total === 5 ? masterBadge(total) : ''}<button class="btn btn-outline" data-action="passport">Mở Hộ chiếu ký ức</button>`;
  if (newlyEarned) container.scrollIntoView({block: 'nearest'});
  if (animate) setTimeout(() => {
    const count = container.querySelector('#stamp-award-count');
    if (count) count.textContent = total + '/5';
  }, 450);
}

const pinSubtitles=['Nơi dòng sông gặp biển','Tư liệu và các mốc năm 1973','Lời kể của người dân','Nghề biển, lễ hội và ẩm thực','Góc nhìn và ý tưởng của bạn'];
function renderPins(){const host=$('#map-pins');if(!host)return;const ids=filteredPoints().map(p=>p.id);host.innerHTML=points.map(p=>`<button class="map-pin ${p.id===selectedPoint?'active':''} ${ids.includes(p.id)?'':'filtered'} ${state.stamps[p.id]?'stamped':''}" style="--pin-color:${routes[p.route].color}" data-action="open-point" data-id="${p.id}" aria-haspopup="dialog" aria-controls="experience-dialog" aria-label="Chạm ${two(p.id)}: ${p.title}. ${pinSubtitles[p.id-1]}${state.stamps[p.id]?'. Đã có huy hiệu':''}" aria-pressed="${p.id===selectedPoint}" ${ids.includes(p.id)?'':'disabled'}><img class="stop-photo" src="${embeddedImages[p.image]}"${pinImageSrcset[embeddedImages[p.image]]?` srcset="${pinImageSrcset[embeddedImages[p.image]]}" sizes="100px"`:''} alt="" loading="lazy" decoding="async"><div class="stop-copy"><small>CHẠM ${two(p.id)}</small> <strong>${p.title}</strong> <em>${pinSubtitles[p.id-1]}</em></div><b class="stop-arrow">${icon('arrow')}</b></button>`).join('');}
function renderGrid(){const list=filteredPoints();$('#point-grid').innerHTML=list.map(p=>`<button class="point-card" data-action="open-point" data-id="${p.id}" aria-label="Mở chạm ${two(p.id)}: ${p.title}"><div class="point-card-image"><img src="${embeddedImages[p.image]}" alt="" loading="lazy"><span class="point-number">${two(p.id)}</span>${state.stamps[p.id]?'<span class="point-stamp">✓ Đã chạm</span>':''}</div><p class="micro"><i class="dot" style="background:${routes[p.route].color}"></i>${{1:'Lịch sử',2:'Ký ức sống',3:'Hôm nay'}[p.route]}</p><h3>${p.title}</h3><p class="point-card-desc">${p.desc}</p><div class="point-card-footer"><span>8 bước trải nghiệm</span>${icon('arrow')}</div></button>`).join('');$('#results-count').textContent=`Hiển thị ${list.length} / 5 điểm chạm`;$('#empty-results').hidden=list.length>0;const searchStatus=$('#map-search-status'),query=searchQuery.trim();if(searchStatus){searchStatus.innerHTML=!query?'':list.length?`Tìm thấy <b>${list.length}</b> điểm chạm khớp “${esc(query)}”.`:`Chưa có điểm chạm nào khớp “${esc(query)}”. <button type="button" class="text-btn" data-action="reset-filter">Xem tất cả 5 điểm chạm</button>`;}}
function renderProgress(){const count=points.filter(p=>state.stamps[p.id]).length;$$('.passport-count').forEach(e=>e.textContent=count+'/5');$('#passport-progress').textContent=count+' / 5';$('#mini-stamps').innerHTML=points.map(p=>`<span class="mini-stamp ${state.stamps[p.id]?'done':''}" title="${p.title}: ${state.stamps[p.id]?'đã hoàn thành':'chưa hoàn thành'}"><span aria-hidden="true" style="font-size:clamp(1.5rem,1.55vw,2.1rem);opacity:${state.stamps[p.id] ? 1 : 0.84}">${badgeSymbol(p.id)}</span></span>`).join('');}
function applyFilter(route,resetSearch=false){resetMapFocus();filterRoute=route;if(resetSearch){searchQuery='';$('#point-search').value='';}const list=filteredPoints();if(!list.some(p=>p.id===selectedPoint))selectedPoint=list[0]?.id||0;$$('[data-action="filter"]').forEach(b=>{const active=Number(b.dataset.route)===route;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));});refresh();}
const introAudio = new Audio();
introAudio.preload = 'none';
introAudio.src = 'media/loi-dan-giong-nam.mp3';
let narrationRequest = 0;

function stopNarration() {
  narrationRequest++;
  introAudio.pause();
  introAudio.currentTime = 0;
  speaking = false;
  const button = $('[data-action="narrate"][data-context="intro"]');
  button.innerHTML = icon('play');
  button.setAttribute('aria-label', 'Nghe thuyết minh');
  button.closest('.audio-card').classList.remove('playing');
  $('.audio-indicator').textContent = 'Sẵn sàng';
}

introAudio.addEventListener('ended', stopNarration);

async function narrate() {
  if (speaking) {
    stopNarration();
    return;
  }
  const request = ++narrationRequest;
  const button = $('[data-action="narrate"][data-context="intro"]');
  speaking = true;
  button.innerHTML = icon('stop');
  button.setAttribute('aria-label', 'Dừng thuyết minh');
  button.closest('.audio-card').classList.add('playing');
  $('.audio-indicator').textContent = 'Đang tải';
  try {
    await introAudio.play();
    if (request === narrationRequest) $('.audio-indicator').textContent = 'Đang phát';
  } catch {
    if (request !== narrationRequest) return;
    stopNarration();
    toast('Chưa phát được âm thanh. Bạn có thể thử lại hoặc đọc lời dẫn.');
  }
}
function waveMarkup(){return Array.from({length:40},(_,i)=>`<i style="--h:${3+(i*7%14)}px;--d:${i*.07}s"></i>`).join('');}
$$('.waveform').forEach(e=>e.innerHTML=waveMarkup());
function showDialog(dialog){if(!dialog.open)dialog.showModal();document.body.classList.add('dialog-open');}
function closeDialog(dialog) {
  stopNarration();
  dialog.close();
  if (dialog === experience && (mapFocusOwnerOpen || mapFocusTimer !== null)) resetMapFocus(true);
  if (!$('dialog[open]')) document.body.classList.remove('dialog-open');
}
function showUtility(title,html){stopNarration();$('#utility-content').innerHTML=`<h2 id="utility-title">${title}</h2>${html}`;showDialog(utility);utility.scrollTop=0;}
function openPoint(id,step=0){
 const p=points.find(p=>p.id===id);if(!p)return;
 if(utility.open)utility.close();
 stopNarration();clearTimeout(mapFocusTimer);mapFocusTimer=null;
 currentPoint=id;currentStep=Math.max(0,Math.min(7,step));selectedPoint=id;
 // Keep existing pins/images instead of rebuilding the whole map on each click.
 $$('#map-pins .map-pin').forEach(pin=>{
  const active=Number(pin.dataset.id)===id;
  if(pin.classList.contains('active')!==active)pin.classList.toggle('active',active);
  pin.setAttribute('aria-pressed',String(active));
 });
 renderExperience();showDialog(experience);experience.scrollTop=0;
}
function resetMapFocus(restoreFocus=false){
 clearTimeout(mapFocusTimer);mapFocusTimer=null;
 const canvas=$('.map-canvas'),scene=$('#map-scene'),returnId=mapReturnId;
 mapReturnId=null;mapFocusOwnerOpen=false;
 scene.style.transition='none';
 canvas.classList.remove('is-zooming','is-focused');canvas.setAttribute('aria-busy','false');
 scene.style.removeProperty('--map-x');scene.style.removeProperty('--map-y');scene.style.removeProperty('--map-zoom');
 scene.getBoundingClientRect();scene.style.removeProperty('transition');
 if(restoreFocus&&returnId&&!$$('dialog[open]').length)$(`.map-pin[data-id="${returnId}"]`)?.focus({preventScroll:true});
}
const compactSteps = matchMedia('(max-width: 800px)');
const experienceContent = $('#experience-content');

function labelStepPanel() {
  const panel = $('#step-panel', experienceContent);
  if (panel) panel.setAttribute('aria-labelledby', compactSteps.matches ? 'mobile-step-title' : 'step-tab-' + currentStep);
}

compactSteps.addEventListener?.('change', labelStepPanel);

function visibleStepMarkup(point) {
  // All reading sections are visible when their step opens.
  const markup = stepMarkup(point)
    .split(/(<details\b[^>]*\bdata-history-place[^>]*>[\s\S]*?<\/details>)/i)
    .map((part, index) => index % 2 ? part : part
    .replace(/<details\b([^>]*)>/gi, '<section$1>')
    .replace(/<\/details>/gi, '</section>')
    .replace(/<summary\b[^>]*>/gi, '<h4>')
    .replace(/<\/summary>/gi, '</h4>'))
    .join('');
  if (currentStep !== 4 || ![2, 4].includes(point.id)) return markup;

  const template = document.createElement('template');
  template.innerHTML = markup;
  const content = template.content;
  const title = content.querySelector('h3');
  if (!title) return markup;
  const headings = [...content.querySelectorAll('h3, h4')].filter(heading => {
    if (point.id === 2) return heading !== title &&
      (heading.matches('h3') || /^[a-d]\. /i.test(heading.textContent));
    return heading.classList.contains('history-section-heading');
  });
  const links = headings.map((heading, index) => {
    heading.id ||= `discovery-${point.id}-${index}`;
    heading.tabIndex = -1;
    const label = heading.textContent.trim().replace(/^[a-d]\. /i, '');
    return `<button type="button" data-station-jump="${heading.id}">${esc(label)}</button>`;
  });
  title.insertAdjacentHTML('afterend', `<nav class="station-reading-index" aria-label="Mục lục Khám phá">${links.join('')}</nav>`);

  return template.innerHTML;
}

experienceContent.addEventListener('click', event => {
  const button = event.target.closest('[data-station-jump]');
  if (!button) return;
  const target = document.getElementById(button.dataset.stationJump);
  if (!target || !experienceContent.contains(target)) return;
  target.focus({ preventScroll: true });
  target.scrollIntoView({ block: 'start' });
});

function renderExperience(focus = false) {
  const point = points.find(point => point.id === currentPoint);
  const earned = visitStep(point.id, currentStep);
  const cover = $('.experience-head', experienceContent);
  const pointChanged = cover?.dataset.point !== String(point.id);
  if (pointChanged) {
    experienceContent.innerHTML = `<div class="station-dialog-actions">
      <button class="icon-btn station-close" data-action="close" aria-label="Đóng điểm chạm">${icon('close')}</button>
    </div>
    <div class="experience-head" data-point="${point.id}">
      <img src="${embeddedImages[point.image]}" decoding="async" alt="Ảnh Cửa Việt hiện tại minh họa chủ đề">
      <p class="eyebrow">CHẠM ${two(point.id)}</p>
      <h2 id="experience-title">${point.title}</h2>
    </div>
    <div class="experience-layout">
      <div class="step-nav" role="tablist" aria-label="Các bước trải nghiệm" aria-orientation="vertical">
        ${steps.map((step, index) => `<button class="step-tab" id="step-tab-${index}" role="tab" aria-controls="step-panel" data-action="step" data-step="${index}"><span>${two(index + 1)}</span>${step}</button>`).join('')}
      </div>
      <div class="step-content" id="step-panel" role="tabpanel" tabindex="0">
        <div class="mobile-step-bar">
          <p class="mobile-step-title" id="mobile-step-title"></p>
          <details class="mobile-step-picker">
            <summary>Mục lục 8 bước</summary>
            <nav aria-label="Chọn bước trải nghiệm">
              ${steps.map((step, index) => `<button type="button" data-action="step" data-step="${index}">${two(index + 1)} · ${step}</button>`).join('')}
            </nav>
          </details>
        </div>
        <div class="step-body"></div>
        <div class="step-footer"></div>
      </div>
    </div>`;
  }

  const panel = $('#step-panel', experienceContent);
  const previousStep = Number(panel.dataset.step);
  const stepChanged = experience.open && !pointChanged && previousStep !== currentStep;
  const previousScroll = stepChanged ? experience.scrollTop : 0;
  // Keep the start of the new step in view when advancing from lower in the story.
  const stepStart = previousScroll > 0 ? panel.offsetTop : 0;
  const direction = currentStep < previousStep ? 'back' : 'forward';

  $$('.step-tab', experienceContent).forEach((tab, index) => {
    const active = index === currentStep;
    tab.classList.toggle('active', active);
    tab.classList.toggle('done', !active && state.visited[point.id].includes(index));
    tab.setAttribute('aria-selected', String(active));
    tab.tabIndex = active ? 0 : -1;
  });
  labelStepPanel();
  panel.dataset.step = String(currentStep);
  panel.style.setProperty('--station-progress', (currentStep + 1) / steps.length);
  $('.mobile-step-title', panel).textContent = `Bước ${currentStep + 1}/${steps.length} · ${steps[currentStep]}`;
  const picker = $('.mobile-step-picker', panel);
  picker.open = false;
  $$('button', picker).forEach((button, index) => {
    if (index === currentStep) button.setAttribute('aria-current', 'step');
    else button.removeAttribute('aria-current');
  });
  $('.step-body', panel).outerHTML = `<div class="step-body"${stepChanged ? ` data-step-motion="${direction}"` : ''}>
    <p class="eyebrow desktop-step-count">BƯỚC ${two(currentStep + 1)} / ${two(steps.length)}</p>
    ${visibleStepMarkup(point)}
    <div id="stamp-award" class="stamp-award" role="status"></div>
  </div>`;
  $('.step-footer', panel).innerHTML = `<span>${state.stamps[point.id] ? '✓ Đã nhận huy hiệu' : 'Khám phá theo nhịp của bạn'}</span>
    <div>
      ${currentStep > 0 ? `<button class="btn btn-outline" data-action="step" data-step="${currentStep - 1}">Quay lại</button>` : ''}
      ${currentStep < steps.length - 1
        ? `<button class="btn btn-primary" data-action="step" data-step="${currentStep + 1}">Tiếp theo ${icon('arrow')}</button>`
        : `<button class="btn btn-primary" data-action="passport">Hộ chiếu ${icon('book')}</button>`}
    </div>`;

  if (stepChanged && previousScroll > stepStart) experience.scrollTop = stepStart;
  hintComparison();
  if (currentStep === steps.length - 1) showStampAward(point.id, earned);
  if (focus) panel.focus({ preventScroll: true });
  experienceContent.dispatchEvent(new Event('station-rendered'));
}
function quizMarkup(p,kind){const previous=quizResponses[kind][p.id];return `<h3>${kind==='guess'?'Bạn thử đoán xem?':'Bạn còn nhớ điều gì?'}</h3><p>${p.q}</p><div class="quiz-options">${p.options.map((o,i)=>`<button class="quiz-option ${previous===i?(i===p.correct?'correct':'incorrect'):''}" data-action="answer" data-id="${p.id}" data-answer="${i}" data-kind="${kind}"><span>${String.fromCharCode(65+i)}</span>${o}</button>`).join('')}</div><div id="quiz-feedback" aria-live="polite">${previous!==undefined?feedbackMarkup(p,previous,kind):''}</div>${kind==='memory'?'<div class="info-box"><p>Thử trả lời để ghi nhớ điều vừa khám phá. Hoàn thành đủ 8 bước của Chạm để nhận huy hiệu.</p></div>':''}`;}
function feedbackMarkup(p,answer,kind){if(answer===p.correct)return `<div class="feedback">${icon('check')} Chính xác. ${p.explain}</div>`;return '<div class="feedback wrong">Chưa đúng rồi. Hãy xem lại phần Khám phá hoặc thử một đáp án khác. Mỗi lần thử là một lần tìm hiểu.</div>';}
function stepMarkup(p){switch(currentStep){
case 0:return `<h3>Chào bạn, tại điểm chạm ${two(p.id)}.</h3><p>${p.desc}</p><p>${p.text[0]}</p><div class="info-box"><p>${icon('compass')} Đây là điểm khám phá theo chủ đề. Sơ đồ không xác nhận bạn đang ở một vị trí thực địa.</p></div><a class="source-link" href="https://www.google.com/maps/search/?api=1&query=C%E1%BB%ADa+Vi%E1%BB%87t+Qu%E1%BA%A3ng+Tr%E1%BB%8B" target="_blank" rel="noopener noreferrer">Xem khu vực Cửa Việt trên Google Maps ${icon('external')}</a>`;
case 1:return quizMarkup(p,'guess');
case 2:return `<h3>Cùng một vùng đất, hai góc nhìn.</h3><p>Kéo thanh trượt để chuyển giữa cảnh quan biển và nhịp sống cảng cá. Bạn nhận ra điều gì khi đổi góc quan sát?</p><div class="compare-wrap"><img src="assets/toan-canh-cua-viet.webp" alt="Toàn cảnh vùng cảng và cửa sông nhìn từ trên cao"><div class="compare-top"><img src="assets/bien-cua-viet.webp" alt="Biển Cửa Việt nhìn từ trên cao"></div><span class="compare-label">CẢNH QUAN BIỂN</span><span class="compare-label right">KHÔNG GIAN CẢNG</span><span class="compare-handle"></span><input id="compare-range" type="range" min="0" max="100" value="50" aria-label="Kéo để so sánh hai góc nhìn Cửa Việt" aria-valuetext="50 phần trăm cảnh quan biển"></div><div class="compare-help"><label for="compare-range">Kéo sang trái / phải · Dùng phím mũi tên</label><span id="compare-value">50%</span></div><div class="info-box"><p>Hai góc nhìn cảnh quan biển và không gian cảng; chưa xác minh đầy đủ nguồn gốc từng ảnh, không phải cặp ảnh xưa – nay cùng vị trí.</p></div>`;
case 3:return `<h3>Xem video tư liệu và lời kể.</h3><div class="narration-box"><p>Chọn video về Cửa Việt hoặc phỏng vấn nhân chứng để xem ngay tại đây.</p><label class="listen-field">Chọn video<input type="file" id="interview-file" accept="video/*"></label><div id="interview-player"></div><p class="source-note">Video chỉ phát trên thiết bị này, không được tải lên. Hãy sử dụng tư liệu đã được người xuất hiện trong video đồng ý cho sử dụng.</p></div>`;
case 4:return `<h3>Mỗi chi tiết, một điều để hỏi.</h3><div class="read-copy">${p.text.map(t=>`<p>${t}</p>`).join('')}</div><div class="read-prompt"><strong>Dừng lại một chút:</strong> ${p.prompt}</div><a class="source-link" href="${sourceUrls[p.id===1?'harbor':'coast']}" target="_blank" rel="noopener noreferrer">Xem bài báo nguồn ảnh ${icon('external')}</a><p class="source-note">Hình ảnh giúp bạn quan sát và hình dung bối cảnh Cửa Việt. Khi tìm hiểu các sự kiện lịch sử, hãy đối chiếu thông tin với những nguồn đáng tin cậy.</p>`;
case 5:return quizMarkup(p,'memory');
case 6:return `<h3>Điều gì ở lại trong bạn?</h3><p>${p.prompt}</p>`;
case 7:{const next=points.filter(x=>x.id!==p.id).sort((a,b)=>(a.route===p.route?0:1)-(b.route===p.route?0:1)||a.id-b.id).slice(0,3);return `<h3>Câu chuyện tiếp theo là gì?</h3><p>${state.stamps[p.id]?'Bạn đã mang theo một huy hiệu mới.':'Khám phá đủ 8 bước của Chạm để nhận huy hiệu, rồi chọn chủ đề tiếp theo.'} Chọn một chủ đề để đi tiếp.</p><div class="next-points">${next.map(n=>`<button class="next-point" data-action="open-point" data-id="${n.id}"><span>${two(n.id)}</span><div><strong>${n.title}</strong><small>${routes[n.route].title}${state.stamps[n.id]?' · Đã nhận huy hiệu':''}</small></div>${icon('arrow')}</button>`).join('')}</div>`;}
}}
// Sáu hình dấu: mỏ neo, tia sáng, dấu trích lời, sóng, bút, ngôi sao
function badgeSymbol(id) {
  const art = [
    '<circle cx="12" cy="4.9" r="2.3"/><path d="M12 7.2V21M7.8 11h8.4M3.6 13.4c.6 4.6 3.9 7.6 8.4 7.6s7.8-3 8.4-7.6M3.6 13.4l-1.3 2.7M3.6 13.4l2.8 1.2M20.4 13.4l1.3 2.7M20.4 13.4l-2.8 1.2"/>',
    '<path fill="currentColor" stroke="none" d="M12 1.8c.9 6 4.2 9.3 10.2 10.2-6 .9-9.3 4.2-10.2 10.2-.9-6-4.2-9.3-10.2-10.2 6-.9 9.3-4.2 10.2-10.2z"/>',
    '<path fill="currentColor" stroke="none" d="M10.6 5.2C6.3 6.6 3.6 9.7 3.6 14v4.8h7.1v-7H7.3c.2-2.2 1.5-3.6 3.9-4.5zM20.9 5.2c-4.3 1.4-7 4.5-7 8.8v4.8H21v-7h-3.4c.2-2.2 1.5-3.6 3.9-4.5z"/>',
    '<path d="M2 9.4c2.5-2.9 5-2.9 7.5 0s5 2.9 7.5 0c1.7-1.9 3.4-2.5 5-1.8M2 15.8c2.5-2.9 5-2.9 7.5 0s5 2.9 7.5 0c1.7-1.9 3.4-2.5 5-1.8"/>',
    '<path d="M3.8 20.2l1.2-5L16 4.2a2.3 2.3 0 0 1 3.3 0l.5.5a2.3 2.3 0 0 1 0 3.3L8.8 19zM13.8 6.4l3.8 3.8"/>',
    '<path fill="currentColor" stroke="none" d="M12 1.9l3.1 6.5 7.1 1-5.2 4.9 1.3 7.1L12 17.9l-6.3 3.5L7 14.3 1.8 9.4l7.1-1z"/>',
  ][id - 1];
  return `<svg viewBox="0 0 24 24" width="1em" height="1em" style="display:block" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">${art}</svg>`;
}
function badgeMedal(id, earned) {
  return `<span class="huan-chuong ${earned ? 'done' : ''}" data-dau="${id}" aria-hidden="true">${badgeSymbol(id)}</span>`;
}
function masterBadge(count) {
  const earned = count === 5;
  return `<div class="info-box huy-hieu-lon ${earned ? 'done' : ''}">
    ${badgeMedal(6, earned)}
    <div><strong>Người am hiểu Cửa Việt</strong><p>${earned ? 'Đã mở khóa huy hiệu đặc biệt!' : 'Huy hiệu thứ 6 mở khóa khi bạn hoàn thành cả 5 Chạm.'}</p></div>
  </div>`;
}
function passportMarkup(){const count=points.filter(p=>state.stamps[p.id]).length;const notes=points.filter(p=>state.notes[p.id]);return `<p>Hộ chiếu hiển thị huy hiệu và các cảm nhận riêng đã lưu trước đây. Để chia sẻ trên Bảng ký ức chung, điền biểu mẫu ở Bước 7 và tích đồng ý. Hãy bỏ thông tin nhận diện trong nội dung trước khi đăng.</p><div class="passport-stats"><div><b>${two(count)}<span> / 05 HUY HIỆU</span></b><div class="progress-track" role="progressbar" aria-label="Số điểm chạm đã hoàn thành" aria-valuenow="${count}" aria-valuemin="0" aria-valuemax="5"><div style="width:${count/5*100}%"></div></div></div><span>${count===5?'Hành trình trọn vẹn!':count?'Hành trình đang tiếp nối':'Bắt đầu từ một điểm chạm'}</span></div><div class="passport-stamps">${points.map(p=>`<button class="passport-stamp ${state.stamps[p.id]?'done':''}" data-action="open-point" data-id="${p.id}" aria-label="${p.title}, ${state.stamps[p.id]?'đã nhận huy hiệu':'chưa nhận huy hiệu'}">${badgeMedal(p.id, Boolean(state.stamps[p.id]))}<small>${p.title}</small></button>`).join('')}</div>${masterBadge(count)}<p>Hoàn thành 8 bước của mỗi Chạm để nhận 1 huy hiệu. Tiến trình lưu trên trình duyệt này.</p><button class="btn btn-primary" data-action="continue">${count===5?'Khám phá lại':'Tiếp tục hành trình'} ${icon('arrow')}</button>${count===5?'<button class="btn btn-primary" data-action="certificate">'+icon('download')+' Tải giấy ghi nhận 5 Chạm (.svg)</button>':''}<button class="btn btn-outline" data-action="download">${icon('download')} Tải nhật ký (.txt)</button><h3>Cảm nhận đã lưu <small>(${notes.length})</small></h3>${notes.length?notes.map(p=>`<div class="journal-item"><strong>CHẠM ${two(p.id)} · ${p.title}</strong><p>${esc(state.notes[p.id].text)}</p><small>${dateLabel(state.notes[p.id].at)}</small></div>`).join(''):'<p>Chưa có ghi chép riêng đã lưu trước đây. Bạn có thể chia sẻ cảm nhận ở Bước 7.</p>'}`;}
function dateLabel(date){const d=new Date(date);return Number.isNaN(d.getTime())?'':d.toLocaleString('vi-VN');}
function openPassport(){if(experience.open)experience.close();showUtility('Hộ chiếu ký ức của bạn',passportMarkup());}
function downloadJournal(){const count=points.filter(p=>state.stamps[p.id]).length;let text='CHẠM CỬA VIỆT — NHẬT KÝ HÀNH TRÌNH\n'+new Date().toLocaleString('vi-VN')+'\n\nĐã sưu tập '+count+'/5 huy hiệu.\n\n';for(const p of points){text+=`CHẠM ${two(p.id)}: ${p.title}\nTuyến: ${routes[p.route].title}\nTrạng thái: ${state.stamps[p.id]?'Đã nhận huy hiệu':'Chưa nhận huy hiệu'}\n`;if(state.notes[p.id])text+='Cảm nhận: '+state.notes[p.id].text+'\nLưu lúc: '+dateLabel(state.notes[p.id].at)+'\n';text+='\n';}text+='Ghi chép cá nhân lưu trên thiết bị, không phải dữ liệu khảo sát đã gửi cho nhà trường.\n';const url=URL.createObjectURL(new Blob(['\uFEFF'+text],{type:'text/plain;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='Nhat-ky-Cham-Cua-Viet.txt';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);toast('Nhật ký đã được chuẩn bị để tải về.');}
function downloadCertificate(){
  const completed=points.filter(p=>state.stamps[p.id]).length;
  if(completed!==5){toast('Hãy hoàn thành đủ 5 Chạm để nhận giấy ghi nhận.');return;}
  const issued=new Date().toLocaleDateString('vi-VN');
  const svg=[
    "<?xml version='1.0' encoding='UTF-8'?>",
    "<svg xmlns='http://www.w3.org/2000/svg' width='1200' height='850' viewBox='0 0 1200 850' role='img' aria-label='Giấy ghi nhận hoàn thành hành trình 5 Chạm Cửa Việt'>",
    "<rect width='1200' height='850' fill='#f2faff'/>",
    "<rect x='34' y='34' width='1132' height='782' rx='22' fill='none' stroke='#0a55a5' stroke-width='6'/>",
    "<rect x='51' y='51' width='1098' height='748' rx='14' fill='none' stroke='#6cc8f7' stroke-width='2'/>",
    "<path d='M145 135 Q270 83 395 135 T645 135 T895 135 T1145 135' stroke='#2fa4ee' stroke-width='5' fill='none' opacity='.7'/>",
    "<text x='600' y='202' text-anchor='middle' fill='#0a55a5' font-family='Arial, sans-serif' font-size='28' font-weight='bold' letter-spacing='7'>CHẠM CỬA VIỆT</text>",
    "<text x='600' y='292' text-anchor='middle' fill='#0b1a44' font-family='Georgia, serif' font-size='66' font-weight='bold'>GIẤY GHI NHẬN</text>",
    "<text x='600' y='348' text-anchor='middle' fill='#2f5f8c' font-family='Arial, sans-serif' font-size='25'>HOÀN THÀNH HÀNH TRÌNH KHÁM PHÁ</text>",
    "<text x='600' y='427' text-anchor='middle' fill='#0a55a5' font-family='Georgia, serif' font-size='56' font-weight='bold'>5 ĐIỂM CHẠM CỬA VIỆT</text>",
    "<text x='600' y='501' text-anchor='middle' fill='#1d3c66' font-family='Arial, sans-serif' font-size='28'>Bạn đã sưu tập đủ 5 huy hiệu</text>",
    "<text x='600' y='549' text-anchor='middle' fill='#1d3c66' font-family='Arial, sans-serif' font-size='24'>qua các hoạt động tìm hiểu lịch sử, văn hóa và con người Cửa Việt.</text>",
    "<line x1='280' y1='634' x2='920' y2='634' stroke='#9dbfe0' stroke-width='2'/>",
    "<text x='600' y='620' text-anchor='middle' fill='#3f648c' font-family='Arial, sans-serif' font-size='23'>Người trải nghiệm (tự ghi tên)</text>",
    "<text x='600' y='696' text-anchor='middle' fill='#4a6a8c' font-family='Arial, sans-serif' font-size='20'>Ngày tạo: "+issued+"</text>",
    "<text x='600' y='757' text-anchor='middle' fill='#56749a' font-family='Arial, sans-serif' font-size='17'>Ghi nhận trải nghiệm cá nhân trên thiết bị · Không phải chứng chỉ học tập chính thức</text>",
    "</svg>"
  ].join('');
  const url=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml;charset=utf-8'}));
  const a=document.createElement('a');a.href=url;a.download='Ghi-nhan-5-Cham-Cua-Viet.svg';
  document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
  toast('Đã chuẩn bị giấy ghi nhận hoàn thành 5 Chạm.');
}
function showSources(){showUtility('Tư liệu tạo nên hành trình',`<p>CHẠM CỬA VIỆT là không gian trải nghiệm tương tác, kết nối người xem với lịch sử, văn hóa và con người vùng cửa biển qua hình ảnh, câu chuyện cùng các hoạt động khám phá.</p><h3>Năm điểm chạm – năm câu chuyện</h3><p>Hành trình đưa bạn từ không gian cửa biển đến dấu ấn lịch sử, lời kể của người dân, bản sắc làng biển và những sáng tạo của thế hệ trẻ. Hình ảnh được giới thiệu cùng chú thích, thông tin nguồn đã có; chi tiết chưa được xác minh sẽ không tự suy đoán.</p><h3>Nguồn tham khảo và hình ảnh</h3><p><a href="nguon-anh.html" target="_blank" rel="noopener noreferrer">Mở bảng đối chiếu từng ảnh theo điểm chạm</a></p><ul><li><a href="${sourceUrls.coast}" target="_blank" rel="noopener noreferrer">Báo Nông nghiệp và Môi trường — Cửa Việt, biển xanh, cát trắng, nắng vàng</a></li><li><a href="${sourceUrls.fishing}" target="_blank" rel="noopener noreferrer">XANH EWEC — Một sớm mai hối hả ở cảng cá lớn nhất Quảng Trị</a></li><li><a href="${sourceUrls.boats}" target="_blank" rel="noopener noreferrer">VOV — Ngư dân Quảng Trị và cửa biển Cửa Việt</a></li><li><a href="${sourceUrls.harbor}" target="_blank" rel="noopener noreferrer">Báo Đầu tư — Quảng Trị có thêm 3 cảng biển được áp dụng thị thực điện tử (<span style="white-space:nowrap">e&#8209;visa</span>)</a></li><li><a href="https://www.youtube.com/watch?v=dxXMQmYV5es" target="_blank" rel="noopener noreferrer">Báo và Phát thanh, Truyền hình Quảng Trị — Một thoáng quê hương: Biển Cửa Việt (video trên YouTube, 1:52)</a></li></ul><h3>Phạm vi trải nghiệm</h3><p>Mỗi điểm chạm gắn với một địa điểm có thật ở Cửa Việt (toạ độ ghi ở Bước 1 và hiện trên Bản đồ thật); sa bàn 3D chỉ mang tính minh họa. Hình ảnh ngày nay góp phần minh họa bối cảnh, không thay thế tư liệu lịch sử. Chạm 01–02 giới thiệu hình ảnh về Cửa Việt năm 1967 và dấu mốc tháng 1/1973 bên cạnh cảnh quan hiện nay. Những cặp ảnh này không nhất thiết được chụp tại cùng vị trí hoặc góc máy. Chạm 03–05 mở rộng trải nghiệm qua lời kể, đời sống văn hóa và hoạt động sáng tạo.</p><h3>Phỏng vấn do nhóm dự án thực hiện</h3><ul><li>Chạm 01 · Bước 4 — ông Võ Linh Quyền</li><li>Chạm 02 · Bước 4 — mệ Trần Thị Lành (bí danh Trần Thị Quyền)</li><li>Chạm 03 · Bước 4 — ông Võ Văn Dũng</li><li>Chạm 03 · Bước 5, mục a — ông Võ Linh Quyền</li><li>Chạm 03 · Bước 5, mục d (ký ức văn hóa) — hò mái nhì, mái đẩy do ông Vũ Mạnh Thi thể hiện</li><li>Chạm 04 · Bước 4 — bác Bùi Đình Chiến</li><li>Chạm 05 · Bước 4 — bạn Phan Thị Diệu Mơ, học sinh lớp 12A2</li></ul><p>Video phỏng vấn được đặt ở bước Nghe người thật kể của mỗi chạm; Chạm 03 có thêm hai video trong bước Khám phá. Tư liệu video về trận Cửa Việt năm 1973 nằm ở bước Khám phá của Chạm 02. Dấu hộ chiếu là tiến trình học tập cá nhân; website thống kê thao tác ẩn danh và có tùy chọn tắt trong mục Quyền riêng tư; không thu nội dung ghi chép hay câu trả lời tự luận.</p>`);}
document.addEventListener('click',e=>{const b=e.target.closest('[data-action]');if(!b)return;const id=Number(b.dataset.id);switch(b.dataset.action){
case'menu':setMenu($('#mobile-menu').hidden);break;
case'route':applyFilter(Number(b.dataset.route),true);$('#memory-map').scrollIntoView();break;
case'filter':applyFilter(Number(b.dataset.route));break;
case'reset-filter':applyFilter(0,true);break;
case'open-point':openPoint(id);break;
case 'step': {
  const nextStep = Math.max(0, Math.min(steps.length - 1, Number(b.dataset.step)));
  const inTabList = b.matches('.step-tab');
  const picker = b.closest('.mobile-step-picker');
  if (picker) {
    picker.open = false;
    if (nextStep === currentStep) $('summary', picker).focus({ preventScroll: true });
  }
  if (nextStep !== currentStep) {
    stopNarration();
    currentStep = nextStep;
    renderExperience(!inTabList);
  }
  if (inTabList) b.focus({ preventScroll: true });
  break;
}
case'close':closeDialog(b.closest('dialog'));break;
case'passport':openPassport();break;
case'continue':openPoint((points.find(p=>!state.stamps[p.id])||points[0]).id);break;
case'download':downloadJournal();break;
 case'certificate':downloadCertificate();break;
case'narrate':narrate();break;
case'answer':{const p=points.find(p=>p.id===id);const a=Number(b.dataset.answer),kind=b.dataset.kind;if(!p||!quizResponses[kind])break;quizResponses[kind][id]=a;$$('.quiz-option').forEach(x=>{x.classList.remove('correct','incorrect');if(x===b)x.classList.add(a===p.correct?'correct':'incorrect');});$('#quiz-feedback').innerHTML=feedbackMarkup(p,a,kind);break;}
case'intro':
  showUtility('Cửa Việt có gì?',`
    <img class="intro-dialog-image" src="assets/bien-cua-viet.webp" alt="Biển Cửa Việt nhìn từ trên cao">
    <h3>Vị trí và cảnh quan</h3>
    <p>Xã Cửa Việt là địa phương ven biển của tỉnh Quảng Trị, phía đông giáp Biển Đông. Xã hiện nay được hình thành từ thị trấn Cửa Việt cùng hai xã Gio Mai và Gio Hải theo Nghị quyết 1680. Ở cửa biển Cửa Việt, sông Thạch Hãn đổ ra biển.</p>
    <p>Theo bài giới thiệu của xã năm 2025, Cửa Việt có hơn 27.000 người, sinh sống tại 11 địa bàn dân cư.</p>
    <h3>Đời sống và kinh tế</h3>
    <p>Cửa Việt nằm trong quy hoạch phát triển Khu kinh tế Đông Nam Quảng Trị, với lợi thế về cảng biển và giao thông ven biển.</p>
    <ul>
      <li><strong>Kinh tế biển.</strong> Đánh bắt, nuôi trồng, chế biến thủy sản và các dịch vụ phục vụ tàu cá tạo việc làm cho người dân.</li>
      <li><strong>Nông nghiệp.</strong> Các hộ dân còn trồng lúa, hoa màu ở những vùng sản xuất trong xã.</li>
      <li><strong>Thương mại và dịch vụ.</strong> Cảng Cửa Việt kết nối vận tải đường biển với nội địa. Các bãi biển Cửa Việt và Gio Hải thu hút khách đến tắm biển, ăn uống và nghỉ lại.</li>
    </ul>
    <h3>Lịch sử và văn hóa</h3>
    <p>Đài Chiến thắng Đặc công Hải quân lưu dấu trận Cửa Việt tháng 1/1973. Lễ cầu ngư và lời kể của người dân giúp hiểu thêm về lịch sử và sinh hoạt của làng biển.</p>
    <p class="source-note">Đọc thêm <a href="https://xaydungchinhsach.chinhphu.vn/toan-van-nghi-quyet-so-1680-nq-ubtvqh15-sap-xep-cac-dvhc-cap-xa-cua-tinh-quang-tri-nam-2025-119250616205443422.htm" target="_blank" rel="noopener noreferrer">Nghị quyết 1680</a>, <a href="https://cuaviet.quangtri.gov.vn/chi-tiet-tin/-/view-article/1/1651216709379/1757301979308" target="_blank" rel="noopener noreferrer">tổng quan xã</a> và <a href="https://cuaviet.quangtri.gov.vn/vi/chi-tiet-tin/-/view-article/1/1651217201304/1763356289067" target="_blank" rel="noopener noreferrer">bài viết về kinh tế biển Cửa Việt</a>.</p>
    <button type="button" class="btn btn-primary" data-action="open-point" data-id="1">Khám phá Chạm 01 ${icon('arrow')}</button>
  `);
  break;
case'transcript':showUtility('Một phút chạm Cửa Việt',`<p>${intro}</p><div class="info-box"><p>Nội dung biên soạn cho trải nghiệm. Lời dẫn sử dụng giọng đọc tổng hợp tiếng Việt.</p></div>`);break;
case'sources':showSources();break;
case'privacy':showUtility('Hành trình này là của bạn',`<p>Dấu hộ chiếu và ghi chép riêng đã lưu trước đây vẫn nằm trên trình duyệt hiện tại. Bạn có thể tải nhật ký trong Hộ chiếu để giữ bản riêng.</p><p>Chỉ khi bạn chọn “Đăng công khai”, tích đồng ý và gửi bài, nội dung mới xuất hiện trên Bảng ký ức chung với tên hiển thị tự chọn hoặc dưới tên ẩn danh. Đừng ghi họ tên, lớp, mã học sinh hay thông tin riêng tư trong bài. Bạn có thể sửa hoặc xóa bài bằng phiên trình duyệt đã đăng. Xóa dữ liệu trình duyệt có thể làm mất ghi chép và quyền quản lý bài đã đăng.</p><p>Các liên kết bài báo và Google Maps mở trang bên ngoài; dịch vụ đó có chính sách riêng. Video của Truyền hình Quảng Trị ở Chạm 05 phát qua YouTube (chế độ không cookie) và chỉ tải khi bạn bấm phát. Video tư liệu ở Chạm 02 phát qua Google Drive và cũng chỉ tải trình phát khi bạn bấm xem; Google có chính sách riêng. Trang không yêu cầu quyền truy cập vị trí, micro hoặc camera.</p><p>Phông chữ được đóng gói cùng giao diện, không cần tải từ dịch vụ phông chữ bên ngoài khi sử dụng.</p>`);break;
case'top':window.scrollTo({top:0});break;
}});
document.addEventListener('input', e => {
  const input = e.target;
  if (input.id === 'point-search') {
    searchQuery = input.value;
    applyFilter(filterRoute);
  }
  if (input.matches('.compare-wrap input[type="range"]')) {
    const comparison = input.closest('.compare-wrap');
    const percent = input.value;
    comparison.querySelector('.compare-top').style.clipPath = `inset(0 ${100 - percent}% 0 0)`;
    comparison.querySelector('.compare-handle').style.left = `${percent}%`;
    comparison.nextElementSibling.querySelector('span').textContent = `${percent}%`;
    input.setAttribute('aria-valuetext', `${percent} phần trăm ảnh bên trái`);
  }
  if (input.id === 'memory-note') $('#note-length').textContent = input.value.length;
});
document.addEventListener('submit',e=>{if(e.target.id!=='note-form')return;e.preventDefault();const t=$('#memory-note').value.trim();if(t.length<3){toast('Hãy viết ít nhất 3 ký tự để lưu cảm nhận.');$('#memory-note').focus();return;}state.notes[currentPoint]={text:t.slice(0,800),at:new Date().toISOString()};const ok=persist();$('#note-feedback').innerHTML='<div class="note-saved">'+(ok?'Đã lưu cảm nhận của bạn. Bạn có thể xem và tải trong Hộ chiếu.':'Cảm nhận đang được giữ trong phiên này. Hãy tải nhật ký để lưu một bản.')+'</div>';});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && mapFocusTimer !== null) {
    resetMapFocus(true);
    return;
  }
  if (!event.target.closest('.step-tab')) return;
  let nextStep;
  switch (event.key) {
    case 'ArrowDown':
    case 'ArrowRight':
      nextStep = (currentStep + 1) % steps.length;
      break;
    case 'ArrowUp':
    case 'ArrowLeft':
      nextStep = (currentStep + steps.length - 1) % steps.length;
      break;
    case 'Home':
      nextStep = 0;
      break;
    case 'End':
      nextStep = steps.length - 1;
      break;
    default:
      return;
  }
  event.preventDefault();
  if (nextStep === currentStep) return;
  stopNarration();
  currentStep = nextStep;
  renderExperience();
  const activeTab = $('.step-tab.active', experienceContent);
  activeTab.focus({ preventScroll: true });
  activeTab.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
});
$$('dialog').forEach(d=>{d.addEventListener('click',e=>{if(e.target!==d)return;const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeDialog(d);});d.addEventListener('close',()=>{if(d===experience&&mapFocusOwnerOpen&&!experience.open)resetMapFocus(true);stopNarration();if(!$$('dialog[open]').length)document.body.classList.remove('dialog-open');});});
function setMenu(open){const b=$('[data-action="menu"]');$('#mobile-menu').hidden=!open;b.setAttribute('aria-expanded',String(open));b.setAttribute('aria-label',open?'Đóng menu':'Mở menu');$('use',b)?.setAttribute('href',open?'#i-close':'#i-menu');}
// Menu điện thoại nổi trên trang: chọn một mục, bấm ra ngoài hoặc nhấn Esc là đóng
document.addEventListener('click',e=>{if(!$('#mobile-menu').hidden&&(e.target.closest('#mobile-menu a')||!e.target.closest('#mobile-menu,[data-action="menu"]')))setMenu(false);});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#mobile-menu').hidden){setMenu(false);$('[data-action="menu"]').focus();}});
window.addEventListener('scroll',()=>{$('.to-top').hidden=window.scrollY<650;},{passive:true});
window.addEventListener('pagehide',stopNarration);
const docAssets={"past": "assets/bao-chi/dai-chien-thang-ton-tao-baolaichau.webp", "present": "assets/toan-canh-cua-viet.webp", "monument": "assets/bao-chi/dai-chien-thang-ton-tao-baolaichau.webp", "boatsDoc": "assets/cua-viet-keo-luoi-rung.jpg", "beachDoc": "assets/tu-lieu-31.webp"};
embeddedImages.boats=docAssets.boatsDoc;
embeddedImages.harbor=docAssets.present;
const questionBanks={
  "1": {
    "guess": [
      {
        "q": "Cửa Việt nằm ở phía nào của tỉnh Quảng Trị?",
        "options": [
          "Phía Tây.",
          "Phía Đông.",
          "Phía Bắc.",
          "Phía Nam."
        ],
        "correct": 1,
        "explain": "Phía Đông."
      },
      {
        "q": "Cửa Việt gắn liền với cửa sông nào?",
        "options": [
          "Sông Bến Hải.",
          "Sông Gianh.",
          "Sông Thạch Hãn.",
          "Sông Nhật Lệ."
        ],
        "correct": 2,
        "explain": "Sông Thạch Hãn."
      },
      {
        "q": "Đặc điểm nổi bật của không gian địa lí Cửa Việt là gì?",
        "options": [
          "Vùng núi cao và thung lũng.",
          "Vùng cửa sông ven biển.",
          "Vùng đồng bằng giữa núi.",
          "Vùng hồ và đầm phá."
        ],
        "correct": 1,
        "explain": "Vùng cửa sông ven biển."
      },
      {
        "q": "Hoạt động kinh tế nào gắn bó lâu đời với cư dân Cửa Việt?",
        "options": [
          "Trồng cây công nghiệp.",
          "Khai thác khoáng sản.",
          "Đánh bắt và khai thác thủy sản.",
          "Chăn nuôi gia súc quy mô lớn."
        ],
        "correct": 2,
        "explain": "Đánh bắt và khai thác thủy sản."
      },
      {
        "q": "Cảng Cửa Việt có vai trò nổi bật nào?",
        "options": [
          "Là đầu mối giao thông đường biển và vận chuyển hàng hóa.",
          "Là trung tâm khai thác khoáng sản miền núi.",
          "Là trung tâm sản xuất công nghiệp nặng.",
          "Là khu vực chuyên trồng cây lương thực."
        ],
        "correct": 0,
        "explain": "Là đầu mối giao thông đường biển và vận chuyển hàng hóa."
      }
    ],
    "memory": [
      {
        "q": "Cửa Việt nằm ở phía nào của tỉnh Quảng Trị?",
        "options": [
          "Phía Tây.",
          "Phía Đông.",
          "Phía Bắc.",
          "Phía Nam."
        ],
        "correct": 1,
        "explain": "Phía Đông."
      },
      {
        "q": "Cửa Việt gắn liền với cửa sông nào?",
        "options": [
          "Sông Bến Hải.",
          "Sông Gianh.",
          "Sông Thạch Hãn.",
          "Sông Nhật Lệ."
        ],
        "correct": 2,
        "explain": "Sông Thạch Hãn."
      },
      {
        "q": "Đặc điểm nổi bật của không gian địa lí Cửa Việt là gì?",
        "options": [
          "Vùng núi cao và thung lũng.",
          "Vùng cửa sông ven biển.",
          "Vùng đồng bằng giữa núi.",
          "Vùng hồ và đầm phá."
        ],
        "correct": 1,
        "explain": "Vùng cửa sông ven biển."
      },
      {
        "q": "Cảng Cửa Việt có vai trò gì?",
        "options": [
          "Đầu mối giao thông đường biển và vận chuyển hàng hóa",
          "Trung tâm khai thác khoáng sản",
          "Vùng chuyên trồng cây công nghiệp",
          "Trung tâm chăn nuôi gia súc"
        ],
        "correct": 0,
        "explain": "Cảng kết nối vận tải đường biển, giao thương và kinh tế địa phương."
      },
      {
        "q": "Nhận định nào thể hiện vai trò của Cửa Việt qua thời gian?",
        "options": [
          "Chỉ có ý nghĩa du lịch",
          "Luôn chỉ là một vùng nông nghiệp",
          "Gắn với giao thương, lịch sử đấu tranh và kinh tế biển",
          "Không có sự thay đổi"
        ],
        "correct": 2,
        "explain": "Qua hành trình khám phá, bạn có thể nhận thấy Cửa Việt gắn với giao thương, dấu ấn lịch sử và sự phát triển kinh tế biển qua nhiều thời kỳ."
      }
    ]
  },
  "2": {
    "guess": [
      {
        "q": "Trong thời kỳ kháng chiến chống Mỹ, cảng Cửa Việt có vai trò nổi bật nào?",
        "options": [
          "Là trung tâm sản xuất nông nghiệp.",
          "Là đầu mối giao thông đường thủy có ý nghĩa chiến lược.",
          "Là trung tâm khai thác khoáng sản.",
          "Là khu vực chuyên phát triển công nghiệp."
        ],
        "correct": 1,
        "explain": "Là đầu mối giao thông đường thủy có ý nghĩa chiến lược."
      },
      {
        "q": "Vì sao khu vực cảng Cửa Việt có ý nghĩa quan trọng về quân sự?",
        "options": [
          "Có vị trí kết nối đường biển với vùng nội địa.",
          "Nằm sâu trong khu vực miền núi.",
          "Có nhiều mỏ khoáng sản.",
          "Có điều kiện phát triển cây công nghiệp."
        ],
        "correct": 0,
        "explain": "Có vị trí kết nối đường biển với vùng nội địa."
      },
      {
        "q": "Dựa vào dòng thời gian, chi tiết nào cho thấy việc ký Hiệp định Paris chưa chấm dứt ngay giao tranh tại Cửa Việt?",
        "options": [
          "Cảng Cửa Việt là một đầu mối giao thông đường thủy.",
          "Hiệp định Paris được ký ngày 27/01/1973.",
          "Giao tranh ở Cửa Việt vẫn tiếp diễn trong những ngày Hiệp định được ký.",
          "Cửa Việt nằm ở nơi sông Thạch Hãn đổ ra biển."
        ],
        "correct": 2,
        "explain": "Mốc 27/01 ghi nhận hai sự kiện cùng thời điểm: Hiệp định Paris được ký và giao tranh ở Cửa Việt vẫn tiếp diễn."
      },
      {
        "q": "Cuộc hành quân mang tên “Tango City” của quân đội Việt Nam Cộng hòa nhằm mục đích gì?",
        "options": [
          "Tái chiếm cảng Cửa Việt.",
          "Xây dựng cảng biển mới.",
          "Khai thác tài nguyên biển.",
          "Mở rộng khu dân cư ven biển."
        ],
        "correct": 0,
        "explain": "Tái chiếm cảng Cửa Việt."
      },
      {
        "q": "Việc tìm hiểu lịch sử Cửa Việt có ý nghĩa gì đối với học sinh?",
        "options": [
          "Chỉ ghi nhớ tên các sự kiện.",
          "Hiểu và trân trọng truyền thống quê hương.",
          "Chỉ tìm hiểu về vũ khí chiến tranh.",
          "Không cần quan tâm đến lịch sử địa phương."
        ],
        "correct": 1,
        "explain": "Hiểu và trân trọng truyền thống quê hương."
      }
    ],
    "memory": [
      {
        "q": "Trong thời kỳ kháng chiến chống Mỹ, cảng Cửa Việt có vai trò nào nổi bật?",
        "options": [
          "Là trung tâm sản xuất nông nghiệp.",
          "Là đầu mối giao thông đường thủy có ý nghĩa chiến lược.",
          "Là trung tâm khai thác khoáng sản.",
          "Là vùng chuyên canh cây công nghiệp."
        ],
        "correct": 1,
        "explain": "Là đầu mối giao thông đường thủy có ý nghĩa chiến lược."
      },
      {
        "q": "Cuộc hành quân “Tango City” bắt đầu vào ngày nào?",
        "options": [
          "Ngày 15/1/1973.",
          "Ngày 20/1/1973.",
          "Ngày 25/1/1973.",
          "Ngày 31/1/1973."
        ],
        "correct": 2,
        "explain": "Ngày 25/1/1973."
      },
      {
        "q": "Hiệp định Paris về chấm dứt chiến tranh, lập lại hòa bình ở Việt Nam được ký kết vào ngày nào?",
        "options": [
          "20/7/1954.",
          "27/1/1973.",
          "30/4/1975.",
          "2/9/1945."
        ],
        "correct": 1,
        "explain": "27/1/1973."
      },
      {
        "q": "Trận Cửa Việt tháng 1/1973 kết thúc vào ngày nào?",
        "options": [
          "Ngày 25/1/1973.",
          "Ngày 27/1/1973.",
          "Ngày 30/1/1973.",
          "Ngày 31/1/1973."
        ],
        "correct": 3,
        "explain": "Ngày 31/1/1973."
      },
      {
        "q": "Việc tìm hiểu chiến thắng Cửa Việt có ý nghĩa gì đối với thế hệ trẻ?",
        "options": [
          "Chỉ ghi nhớ các con số và sự kiện.",
          "Hiểu, trân trọng truyền thống quê hương và có ý thức gìn giữ ký ức lịch sử.",
          "Chỉ tìm hiểu về phương tiện chiến tranh.",
          "Không cần quan tâm đến lịch sử địa phương."
        ],
        "correct": 1,
        "explain": "Hiểu, trân trọng truyền thống quê hương và có ý thức gìn giữ ký ức lịch sử."
      }
    ]
  },
  "3": {
    "guess": [
      {
        "q": "Nguồn tư liệu nào có thể giúp chúng ta hiểu thêm về cuộc sống của người dân Cửa Việt trong quá khứ?",
        "options": [
          "Chỉ có sách giáo khoa.",
          "Lời kể của những người từng sống và gắn bó với địa phương.",
          "Chỉ có bản đồ hiện nay.",
          "Chỉ có những hình ảnh du lịch."
        ],
        "correct": 1,
        "explain": "Lời kể của những người từng sống và gắn bó với địa phương."
      },
      {
        "q": "Ai có thể trở thành người kể chuyện về Cửa Việt?",
        "options": [
          "Chỉ có cựu chiến binh.",
          "Chỉ có người cao tuổi.",
          "Cựu chiến binh, ngư dân, người cao tuổi và những người gắn bó với địa phương.",
          "Chỉ có cán bộ địa phương."
        ],
        "correct": 2,
        "explain": "Cựu chiến binh, ngư dân, người cao tuổi và những người gắn bó với địa phương."
      },
      {
        "q": "Khi phỏng vấn một nhân chứng lịch sử, học sinh cần làm gì?",
        "options": [
          "Tự ý thay đổi nội dung lời kể.",
          "Ghi âm, ghi hình khi chưa được đồng ý.",
          "Lắng nghe, đặt câu hỏi phù hợp và ghi lại trung thực lời kể.",
          "Chỉ ghi những nội dung mình thích."
        ],
        "correct": 2,
        "explain": "Lắng nghe, đặt câu hỏi phù hợp và ghi lại trung thực lời kể."
      },
      {
        "q": "Vì sao cần lưu giữ những câu chuyện của người dân địa phương?",
        "options": [
          "Để giải trí.",
          "Để bảo tồn ký ức, lịch sử và văn hóa cộng đồng.",
          "Để thay thế hoàn toàn sách lịch sử.",
          "Chỉ để đăng tải lên mạng xã hội."
        ],
        "correct": 1,
        "explain": "Để bảo tồn ký ức, lịch sử và văn hóa cộng đồng."
      },
      {
        "q": "Tư liệu nào có thể được số hóa để lưu giữ ký ức địa phương?",
        "options": [
          "Bản ghi âm, video, hình ảnh và câu chuyện được ghi chép.",
          "Chỉ có văn bản.",
          "Chỉ có hình ảnh.",
          "Chỉ có bản đồ."
        ],
        "correct": 0,
        "explain": "Bản ghi âm, video, hình ảnh và câu chuyện được ghi chép."
      }
    ],
    "memory": [
      {
        "q": "Ai có thể trở thành người kể chuyện về Cửa Việt?",
        "options": [
          "Chỉ có những người làm công tác nghiên cứu lịch sử.",
          "Chỉ có cán bộ địa phương.",
          "Những người từng sống, chiến đấu, lao động và gắn bó với Cửa Việt.",
          "Chỉ có học sinh."
        ],
        "correct": 2,
        "explain": "Những người từng sống, chiến đấu, lao động và gắn bó với Cửa Việt."
      },
      {
        "q": "Khi phỏng vấn người dân địa phương, học sinh cần chú ý điều gì?",
        "options": [
          "Ghi lại trung thực nội dung câu chuyện.",
          "Tự ý thay đổi lời kể.",
          "Chỉ ghi những nội dung gây chú ý.",
          "Không cần ghi nguồn tư liệu."
        ],
        "correct": 0,
        "explain": "Ghi lại trung thực nội dung câu chuyện."
      },
      {
        "q": "Những câu chuyện của ngư dân cao tuổi có thể giúp chúng ta tìm hiểu điều gì?",
        "options": [
          "Chỉ về hoạt động du lịch.",
          "Nghề biển, kinh nghiệm đi biển và đời sống cư dân ven biển.",
          "Chỉ về các công trình xây dựng.",
          "Chỉ về hoạt động thương mại."
        ],
        "correct": 1,
        "explain": "Nghề biển, kinh nghiệm đi biển và đời sống cư dân ven biển."
      },
      {
        "q": "Vì sao cần số hóa các câu chuyện của người dân?",
        "options": [
          "Để thay thế hoàn toàn việc gặp gỡ nhân chứng.",
          "Để lưu giữ, bảo quản và chia sẻ ký ức đến nhiều người hơn.",
          "Chỉ để tạo hình ảnh đẹp cho App/Web.",
          "Để không cần kiểm chứng thông tin."
        ],
        "correct": 1,
        "explain": "Để lưu giữ, bảo quản và chia sẻ ký ức đến nhiều người hơn."
      },
      {
        "q": "Việc lắng nghe và lưu giữ ký ức của người dân giúp học sinh điều gì?",
        "options": [
          "Chỉ biết thêm tên các nhân vật.",
          "Hiểu hơn về lịch sử, văn hóa và trân trọng giá trị quê hương.",
          "Không cần tìm hiểu các nguồn tư liệu khác.",
          "Chỉ ghi nhớ những câu chuyện giải trí."
        ],
        "correct": 1,
        "explain": "Hiểu hơn về lịch sử, văn hóa và trân trọng giá trị quê hương."
      }
    ]
  },
  "4": {
    "guess": [
      {
        "q": "Nghề nghiệp truyền thống gắn bó lâu đời với cư dân vùng biển Cửa Việt là gì?",
        "options": [
          "Trồng cây công nghiệp.",
          "Đánh bắt và khai thác thủy sản.",
          "Trồng lúa nước quy mô lớn.",
          "Chăn nuôi gia súc trên núi."
        ],
        "correct": 1,
        "explain": "Đánh bắt và khai thác thủy sản."
      },
      {
        "q": "Lễ hội cầu ngư của cư dân ven biển thường thể hiện mong ước nào?",
        "options": [
          "Mùa màng bội thu.",
          "Mưa thuận gió hòa, biển yên, đánh bắt thuận lợi.",
          "Phát triển công nghiệp.",
          "Mở rộng diện tích đất nông nghiệp."
        ],
        "correct": 1,
        "explain": "Mưa thuận gió hòa, biển yên, đánh bắt thuận lợi."
      },
      {
        "q": "Tri thức dân gian về nghề biển thường được hình thành từ đâu?",
        "options": [
          "Kinh nghiệm thực tế được tích lũy và truyền lại qua nhiều thế hệ.",
          "Chỉ từ sách giáo khoa.",
          "Chỉ từ các thiết bị hiện đại.",
          "Từ những hoạt động vui chơi giải trí."
        ],
        "correct": 0,
        "explain": "Kinh nghiệm thực tế được tích lũy và truyền lại qua nhiều thế hệ."
      },
      {
        "q": "Hoạt động nào góp phần giữ gìn bản sắc văn hóa làng biển?",
        "options": [
          "Không quan tâm đến phong tục truyền thống.",
          "Gìn giữ nghề truyền thống, lễ hội và các giá trị văn hóa địa phương.",
          "Thay thế toàn bộ phong tục cũ.",
          "Chỉ tập trung phát triển du lịch."
        ],
        "correct": 1,
        "explain": "Gìn giữ nghề truyền thống, lễ hội và các giá trị văn hóa địa phương."
      },
      {
        "q": "Học sinh có thể góp phần bảo tồn văn hóa làng biển bằng cách nào?",
        "options": [
          "Tìm hiểu, ghi chép và giới thiệu những nét đẹp văn hóa quê hương.",
          "Không tham gia các hoạt động cộng đồng.",
          "Không quan tâm đến nghề truyền thống.",
          "Chỉ tìm hiểu văn hóa ở những nơi khác."
        ],
        "correct": 0,
        "explain": "Tìm hiểu, ghi chép và giới thiệu những nét đẹp văn hóa quê hương."
      }
    ],
    "memory": [
      {
        "q": "Nghề nghiệp gắn bó lâu đời với cư dân ven biển Cửa Việt là gì?",
        "options": [
          "Khai thác khoáng sản.",
          "Đánh bắt và khai thác thủy sản.",
          "Trồng cây công nghiệp.",
          "Chăn nuôi gia súc trên núi."
        ],
        "correct": 1,
        "explain": "Đánh bắt và khai thác thủy sản."
      },
      {
        "q": "Lễ hội cầu ngư thường thể hiện mong ước nào của cư dân ven biển?",
        "options": [
          "Biển yên, trời thuận, đánh bắt thuận lợi và cuộc sống bình an.",
          "Mở rộng diện tích đất nông nghiệp.",
          "Phát triển các khu công nghiệp.",
          "Tăng diện tích rừng trồng."
        ],
        "correct": 0,
        "explain": "Biển yên, trời thuận, đánh bắt thuận lợi và cuộc sống bình an."
      },
      {
        "q": "Tri thức dân gian về nghề biển chủ yếu được hình thành từ đâu?",
        "options": [
          "Kinh nghiệm thực tế trong lao động và cuộc sống.",
          "Các hoạt động vui chơi.",
          "Những thông tin quảng cáo.",
          "Các trò chơi trên mạng."
        ],
        "correct": 0,
        "explain": "Kinh nghiệm thực tế trong lao động và cuộc sống."
      },
      {
        "q": "Hoạt động nào góp phần gìn giữ văn hóa làng biển?",
        "options": [
          "Bỏ qua các phong tục truyền thống.",
          "Tìm hiểu, ghi chép và tham gia các hoạt động văn hóa phù hợp.",
          "Không quan tâm đến nghề truyền thống.",
          "Chỉ lưu giữ những hình ảnh hiện đại."
        ],
        "correct": 1,
        "explain": "Tìm hiểu, ghi chép và tham gia các hoạt động văn hóa phù hợp."
      },
      {
        "q": "Vì sao cần bảo tồn các giá trị văn hóa làng biển?",
        "options": [
          "Vì đó là những giá trị gắn với bản sắc và đời sống cộng đồng.",
          "Vì chỉ có ý nghĩa đối với người cao tuổi.",
          "Vì có thể thay thế mọi hoạt động kinh tế.",
          "Vì không cần thay đổi trong cuộc sống hiện đại."
        ],
        "correct": 0,
        "explain": "Vì đó là những giá trị gắn với bản sắc và đời sống cộng đồng."
      }
    ]
  },
  "5": {
    "guess": [
      {
        "q": "Theo bạn, điều gì hấp dẫn du khách khi đến Cửa Việt?",
        "options": [
          "Cảnh quan thiên nhiên và bãi biển.",
          "Những câu chuyện lịch sử, văn hóa địa phương.",
          "Ẩm thực và cuộc sống làng biển.",
          "Những trải nghiệm khám phá, chụp ảnh và nghỉ dưỡng.",
          "Tất cả những yếu tố trên."
        ],
        "correct": 4,
        "explain": "Cảnh quan, lịch sử, ẩm thực và những trải nghiệm cùng tạo nên sức hấp dẫn của Cửa Việt."
      },
      {
        "q": "Điều gì giúp những ký ức về Cửa Việt tiếp tục sống trong lòng thế hệ trẻ?",
        "options": [
          "Chỉ lưu giữ những bức ảnh cũ.",
          "Lắng nghe, tìm hiểu và chia sẻ những câu chuyện của quê hương.",
          "Chỉ quan tâm đến diện mạo Cửa Việt hôm nay.",
          "Để những câu chuyện xưa dần bị lãng quên."
        ],
        "correct": 1,
        "explain": "Lắng nghe, tìm hiểu và chia sẻ những câu chuyện của quê hương giúp ký ức Cửa Việt tiếp tục được lưu giữ và trao truyền."
      },
      {
        "q": "Nếu muốn giới thiệu vẻ đẹp Cửa Việt đến bạn bè gần xa, bạn sẽ lựa chọn cách nào ý nghĩa nhất?",
        "options": [
          "Chỉ đăng những bức ảnh đẹp lên mạng xã hội.",
          "Chia sẻ những thông tin chưa được kiểm chứng.",
          "Sáng tạo video, hình ảnh và câu chuyện chân thực về quê hương.",
          "Chỉ giới thiệu những địa điểm vui chơi."
        ],
        "correct": 2,
        "explain": "Những video, hình ảnh và câu chuyện chân thực giúp lan tỏa vẻ đẹp Cửa Việt một cách sinh động và có trách nhiệm."
      },
      {
        "q": "Theo bạn, hành động nào thể hiện tình yêu và trách nhiệm của người trẻ đối với biển Cửa Việt?",
        "options": [
          "Giữ gìn môi trường biển, trân trọng và quảng bá những giá trị quê hương.",
          "Chỉ đến biển để vui chơi, chụp ảnh.",
          "Cho rằng bảo vệ biển là trách nhiệm của người lớn.",
          "Không quan tâm đến những thay đổi của quê hương."
        ],
        "correct": 0,
        "explain": "Giữ gìn môi trường biển, trân trọng và quảng bá các giá trị quê hương là những việc làm thiết thực của người trẻ."
      },
      {
        "q": "Để Cửa Việt vừa phát triển hiện đại, vừa giữ được bản sắc quê hương, thế hệ trẻ cần làm gì?",
        "options": [
          "Chỉ chú trọng phát triển các hoạt động du lịch.",
          "Thay thế hoàn toàn những nét văn hóa truyền thống.",
          "Chỉ lưu giữ ký ức mà không cần đổi mới.",
          "Kết hợp gìn giữ di sản, bảo vệ môi trường và sáng tạo những giá trị mới."
        ],
        "correct": 3,
        "explain": "Phát triển bền vững cần kết hợp gìn giữ di sản, bảo vệ môi trường và sáng tạo những giá trị mới."
      }
    ],
    "memory": [
      {
        "q": "Điều gì tạo nên sức hấp dẫn của Cửa Việt đối với du khách?",
        "options": [
          "Chỉ có cảnh quan biển",
          "Cảnh quan, văn hóa, con người và trải nghiệm địa phương",
          "Chỉ có hoạt động đánh bắt thủy sản",
          "Chỉ có các công trình xây dựng"
        ],
        "correct": 1,
        "explain": "Cảnh quan, văn hóa, con người và trải nghiệm địa phương"
      },
      {
        "q": "Hình thức nào giúp người trẻ quảng bá hình ảnh Cửa Việt hiệu quả?",
        "options": [
          "Chụp ảnh, làm video và chia sẻ thông tin có trách nhiệm",
          "Đăng tải thông tin chưa kiểm chứng",
          "Chỉ giới thiệu những nơi đông người",
          "Không cần tìm hiểu địa phương"
        ],
        "correct": 0,
        "explain": "Chụp ảnh, làm video và chia sẻ thông tin có trách nhiệm"
      },
      {
        "q": "Sản phẩm nào thể hiện sự sáng tạo của học sinh trong quảng bá du lịch?",
        "options": [
          "Tranh vẽ, poster, video giới thiệu địa phương",
          "Bài chép nguyên văn trên Internet",
          "Thông tin không có nguồn",
          "Hình ảnh không liên quan"
        ],
        "correct": 0,
        "explain": "Tranh vẽ, poster, video giới thiệu địa phương"
      },
      {
        "q": "Phát triển du lịch bền vững cần gắn với điều gì?",
        "options": [
          "Khai thác tài nguyên không giới hạn",
          "Chỉ quan tâm đến lợi nhuận",
          "Bảo vệ môi trường và gìn giữ bản sắc văn hóa",
          "Tăng lượng rác thải du lịch"
        ],
        "correct": 2,
        "explain": "Bảo vệ môi trường và gìn giữ bản sắc văn hóa"
      },
      {
        "q": "Học sinh có thể đóng góp gì cho quê hương Cửa Việt?",
        "options": [
          "Sáng tạo sản phẩm quảng bá và tham gia bảo vệ môi trường",
          "Thờ ơ với các giá trị địa phương",
          "Chỉ quan tâm đến du lịch ở nơi khác",
          "Không cần tìm hiểu lịch sử quê hương"
        ],
        "correct": 0,
        "explain": "Sáng tạo sản phẩm quảng bá và tham gia bảo vệ môi trường"
      }
    ]
  }
};
const bankAnswers={};
const stationLocations = {
  1: {
    name: 'Cửa sông Thạch Hãn', latitude: 16.90845, longitude: 107.19598,
    description: 'Từ điểm hợp lưu tại Gia Độ, dòng nước tiếp tục đổ ra biển Đông qua Cửa Việt.',
    source: 'https://www.openstreetmap.org/way/479071435'
  },
  2: {
    name: 'Đài Chiến thắng Đặc công Hải quân', latitude: 16.90801, longitude: 107.18477,
    description: 'Đài tưởng niệm nằm trên đường Quốc Phòng, ở bờ Bắc cửa biển Cửa Việt.',
    source: 'https://vn.trip.com/travel-guide/attraction/gio-linh-district/city-142840731?poiType=3'
  },
  3: {
    name: 'Cầu Cửa Việt', latitude: 16.90102, longitude: 107.18511,
    description: 'Mốc ở giữa cầu bắc qua sông Thạch Hãn, giúp bạn định vị không gian của những câu chuyện về Cửa Việt.',
    source: 'https://www.openstreetmap.org/way/479124620'
  },
  4: {
    name: 'Cảng cá Cửa Việt', latitude: 16.89841, longitude: 107.18789,
    description: 'Khu bến cá ở bờ nam cửa sông là một góc quan sát tàu thuyền và nhịp sống nghề biển.',
    source: 'https://www.openstreetmap.org/way/1447758473'
  },
  5: {
    name: 'Bãi biển Cửa Việt', latitude: 16.91299, longitude: 107.18657,
    description: 'Mốc ở dải bờ biển phía bắc cửa sông, gợi ý một góc để ghi lại Cửa Việt hôm nay.',
    source: 'https://dulich.quangtri.gov.vn/vi/baibiencuaviet'
  }
};

function stationLocationMarkup(id) {
  const { name, latitude, longitude, description, source } = stationLocations[id];
  const north = latitude.toFixed(5);
  const east = longitude.toFixed(5);
  const query = encodeURIComponent(`${north},${east}`);
  return `<section class="station-location" aria-labelledby="station-location-title">
    <h4 id="station-location-title">${name}</h4>
    <p>${description}</p>
    <dl class="station-coordinates">
      <div><dt>Vĩ độ</dt><dd>${north}° Bắc</dd></div>
      <div><dt>Kinh độ</dt><dd>${east}° Đông</dd></div>
    </dl>
    <div class="station-location-links">
      <a class="btn btn-outline" href="https://www.google.com/maps/search/?api=1&amp;query=${query}" target="_blank" rel="noopener noreferrer">Mở Google Maps ${icon('external')}</a>
      <a class="station-location-source" href="${source}" target="_blank" rel="noopener noreferrer">Nguồn tọa độ</a>
    </div>
  </section>`;
}


function hintComparison() {
  const comparison = $('[data-photo-comparison]');
  if (hintComparison.shown || !comparison || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  try {
    if (sessionStorage.getItem('comparison-hint-shown')) return;
    sessionStorage.setItem('comparison-hint-shown', '1');
  } catch {}
  hintComparison.shown = true;
  comparison.classList.add('compare-hint');
}
function comparisonCaptions(first, second) {
  const items = [first, second].map((item, i) => {
    const meta = findPhoto(item.src);
    if (!meta) return '';
    const credit = meta.url
      ? `<a href="${esc(meta.url)}" target="_blank" rel="noopener noreferrer">${esc(meta.label)}</a>`
      : esc(meta.label);
    const license = meta.license
      ? ` · <a href="${esc(meta.license)}" target="_blank" rel="license noopener noreferrer">CC BY-SA 4.0</a>`
      : '';
    return `<p><strong>${i + 1}. ${esc(item.label)}</strong>${esc(meta.caption)} <small class="photo-reference">${credit}${license}</small></p>`;
  });
  return '<div class="photo-ref-pair">' + items.join('') + '</div>';
}
function photoComparison(past, present, wide = false, rangeId = 'compare-range', consolidatedCaption = false) {
  return `<div data-photo-comparison ${consolidatedCaption ? 'data-consolidated-caption="true"' : ''} class="compare-wrap ${wide ? 'compare-cham-one' : ''}"><img src="${present.src}" alt="${present.alt}"><div class="compare-top"><img src="${past.src}" alt="${past.alt}"></div><span class="compare-label">${past.label}</span><span class="compare-label right">${present.label}</span><span class="compare-handle"></span><input id="${rangeId}" type="range" min="0" max="100" value="50" aria-label="So sánh ảnh tư liệu và hiện tại"></div><div class="compare-help"><label for="${rangeId}">Kéo để khám phá hai ảnh</label><span>50%</span></div>${comparisonCaptions(past, present)}`;
}

const baseStepMarkup=stepMarkup;
stepMarkup=function(p){
 if (currentStep === 0 && p.opening) {
  const locationPhoto = p.id === 1 ? `<figure class="station-monument">
    <div class="station-panorama">
      <img src="assets/toan-canh-cua-viet.webp" srcset="assets/thumbs/toan-canh-cua-viet-800.webp 800w, assets/thumbs/toan-canh-cua-viet-1100.webp 1100w, assets/toan-canh-cua-viet.webp 1588w" sizes="(max-width: 960px) 92vw, 900px" width="1588" height="991" alt="Toàn cảnh cửa sông, cầu Cửa Việt và khu dân cư ven biển nhìn từ trên cao" loading="lazy" decoding="async">
    </div>
    <figcaption>Ảnh toàn cảnh do tài khoản KTSMAP Bùi Hải Giang đóng góp trên Google Maps.</figcaption>
  </figure>` : p.id === 2 ? `<figure class="station-monument" data-original-caption>
    <a href="assets/bao-chi/dai-chien-thang-ton-tao-baolaichau.webp" target="_blank" rel="noopener noreferrer"><img src="assets/bao-chi/dai-chien-thang-ton-tao-baolaichau.webp" alt="Đài Chiến thắng Đặc công Hải quân ở Cửa Việt" loading="lazy" decoding="async" style="display:block;width:100%;height:auto;object-fit:contain;border-radius:14px"></a>
    <figcaption>Lễ dâng hoa, dâng hương tại Đài Chiến thắng Đặc công Hải quân ở Cửa Việt. · <a href="https://baolaichau.vn/ninh-quoc-phong/hoan-thanh-cong-trinh-ton-tao-chinh-trang-tuong-dai-chien-thang-dac-cong-hai-quan-tai-cua-viet-1157850" target="_blank" rel="noopener noreferrer">Báo Lai Châu</a></figcaption>
  </figure>` : '';
  return `<h3>${p.title}</h3>${locationPhoto}${stationLocationMarkup(p.id)}${p.opening.map(t => `<p>${esc(t)}</p>`).join('')}${p.id === 1 ? '<div class="read-prompt"><strong>Mục tiêu của Chạm 1</strong><p>Bạn có thể chỉ ra cửa sông Thạch Hãn trên ảnh ngày nay và dùng một chi tiết từ mỗi ảnh để giải thích vai trò của đường thủy ở Cửa Việt qua hai thời điểm.</p></div>' : ''}`;
 }
 if(currentStep===1||currentStep===5)return bankMarkup(p,currentStep===1?'guess':'memory');
 if(currentStep===2 && p.id<=2) {
  const past = p.id===1
    ? {src: chamOneOriginal, alt: 'Tàu thuyền tại Cửa Việt năm 1967', label: 'Cửa Việt xưa · 1967'}
    : {src: 'assets/cham-2-tran-cua-viet-1973.jpg', alt: 'Quân Giải phóng truy kích trong trận Cửa Việt', label: 'Năm 1973'};
  const present = {
    src: p.id===1 ? chamOneToday : 'assets/cham-2-bien-cua-viet-hien-nay.jpg',
    alt: p.id===1 ? 'Toàn cảnh cửa sông và tàu thuyền tại cảng Cửa Việt' : 'Toàn cảnh Cửa Việt hiện nay',
    label: p.id === 1 ? 'Cửa Việt nay · 2026' : 'Hiện nay'
  };
  if (p.id === 1) {
    return `<h3>Cửa Việt xưa và nay</h3><p>Kéo thanh trượt để xem hai góc chụp. Hãy tìm một chi tiết trong mỗi ảnh cho thấy con người sử dụng đường thủy như thế nào.</p>${photoComparison(past, present, true, 'compare-range', true)}`;
  }
  return `<h3>Quan sát hai bức ảnh</h3><p>Kéo thanh trượt để xem ảnh tư liệu trận Cửa Việt năm 1973 và cảnh biển Cửa Việt hiện nay. Hai ảnh ghi lại những góc nhìn khác nhau.</p>${photoComparison(past, present, p.id===1, "compare-range", true)}`;
 }
 let html=baseStepMarkup(p);
 if(p.id===2&&currentStep===3){html=`<h3>Nghe người thật kể</h3><p>Câu chuyện về Cửa Việt qua video tư liệu bạn cung cấp.</p><video poster="media/posters/interview-4733.webp?v=che-mat-toan-bo" controls playsinline preload="none" aria-label="Video người thật kể về Cửa Việt" style="display:block;width:100%;max-width:960px;height:auto;margin:14px auto;border-radius:12px;background:#102526"><source src="media/interview-4733.mp4?v=che-mat-toan-bo" type="video/mp4">Trình duyệt của bạn không hỗ trợ phát video MP4.</video><p class="source-note">Video do bạn cung cấp.</p>`;}else if(currentStep===3){html+=`<details class="timeline-entry"><summary>Góc nghe người thật kể</summary><p>Hãy chọn một video phỏng vấn đã được người kể đồng ý cho sử dụng để lắng nghe và khám phá.</p><label class="listen-field">Chọn tệp âm thanh hoặc video<input type="file" id="interview-file" accept="video/*"></label><div id="interview-player"></div><p class="source-note">Video bạn chọn chỉ phát trên thiết bị hiện tại, không tự động gửi lên website; hãy chọn lại khi mở trang lần sau.</p><h4>Câu hỏi gợi mở</h4><ul><li>Bác nhớ nhất điều gì về Cửa Việt trước đây?</li><li>Đời sống và nghề biển đã thay đổi như thế nào?</li><li>Bác muốn nhắn điều gì với thế hệ trẻ?</li></ul></details>`;}
 if(currentStep===4 && p.id===2){
  html = `<h3 class="history-section-heading"><span class="history-section-number">1.</span> <span>Dấu ấn lịch sử Cửa Việt</span></h3><div class="read-copy history-reading">
    <h4 class="history-subheading"><span class="history-subheading-letter">a.</span> <span>Cửa Việt – địa bàn có vị trí chiến lược</span></h4><p>${esc(p.text[0])}</p>
    <h4 class="history-subheading"><span class="history-subheading-letter">b.</span> <span>Trận Cửa Việt tháng 1/1973</span></h4>${p.text.slice(1,4).map(t=>`<p>${esc(t)}</p>`).join('')}
    <h4 class="history-subheading"><span class="history-subheading-letter">c.</span> <span>Ý nghĩa lịch sử</span></h4>${p.text.slice(4,6).map(t=>`<p>${esc(t)}</p>`).join('')}
    <h4 class="history-subheading"><span class="history-subheading-letter">d.</span> <span>Dòng thời gian sự kiện</span></h4><details class="timeline-entry"><summary>Năm 1972</summary><p>Cửa Việt là địa bàn quan trọng trên chiến trường Quảng Trị.</p></details><details class="timeline-entry"><summary>Ngày 25/1/1973</summary><p>Cuộc hành quân “Tango City” bắt đầu nhằm tái chiếm cảng Cửa Việt.</p></details><details class="timeline-entry"><summary>Ngày 27/1/1973</summary><p>Hiệp định Paris được ký kết; chiến sự tại khu vực Cửa Việt vẫn tiếp diễn.</p></details><details class="timeline-entry"><summary>Ngày 31/1/1973</summary><p>Trận phản đột kích kết thúc, cuộc hành quân “Tango City” thất bại.</p></details>
  </div><div class="read-prompt"><strong>Dừng lại một chút:</strong> ${esc(p.prompt)}</div><p class="source-note">Nguồn sử liệu: <a href="https://www.archives.org.vn/gioi-thieu-tai-lieu-nghiep-vu/tran-cua-viet-truoc-va-sau-ngay-ky-hiep-dinh-paris-27-1-1973.htm" target="_blank" rel="noopener noreferrer">Trận Cửa Việt trước và sau ngày ký Hiệp định Paris 27/1/1973</a> · Cục Văn thư và Lưu trữ nhà nước.</p><section class="discovery-video"><h3>Xem video tư liệu: Chiến thuật trong trận chiến Cửa Việt năm 1973</h3><video poster="media/posters/cham-2-tu-lieu-1.webp?v=1" controls playsinline preload="none" aria-label="Video về chiến thuật của Quân đội nhân dân Việt Nam trong trận chiến Cửa Việt năm 1973" style="display:block;width:100%;max-width:900px;height:auto;margin:12px auto;border-radius:12px;background:#102526"><source src="media/cham-2-tu-lieu-1.mp4?v=hd" type="video/mp4">Trình duyệt của bạn không hỗ trợ phát video MP4.</video><p class="source-note">Video do bạn cung cấp.</p></section>`;
 }
 return html;
};
function bankMarkup(p,kind){const qs=questionBanks[p.id][kind],key=p.id+'-'+kind,answers=bankAnswers[key]||{},done=qs.filter((q,i)=>answers[i]===q.correct).length;return `<h3>${kind==='guess'?'Thử đoán xem':'Bạn nhớ gì?'}</h3><p>${kind==='guess'?'Bắt đầu bằng điều bạn biết. Mỗi câu trả lời sẽ mở thêm một điều để khám phá.':'Thử trả lời các câu hỏi để ghi nhớ điều vừa khám phá.'}</p><div class="quiz-score" aria-live="polite" style="--dat:${done/qs.length}">Đã đúng <b>${done}/${qs.length}</b> câu ${done===qs.length?'· Hoàn thành!':''}</div>${qs.map((q,j)=>`<section class="quiz-group"><h4>${j+1}. ${esc(q.q)}</h4><div class="quiz-options">${q.options.map((o,i)=>`<button class="quiz-option ${answers[j]===i?(i===q.correct?'correct':'incorrect'):''}" data-action="bank-answer" data-q="${j}" data-value="${i}" data-kind="${kind}"><span>${String.fromCharCode(65+i)}</span>${esc(o)}</button>`).join('')}</div>${answers[j]!==undefined?`<div class="feedback ${answers[j]===q.correct?'':'wrong'}">${answers[j]===q.correct?'Đúng rồi! '+esc(q.explain):'Chưa đúng. Hãy thử lại hoặc đọc phần Khám phá.'}</div>`:''}</section>`).join('')}<button class="btn btn-outline" data-action="quiz-reset" data-kind="${kind}">Làm lại câu hỏi</button>`;}
let mediaUrl;
document.addEventListener('change',e=>{if(e.target.id!=='interview-file')return;const f=e.target.files[0];if(!f)return;if(mediaUrl)URL.revokeObjectURL(mediaUrl);mediaUrl=URL.createObjectURL(f);if(!f.type.startsWith('video/')){toast('Vui lòng chọn tệp video.');return;}const el=document.createElement('video');el.controls=true;el.playsInline=true;el.src=mediaUrl;el.className='local-player';$('#interview-player').replaceChildren(el);});
document.addEventListener('click',e=>{const b=e.target.closest('[data-action]');if(!b)return;
 if(b.dataset.action==='bank-answer'){const kind=b.dataset.kind,key=currentPoint+'-'+kind;const qs=questionBanks[currentPoint][kind];bankAnswers[key]||={};bankAnswers[key][Number(b.dataset.q)]=Number(b.dataset.value);const pos=experience.scrollTop;renderExperience();experience.scrollTop=pos;}
 if(b.dataset.action==='quiz-reset'){delete bankAnswers[currentPoint+'-'+b.dataset.kind];renderExperience();}
 if(b.dataset.action==='gallery')showUtility('Một khung hình Cửa Việt',`<img class="full-photo" src="${b.dataset.key==='past'?chamOneOriginal:docAssets[b.dataset.key]}" alt="${esc(b.dataset.caption)}"><p>${esc(b.dataset.caption)}</p>`);
 if(b.dataset.action==='project'){openPoint(5);currentStep=6;renderExperience();const field=$('#community-touch-message');if(field){if(!field.value)field.value=b.dataset.type+'\n\n';field.focus();}}
});


const stationDocuments={"3":{"1":{"html":"<h3>Cầu Cửa Việt – Nhịp cầu nối đôi bờ, mở lối tương lai</h3><p>Cầu Cửa Việt nối liền hai bờ Bắc – Nam, kết nối xã Cửa Việt và xã Nam Cửa Việt, tỉnh Quảng Trị. Đây là một công trình giao thông quan trọng, đánh dấu bước chuyển mình trong quá trình xây dựng và phát triển quê hương.</p><p>Cầu được khởi công cuối năm 2007 và chính thức khánh thành ngày 17/7/2010, với tổng vốn đầu tư hơn 300 tỷ đồng. Công trình được xây dựng bằng bê tông cốt thép, gồm 12 nhịp, dài 806 mét, rộng 12 mét. Vượt qua những khó khăn do mưa bão và lũ lụt, các đơn vị thi công đã sớm hoàn thành, đưa cầu vào sử dụng.</p><p>Trước đây, người dân hai bên bờ chủ yếu qua sông bằng thuyền. Từ khi cầu Cửa Việt được đưa vào sử dụng, việc đi lại và giao thương trở nên thuận tiện hơn, mở ra nhiều cơ hội phát triển kinh tế, du lịch và nâng cao đời sống của người dân vùng ven biển.</p><p>Từ những chuyến đò năm xưa đến nhịp cầu vững chãi hôm nay là cả một hành trình đổi thay của quê hương. Cầu Cửa Việt không chỉ nối liền đôi bờ mà còn kết nối những ký ức của quá khứ với nhịp sống hiện tại và khát vọng vươn lên của thế hệ mai sau.</p><p><strong>Thông điệp: Nối đôi bờ quê hương – Kết nối ký ức – Mở lối tương lai.</strong></p><p class=\"source-note\">Nguồn: <a href=\"https://nhandan.vn/quang-tri-khanh-thanh-cau-cua-viet-post584578.html\" target=\"_blank\" rel=\"noopener noreferrer\">Nguyễn Văn Hai, “Quảng Trị: Khánh thành cầu Cửa Việt”, Báo Nhân Dân</a>; <a href=\"https://tuoitre.vn/khanh-thanh-cau-cua-viet-390650.htm\" target=\"_blank\" rel=\"noopener noreferrer\">Quốc Nam – Trà Minh, “Khánh thành cầu cửa Việt”, Tuổi Trẻ</a>. Tên xã theo <a href=\"https://xaydungchinhsach.chinhphu.vn/toan-van-nghi-quyet-so-1680-nq-ubtvqh15-sap-xep-cac-dvhc-cap-xa-cua-tinh-quang-tri-nam-2025-119250616205443422.htm\" target=\"_blank\" rel=\"noopener noreferrer\">Nghị quyết 1680/NQ-UBTVQH15 ngày 16/6/2025</a>.</p>","photos":[],"extra":[]},"2":{"html":"<p>Theo bạn, điều gì giúp chúng ta hiểu rõ nhất về cuộc sống Cửa Việt trong quá khứ? Hãy thử trả lời những câu hỏi dưới đây!</p><p>Bộ câu hỏi khởi động</p><p>Câu 1. Nguồn tư liệu nào có thể giúp chúng ta hiểu thêm về cuộc sống của người dân Cửa Việt trong quá khứ?</p><p>A. Chỉ có sách giáo khoa.</p><p>B. Lời kể của những người từng sống và gắn bó với địa phương.</p><p>C. Chỉ có bản đồ hiện nay.</p><p>D. Chỉ có những hình ảnh du lịch.</p><p>Câu 2. Ai có thể trở thành người kể chuyện về Cửa Việt?</p><p>A. Chỉ có cựu chiến binh.</p><p>B. Chỉ có người cao tuổi.</p><p>C. Cựu chiến binh, ngư dân, người cao tuổi và những người gắn bó với địa phương.</p><p>D. Chỉ có cán bộ địa phương.</p><p>Câu 3. Khi phỏng vấn một nhân chứng lịch sử, học sinh cần làm gì?</p><p>A. Tự ý thay đổi nội dung lời kể.</p><p>B. Ghi âm, ghi hình khi chưa được đồng ý.</p><p>C. Lắng nghe, đặt câu hỏi phù hợp và ghi lại trung thực lời kể.</p><p>D. Chỉ ghi những nội dung mình thích.</p><p>Câu 4. Vì sao cần lưu giữ những câu chuyện của người dân địa phương?</p><p>A. Để giải trí.</p><p>B. Để bảo tồn ký ức, lịch sử và văn hóa cộng đồng.</p><p>C. Để thay thế hoàn toàn sách lịch sử.</p><p>D. Chỉ để đăng tải lên mạng xã hội.</p><p>Câu 5. Tư liệu nào có thể được số hóa để lưu giữ ký ức địa phương?</p><p>A. Bản ghi âm, video, hình ảnh và câu chuyện được ghi chép.</p><p>B. Chỉ có văn bản.</p><p>C. Chỉ có hình ảnh.</p><p>D. Chỉ có bản đồ.</p><p>Đáp án: 1B – 2C – 3C – 4B – 5A.</p>","photos":[],"extra":[]},"3":{"html":"<h4>Hãy kéo thanh trượt để khám phá những ký ức còn lưu giữ trong hình ảnh!</h4><p>Mỗi bức ảnh là một lát cắt của cuộc sống. Có những bức ảnh ghi lại một thời chiến tranh gian khó, có những bức ảnh lưu giữ hình ảnh làng quê, con thuyền, bến cá và những sinh hoạt đời thường của người dân.</p><p>Hãy quan sát hình ảnh Cửa Việt xưa và nay để khám phá:</p><div class=\"station-table\"><table><tr><th>Chủ đề</th><th>Nội dung quan sát</th></tr><tr><td>Làng quê ngày trước</td><td>Nhà cửa, đường làng, cảnh quan và sinh hoạt cộng đồng.</td></tr><tr><td>Nghề biển</td><td>Thuyền đánh cá, ngư cụ, bến cá và hoạt động ra khơi.</td></tr><tr><td>Cuộc sống gia đình</td><td>Trang phục, sinh hoạt, lao động và những hình ảnh đời thường.</td></tr><tr><td>Dấu ấn chiến tranh</td><td>Hình ảnh con người, làng quê và cuộc sống trong những năm tháng chiến tranh.</td></tr><tr><td>Cửa Việt hôm nay</td><td>Những đổi thay trong cảnh quan, nghề nghiệp và đời sống người dân.</td></tr></table></div><h4>Câu hỏi khám phá</h4><p>Hình ảnh nào khiến bạn ấn tượng nhất?</p><p>Cuộc sống của người dân Cửa Việt xưa có gì khác so với hiện nay?</p><p>Qua những bức ảnh, bạn nhận thấy điều gì vẫn được lưu giữ trong đời sống cộng đồng?</p>","photos":[],"extra":[]},"4":{"html":"<h4>Hãy lắng nghe – bởi mỗi người dân đều có một câu chuyện đáng được lưu giữ.</h4><p>Có những câu chuyện không được ghi chép trong sách vở nhưng vẫn sống mãi trong ký ức của những người từng trải qua.</p><p>Đó là lời kể của người lính về những năm tháng chiến đấu; câu chuyện của ngư dân về những chuyến ra khơi, những mùa biển động; ký ức của người cao tuổi về làng quê, phong tục và cuộc sống của cộng đồng cư dân ven biển.</p><p>Hãy cùng lắng nghe những câu chuyện ấy qua tiếng nói của chính người dân Cửa Việt.</p><h4>Gợi ý các nhóm nhân vật và câu chuyện</h4><div class=\"station-table\"><table><tr><th>Người kể chuyện</th><th>Nội dung câu chuyện</th></tr><tr><td>Cựu chiến binh</td><td>Ký ức chiến tranh, những năm tháng chiến đấu, tình đồng đội và ngày trở về.</td></tr><tr><td>Ngư dân cao tuổi</td><td>Những chuyến ra khơi, nghề đánh bắt truyền thống, kinh nghiệm đi biển.</td></tr><tr><td>Người cao tuổi trong làng</td><td>Làng quê xưa, nếp sống, phong tục và sự thay đổi của quê hương.</td></tr><tr><td>Người làm nghề truyền thống</td><td>Cách làm nghề, công cụ lao động và những kinh nghiệm được truyền qua nhiều thế hệ.</td></tr><tr><td>Người dân gắn bó lâu năm với Cửa Việt</td><td>Những đổi thay của vùng cửa biển, đời sống và sinh hoạt cộng đồng.</td></tr></table></div><h4>Gợi ý câu hỏi phỏng vấn</h4><p>Dành cho cựu chiến binh:</p><p>Bác có thể kể cho chúng cháu nghe một kỷ niệm đáng nhớ nhất trong những năm tháng chiến đấu gắn với vùng đất Cửa Việt không?</p><p>Điều gì khiến bác nhớ nhất khi nghĩ về đồng đội và những năm tháng chiến tranh?</p><p>Bác mong muốn thế hệ trẻ hôm nay hiểu điều gì về lịch sử quê hương?</p><p>Dành cho ngư dân cao tuổi:</p><p>Bác có thể kể về những chuyến ra khơi và công việc đánh bắt cá ngày trước không?</p><p>Nghề biển đã thay đổi như thế nào qua các thế hệ?</p><p>Theo bác, điều gì làm nên nét đặc trưng của người dân vùng biển Cửa Việt?</p><p>Dành cho người cao tuổi trong làng:</p><p>Bác có thể kể về diện mạo làng quê Cửa Việt ngày trước không?</p><p>Những phong tục, tập quán hoặc sinh hoạt cộng đồng nào khiến bác nhớ nhất?</p><p>Bác mong muốn thế hệ trẻ gìn giữ những nét đẹp nào của quê hương?</p>","photos":["<figure class=\"station-photo\"><button type=\"button\" data-action=\"station-photo\" data-key=\"3_image1\" data-caption=\"Mã QR dẫn đến bài viết và câu chuyện phỏng vấn về Cửa Việt\" aria-label=\"Phóng to Mã QR dẫn đến bài viết và câu chuyện phỏng vấn về Cửa Việt\"><img src=\"@3_image1@\" alt=\"Mã QR dẫn đến bài viết và câu chuyện phỏng vấn về Cửa Việt\" loading=\"lazy\"></button><figcaption>Mã QR dẫn đến bài viết và câu chuyện phỏng vấn về Cửa Việt</figcaption></figure>"],"extra":[]},"5":{"html":"<h3>Khám phá những câu chuyện – Lưu giữ hồn quê Cửa Việt</h3><p>Những câu chuyện được kể không chỉ giúp chúng ta hiểu về một con người mà còn mở ra bức tranh về lịch sử, văn hóa và cuộc sống của cả một cộng đồng.</p><p>Nội dung được chia thành 4 nhóm chủ đề chính:</p><h4>a. Ký ức chiến tranh – Những năm tháng không thể quên</h4><p>Giới thiệu những câu chuyện về chiến tranh, tình đồng đội, sự hy sinh, tinh thần kiên cường và khát vọng hòa bình của người dân Cửa Việt.</p><div class=\"station-video\" data-video=\"cham-3-quyen\" data-video-title=\"Ký ức chiến tranh – lời kể của ông Võ Linh Quyền\"><p role=\"status\">Đang chuẩn bị video…</p></div><p><strong>Thông điệp: “Khắc ghi quá khứ – Trân quý hòa bình.”</strong></p><h4>b. Ký ức nghề biển – Một đời gắn bó với sóng nước</h4><p>Khám phá những câu chuyện về nghề đánh bắt thủy sản, kinh nghiệm đi biển, phương tiện đánh bắt, những chuyến ra khơi và tình yêu biển của ngư dân.</p><div class=\"station-gallery station-topic-photos\"><figure><img src=\"assets/cua-viet-keo-luoi-rung.jpg\" alt=\"Ngư dân kéo lưới rùng vào bờ biển Cửa Việt.\" loading=\"lazy\" decoding=\"async\"><figcaption>Ngư dân kéo lưới rùng vào bờ biển Cửa Việt. Ảnh: <a href=\"https://xanhx.vn/du-lich-az/keo-luoi-rung-cung-ngu-dan-29723.html\" target=\"_blank\" rel=\"noopener noreferrer\">S.H / XANH EWEC</a>.</figcaption></figure><figure><a href=\"assets/bao-chi/xanhx-ruoc-bien.webp\" target=\"_blank\" rel=\"noopener noreferrer\" aria-label=\"Xem ảnh gốc: Thuyền đánh bắt ruốc gần bờ biển Cửa Việt.\"><img src=\"assets/bao-chi/xanhx-ruoc-bien.webp\" alt=\"Thuyền đánh bắt ruốc gần bờ biển Cửa Việt.\" width=\"2000\" height=\"1125\" loading=\"lazy\" decoding=\"async\"></a><figcaption>Thuyền đánh bắt ruốc gần bờ biển Cửa Việt. <a href=\"https://xanhx.vn/du-lich-az/phong-su-anh-duoc-mua-ruoc-bien-21268.html\" target=\"_blank\" rel=\"noopener noreferrer\">Lê Trường, XANH EWEC</a></figcaption></figure></div><p><strong>Thông điệp: “Giữ hồn nghề biển – Nối mạch nguồn quê hương.”</strong></p><h4>c. Ký ức làng quê – Nếp sống và tình người</h4><p>Biển Cửa Việt không chỉ lưu giữ những ký ức về cuộc sống mưu sinh của bao thế hệ mà còn ghi dấu những câu chuyện đẹp về lòng dũng cảm và tình người.</p><p>Giữa những lúc sóng to, gió lớn, khi tính mạng con người bị đe dọa, những người dân miền biển bình dị vẫn sẵn sàng chung tay, vượt hiểm nguy để cứu giúp người gặp nạn. Họ không nghĩ đến sự hiểm nguy của bản thân, cũng chẳng mong được đền đáp, bởi với họ, cứu người là mệnh lệnh từ trái tim.</p><p>Những nghĩa cử cao đẹp ấy đã trở thành một phần ký ức đáng tự hào của quê hương, làm sáng lên nét đẹp trong nếp sống của người Cửa Việt: kiên cường trước sóng gió, nhân ái giữa đời thường và không bao giờ bỏ mặc nhau trong hoạn nạn.</p><div class=\"station-gallery station-topic-photos\"><figure><a href=\"https://thanhnien.vn/nguoi-hung-tren-bien-cua-viet-18526021020471931.htm\" target=\"_blank\" rel=\"noopener noreferrer\" aria-label=\"Đọc bài Người hùng trên biển Cửa Việt trên Báo Thanh Niên\"><img src=\"assets/bao-chi/thanhnien-vo-van-dung.webp\" width=\"640\" height=\"400\" alt=\"Ông Võ Văn Dũng bên bờ biển Cửa Việt\" loading=\"lazy\" decoding=\"async\"></a><figcaption>Ông Võ Văn Dũng bên bờ biển Cửa Việt. Ảnh: Thanh Lộc / Báo Thanh Niên.</figcaption></figure><figure><a href=\"https://thanhnien.vn/26-gio-doi-dien-than-chet-cua-ngu-dan-dung-cam-ket-tren-tau-vietship-01-1851249445.htm\" target=\"_blank\" rel=\"noopener noreferrer\" aria-label=\"Đọc bài về 26 giờ mắc kẹt trên tàu Vietship 01\"><img src=\"assets/vietship-01-cuu-nan.jpg\" width=\"1920\" height=\"1080\" alt=\"Ngư dân và lực lượng cứu hộ trong vụ tàu Vietship 01\" loading=\"lazy\" decoding=\"async\"></a><figcaption>Ngư dân và lực lượng cứu hộ trong vụ tàu Vietship 01. Nguồn: Báo Thanh Niên.</figcaption></figure></div><h4>Video tư liệu cứu nạn trên biển</h4><div class=\"station-gallery station-topic-photos\"><figure><video poster=\"media/posters/cuu-nan-8-thuyen-vien-bao-so-10.webp?v=1\" src=\"media/cuu-nan-8-thuyen-vien-bao-so-10.mp4?v=1\" controls playsinline preload=\"none\" aria-label=\"Kịp thời cứu nạn 8 thuyền viên vào bờ do ảnh hưởng của bão số 10\" style=\"display:block;width:100%;aspect-ratio:16/9;background:#000;border-radius:10px\"></video><figcaption><strong>Kịp thời cứu nạn 8 thuyền viên vào bờ do ảnh hưởng của bão số 10 (2025)</strong><br>Bản tin 113 Online có phỏng vấn Trung tá Trần Văn Hiệu, Công an xã Cửa Việt. (2 phút 28 giây) · Thực hiện: Trần Khôi – Đại Bảo, ANTV Quảng Trị. <a href=\"https://www.facebook.com/reel/1323681219549257/\" target=\"_blank\" rel=\"noopener noreferrer\">Xem trên Reels của Công an tỉnh Quảng Trị</a></figcaption></figure><figure><video poster=\"media/posters/cuu-nan-vietship.webp?v=1\" src=\"media/cuu-nan-vietship.mp4?v=hd\" controls playsinline preload=\"none\" aria-label=\"Cứu nạn tàu Vietship 01\" style=\"display:block;width:100%;aspect-ratio:16/9;background:#000;border-radius:10px\"></video><figcaption><strong>Trần Xuân Cường và 26 giờ trên tàu Vietship 01 (2020)</strong><br>Phóng sự về ngư dân Trần Xuân Cường và cuộc giải cứu tàu Vietship 01. (Trích đoạn mở đầu · 1 phút 45 giây) <a href=\"https://www.youtube.com/watch?v=SHVcGPLScmI\" target=\"_blank\" rel=\"noopener noreferrer\">Xem bản đầy đủ trên YouTube · VTC16</a></figcaption></figure></div><p><strong>Thông điệp: “Vượt sóng dữ, giữ trọn tình người.”</strong></p><h4>d. Ký ức văn hóa – Những giá trị được trao truyền</h4><p>Khám phá những nét đẹp văn hóa truyền thống của vùng đất Cửa Việt qua phong tục, tập quán, lễ hội cầu ngư, tín ngưỡng, những câu hò, làn điệu dân ca và tri thức dân gian được người dân gìn giữ, trao truyền qua nhiều thế hệ. Qua đó, thêm hiểu, thêm yêu và trân trọng bản sắc văn hóa quê hương.</p><div class=\"station-gallery station-topic-photos\"><figure><div style=\"overflow:hidden;border-radius:10px\"><img style=\"transform:scale(1.8);transform-origin:56% 100%\" src=\"assets/bao-chi/tuoitre-cau-ngu-1.webp\" alt=\"Lễ vật bày trên boong tàu trong lễ cầu ngư tại cửa biển Cửa Việt.\" loading=\"lazy\" decoding=\"async\" referrerpolicy=\"no-referrer\"></div><figcaption>Cận cảnh lễ vật trên boong tàu trong lễ cầu ngư ở Cửa Việt. <a href=\"https://tuoitre.vn/le-cau-ngu-linh-thieng-giua-bien-khoi-20240402231440858.htm\" target=\"_blank\" rel=\"noopener noreferrer\">Hoàng Táo / Tuổi Trẻ</a></figcaption></figure><figure><div style=\"overflow:hidden;border-radius:10px\"><img src=\"assets/anh-nhom/img-3959.webp\" width=\"1120\" height=\"746\" alt=\"Các đội đua thuyền truyền thống lướt qua dưới chân cầu trên sông ở Cửa Việt.\" loading=\"lazy\" decoding=\"async\"></div><figcaption>Lễ hội đua thuyền truyền thống: các đội đua lướt qua dưới chân cầu ở Cửa Việt.</figcaption></figure><figure style=\"grid-column:1/-1\"><video poster=\"media/posters/cham-3-le-cau-ngu.webp?v=che-mat-toan-bo\" controls playsinline preload=\"none\" aria-label=\"Ông Vũ Mạnh Thi thể hiện điệu hò mái nhì, mái đẩy trong buổi phỏng vấn\" style=\"display:block;width:100%;height:auto;aspect-ratio:16/9;background:#102526;border-radius:12px\"><source src=\"media/cham-3-le-cau-ngu.mp4?v=che-mat-toan-bo\" type=\"video/mp4\"></video><figcaption>Ông Vũ Mạnh Thi thể hiện điệu hò mái nhì, mái đẩy trong buổi phỏng vấn. Nhóm dự án CHẠM CỬA VIỆT thực hiện phỏng vấn.</figcaption></figure></div><figure class=\"station-yt\" data-original-caption><a class=\"yt-facade\" href=\"https://www.youtube.com/watch?v=-PSC4DtI0Gg\" target=\"_blank\" rel=\"noopener noreferrer\" aria-label=\"Xem Hò giã gạo Quảng Trị trên YouTube\"><img src=\"https://i.ytimg.com/vi/-PSC4DtI0Gg/hqdefault.jpg\" width=\"480\" height=\"360\" loading=\"lazy\" decoding=\"async\" alt=\"\"><span class=\"yt-play\" aria-hidden=\"true\"></span></a><figcaption>Hò giã gạo Quảng Trị · YouTube</figcaption></figure><figure class=\"station-monument\"><a href=\"assets/cham-3-anh-tu-lieu/chung-nhan-ho-gia-gao.jpg\" target=\"_blank\" rel=\"noopener noreferrer\" aria-label=\"Xem lớn giấy chứng nhận Hò giã gạo\"><img src=\"assets/cham-3-anh-tu-lieu/chung-nhan-ho-gia-gao.jpg\" width=\"1032\" height=\"723\" loading=\"lazy\" decoding=\"async\" alt=\"Giấy chứng nhận Hò giã gạo ở Quảng Trị được đưa vào Danh mục di sản văn hóa phi vật thể quốc gia.\"></a><figcaption>Giấy chứng nhận Hò giã gạo ở Quảng Trị được đưa vào Danh mục di sản văn hóa phi vật thể quốc gia.</figcaption></figure><p><strong>Thông điệp: “Gìn giữ nét xưa – Trao truyền giá trị.”</strong></p>","photos":[],"extra":[]},"6":{"html":"<p>Bạn vừa lắng nghe những câu chuyện về con người và cuộc sống Cửa Việt. Hãy thử xem mình đã ghi nhớ được những điều gì nhé!</p><p>Bộ câu hỏi kiểm tra</p><p>Câu 1. Ai có thể trở thành người kể chuyện về Cửa Việt?</p><p>A. Chỉ có những người làm công tác nghiên cứu lịch sử.</p><p>B. Chỉ có cán bộ địa phương.</p><p>C. Những người từng sống, chiến đấu, lao động và gắn bó với Cửa Việt.</p><p>D. Chỉ có học sinh.</p><p>Câu 2. Khi phỏng vấn người dân địa phương, học sinh cần chú ý điều gì?</p><p>A. Ghi lại trung thực nội dung câu chuyện.</p><p>B. Tự ý thay đổi lời kể.</p><p>C. Chỉ ghi những nội dung gây chú ý.</p><p>D. Không cần ghi nguồn tư liệu.</p><p>Câu 3. Những câu chuyện của ngư dân cao tuổi có thể giúp chúng ta tìm hiểu điều gì?</p><p>A. Chỉ về hoạt động du lịch.</p><p>B. Nghề biển, kinh nghiệm đi biển và đời sống cư dân ven biển.</p><p>C. Chỉ về các công trình xây dựng.</p><p>D. Chỉ về hoạt động thương mại.</p><p>Câu 4. Vì sao cần số hóa các câu chuyện của người dân?</p><p>A. Để thay thế hoàn toàn việc gặp gỡ nhân chứng.</p><p>B. Để lưu giữ, bảo quản và chia sẻ ký ức đến nhiều người hơn.</p><p>C. Chỉ để tạo hình ảnh đẹp cho App/Web.</p><p>D. Để không cần kiểm chứng thông tin.</p><p>Câu 5. Việc lắng nghe và lưu giữ ký ức của người dân giúp học sinh điều gì?</p><p>A. Chỉ biết thêm tên các nhân vật.</p><p>B. Hiểu hơn về lịch sử, văn hóa và trân trọng giá trị quê hương.</p><p>C. Không cần tìm hiểu các nguồn tư liệu khác.</p><p>D. Chỉ ghi nhớ những câu chuyện giải trí.</p><p>Đáp án: 1C – 2A – 3B – 4B – 5B.</p>","photos":[],"extra":[]},"7":{"html":"<h3>Điều gì ở lại trong bạn?</h3><p>Có những câu chuyện khi được lắng nghe sẽ trở thành ký ức của chính chúng ta.</p><p>Sau hành trình gặp gỡ và lắng nghe người dân Cửa Việt, bạn hãy chia sẻ:</p><p>Câu chuyện nào khiến bạn xúc động hoặc ấn tượng nhất? Vì sao?</p><p>Qua lời kể của người dân, bạn  hiểu thêm điều gì về quê hương Cửa Việt?</p><p>Bạn có câu chuyện nào được ông bà, cha mẹ kể về gia đình hoặc làng quê mình không?</p><p>Bạn muốn làm gì để những câu chuyện đẹp của quê hương không bị mai một?</p><h4>Gợi ý thông điệp</h4><p>&quot;Bạn nhận ra rằng mỗi người dân Cửa Việt đều đang lưu giữ một phần ký ức của quê hương. Bạn mong muốn được lắng nghe, ghi lại và chia sẻ những câu chuyện ấy để các thế hệ sau hiểu hơn, yêu hơn vùng đất mình đang sống.&quot;</p>","photos":[],"extra":[]},"8":{"html":"","photos":[],"extra":[]}},"4":{"1":{"html":"<h3>Nhịp sống làng biển – Nơi biển cả gắn bó với cuộc sống con người</h3><p>Cửa Việt là vùng đất gắn liền với biển, cửa sông và những làng quê ven biển. Từ bao đời nay, biển không chỉ mang lại nguồn sống mà còn góp phần hình thành nên những nét văn hóa đặc trưng của cộng đồng cư dân nơi đây.</p><p>Những con thuyền ra khơi từ sáng sớm, tiếng gọi nhau ở bến cá, những mẻ lưới sau chuyến biển và những sinh hoạt cộng đồng đã tạo nên nhịp sống riêng của làng biển Cửa Việt.</p><p>Không gian ấy còn lưu giữ nhiều giá trị văn hóa truyền thống như nghề đánh bắt thủy sản, lễ hội cầu ngư, phong tục tập quán, kinh nghiệm đi biển và những món ăn mang hương vị biển quê hương.</p>","photos":[],"extra":[]},"2":{"html":"<p>Bạn đã biết gì về cuộc sống của người dân làng biển Cửa Việt? Hãy thử sức với những câu hỏi dưới đây nhé!</p><p>Bộ câu hỏi khởi động</p><p>Câu 1. Nghề nghiệp truyền thống gắn bó lâu đời với cư dân vùng biển Cửa Việt là gì?</p><p>A. Trồng cây công nghiệp.</p><p>B. Đánh bắt và khai thác thủy sản.</p><p>C. Trồng lúa nước quy mô lớn.</p><p>D. Chăn nuôi gia súc trên núi.</p><p>Câu 2. Lễ hội cầu ngư của cư dân ven biển thường thể hiện mong ước nào?</p><p>A. Mùa màng bội thu.</p><p>B. Mưa thuận gió hòa, biển yên, đánh bắt thuận lợi.</p><p>C. Phát triển công nghiệp.</p><p>D. Mở rộng diện tích đất nông nghiệp.</p><p>Câu 3. Tri thức dân gian về nghề biển thường được hình thành từ đâu?</p><p>A. Kinh nghiệm thực tế được tích lũy và truyền lại qua nhiều thế hệ.</p><p>B. Chỉ từ sách giáo khoa.</p><p>C. Chỉ từ các thiết bị hiện đại.</p><p>D. Từ những hoạt động vui chơi giải trí.</p><p>Câu 4. Hoạt động nào góp phần giữ gìn bản sắc văn hóa làng biển?</p><p>A. Không quan tâm đến phong tục truyền thống.</p><p>B. Gìn giữ nghề truyền thống, lễ hội và các giá trị văn hóa địa phương.</p><p>C. Thay thế toàn bộ phong tục cũ.</p><p>D. Chỉ tập trung phát triển du lịch.</p><p>Câu 5. Học sinh có thể góp phần bảo tồn văn hóa làng biển bằng cách nào?</p><p>A. Tìm hiểu, ghi chép và giới thiệu những nét đẹp văn hóa quê hương.</p><p>B. Không tham gia các hoạt động cộng đồng.</p><p>C. Không quan tâm đến nghề truyền thống.</p><p>D. Chỉ tìm hiểu văn hóa ở những nơi khác.</p><p>Đáp án: 1B – 2B – 3A – 4B – 5A.</p>","photos":[],"extra":[]},"3":{"html":"<h3>Nhịp sống ở chợ cá và bến cá Cửa Việt</h3><div class=\"station-table station-table--photos\"><table><thead><tr><th scope=\"col\">Chủ đề</th><th scope=\"col\">Nội dung quan sát</th></tr></thead><tbody><tr><th scope=\"row\">Thuyền và ngư cụ</th><td><a href=\"https://vov.vn/kinh-te/tu-nghi-quyet-den-ngu-truong-ron-rang-phien-bien-cuoi-nam-o-cua-viet-quang-tri-post1264316.vov\" title=\"Ảnh: VOV. Mở bài gốc.\" target=\"_blank\" rel=\"noopener noreferrer\"><img src=\"assets/bao-chi/vov-chuan-bi-ngu-cu.webp\" width=\"1200\" height=\"674\" alt=\"Tàu cá cùng ngư cụ chuẩn bị cho chuyến biển ở Cửa Việt\" loading=\"lazy\" decoding=\"async\" referrerpolicy=\"no-referrer\"></a></td></tr><tr><th scope=\"row\">Hoạt động nghề biển</th><td><a href=\"https://xanhx.vn/du-lich-az/phong-su-anh-duoc-mua-ruoc-bien-21268.html\" title=\"Ảnh: Lê Trường / XANH EWEC. Mở bài gốc.\" target=\"_blank\" rel=\"noopener noreferrer\"><img src=\"assets/bao-chi/xanhx-ruoc-bien.webp\" width=\"2000\" height=\"1125\" alt=\"Thuyền ngư dân đánh bắt ruốc ven biển Cửa Việt\" loading=\"lazy\" decoding=\"async\" referrerpolicy=\"no-referrer\"></a></td></tr><tr><th scope=\"row\">Chợ và bến cá</th><td><a href=\"https://vnanet.vn/vi/anh/anh-thoi-su-trong-nuoc-1014/ngu-dan-quang-tri-trung-dam-ca-com-ca-nuc-8201110.html\" title=\"Ảnh: Tường Vi / TTXVN. Mở bài gốc.\" target=\"_blank\" rel=\"noopener noreferrer\"><img src=\"assets/bao-chi/ttxvn-ngu-dan-thu-nhap-cao.webp\" width=\"665\" height=\"459\" alt=\"Thương lái thu mua cá cơm ở Bến cá Bắc Cửa Việt\" loading=\"lazy\" decoding=\"async\" referrerpolicy=\"no-referrer\"></a></td></tr><tr><th scope=\"row\">Đời sống làng quê</th><td><a href=\"https://dantri.com.vn/lao-dong-viec-lam/nhung-biet-phu-moc-len-noi-lang-bien-20260416115604416.htm\" title=\"Ảnh: Nhật Anh / Dân trí. Mở bài gốc.\" target=\"_blank\" rel=\"noopener noreferrer\"><img src=\"assets/bao-chi/dantri-nha-dan-ven-bien.webp\" width=\"1020\" height=\"680\" alt=\"Nhà dân dọc đường ven biển ở xã Cửa Việt\" loading=\"lazy\" decoding=\"async\" referrerpolicy=\"no-referrer\"></a></td></tr><tr><th scope=\"row\">Văn hóa truyền thống</th><td><a href=\"https://tuoitre.vn/le-cau-ngu-linh-thieng-giua-bien-khoi-20240402231440858.htm\" title=\"Ảnh: Hoàng Táo / Tuổi Trẻ. Mở bài gốc.\" target=\"_blank\" rel=\"noopener noreferrer\"><img src=\"assets/bao-chi/tuoitre-cau-ngu-2.webp\" width=\"960\" height=\"640\" alt=\"Ngư dân thực hiện nghi thức cầu ngư tại cửa biển Cửa Việt\" loading=\"lazy\" decoding=\"async\" referrerpolicy=\"no-referrer\"></a></td></tr></tbody></table></div><h4>Câu hỏi khám phá</h4><p>Bạn nhận ra những công việc nào của ngư dân và tiểu thương trong các ảnh?</p><p>Những nét đẹp văn hóa nào vẫn được gìn giữ?</p><p>Theo bạn, vì sao cần lưu giữ những hình ảnh về đời sống làng biển ngày trước?</p>","photos":[],"extra":[]},"4":{"html":"<h4>Lắng nghe tiếng biển qua lời kể của những người gắn bó với biển.</h4><p>Đằng sau mỗi chuyến ra khơi là những kinh nghiệm được tích lũy qua nhiều năm tháng. Đằng sau mỗi lễ hội, phong tục là những quan niệm, niềm tin và mong ước của cộng đồng cư dân ven biển.</p><p>Hãy cùng lắng nghe những người đã sống, lao động và gắn bó với biển kể về nhịp sống làng quê Cửa Việt.</p>","photos":[],"extra":[]},"5":{"html":"<h3>Khám phá bản sắc văn hóa – Cảm nhận hồn quê làng biển</h3><p>Văn hóa làng biển được hình thành từ quá trình con người thích nghi với môi trường biển, lao động sản xuất và sinh hoạt cộng đồng. Những giá trị ấy được thể hiện qua nhiều khía cạnh của cuộc sống.</p><h4>1. Nghề truyền thống Cửa Việt – Giữ hồn biển quê hương</h4><p>Gắn bó với biển qua bao thế hệ, người dân Cửa Việt đã hình thành và gìn giữ nhiều nghề truyền thống như đánh bắt hải sản, đan và vá lưới, làm nước mắm, chế biến và phơi khô hải sản. Mỗi nghề đều chứa đựng những kinh nghiệm dân gian quý báu, thể hiện sự cần cù, khéo léo và tình yêu biển cả của người dân địa phương.</p><p>Không chỉ tạo nguồn sinh kế, những nghề truyền thống còn lưu giữ ký ức làng biển, góp phần làm nên bản sắc văn hóa Cửa Việt và được trao truyền qua nhiều thế hệ.</p><figure class=\"station-monument\"><a href=\"assets/bao-chi/xanhx-ruoc-bien.webp\" target=\"_blank\" rel=\"noopener noreferrer\" aria-label=\"Xem ảnh lớn: Thuyền của ngư dân đánh bắt ruốc ven biển Cửa Việt.\"><img src=\"assets/bao-chi/xanhx-ruoc-bien.webp\" width=\"2000\" height=\"1125\" alt=\"Thuyền của ngư dân đánh bắt ruốc ven biển Cửa Việt.\" loading=\"lazy\" decoding=\"async\" referrerpolicy=\"no-referrer\"></a><figcaption>Thuyền của ngư dân đánh bắt ruốc ven biển Cửa Việt. · <a href=\"https://xanhx.vn/du-lich-az/phong-su-anh-duoc-mua-ruoc-bien-21268.html\" target=\"_blank\" rel=\"noopener noreferrer\">Lê Trường / XANH EWEC</a></figcaption></figure><div class=\"station-gallery station-topic-photos station-craft-photos\"><figure><a href=\"assets/cua-viet-keo-luoi-rung.jpg\" target=\"_blank\" rel=\"noopener noreferrer\" aria-label=\"Xem ảnh lớn: Nghề lưới rùng: ngư dân kéo lưới vào bờ ở vùng biển Cửa Việt.\"><img src=\"assets/cua-viet-keo-luoi-rung.jpg\" alt=\"Nghề lưới rùng: ngư dân kéo lưới vào bờ ở vùng biển Cửa Việt.\" style=\"aspect-ratio:3/2;object-fit:cover\" loading=\"lazy\" decoding=\"async\"></a><figcaption>Nghề lưới rùng: ngư dân kéo lưới vào bờ ở vùng biển Cửa Việt. · <a href=\"https://xanhx.vn/du-lich-az/keo-luoi-rung-cung-ngu-dan-29723.html\" target=\"_blank\" rel=\"noopener noreferrer\">S.H / Báo Quảng Trị, đăng lại trên XANH EWEC</a></figcaption></figure><figure><a href=\"assets/bao-chi/vov-chuan-bi-ngu-cu.webp\" target=\"_blank\" rel=\"noopener noreferrer\" aria-label=\"Xem ảnh lớn: Ngư cụ được chuẩn bị cho chuyến biển ở Cửa Việt.\"><img src=\"assets/bao-chi/vov-chuan-bi-ngu-cu.webp\" alt=\"Ngư cụ được chuẩn bị cho chuyến biển ở Cửa Việt.\" style=\"aspect-ratio:3/2;object-fit:cover\" loading=\"lazy\" decoding=\"async\" referrerpolicy=\"no-referrer\"></a><figcaption>Ngư cụ được chuẩn bị cho chuyến biển ở Cửa Việt. · <a href=\"https://vov.vn/kinh-te/tu-nghi-quyet-den-ngu-truong-ron-rang-phien-bien-cuoi-nam-o-cua-viet-quang-tri-post1264316.vov\" target=\"_blank\" rel=\"noopener noreferrer\">Vinh Thông / VOV miền Trung</a></figcaption></figure><figure><a href=\"assets/cua-viet-u-chuop-nuoc-mam.avif\" target=\"_blank\" rel=\"noopener noreferrer\" aria-label=\"Xem ảnh lớn: Nghề làm nước mắm: các thùng ủ chượp trong một cơ sở ở Cửa Việt.\"><img src=\"assets/cua-viet-u-chuop-nuoc-mam.avif\" alt=\"Nghề làm nước mắm: các thùng ủ chượp trong một cơ sở ở Cửa Việt.\" style=\"aspect-ratio:3/2;object-fit:cover\" loading=\"lazy\" decoding=\"async\"></a><figcaption>Nghề làm nước mắm: các thùng ủ chượp trong một cơ sở ở Cửa Việt. · <a href=\"https://congluan.vn/quang-tri-nhoc-nhan-nghe-lam-nuoc-mam-truyen-thong-post324831.html\" target=\"_blank\" rel=\"noopener noreferrer\">Viết Hảo / Báo Nhà báo và Công luận</a></figcaption></figure><figure><a href=\"assets/bao-chi/congluan-di-doi-ho-dan.webp\" target=\"_blank\" rel=\"noopener noreferrer\" aria-label=\"Xem ảnh lớn: Cá cơm sau khi hấp chín được phơi khô tại xã Cửa Việt, Quảng Trị.\"><img src=\"assets/bao-chi/congluan-di-doi-ho-dan.webp\" alt=\"Cá cơm sau khi hấp chín được phơi khô tại xã Cửa Việt, Quảng Trị.\" style=\"aspect-ratio:3/2;object-fit:cover\" loading=\"lazy\" decoding=\"async\" referrerpolicy=\"no-referrer\"></a><figcaption>Cá cơm sau khi hấp chín được phơi khô tại xã Cửa Việt, Quảng Trị. · <a href=\"https://congluan.vn/quang-tri-can-khan-truong-di-doi-hang-chuc-ho-dan-hap-ca-ra-khoi-khu-dan-cu-post339397.html\" target=\"_blank\" rel=\"noopener noreferrer\">Viết Hảo / Báo Nhà báo &amp; Công luận</a></figcaption></figure></div><h4>2. Lễ hội cầu ngư – Niềm tin và khát vọng của cư dân biển</h4><p>Lễ hội cầu ngư là một sinh hoạt văn hóa tín ngưỡng gắn với cộng đồng cư dân ven biển ở nhiều địa phương. Lễ hội thể hiện mong ước biển yên, trời thuận, đánh bắt thuận lợi, cuộc sống bình an và no đủ.</p><figure class=\"station-monument\"><a href=\"assets/bao-chi/tuoitre-cau-ngu-1.webp\" target=\"_blank\" rel=\"noopener noreferrer\" aria-label=\"Xem ảnh lớn: Ngư dân Gio Việt làm lễ cầu ngư trên thuyền tại cửa biển Cửa Việt.\"><img src=\"assets/bao-chi/tuoitre-cau-ngu-1.webp\" width=\"960\" height=\"640\" alt=\"Ngư dân Gio Việt làm lễ cầu ngư trên thuyền tại cửa biển Cửa Việt.\" loading=\"lazy\" decoding=\"async\" referrerpolicy=\"no-referrer\"></a><figcaption>Ngư dân Gio Việt làm lễ cầu ngư trên thuyền tại cửa biển Cửa Việt. · <a href=\"https://tuoitre.vn/le-cau-ngu-linh-thieng-giua-bien-khoi-20240402231440858.htm\" target=\"_blank\" rel=\"noopener noreferrer\">Hoàng Táo / Tuổi Trẻ</a></figcaption></figure><h4>3. Phong tục tập quán – Nét đẹp trong đời sống cộng đồng</h4><p>Cuộc sống của cư dân ven biển được gắn kết bởi nhiều phong tục và tập quán trong lao động, sinh hoạt gia đình và hoạt động cộng đồng.</p><figure class=\"station-monument\"><a href=\"assets/bao-chi/tuoitre-dong-thuyen-tat-nien.webp\" target=\"_blank\" rel=\"noopener noreferrer\" aria-label=\"Xem ảnh lớn: Các tàu cá của một tổ đội ghép lại để làm lễ tất niên ở cửa biển Cửa Việt.\"><img src=\"assets/bao-chi/tuoitre-dong-thuyen-tat-nien.webp\" width=\"960\" height=\"640\" alt=\"Các tàu cá của một tổ đội ghép lại để làm lễ tất niên ở cửa biển Cửa Việt.\" loading=\"lazy\" decoding=\"async\" referrerpolicy=\"no-referrer\"></a><figcaption>Các tàu cá của một tổ đội ghép lại để làm lễ tất niên ở cửa biển Cửa Việt. · <a href=\"https://tuoitre.vn/dan-chai-dong-thuyen-cung-tat-nien-o-cua-bien-20260206151811611.htm\" target=\"_blank\" rel=\"noopener noreferrer\">Hoàng Táo / Tuổi Trẻ</a></figcaption></figure><h4>4. Tri thức dân gian – Kinh nghiệm từ biển cả</h4><p>Qua quá trình lao động, người dân tích lũy nhiều kinh nghiệm về thời tiết, gió, sóng, thủy triều, mùa vụ và hoạt động đánh bắt.</p><figure class=\"station-monument\"><a href=\"assets/bao-chi/baochinhphu-vu-ca-nam.webp\" target=\"_blank\" rel=\"noopener noreferrer\" aria-label=\"Xem ảnh lớn: Tàu cá ra khơi ở Cửa Việt vào đầu vụ cá Nam.\"><img src=\"assets/bao-chi/baochinhphu-vu-ca-nam.webp\" width=\"1620\" height=\"1080\" alt=\"Tàu cá ra khơi ở Cửa Việt vào đầu vụ cá Nam.\" loading=\"lazy\" decoding=\"async\" referrerpolicy=\"no-referrer\"></a><figcaption>Tàu cá ra khơi ở Cửa Việt vào đầu vụ cá Nam. · <a href=\"https://baochinhphu.vn/ngu-dan-quang-tri-hi-vong-boi-thu-vu-ca-nam-102236711.htm\" target=\"_blank\" rel=\"noopener noreferrer\">Minh Trang / Báo Điện tử Chính phủ</a></figcaption></figure><h4>5. Ẩm thực làng biển – Hương vị quê hương</h4><p>Từ hải sản tươi ngon, cá trích nướng thơm lừng, bún hến Mai Xá dân dã đến nước mắm truyền thống đậm đà, ẩm thực Cửa Việt mang đậm dấu ấn của vùng cửa sông ven biển. Mỗi món ăn không chỉ kết tinh từ sự cần cù, khéo léo của người dân mà còn lưu giữ những ký ức thân thương, góp phần làm nên bản sắc văn hóa quê hương.</p><div class=\"station-gallery station-topic-photos station-food-photos\"><figure class=\"station-monument\"><a href=\"assets/cham-4-bun-hen-mai-xa.webp\" target=\"_blank\" rel=\"noopener noreferrer\" aria-label=\"Xem ảnh lớn: Chuẩn bị bún hến Mai Xá tại lễ hội ẩm thực ở Cửa Việt năm 2023.\"><img src=\"assets/cham-4-bun-hen-mai-xa.webp\" width=\"825\" height=\"1100\" alt=\"Chuẩn bị bún hến Mai Xá tại lễ hội ẩm thực ở Cửa Việt năm 2023.\" loading=\"lazy\" decoding=\"async\"></a><figcaption>Chuẩn bị bún hến Mai Xá tại lễ hội ẩm thực ở Cửa Việt năm 2023. · <a href=\"https://commons.wikimedia.org/wiki/File:L%E1%BB%85_h%E1%BB%99i_%E1%BA%A9m_th%E1%BB%B1c_C%E1%BB%ADa_Vi%E1%BB%87t_th4n2023_%28gian_h%C3%A0ng_b%C3%BAn_h%E1%BA%BFn_Mai_X%C3%A1%29_%282%29.jpg\" target=\"_blank\" rel=\"noopener noreferrer\">Phương Huy / Wikimedia Commons</a> · <a href=\"https://creativecommons.org/licenses/by-sa/4.0/\" target=\"_blank\" rel=\"license noopener noreferrer\">CC BY-SA 4.0</a> · Ảnh thu nhỏ.</figcaption></figure><figure class=\"station-monument\"><a href=\"https://commons.wikimedia.org/wiki/File:M%C3%B3n_%C4%83n_C%E1%BB%ADa_Vi%E1%BB%87t,_T%E1%BA%BFt_2022_(m%E1%BB%B1c_h%E1%BA%A5p_g%E1%BB%ABng)_(2).jpg\" target=\"_blank\" rel=\"noopener noreferrer\" aria-label=\"Xem ảnh gốc: Mực hấp gừng, món hải sản ở Cửa Việt dịp Tết.\"><img src=\"assets/cham-4-mon-an-muc-hap-gung.webp\" width=\"960\" height=\"1280\" alt=\"Mực hấp gừng, món hải sản ở Cửa Việt dịp Tết.\" loading=\"lazy\" decoding=\"async\"></a><figcaption>Mực hấp gừng, món hải sản ở Cửa Việt dịp Tết. · <a href=\"https://commons.wikimedia.org/wiki/File:M%C3%B3n_%C4%83n_C%E1%BB%ADa_Vi%E1%BB%87t,_T%E1%BA%BFt_2022_(m%E1%BB%B1c_h%E1%BA%A5p_g%E1%BB%ABng)_(2).jpg\" target=\"_blank\" rel=\"noopener noreferrer\">Phương Huy / Wikimedia Commons</a> · <a href=\"https://creativecommons.org/licenses/by-sa/4.0/\" target=\"_blank\" rel=\"license noopener noreferrer\">CC BY-SA 4.0</a> · Ảnh thu nhỏ.</figcaption></figure><figure class=\"station-monument\"><a href=\"https://commons.wikimedia.org/wiki/File:M%C3%B3n_%C4%83n_C%E1%BB%ADa_Vi%E1%BB%87t,_T%E1%BA%BFt_2022_(ngh%C3%AAu_h%E1%BA%A5p_s%E1%BA%A3_n%C6%B0%E1%BB%9Bc_lai_l%C3%A1ng_trong_d%C4%A9a)_(1).jpg\" target=\"_blank\" rel=\"noopener noreferrer\" aria-label=\"Xem ảnh gốc: Nghêu hấp sả, món hải sản ở Cửa Việt dịp Tết.\"><img src=\"assets/cham-4-mon-an-ngheu-hap-sa.webp\" width=\"960\" height=\"1077\" alt=\"Nghêu hấp sả, món hải sản ở Cửa Việt dịp Tết.\" loading=\"lazy\" decoding=\"async\"></a><figcaption>Nghêu hấp sả, món hải sản ở Cửa Việt dịp Tết. · <a href=\"https://commons.wikimedia.org/wiki/File:M%C3%B3n_%C4%83n_C%E1%BB%ADa_Vi%E1%BB%87t,_T%E1%BA%BFt_2022_(ngh%C3%AAu_h%E1%BA%A5p_s%E1%BA%A3_n%C6%B0%E1%BB%9Bc_lai_l%C3%A1ng_trong_d%C4%A9a)_(1).jpg\" target=\"_blank\" rel=\"noopener noreferrer\">Phương Huy / Wikimedia Commons</a> · <a href=\"https://creativecommons.org/licenses/by-sa/4.0/\" target=\"_blank\" rel=\"license noopener noreferrer\">CC BY-SA 4.0</a> · Ảnh thu nhỏ.</figcaption></figure><figure class=\"station-monument\" data-original-caption><a href=\"assets/cham-4-doi-song/khong-gian-sky-garden-cua-viet.webp\" target=\"_blank\" rel=\"noopener noreferrer\"><img src=\"assets/cham-4-doi-song/khong-gian-sky-garden-cua-viet.webp\" width=\"650\" height=\"488\" alt=\"Không gian ăn uống ven biển tại Sky Garden Cửa Việt.\" loading=\"lazy\" decoding=\"async\"></a><figcaption>Không gian ăn uống ven biển tại Sky Garden Cửa Việt.<small class=\"photo-reference\"><a href=\"https://www.google.com.vn/travel/hotels/entity/CgsI7-buz5Dwhd2LARAB\" target=\"_blank\" rel=\"noopener noreferrer\">Ảnh địa điểm trên Google Travel</a></small></figcaption></figure><figure class=\"station-monument\" data-original-caption><a href=\"assets/cham-4-doi-song/ca-nuong-than-hong-cua-viet.webp\" target=\"_blank\" rel=\"noopener noreferrer\"><img src=\"assets/cham-4-doi-song/ca-nuong-than-hong-cua-viet.webp\" width=\"850\" height=\"478\" alt=\"Cá nướng trên bếp than hồng ở xã Cửa Việt.\" loading=\"lazy\" decoding=\"async\"></a><figcaption>Cá nướng trên bếp than hồng ở xã Cửa Việt.<small class=\"photo-reference\"><a href=\"https://danviet.vn/lam-thom-ca-la-nghe-gi-o-vung-bien-nay-cua-quang-tri-dan-ngoi-xuong-dung-len-la-co-bac-mang-ve-d1402245.html\" target=\"_blank\" rel=\"noopener noreferrer\">Ngọc Vũ / Dân Việt</a></small></figcaption></figure><figure class=\"station-monument\" data-original-caption><a href=\"assets/cham-4-doi-song/hai-san-chan-cau-cua-viet.webp\" target=\"_blank\" rel=\"noopener noreferrer\"><img src=\"assets/cham-4-doi-song/hai-san-chan-cau-cua-viet.webp\" width=\"850\" height=\"566\" alt=\"Các món hải sản tại quán Chân Cầu Cửa Việt.\" loading=\"lazy\" decoding=\"async\"></a><figcaption>Các món hải sản tại quán Chân Cầu Cửa Việt.<small class=\"photo-reference\"><a href=\"https://sovaba.travel/blog/bai-viet-top-8-nha-hang-hai-san-bien-cua-viet-ngon-gia-re\" target=\"_blank\" rel=\"noopener noreferrer\">Sovaba Travel</a></small></figcaption></figure></div><h4>6. Văn hóa tri ân – Trao truyền ký ức quê hương</h4><p>Cửa Việt – vùng đất giàu truyền thống cách mạng, nơi ghi dấu những năm tháng đấu tranh kiên cường, bất khuất của quân và dân trong sự nghiệp đấu tranh giải phóng dân tộc, thống nhất đất nước. Trải qua những thăng trầm của lịch sử, đạo lý “Uống nước nhớ nguồn”, “Đền ơn đáp nghĩa” đã trở thành nét đẹp văn hóa, được các thế hệ cán bộ và nhân dân địa phương trân trọng, gìn giữ và phát huy.</p><p>Sự quan tâm của lãnh đạo Đảng, Nhà nước đối với địa phương, được ghi lại qua những chuyến thăm, làm việc và thăm hỏi các Mẹ Việt Nam anh hùng, là những dấu ấn có ý nghĩa sâu sắc, thể hiện sự ghi nhận, trân trọng đối với những hy sinh, đóng góp của các thế hệ đi trước trong sự nghiệp xây dựng và bảo vệ Tổ quốc.</p><p>Tiếp nối truyền thống tốt đẹp ấy, các hoạt động dâng hương tưởng niệm, chăm sóc công trình ghi công liệt sĩ, thăm hỏi gia đình chính sách, tri ân người có công với cách mạng không chỉ mang ý nghĩa nhân văn sâu sắc mà còn là hình thức giáo dục lịch sử, bồi đắp lòng yêu nước và ý thức trách nhiệm cho thế hệ trẻ.</p><p>Từ những hình ảnh tư liệu lịch sử đến những nén hương thành kính của học sinh hôm nay, văn hóa tri ân đã trở thành sợi dây kết nối quá khứ, hiện tại và tương lai. Qua đó, những ký ức lịch sử của quê hương tiếp tục được lưu giữ, trao truyền và lan tỏa, trở thành nguồn sức mạnh tinh thần trong công cuộc xây dựng và phát triển Cửa Việt.</p><p>Tri ân là sự tiếp nối của truyền thống, trao truyền ký ức là trách nhiệm của thế hệ hôm nay đối với lịch sử và tương lai quê hương.</p><p data-tribute-message><strong>Thông điệp điểm chạm</strong><br>Gìn giữ ký ức – Tiếp nối truyền thống – Lan tỏa lòng tri ân.</p>","photos":[],"extra":[]},"6":{"html":"<p>Bạn vừa khám phá những nét đẹp văn hóa làng biển Cửa Việt. Hãy thử xem mình đã ghi nhớ được bao nhiêu nhé!</p><p>Bộ câu hỏi kiểm tra</p><p>Câu 1. Nghề nghiệp gắn bó lâu đời với cư dân ven biển Cửa Việt là gì?</p><p>A. Khai thác khoáng sản.</p><p>B. Đánh bắt và khai thác thủy sản.</p><p>C. Trồng cây công nghiệp.</p><p>D. Chăn nuôi gia súc trên núi.</p><p>Câu 2. Lễ hội cầu ngư thường thể hiện mong ước nào của cư dân ven biển?</p><p>A. Biển yên, trời thuận, đánh bắt thuận lợi và cuộc sống bình an.</p><p>B. Mở rộng diện tích đất nông nghiệp.</p><p>C. Phát triển các khu công nghiệp.</p><p>D. Tăng diện tích rừng trồng.</p><p>Câu 3. Tri thức dân gian về nghề biển chủ yếu được hình thành từ đâu?</p><p>A. Kinh nghiệm thực tế trong lao động và cuộc sống.</p><p>B. Các hoạt động vui chơi.</p><p>C. Những thông tin quảng cáo.</p><p>D. Các trò chơi trên mạng.</p><p>Câu 4. Hoạt động nào góp phần gìn giữ văn hóa làng biển?</p><p>A. Bỏ qua các phong tục truyền thống.</p><p>B. Tìm hiểu, ghi chép và tham gia các hoạt động văn hóa phù hợp.</p><p>C. Không quan tâm đến nghề truyền thống.</p><p>D. Chỉ lưu giữ những hình ảnh hiện đại.</p><p>Câu 5. Vì sao cần bảo tồn các giá trị văn hóa làng biển?</p><p>A. Vì đó là những giá trị gắn với bản sắc và đời sống cộng đồng.</p><p>B. Vì chỉ có ý nghĩa đối với người cao tuổi.</p><p>C. Vì có thể thay thế mọi hoạt động kinh tế.</p><p>D. Vì không cần thay đổi trong cuộc sống hiện đại.</p><p>Đáp án: 1B – 2A – 3A – 4B – 5A.</p>","photos":[],"extra":[]},"7":{"html":"<h3>Làng biển trong bạn – Những điều bình dị và đáng trân trọng</h3><p>Sau hành trình khám phá nhịp sống làng biển Cửa Việt, bạn hãy chia sẻ:</p><p>Điều gì khiến bạn ấn tượng nhất về đời sống của người dân vùng biển?</p><p>Bạn biết những món ăn, phong tục hoặc lễ hội nào gắn với quê hương mình?</p><p>Nếu được giới thiệu một nét đẹp văn hóa Cửa Việt với bạn bè ở nơi khác, bạn sẽ chọn điều gì?</p><p>Bạn có thể làm gì để góp phần giữ gìn những giá trị văn hóa làng biển?</p><h4>Gợi ý thông điệp</h4><p>&quot;Bạn tự hào về những nét đẹp văn hóa của quê hương Cửa Việt. Bạn mong muốn được tìm hiểu, lưu giữ và giới thiệu những giá trị ấy để văn hóa làng biển luôn được tiếp nối qua các thế hệ.&quot;</p>","photos":[],"extra":[]},"8":{"html":"","photos":[],"extra":[]}},"5":{"1":{"html":"<h3>Cửa Việt trong mắt người trẻ</h3><p>Cửa Việt – vùng biển mang vẻ đẹp tự nhiên, những dấu ấn văn hóa và tiềm năng phát triển du lịch.</p><p>Nếu giới thiệu Cửa Việt với một người bạn ở nơi khác, bạn sẽ chọn địa điểm nào đầu tiên?</p>","photos":["<figure class=\"station-yt\"><button type=\"button\" class=\"yt-facade\" data-action=\"yt-play\" data-yt=\"dxXMQmYV5es\" data-yt-title=\"Một thoáng quê hương: Biển Cửa Việt – Truyền hình Quảng Trị\" aria-label=\"Xem video 1:52 – Một thoáng quê hương: Biển Cửa Việt, của Báo và Phát thanh, Truyền hình Quảng Trị, phát qua YouTube\"><img src=\"https://i.ytimg.com/vi/dxXMQmYV5es/maxresdefault.jpg\" width=\"1280\" height=\"720\" alt=\"\" loading=\"lazy\" decoding=\"async\"><span class=\"yt-play\" aria-hidden=\"true\"></span><span class=\"yt-badge\" aria-hidden=\"true\">Xem video · 1:52</span></button><figcaption>Cổng chào và bãi biển Cửa Việt nhìn từ trên cao.</figcaption></figure>"],"extra":[]},"2":{"html":"<div class=\"station-table\"><table><tr><th>Thành phần</th><th>Nội dung hiển thị</th></tr><tr><td>Tiêu đề</td><td>THỬ ĐOÁN XEM!</td></tr><tr><td>Hình ảnh 1</td><td>Bình minh hoặc hoàng hôn trên biển Cửa Việt</td></tr><tr><td>Hình ảnh 2</td><td>Những chiếc thuyền và hoạt động của ngư dân</td></tr><tr><td>Hình ảnh 3</td><td>Không gian biển, làng quê và đời sống địa phương</td></tr><tr><td>Câu hỏi</td><td>Theo bạn, điều gì khiến Cửa Việt trở nên hấp dẫn trong mắt du khách trẻ?</td></tr></table></div>","photos":[],"extra":[]},"3":{"html":"<h3>Bãi biển qua hai góc nhìn</h3><p>Bạn nhận ra chi tiết nào thuộc về hoạt động nghề biển và chi tiết nào được dùng để giới thiệu du lịch?</p><p>Quan sát cảnh quan tự nhiên, không gian ven biển, đời sống người dân và hoạt động du lịch.</p>","photos":["<figure class=\"station-photo\"><button type=\"button\" data-action=\"station-photo\" data-key=\"5_image2\" data-caption=\"Cửa Việt trong mắt người trẻ · Hình ảnh 02\" aria-label=\"Phóng to Cửa Việt trong mắt người trẻ · Hình ảnh 02\"><img src=\"@5_image2@\" alt=\"Cửa Việt trong mắt người trẻ · Hình ảnh 02\" loading=\"lazy\"></button><figcaption>Cửa Việt trong mắt người trẻ · Hình ảnh 02</figcaption></figure>","<figure class=\"station-photo\"><button type=\"button\" data-action=\"station-photo\" data-key=\"5_image3\" data-caption=\"Cửa Việt trong mắt người trẻ · Hình ảnh 03\" aria-label=\"Phóng to Cửa Việt trong mắt người trẻ · Hình ảnh 03\"><img src=\"@5_image3@\" alt=\"Cửa Việt trong mắt người trẻ · Hình ảnh 03\" loading=\"lazy\"></button><figcaption>Cửa Việt trong mắt người trẻ · Hình ảnh 03</figcaption></figure>"],"extra":[]},"4":{"html":"<h3>Lắng nghe góc nhìn người trẻ</h3><p>Những ký ức về Cửa Việt, điểm đến yêu thích và mong muốn phát triển du lịch quê hương.</p><p>Người trẻ mong muốn Cửa Việt sẽ thay đổi như thế nào trong tương lai?</p><h4>Câu hỏi phỏng vấn gợi ý</h4><ul><li>Khi nhắc đến Cửa Việt, điều gì khiến bạn ấn tượng và tự hào nhất?</li><li>Theo bạn, những địa điểm nào ở Cửa Việt có sức hấp dẫn đối với khách du lịch, đặc biệt là giới trẻ?</li><li>Bạn thường lựa chọn những hoạt động nào khi đến biển Cửa Việt?</li><li>Theo bạn, Cửa Việt còn có những tiềm năng du lịch nào chưa được khai thác hiệu quả?</li><li>Bạn mong muốn địa phương phát triển thêm những loại hình hoặc hoạt động du lịch nào?</li><li>Người trẻ có thể làm gì để quảng bá hình ảnh Cửa Việt và góp phần bảo vệ môi trường biển?</li></ul>","photos":[],"extra":["Học sinh có thể sử dụng các câu hỏi sau:","Khi nhắc đến Cửa Việt, điều gì khiến bạn ấn tượng và tự hào nhất?","Theo bạn, những địa điểm nào ở Cửa Việt có sức hấp dẫn đối với khách du lịch, đặc biệt là giới trẻ?","Bạn thường lựa chọn những hoạt động nào khi đến biển Cửa Việt?","Theo bạn, Cửa Việt còn có những tiềm năng du lịch nào chưa được khai thác hiệu quả?","Bạn mong muốn địa phương phát triển thêm những loại hình hoặc hoạt động du lịch nào?","Người trẻ có thể làm gì để quảng bá hình ảnh Cửa Việt và góp phần bảo vệ môi trường biển?"]},"5":{"html":"<h3>Bốn không gian sáng tạo</h3><details class=\"timeline-entry\"><summary>Cửa Việt qua ống kính trẻ</summary><p>Những bức ảnh đẹp về biển, cảnh quan, con người và cuộc sống địa phương.</p><button class=\"btn btn-outline\" data-action=\"project\" data-type=\"Cửa Việt qua ống kính trẻ\">Viết ý tưởng của bạn →</button></details><details class=\"timeline-entry\"><summary>Cửa Việt qua sắc màu nghệ thuật</summary><p>Tranh vẽ, thiết kế poster, thơ, bài viết và các sáng tác về quê hương.</p><button class=\"btn btn-outline\" data-action=\"project\" data-type=\"Cửa Việt qua sắc màu nghệ thuật\">Viết ý tưởng của bạn →</button></details><details class=\"timeline-entry\"><summary>Cửa Việt – Điểm hẹn du lịch</summary><p>Ý tưởng trải nghiệm, tham quan, khám phá văn hóa, ẩm thực và du lịch biển.</p><button class=\"btn btn-outline\" data-action=\"project\" data-type=\"Cửa Việt – Điểm hẹn du lịch\">Viết ý tưởng của bạn →</button></details><details class=\"timeline-entry\"><summary>Cửa Việt xanh trong tương lai</summary><p>Ý tưởng du lịch xanh, bảo vệ môi trường và phát triển du lịch bền vững.</p><button class=\"btn btn-outline\" data-action=\"project\" data-type=\"Cửa Việt xanh trong tương lai\">Viết ý tưởng của bạn →</button></details>","photos":[],"extra":[]},"6":{"html":"<p>Học sinh trả lời 5 câu hỏi trắc nghiệm:</p><p>Thử sức cùng CHẠM 05</p><p>0/5 câu</p><p>Câu 1. Điều gì tạo nên sức hấp dẫn của Cửa Việt đối với du khách?</p><p>A. Chỉ có cảnh quan biển</p><p>B. Cảnh quan, văn hóa, con người và trải nghiệm địa phương</p><p>C. Chỉ có hoạt động đánh bắt thủy sản</p><p>D. Chỉ có các công trình xây dựng</p><p>Câu 2. Hình thức nào giúp người trẻ quảng bá hình ảnh Cửa Việt hiệu quả?</p><p>A. Chụp ảnh, làm video và chia sẻ thông tin có trách nhiệm</p><p>B. Đăng tải thông tin chưa kiểm chứng</p><p>C. Chỉ giới thiệu những nơi đông người</p><p>D. Không cần tìm hiểu địa phương</p><p>Câu 3. Sản phẩm nào thể hiện sự sáng tạo của học sinh trong quảng bá du lịch?</p><p>A. Tranh vẽ, poster, video giới thiệu địa phương</p><p>B. Bài chép nguyên văn trên Internet</p><p>C. Thông tin không có nguồn</p><p>D. Hình ảnh không liên quan</p><p>Câu 4. Phát triển du lịch bền vững cần gắn với điều gì?</p><p>A. Khai thác tài nguyên không giới hạn</p><p>B. Chỉ quan tâm đến lợi nhuận</p><p>C. Bảo vệ môi trường và gìn giữ bản sắc văn hóa</p><p>D. Tăng lượng rác thải du lịch</p><p>Câu 5. Học sinh có thể đóng góp gì cho quê hương Cửa Việt?</p><p>A. Sáng tạo sản phẩm quảng bá và tham gia bảo vệ môi trường</p><p>B. Thờ ơ với các giá trị địa phương</p><p>C. Chỉ quan tâm đến du lịch ở nơi khác</p><p>D. Không cần tìm hiểu lịch sử quê hương</p><p>Nộp câu trả lời</p>","photos":[],"extra":[]},"7":{"html":"<h3>Gửi một điều đến Cửa Việt tương lai</h3><ul><li>Điều gì ở Cửa Việt khiến bạn yêu thích và tự hào nhất?</li><li>Nếu giới thiệu Cửa Việt với bạn bè ở nơi khác, bạn sẽ kể về điều gì?</li><li>Bạn mong muốn Cửa Việt sẽ trở thành điểm đến như thế nào trong tương lai?</li><li>Bạn sẽ làm gì để góp phần xây dựng hình ảnh Cửa Việt xanh, đẹp và thân thiện?</li></ul>","photos":[],"extra":[]},"8":{"html":"","photos":[],"extra":[]}}};
const stationAssets={"3_image1": "assets/tu-lieu-32.webp", "4_image1": "https://baoquangtri.vn/file/2c97e081942a2a4401942a2ce33c0003/062026/1_18_20260607063130.jpg", "4_image2": "assets/nhip-song-ben-ca.webp", "4_image3": "assets/tu-lieu-35.webp", "4_image4": "assets/tu-lieu-36.webp", "4_image5": "assets/tu-lieu-37.webp", "4_image6": "assets/tu-lieu-38.webp", "4_image7": "assets/tu-lieu-39.webp", "4_image8": "assets/tu-lieu-40.webp", "4_image9": "assets/tu-lieu-41.webp", "4_image10": "assets/nhip-song-ben-ca.webp", "4_image11": "assets/tau-thuyen.webp", "4_image12": "assets/tu-lieu-44.webp", "4_image13": "assets/cang-ca.webp", "4_image14": "assets/cho-ca.webp", "4_image15": "assets/tu-lieu-47.webp", "4_image16": "assets/le-hoi.webp", "4_image17": "assets/le-hoi-lang-bien.webp", "5_image1": "assets/bien-cua-viet.webp", "5_image2": "assets/cua-viet-keo-luoi-rung.jpg", "5_image3": "assets/cham-2-bien-cua-viet-hien-nay.jpg"};
Object.assign(questionBanks,{"3": {"guess": [{"q": "Nguồn tư liệu nào có thể giúp chúng ta hiểu thêm về cuộc sống của người dân Cửa Việt trong quá khứ?", "options": ["Chỉ có sách giáo khoa.", "Lời kể của những người từng sống và gắn bó với địa phương.", "Chỉ có bản đồ hiện nay.", "Chỉ có những hình ảnh du lịch."], "correct": 1, "explain": "Lời kể của những người từng sống và gắn bó với địa phương."}, {"q": "Ai có thể trở thành người kể chuyện về Cửa Việt?", "options": ["Chỉ có cựu chiến binh.", "Chỉ có người cao tuổi.", "Cựu chiến binh, ngư dân, người cao tuổi và những người gắn bó với địa phương.", "Chỉ có cán bộ địa phương."], "correct": 2, "explain": "Cựu chiến binh, ngư dân, người cao tuổi và những người gắn bó với địa phương."}, {"q": "Khi phỏng vấn một nhân chứng lịch sử, học sinh cần làm gì?", "options": ["Tự ý thay đổi nội dung lời kể.", "Ghi âm, ghi hình khi chưa được đồng ý.", "Lắng nghe, đặt câu hỏi phù hợp và ghi lại trung thực lời kể.", "Chỉ ghi những nội dung mình thích."], "correct": 2, "explain": "Lắng nghe, đặt câu hỏi phù hợp và ghi lại trung thực lời kể."}, {"q": "Vì sao cần lưu giữ những câu chuyện của người dân địa phương?", "options": ["Để giải trí.", "Để bảo tồn ký ức, lịch sử và văn hóa cộng đồng.", "Để thay thế hoàn toàn sách lịch sử.", "Chỉ để đăng tải lên mạng xã hội."], "correct": 1, "explain": "Để bảo tồn ký ức, lịch sử và văn hóa cộng đồng."}, {"q": "Tư liệu nào có thể được số hóa để lưu giữ ký ức địa phương?", "options": ["Bản ghi âm, video, hình ảnh và câu chuyện được ghi chép.", "Chỉ có văn bản.", "Chỉ có hình ảnh.", "Chỉ có bản đồ."], "correct": 0, "explain": "Bản ghi âm, video, hình ảnh và câu chuyện được ghi chép."}], "memory": [{"q": "Ai có thể trở thành người kể chuyện về Cửa Việt?", "options": ["Chỉ có những người làm công tác nghiên cứu lịch sử.", "Chỉ có cán bộ địa phương.", "Những người từng sống, chiến đấu, lao động và gắn bó với Cửa Việt.", "Chỉ có học sinh."], "correct": 2, "explain": "Những người từng sống, chiến đấu, lao động và gắn bó với Cửa Việt."}, {"q": "Khi phỏng vấn người dân địa phương, học sinh cần chú ý điều gì?", "options": ["Ghi lại trung thực nội dung câu chuyện.", "Tự ý thay đổi lời kể.", "Chỉ ghi những nội dung gây chú ý.", "Không cần ghi nguồn tư liệu."], "correct": 0, "explain": "Ghi lại trung thực nội dung câu chuyện."}, {"q": "Những câu chuyện của ngư dân cao tuổi có thể giúp chúng ta tìm hiểu điều gì?", "options": ["Chỉ về hoạt động du lịch.", "Nghề biển, kinh nghiệm đi biển và đời sống cư dân ven biển.", "Chỉ về các công trình xây dựng.", "Chỉ về hoạt động thương mại."], "correct": 1, "explain": "Nghề biển, kinh nghiệm đi biển và đời sống cư dân ven biển."}, {"q": "Vì sao cần số hóa các câu chuyện của người dân?", "options": ["Để thay thế hoàn toàn việc gặp gỡ nhân chứng.", "Để lưu giữ, bảo quản và chia sẻ ký ức đến nhiều người hơn.", "Chỉ để tạo hình ảnh đẹp cho App/Web.", "Để không cần kiểm chứng thông tin."], "correct": 1, "explain": "Để lưu giữ, bảo quản và chia sẻ ký ức đến nhiều người hơn."}, {"q": "Việc lắng nghe và lưu giữ ký ức của người dân giúp học sinh điều gì?", "options": ["Chỉ biết thêm tên các nhân vật.", "Hiểu hơn về lịch sử, văn hóa và trân trọng giá trị quê hương.", "Không cần tìm hiểu các nguồn tư liệu khác.", "Chỉ ghi nhớ những câu chuyện giải trí."], "correct": 1, "explain": "Hiểu hơn về lịch sử, văn hóa và trân trọng giá trị quê hương."}]}, "4": {"guess": [{"q": "Nghề nghiệp truyền thống gắn bó lâu đời với cư dân vùng biển Cửa Việt là gì?", "options": ["Trồng cây công nghiệp.", "Đánh bắt và khai thác thủy sản.", "Trồng lúa nước quy mô lớn.", "Chăn nuôi gia súc trên núi."], "correct": 1, "explain": "Đánh bắt và khai thác thủy sản."}, {"q": "Lễ hội cầu ngư của cư dân ven biển thường thể hiện mong ước nào?", "options": ["Mùa màng bội thu.", "Mưa thuận gió hòa, biển yên, đánh bắt thuận lợi.", "Phát triển công nghiệp.", "Mở rộng diện tích đất nông nghiệp."], "correct": 1, "explain": "Mưa thuận gió hòa, biển yên, đánh bắt thuận lợi."}, {"q": "Tri thức dân gian về nghề biển thường được hình thành từ đâu?", "options": ["Kinh nghiệm thực tế được tích lũy và truyền lại qua nhiều thế hệ.", "Chỉ từ sách giáo khoa.", "Chỉ từ các thiết bị hiện đại.", "Từ những hoạt động vui chơi giải trí."], "correct": 0, "explain": "Kinh nghiệm thực tế được tích lũy và truyền lại qua nhiều thế hệ."}, {"q": "Hoạt động nào góp phần giữ gìn bản sắc văn hóa làng biển?", "options": ["Không quan tâm đến phong tục truyền thống.", "Gìn giữ nghề truyền thống, lễ hội và các giá trị văn hóa địa phương.", "Thay thế toàn bộ phong tục cũ.", "Chỉ tập trung phát triển du lịch."], "correct": 1, "explain": "Gìn giữ nghề truyền thống, lễ hội và các giá trị văn hóa địa phương."}, {"q": "Học sinh có thể góp phần bảo tồn văn hóa làng biển bằng cách nào?", "options": ["Tìm hiểu, ghi chép và giới thiệu những nét đẹp văn hóa quê hương.", "Không tham gia các hoạt động cộng đồng.", "Không quan tâm đến nghề truyền thống.", "Chỉ tìm hiểu văn hóa ở những nơi khác."], "correct": 0, "explain": "Tìm hiểu, ghi chép và giới thiệu những nét đẹp văn hóa quê hương."}], "memory": [{"q": "Nghề nghiệp gắn bó lâu đời với cư dân ven biển Cửa Việt là gì?", "options": ["Khai thác khoáng sản.", "Đánh bắt và khai thác thủy sản.", "Trồng cây công nghiệp.", "Chăn nuôi gia súc trên núi."], "correct": 1, "explain": "Đánh bắt và khai thác thủy sản."}, {"q": "Lễ hội cầu ngư thường thể hiện mong ước nào của cư dân ven biển?", "options": ["Biển yên, trời thuận, đánh bắt thuận lợi và cuộc sống bình an.", "Mở rộng diện tích đất nông nghiệp.", "Phát triển các khu công nghiệp.", "Tăng diện tích rừng trồng."], "correct": 0, "explain": "Biển yên, trời thuận, đánh bắt thuận lợi và cuộc sống bình an."}, {"q": "Tri thức dân gian về nghề biển chủ yếu được hình thành từ đâu?", "options": ["Kinh nghiệm thực tế trong lao động và cuộc sống.", "Các hoạt động vui chơi.", "Những thông tin quảng cáo.", "Các trò chơi trên mạng."], "correct": 0, "explain": "Kinh nghiệm thực tế trong lao động và cuộc sống."}, {"q": "Hoạt động nào góp phần gìn giữ văn hóa làng biển?", "options": ["Bỏ qua các phong tục truyền thống.", "Tìm hiểu, ghi chép và tham gia các hoạt động văn hóa phù hợp.", "Không quan tâm đến nghề truyền thống.", "Chỉ lưu giữ những hình ảnh hiện đại."], "correct": 1, "explain": "Tìm hiểu, ghi chép và tham gia các hoạt động văn hóa phù hợp."}, {"q": "Vì sao cần bảo tồn các giá trị văn hóa làng biển?", "options": ["Vì đó là những giá trị gắn với bản sắc và đời sống cộng đồng.", "Vì chỉ có ý nghĩa đối với người cao tuổi.", "Vì có thể thay thế mọi hoạt động kinh tế.", "Vì không cần thay đổi trong cuộc sống hiện đại."], "correct": 0, "explain": "Vì đó là những giá trị gắn với bản sắc và đời sống cộng đồng."}]}, "5": {"guess": [{"q": "Theo bạn, điều gì khiến Cửa Việt trở nên hấp dẫn trong mắt du khách trẻ?", "options": ["Cảnh quan thiên nhiên và bãi biển.", "Những câu chuyện lịch sử, văn hóa địa phương.", "Ẩm thực và cuộc sống làng biển.", "Những trải nghiệm khám phá, chụp ảnh và nghỉ dưỡng.", "Tất cả những yếu tố trên."], "correct": 4, "explain": "Tất cả những yếu tố trên."},
{
  "q": "Bạn tìm được một bức ảnh cũ có dòng chữ “Gio Hải”. Khi đưa ảnh vào bưu thiếp về Cửa Việt, bạn nên ghi chú thế nào?",
  "options": [
    "Đổi toàn bộ địa danh trong ảnh sang tên xã hiện nay.",
    "Giữ tên Gio Hải theo tư liệu, ghi nguồn và giải thích địa danh khi cần.",
    "Ghi tên bãi biển gần trường vì dễ nhận biết.",
    "Dùng ngày làm bưu thiếp làm ngày chụp ảnh."
  ],
  "correct": 1,
  "explain": "Tên địa danh trong tư liệu giúp người đọc hiểu bức ảnh trong bối cảnh lúc chụp."
},
{
  "q": "Để viết bài “Một ngày ở làng biển”, câu hỏi nào dễ gợi được một câu chuyện cụ thể từ người làm nghề cá?",
  "options": [
    "Bác có yêu biển không?",
    "Bác có đồng ý rằng nghề biển rất thú vị không?",
    "Theo bác, mọi chuyến ra khơi đều giống nhau phải không?",
    "Bác nhớ nhất chuyến biển nào, và điều gì đã xảy ra hôm đó?"
  ],
  "correct": 3,
  "explain": "Một kỷ niệm cụ thể giúp người kể nhớ lại con người, công việc và những chi tiết của chuyến biển."
},
{
  "q": "Nhóm bạn muốn giới thiệu một đoạn hát vừa ghi âm ở Cửa Việt nhưng chưa biết tên làn điệu. Bạn nên làm gì trước khi đăng?",
  "options": [
    "Hỏi lại người hát về tên và hoàn cảnh hát, rồi xin phép chia sẻ.",
    "Lấy tên lễ hội gần nhất làm tên làn điệu.",
    "Chọn tên theo một video có giai điệu gần giống.",
    "Nhờ các bạn bỏ phiếu chọn tên phù hợp nhất."
  ],
  "correct": 0,
  "explain": "Người hát có thể giúp xác định tên, hoàn cảnh diễn xướng và đồng ý cho nhóm sử dụng bản ghi."
},
{
  "q": "Lớp bạn muốn biết buổi nhặt rác ở bãi biển Cửa Việt có làm bãi sạch hơn không. Cách nào giúp kiểm tra kết quả?",
  "options": [
    "Đếm số lượt thích bài đăng của lớp.",
    "Ghi số bạn đăng ký tham gia.",
    "Đếm rác trên cùng một đoạn bãi trước và sau hoạt động.",
    "Đếm số ảnh các nhóm đã chụp trong buổi sáng."
  ],
  "correct": 2,
  "explain": "Quan sát cùng một đoạn bãi ở hai thời điểm giúp lớp so sánh trực tiếp lượng rác còn lại."
}], "memory": [{"q": "Điều gì tạo nên sức hấp dẫn của Cửa Việt đối với du khách?", "options": ["Chỉ có cảnh quan biển", "Cảnh quan, văn hóa, con người và trải nghiệm địa phương", "Chỉ có hoạt động đánh bắt thủy sản", "Chỉ có các công trình xây dựng"], "correct": 1, "explain": "Cảnh quan, văn hóa, con người và trải nghiệm địa phương."}, {"q": "Hình thức nào giúp người trẻ quảng bá hình ảnh Cửa Việt hiệu quả?", "options": ["Chụp ảnh, làm video và chia sẻ thông tin có trách nhiệm", "Đăng tải thông tin chưa kiểm chứng", "Chỉ giới thiệu những nơi đông người", "Không cần tìm hiểu địa phương"], "correct": 0, "explain": "Chụp ảnh, làm video và chia sẻ thông tin có trách nhiệm."}, {"q": "Sản phẩm nào thể hiện sự sáng tạo của học sinh trong quảng bá du lịch?", "options": ["Tranh vẽ, poster, video giới thiệu địa phương", "Bài chép nguyên văn trên Internet", "Thông tin không có nguồn", "Hình ảnh không liên quan"], "correct": 0, "explain": "Tranh vẽ, poster, video giới thiệu địa phương."}, {"q": "Phát triển du lịch bền vững cần gắn với điều gì?", "options": ["Khai thác tài nguyên không giới hạn", "Chỉ quan tâm đến lợi nhuận", "Bảo vệ môi trường và gìn giữ bản sắc văn hóa", "Tăng lượng rác thải du lịch"], "correct": 2, "explain": "Bảo vệ môi trường và gìn giữ bản sắc văn hóa."}, {"q": "Học sinh có thể đóng góp gì cho quê hương Cửa Việt?", "options": ["Sáng tạo sản phẩm quảng bá và tham gia bảo vệ môi trường", "Thờ ơ với các giá trị địa phương", "Chỉ quan tâm đến du lịch ở nơi khác", "Không cần tìm hiểu lịch sử quê hương"], "correct": 0, "explain": "Sáng tạo sản phẩm quảng bá và tham gia bảo vệ môi trường."}]}});

stationDocuments["3"]["3"].html=`<h3>Từ thuyền gỗ đến tàu vỏ thép</h3><p>Kéo thanh trượt để quan sát sự khác biệt giữa hai phương tiện đánh bắt.</p>${photoComparison(
  {"src":"assets/cham-3-wood-cv.webp","alt":"Thuyền gỗ nhỏ cùng ngư cụ bên bờ sông.","label":"THUYỀN GỖ"},
  {"src":"assets/cham-3-steel-cv.webp","alt":"Tàu cá vỏ thép tại Quảng Trị.","label":"TÀU VỎ THÉP"},
  true
)}`;
const previousStationMarkup=stepMarkup;
function documentPhotos(items){return items.join('').replace(/@([\w]+)@/g,(_,key)=>stationAssets[key]);}
function stationCompare(p) {
  const isFifth = p.id === 5;
  const pair = isFifth
    ? [{src: stationAssets['5_image2'], label: 'Góc nhìn 01'}, {src: stationAssets['5_image3'], label: 'Góc nhìn 02'}]
    : [{src: stationAssets['4_image14'], label: 'Chợ cá Cửa Việt'}, {src: stationAssets['4_image11'], label: 'Cảng cá Bắc Cửa Việt'}];
  const [first, second] = pair;
  return `<div class="compare-wrap ${isFifth ? 'compare-cham-five' : ''}" data-consolidated-caption="true"><img src="${second.src}" alt="${esc(findPhoto(second.src).caption)}"><div class="compare-top"><img src="${first.src}" alt="${esc(findPhoto(first.src).caption)}"></div><span class="compare-label">${first.label}</span><span class="compare-label right">${second.label}</span><span class="compare-handle"></span><input id="compare-range" type="range" min="0" max="100" value="50" aria-label="Kéo để so sánh hai ảnh"></div><div class="compare-help"><label for="compare-range">Kéo để quan sát</label><span id="compare-value">50%</span></div>${comparisonCaptions(first, second)}`;
}
stepMarkup=function(p){
 if(p.id<3){
  let html=previousStationMarkup(p);
  
  return html;
 }
 if(currentStep===1||currentStep===5)return bankMarkup(p,currentStep===1?'guess':'memory');
 const d=stationDocuments[p.id][currentStep+1];let content=d.html;
 if(currentStep===0){content+=stationLocationMarkup(p.id)+documentPhotos(d.photos);if(p.id===3)content+=`<figure class="station-monument"><img src="assets/cham-3-cau-cua-viet.webp" alt="Cầu Cửa Việt bắc qua sông Thạch Hãn" width="1600" height="1200" loading="lazy" decoding="async"><figcaption>Cầu Cửa Việt bắc qua sông Thạch Hãn. Ảnh do nhóm dự án cung cấp.</figcaption></figure>`;if(p.id===4)content+=`<h4>Nhịp sống ở cảng cá Nam Cửa Việt</h4><figure class="station-monument"><img src="assets/cang-ca.webp" alt="Tàu cá cập bến và người dân mua bán hải sản tại cảng cá Cửa Việt ở bờ Nam" loading="lazy" decoding="async"><figcaption>Nhịp sống buổi sớm tại cảng cá Cửa Việt, bờ Nam cửa sông Thạch Hãn. Nguồn ảnh: <a href="https://xanhx.vn/media/mot-som-mai-hoi-ha-o-cang-ca-lon-nhat-quang-tri-10719.html" target="_blank" rel="noopener noreferrer">Thiên Sơn / XANH EWEC</a>.</figcaption></figure>
   <section class="discovery-video" aria-labelledby="cham-four-reel-title">
     <h4 id="cham-four-reel-title">Thước phim về Cửa Việt</h4>
     <video poster="media/posters/cham-3-cang-ca-cua-viet.webp?v=1" controls playsinline preload="none" aria-label="Thước phim về Cửa Việt của Trần Anh Linh" style="display:block;width:100%;height:auto;border-radius:12px">
       <source src="media/cham-3-cang-ca-cua-viet.mp4?v=hd" type="video/mp4">
     </video>
     <p class="source-note">Video: Trần Anh Linh. <a href="https://www.facebook.com/reel/2998556687200340/" target="_blank" rel="noopener noreferrer">Xem Reel gốc trên Facebook</a>.</p>
   </section>`;}

 if(currentStep===2 && p.id===3) return `<div class="station-body">${content}</div>`;
 if(currentStep===2){content+=stationCompare(p);if(p.id===4){const photos=d.photos.filter(photo => !/data-key="4_image[345]"/.test(photo));if(photos.length)content+='<h4>Những hình ảnh về Cửa Việt</h4><div class="station-gallery">'+documentPhotos(photos)+'</div>';}}
 if(currentStep===3){content+=documentPhotos(d.photos)+`<div class="info-box"><p>Bạn có thể sử dụng những câu hỏi gợi mở để trò chuyện với người dân Cửa Việt. Nếu đã có video phỏng vấn được phép sử dụng, hãy chọn để xem trên thiết bị.</p></div><label class="listen-field">Chọn video của bạn<input type="file" id="interview-file" accept="video/*"></label><div id="interview-player"></div><p class="source-note">Video chỉ phát trên thiết bị này; không tải lên hay công khai. Chọn tư liệu đã được người kể đồng ý cho sử dụng.</p>`;}
 if(currentStep===4&&p.id!==4)content+='<div class="station-gallery">'+documentPhotos(d.photos)+'</div>';
 if(currentStep===6){content+=baseStepMarkup(p).replace(/<h3>.*?<\/h3>/,'');if(p.id===3||p.id===4)content=content.replace('maxlength="800"','maxlength="100"').replace('/800 ký tự','/100 ký tự');}
 if(currentStep===7){content=`<h3>Tiếp nối hành trình ký ức</h3><p>Chọn một điểm chạm để tiếp tục khám phá Cửa Việt.</p><div class="next-points">${points.filter(n=>n.id!==p.id).map(n=>`<button class="next-point" data-action="open-point" data-id="${n.id}"><span>${two(n.id)}</span><div><strong>${n.title}</strong><small>${routes[n.route].title}${state.stamps[n.id]?' · Đã nhận huy hiệu':''}</small></div>${icon('arrow')}</button>`).join('')}</div>`;if(p.id===5)content+=surveyMarkup();}
 return `<div class="station-body">${content}</div>`;
};
function surveyMarkup(){let saved={};try{saved=JSON.parse(localStorage.getItem('cham5-survey')||'{}'); const revision=localStorage.getItem('cham5-application'); if(revision) saved=JSON.parse(revision); else delete saved.q1}catch{};const prompts=['Điều bạn yêu thích nhất ở Cửa Việt là gì?','Bạn sẽ làm gì để lưu giữ một câu chuyện của quê hương?','Bạn mong muốn có những hoạt động hoặc sản phẩm du lịch nào?','Bạn sẵn sàng làm gì để quảng bá và bảo vệ quê hương?'];return `<details class="timeline-entry"><summary>Phiếu vận dụng cuối hành trình</summary><p>Ghi lại góc nhìn và một việc bạn cam kết thực hiện. Phiếu vận dụng lưu riêng trên thiết bị. Bạn có thể tải xuống để gửi cho giáo viên. Với hai phiếu khảo sát của đề tài, hãy dùng cùng một mã ẩn danh ở lần trước và lần sau trải nghiệm để ghép kết quả.</p><form id="station-survey" class="station-survey">${prompts.map((t,i)=>`<label for="survey-${i}">${i+1}. ${t}</label><textarea id="survey-${i}" name="q${i}" maxlength="1000" required>${esc(saved['q'+i]||'')}</textarea>`).join('')}<button class="btn btn-primary" type="submit">Lưu phiếu trên máy</button> <button class="btn btn-outline" type="button" data-action="survey-download">Tải phiếu (.txt)</button><p id="survey-feedback" role="status"></p></form></details>`;}
document.addEventListener('submit',e=>{if(e.target.id!=='station-survey')return;e.preventDefault();try{localStorage.setItem('cham5-application',JSON.stringify(Object.fromEntries(new FormData(e.target))));$('#survey-feedback').textContent='Đã lưu phiếu trên trình duyệt này.';}catch{$('#survey-feedback').textContent='Không thể lưu trên trình duyệt. Hãy tải phiếu để giữ lại.';}});
document.addEventListener('click',e=>{const b=e.target.closest('[data-action]');if(!b)return;if(b.dataset.action==='station-photo')showUtility('Tư liệu Chạm '+two(currentPoint),`<img class="full-photo" src="${stationAssets[b.dataset.key]}" alt="${esc(b.dataset.caption)}"><p>${esc(b.dataset.caption)}</p>`);if(b.dataset.action==='survey-download'){const form=$('#station-survey');const content='PHIẾU VẬN DỤNG CUỐI HÀNH TRÌNH\n\n'+Array.from(form.querySelectorAll('textarea')).map(t=>form.querySelector('label[for="'+t.id+'"]').textContent+'\n'+t.value).join('\n\n');const url=URL.createObjectURL(new Blob([content],{type:'text/plain;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='Phieu_van_dung_cuoi_hanh_trinh.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}});
steps[2]='Chạm qua hình ảnh';steps[3]='Nghe người thật kể';

points.find(p=>p.id===3).text=[" KHÁM PHÁ NHỮNG CÂU CHUYỆN – LƯU GIỮ HỒN QUÊ CỬA VIỆT.  Những câu chuyện được kể không chỉ giúp chúng ta hiểu về một con người mà còn mở ra bức tranh về lịch sử, văn hóa và cuộc sống của cả một cộng đồng.  Nội dung được chia thành 4 nhóm chủ đề chính:  a. Ký ức chiến tranh – Những năm tháng không thể quên  Giới thiệu những câu chuyện về chiến tranh, tình đồng đội, sự hy sinh, tinh thần kiên cường và khát vọng hòa bình của người dân Cửa Việt.  b. Ký ức nghề biển – Một đời gắn bó với sóng nước  Khám phá những câu chuyện về nghề đánh bắt thủy sản, kinh nghiệm đi biển, phương tiện đánh bắt, những chuyến ra khơi và tình yêu biển của ngư dân.  c. Ký ức làng quê – Nếp sống và tình người  Tìm hiểu về diện mạo làng quê ngày trước, cuộc sống gia đình, quan hệ xóm giềng, sinh hoạt cộng đồng và những nét đẹp trong đời sống thường ngày.  d. Ký ức văn hóa – Những giá trị được trao truyền  Khám phá những nét đẹp văn hóa truyền thống của vùng đất Cửa Việt qua phong tục, tập quán, lễ hội cầu ngư, tín ngưỡng, những câu hò, làn điệu dân ca và tri thức dân gian được người dân gìn giữ, trao truyền qua nhiều thế hệ. Qua đó, thêm hiểu, thêm yêu và trân trọng bản sắc văn hóa quê hương. "];
points.find(p=>p.id===4).text=[" KHÁM PHÁ BẢN SẮC VĂN HÓA – CẢM NHẬN HỒN QUÊ LÀNG BIỂN.  Văn hóa làng biển được hình thành từ quá trình con người thích nghi với môi trường biển, lao động sản xuất và sinh hoạt cộng đồng. Những giá trị ấy được thể hiện qua nhiều khía cạnh của cuộc sống.  1. Nghề truyền thống Cửa Việt – Giữ hồn biển quê hương  Gắn bó với biển qua bao thế hệ, người dân Cửa Việt đã hình thành và gìn giữ nhiều nghề truyền thống như đánh bắt hải sản, đan và vá lưới, làm nước mắm, chế biến và phơi khô hải sản. Mỗi nghề đều chứa đựng những kinh nghiệm dân gian quý báu, thể hiện sự cần cù, khéo léo và tình yêu biển cả của người dân địa phương.  Không chỉ tạo nguồn sinh kế, những nghề truyền thống còn lưu giữ ký ức làng biển, góp phần làm nên bản sắc văn hóa Cửa Việt và được trao truyền qua nhiều thế hệ.  Học sinh khám phá:  Các hình thức đánh bắt thủy sản.  Phương tiện và ngư cụ truyền thống.  Hoạt động ở bến cá, chợ cá.  Những kinh nghiệm được ngư dân truyền lại.  2. Lễ hội cầu ngư – Niềm tin và khát vọng của cư dân biển  Lễ hội cầu ngư là một sinh hoạt văn hóa tín ngưỡng gắn với cộng đồng cư dân ven biển ở nhiều địa phương. Lễ hội thể hiện mong ước biển yên, trời thuận, đánh bắt thuận lợi, cuộc sống bình an và no đủ.  Học sinh tìm hiểu:  Nguồn gốc và ý nghĩa lễ hội tại địa phương.  Những nghi thức và hoạt động tiêu biểu.  Vai trò của lễ hội trong đời sống cộng đồng.  Ý thức gìn giữ các giá trị văn hóa truyền thống.  3. Phong tục tập quán – Nét đẹp trong đời sống cộng đồng  Cuộc sống của cư dân ven biển được gắn kết bởi nhiều phong tục và tập quán trong lao động, sinh hoạt gia đình và hoạt động cộng đồng.  Học sinh khám phá:  Những tập quán trong lao động nghề biển.  Nếp sống và sinh hoạt gia đình.  Tinh thần tương trợ, đoàn kết trong cộng đồng.  Những phong tục được lưu giữ qua nhiều thế hệ.  4. Tri thức dân gian – Kinh nghiệm từ biển cả  Qua quá trình lao động, người dân tích lũy nhiều kinh nghiệm về thời tiết, gió, sóng, thủy triều, mùa vụ và hoạt động đánh bắt.  Học sinh tìm hiểu:  Kinh nghiệm nhận biết thời tiết khi đi biển.  Cách quan sát gió, sóng và dấu hiệu tự nhiên.  Kinh nghiệm lựa chọn thời điểm ra khơi.  Các câu ca dao, tục ngữ và câu chuyện dân gian liên quan đến biển.  5. Ẩm thực làng biển – Hương vị quê hương  Từ hải sản tươi ngon, cá trích nướng thơm lừng, bún hến Mai Xá dân dã đến nước mắm truyền thống đậm đà, ẩm thực Cửa Việt mang đậm dấu ấn của vùng cửa sông ven biển. Mỗi món ăn không chỉ kết tinh từ sự cần cù, khéo léo của người dân mà còn lưu giữ những ký ức thân thương, góp phần làm nên bản sắc văn hóa quê hương.  Học sinh khám phá:  Các loại hải sản đặc trưng.  Những món ăn truyền thống của gia đình và làng quê.  Cách chế biến, bảo quản thủy sản.  Những món ăn gắn với ký ức và sinh hoạt cộng đồng.  6. Văn hóa tri ân – Trao truyền ký ức quê hương  Cửa Việt – vùng đất giàu truyền thống cách mạng, nơi ghi dấu những năm tháng đấu tranh kiên cường, bất khuất của quân và dân trong sự nghiệp đấu tranh giải phóng dân tộc, thống nhất đất nước. Trải qua những thăng trầm của lịch sử, đạo lý “Uống nước nhớ nguồn”, “Đền ơn đáp nghĩa” đã trở thành nét đẹp văn hóa, được các thế hệ cán bộ và nhân dân địa phương trân trọng, gìn giữ và phát huy.  Sự quan tâm của lãnh đạo Đảng, Nhà nước đối với địa phương, được ghi lại qua những chuyến thăm, làm việc và thăm hỏi các Mẹ Việt Nam anh hùng, là những dấu ấn có ý nghĩa sâu sắc, thể hiện sự ghi nhận, trân trọng đối với những hy sinh, đóng góp của các thế hệ đi trước trong sự nghiệp xây dựng và bảo vệ Tổ quốc.  Tiếp nối truyền thống tốt đẹp ấy, các hoạt động dâng hương tưởng niệm, chăm sóc công trình ghi công liệt sĩ, thăm hỏi gia đình chính sách, tri ân người có công với cách mạng không chỉ mang ý nghĩa nhân văn sâu sắc mà còn là hình thức giáo dục lịch sử, bồi đắp lòng yêu nước và ý thức trách nhiệm cho thế hệ trẻ.  Từ những hình ảnh tư liệu lịch sử đến những nén hương thành kính của học sinh hôm nay, văn hóa tri ân đã trở thành sợi dây kết nối quá khứ, hiện tại và tương lai. Qua đó, những ký ức lịch sử của quê hương tiếp tục được lưu giữ, trao truyền và lan tỏa, trở thành nguồn sức mạnh tinh thần trong công cuộc xây dựng và phát triển Cửa Việt.  Tri ân là sự tiếp nối của truyền thống, trao truyền ký ức là trách nhiệm của thế hệ hôm nay đối với lịch sử và tương lai quê hương.  Gìn giữ ký ức – Tiếp nối truyền thống – Lan tỏa lòng tri ân. "];
points.find(p=>p.id===5).text=["Ở Chạm năm, bạn có thể chia sẻ hình ảnh và cảm nhận về Cửa Việt qua bốn chủ đề: góc nhìn người trẻ, sắc màu nghệ thuật, điểm hẹn du lịch và Cửa Việt xanh trong tương lai. Hãy chọn một chủ đề, tải hình ảnh phù hợp, viết chú thích để giáo viên xem xét. Nội dung sẽ được giáo viên xem xét trước khi chia sẻ công khai."];

const chamTwoToday='assets/toan-canh-cua-viet.webp';
const chamOneOriginal='assets/tu-lieu-62.webp';
const chamOneToday='assets/cham-1-toan-canh-cua-viet.webp';
embeddedImages.chamOneToday=chamOneToday;points.find(p=>p.id===1).image="chamOneToday";
refresh();
embeddedImages.station1="assets/cham-1-toan-canh-cua-viet.webp";points.find(p=>p.id===1).image='station1';
embeddedImages.station2="assets/bao-chi/dai-chien-thang-ton-tao-baolaichau.webp";points.find(p=>p.id===2).image='station2';
embeddedImages.station3="assets/toan-canh-cua-viet.webp";points.find(p=>p.id===3).image='station3';
embeddedImages.station4="assets/nhip-song-ben-ca.webp";points.find(p=>p.id===4).image='station4';
embeddedImages.station5="assets/bien-cua-viet.webp";points.find(p=>p.id===5).image='station5';
refresh();

/* Nội dung theo góp ý giáo viên: không nhắc "tuyến" trong phần giới thiệu
 * và nhãn các Chạm. Giữ nguyên bộ lọc chủ đề và hoạt động tương tác.
 * Chỉnh văn bản từ bản phục hồi nếu trang chủ vẫn được lấy từ snapshot cũ.
 */
function applyTeacherTextCorrections() {
  document.title = 'CHẠM CỬA VIỆT — Khám phá lịch sử, văn hóa và con người';
  const description = document.querySelector('meta[name="description"]');
  if (description) description.content = 'Khám phá lịch sử, văn hóa và con người Cửa Việt qua 5 điểm chạm tương tác, hình ảnh và những câu chuyện quê hương.';
  document.querySelectorAll('.brand small').forEach(el => {
    if (/nơi ký ức gặp đại dương/i.test(el.textContent || '')) el.remove();
  });
  document.querySelectorAll('.cover-subtitle').forEach(el => {
    if (/nơi ký ức gặp đại dương/i.test(el.textContent || '')) el.remove();
  });
  const heroDetails = document.querySelector('.hero-detail');
  if (heroDetails) {
    Array.from(heroDetails.children).forEach(el => {
      if (/3 tuyến/i.test(el.textContent || '') || el.tagName === 'I') el.remove();
    });
  }
  // Theo góp ý: bỏ cả cụm ba tuyến trên trang chủ, đi thẳng đến năm Chạm.
  const oldRouteSection = document.querySelector('#journeys');
  if (oldRouteSection) oldRouteSection.remove();
  document.querySelectorAll('a[href="#journeys"]').forEach(link => {
    link.setAttribute('href', '#memory-map');
    const name = (link.textContent || '').trim();
    if (name === 'Hành trình' || name === 'Hành trình khám phá') link.textContent = '5 điểm chạm';
  });
  document.querySelectorAll('.route-number').forEach(el => {
    if (/tuyến/i.test(el.textContent || '')) el.remove();
  });
  document.querySelectorAll('.route-bottom button[aria-label]').forEach(el => {
    el.setAttribute('aria-label', el.getAttribute('aria-label').replace(/khám phá tuyến/gi, 'Khám phá chủ đề'));
  });
  document.querySelectorAll('.section-intro').forEach(el => {
    const value = (el.textContent || '').trim();
    if (value === 'Mỗi tuyến dẫn đến các điểm chạm cùng chủ đề.') {
      el.textContent = 'Mỗi chủ đề mở ra một góc nhìn về lịch sử, con người và cảnh sắc Cửa Việt.';
    } else if (value === 'Lọc theo tuyến hoặc chọn một điểm chạm để mở câu chuyện.') {
      el.textContent = 'Chọn chủ đề hoặc một điểm chạm để mở câu chuyện.';
    }
  });
  const filters = document.querySelector('.filters[aria-label="Lọc theo tuyến"]');
  if (filters) filters.setAttribute('aria-label', 'Lọc theo chủ đề');
  document.querySelectorAll('.empty-state p, .about-accordions p').forEach(el => {
    const text = (el.textContent || '').trim();
    if (text === 'Thử một từ khóa khác hoặc xem lại tất cả các tuyến.') {
      el.textContent = 'Thử một từ khóa khác hoặc xem lại tất cả điểm chạm.';
    } else if (text === 'Ba tuyến nhóm năm chủ đề gồm cửa biển, lịch sử, người kể chuyện, làng biển và góc nhìn người trẻ.') {
      el.textContent = 'Năm điểm chạm giới thiệu cửa biển, lịch sử, người kể chuyện, làng biển và góc nhìn người trẻ.';
    }
  });
}
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', applyTeacherTextCorrections, { once: true });
} else {
  applyTeacherTextCorrections();
}
