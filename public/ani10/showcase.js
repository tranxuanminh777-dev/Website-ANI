const ico=(name)=>'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+icons[name].map(([tag,a])=>'<'+tag+' '+Object.entries(a).map(([k,v])=>k+'="'+v+'"').join(' ')+'/>').join('')+'</svg>'
const learners=[
['Nguyễn Hà My','IELTS 8.0','Tăng từ 6.5 lên 8.0 sau 6 tháng','My ghi âm phần nói mỗi tuần và luyện lại những câu còn ngập ngừng.'],
['Trần Gia Huy','TOEIC 925','Đạt 480 điểm phần nghe','Huy nghe lại từng đoạn hội thoại và ghi chú các cách diễn đạt tương đương.'],
['Lê Nhật Vy','Giải Nhất hùng biện','Cuộc thi tiếng Anh nội bộ ANI','Vy tự tin trình bày bằng tiếng Anh về những nét văn hóa đặc trưng của Huế.']]
const teachers=[
['Cô Nguyễn Mai Lan','IELTS 8.5 · 8 năm giảng dạy','Cô hướng dẫn cách lập dàn ý và chữa từng đoạn văn theo tiêu chí IELTS Writing.','Mỗi tuần, học viên viết lại một bài đã được góp ý để tự nhận ra lỗi lặp và cách cải thiện.'],
['Thầy Lê Quốc Anh','TOEIC 985 · 6 năm giảng dạy','Thầy giúp học viên nhận diện từ khóa và luyện nghe hội thoại công sở.','Sau mỗi bài thi thử, cả lớp phân loại lỗi theo từng phần và đặt mục tiêu cho tuần tiếp theo.'],
['Cô Trần Khánh Linh','TESOL · 7 năm giảng dạy','Cô luyện phản xạ cho học viên qua các tình huống giao tiếp đời thường.','Học viên làm việc theo cặp, đổi vai khách hàng và nhân viên để tập hỏi đáp tự nhiên.']]
const hot=[
['IELTS Foundation','BookOpen','#e4edff','#385cd5','Nền tảng','04/01/2027','12 tuần','Làm quen bốn kỹ năng IELTS, từ đọc tìm ý chính đến viết đoạn văn có lập luận.','Thứ 2, 4, 6 · 18:00 – 19:30','Dành cho người mới làm quen với cấu trúc đề IELTS. Cuối khóa có bài thi thử và nhận xét từng kỹ năng.'],
['TOEIC 650+','Headphones','#ffeddb','#c35625','Luyện thi','05/01/2027','10 tuần','Luyện nghe và đọc qua hội thoại, email và thông báo trong môi trường công việc.','Thứ 3, 5, 7 · 17:30 – 19:00','Dành cho học viên có nền tảng cơ bản và muốn luyện tốc độ làm bài qua từng phần của đề TOEIC.'],
['Tiếng Anh giao tiếp','Users','#e2f7ef','#17836b','Thực hành','09/01/2027','8 tuần','Luyện phát âm, đặt câu hỏi và trả lời tự nhiên trong những cuộc trò chuyện ngắn.','Thứ 7 và Chủ nhật · 08:00 – 09:30','Dành cho người muốn nói tự tin hơn. Mỗi buổi học tập trung vào một tình huống như đặt phòng, gọi món hay giới thiệu bản thân.']]
const portrait=i=>{
let name=(i<3?learners[i]:teachers[i-3])[0]
return '<div class="portrait hue'+i%3+'">'+name.split(' ').slice(-2).map(n=>n[0]).join('')+'</div>'}
const meta=c=>'<div class="meta">'+ico('CalendarDays')+c[5]+ico('Clock')+c[6]+'</div>'
const btn=(fn,title)=>'<button onclick="'+fn+'">'+title+ico('ArrowRight')+'</button>'
document.getElementById('hot').innerHTML=hot.map((c,i)=>'<div class="tile"><div class="poster" style="color:'+c[3]+';background:'+c[2]+'"><strong>HOT</strong>'+ico(c[1])+'<span>'+c[4]+'</span></div><div class="tileBody"><h3>'+c[0]+'</h3><p>'+c[7]+'</p>'+meta(c)+btn('course('+i+')','Xem chi tiết')+'</div></div>').join('')
document.getElementById('faculty').innerHTML=teachers.map((t,i)=>'<div class="tile">'+portrait(i+3)+'<div class="tileBody"><h3>'+t[0]+'</h3><em>'+t[1]+'</em><p>'+t[2]+'</p>'+btn('profileOf('+i+')','Xem hồ sơ')+'</div></div>').join('')
function course(i){let c=hot[i];show(c[0],'<p>'+c[9]+'</p>'+meta(c)+'<div class="courseInfo">'+c[8]+'<br>Giảng viên · '+teachers[i][0]+'</div><p>Lịch học minh họa</p><button class="primary" onclick="profileOf('+i+')">Xem giảng viên</button>')}
function profileOf(i){let t=teachers[i];show(portrait(i+3)+t[0],'<p>'+t[1]+'</p><div class="courseInfo">'+t[2]+' '+t[3]+'</div><p>Hồ sơ minh họa</p><button class="primary" onclick="course('+i+')">'+hot[i][0]+'</button>')}
let current=0
document.getElementById('people').innerHTML=learners.map((s,i)=>'<button class="person" onclick="choose('+i+')">'+portrait(i)+'<div><b>'+s[0]+'</b><span>'+s[1]+' · '+s[2]+'</span></div></button>').join('')
function choose(i){current=(i+3)%3;document.querySelectorAll('.person').forEach((b,k)=>b.setAttribute('aria-pressed',k===current));let s=learners[current];document.getElementById('spot').innerHTML='<img src="/ani10/front.webp" class="frontPhoto" alt="Mặt tiền Trung tâm Anh ngữ ANI">'+'<div class="caption"><b>'+s[0]+' · '+s[1]+'</b><span>'+s[3]+'</span></div>'}
choose(0)

window.addEventListener('message',e=>{if(e.source===parent)restart()});let slide=0
let paused=false,timer
function restart(){clearInterval(timer);if(!paused&&!document.hidden && !parent.document.body.classList.contains("auth10"))timer=setInterval(flipBanner,20000)}
function toggleSlide(){paused=!paused;let b=document.getElementById('pause');b.textContent=paused?'▶':'Ⅱ';b.setAttribute('aria-label',paused?'Tiếp tục chuyển ảnh':'Tạm dừng chuyển ảnh');restart()}
document.addEventListener('visibilitychange',restart);restart()
function flipBanner(){
restart();document.getElementById('banner').animate([{opacity:.35},{opacity:1}],450)
slide=1-slide
let b=document.getElementById('banner')
b.src=slide?'/ani10/summer.webp':'/ani10/academy.webp'
b.alt=slide?'Bật mode hè, nạp vitamin tiếng Anh cùng ANI':'Học thả ga cùng ANI Academy'
document.getElementById('counter').textContent=slide?'02 / 02':'01 / 02'}
function openPoster(i){
let img=document.querySelectorAll('.posters img')[i]
show(img.alt,'<img class="fullPoster" src="'+img.getAttribute('src')+'" alt="'+img.alt+'">')
}
