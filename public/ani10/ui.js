(()=>{
'use strict'
const $=(s,p=document)=>p.querySelector(s), all=(s,p=document)=>[...p.querySelectorAll(s)]
const el=(t,c='',s='')=>{const x=document.createElement(t);x.className=c;x.textContent=s;return x}
const link=(href,t,c='quick10')=>{let a=el('a',c,t);a.href='/'+href;return a}
const file=location.pathname.split('/').pop(),role=file.split(/[.-]/)[0],home=file===role+'.html'
const student=role==='hocvien',tags=['quanly','tuvan','thungan','giangvien','hocvien']
const colors={'ANI cổ điển':['#2477c1','#dceeff','#fff6cf'],'Đại dương':['#007894','#d4f5ff','#a0eee4'],'Rừng xanh':['#08745d','#ddf7ea','#e6f7bf'],'Vũ trụ':['#7651b6','#e7ddff','#ffe0f0']}
function theme(items){
const name=items?.find(x=>x.ViTri==='Giao diện'&&x.DangSuDung)?.TenVP||'ANI cổ điển'
const [accent,sky,sun]=colors[name]||colors['ANI cổ điển']
let html=document.documentElement
html.dataset.color10=name
for(const [k,v] of Object.entries({'--a10':accent,'--light10':sky,'--sun10':sun,'--ink':accent,'--sky':sky}))html.style.setProperty(k,v)
let bot=$('#ani-chat911');if(bot){bot.style.setProperty('--ink',accent);bot.style.setProperty('--sky',sky)}
}
const themeURL='ani-play.html?theme=1#pets'
async function apply(){
if(!student&&!['ani-play.html','ani-bookstore.html','ani-thongbao.html'].includes(file))return
try{
if(!student){let u=await fetch('/api/me',{cache:'no-store'});if(!u.ok||(await u.json()).VaiTro!=='HocVien')return}
if(file==='ani-play.html'){if(typeof D!=='undefined'&&D?.items)theme(D.items);return}
let response=await fetch('/api/ani99/home',{cache:'no-store'});if(!response.ok)return
let d=await response.json();theme(d.items)
const node=$('#ani99face')
if(node&&window.ANI99){
const {active,name}=ANI99.style(d.items)
node.innerHTML=ANI99.draw(name,active,146)
$('#name10').textContent=name+' ✧'
$('#ani99score').textContent=Number(d.score.DiemKhaDung).toLocaleString('vi-VN')+' điểm đổi quà  ·  '+Number(d.score.TongXP).toLocaleString('vi-VN')+' XP  ·  Hạng '+d.score.XepHang
}
}catch(e){console.warn('ANI • Chưa tải được chủ đề')}
}
window.addEventListener('pageshow',e=>{if(e.persisted)apply()})
window.addEventListener('ani10-theme',e=>theme(e.detail))
const shortcuts={
quanly:[['quanly-dieuhanh.html#finance','Xem tài chính'],['quanly-lophoc.html','Xem lớp học'],['ani-bookstore.html','Kho sách'],['quanly-dieuhanh.html#accounts','Tài khoản']],
tuvan:[['tuvan-dangky.html?them=1','Đăng ký học'],['tuvan-hocvien.html','Học viên'],['tuvan-lophoc.html','Lớp học'],['tuvan-dangky.html','Quản lý đăng ký']],
thungan:[['thungan-hocphi.html?thu=1','Thu học phí'],['thungan-phieuthu.html','In phiếu thu'],['thungan-taichinh.html','Báo cáo tài chính'],['thungan-taichinh.html#orders','Đơn sách'],['ani-bookstore.html','Chi nhập kho'],['ani-play.html','Giao quà']],
giangvien:[['giangvien-diemdanh.html?them=1','Điểm danh'],['giangvien-giangday.html','Giao bài & tài liệu'],['giangvien-ketquahoctap.html','Bảng điểm'],['giangvien-lichhoc.html','Lịch dạy']],
hocvien:[['ani-play.html','Luyện tập'],['ani-play.html#gifts','Đổi quà'],['hocvien-lotrinh.html','Lịch tự học'],['ani-bookstore.html','ANI Bookstore'],['hocvien-hoctap.html','Góc học tập'],['ani-play.html#rank','Xếp hạng'],['ani-thongbao.html#reviews','Đánh giá']]
}
function studentMenu(side){
const logout=$('#btnLogout',side)||$('a.logout',side);
const groups=[
['HỌC TẬP',[['hocvien.html','Tổng quan','grid'],['hocvien-khoahoc.html','Khóa học','book'],['hocvien-lichhoc.html','Lịch học','calendar3'],['hocvien-hoctap.html','Bài tập','journal-text']]],
['KHÁM PHÁ',[['ani-play.html','Luyện tập','controller'],['hocvien-ketquahoctap.html','Thành tích','trophy'],['ani-play.html#gifts','Đổi quà','gift'],['ani-bookstore.html','Nhà sách','bag'],['hocvien-hocphi.html','Học phí','wallet2'],['hocvien-diemdanh.html','Chuyên cần','calendar-check'],['ani-play.html#rank','Bảng xếp hạng','trophy']]],
['TIỆN ÍCH',[['hocvien-lotrinh.html','Lộ trình cá nhân','signpost'],['hocvien-lophoc.html','Lớp của tôi','people'],['hocvien-phieuthu.html','Lịch sử thanh toán','receipt'],['ani-thongbao.html#reviews','Đánh giá','star'],['hocvien-thongtincanhan.html','Thông tin cá nhân','person-circle']]]];
const nav=el('nav','student-nav10');nav.setAttribute('aria-label','Chức năng học viên');
for(const [heading,items] of groups){
nav.append(el('div','menu-group-title',heading));
for(const [url,name,ico] of items){
const a=link(url,'','menu-item');a.append(el('i','bi bi-'+ico),el('span','menu-text',name));
if(file===url){a.classList.add('active');a.setAttribute('aria-current','page')}
nav.append(a);
}}
for(const n of all('.menu-item,.menu-group-title,.sidebar-heading,.extra10',side))if(n!==logout&&!n.contains(logout))n.remove();
if(logout){logout.before(nav)}else side.append(nav);

}

function teacherMenu(side){
const logout=$('#btnLogout',side)||$('a.logout',side);
const nav=el('nav','teacher-nav10');nav.setAttribute('aria-label','Chức năng giảng viên');
const groups=[['KHÔNG GIAN LÀM VIỆC',[['giangvien.html','Tổng quan','grid'],['giangvien-lophoc.html','Lớp của tôi','building'],['giangvien-lichhoc.html','Lịch dạy','calendar3'],['giangvien-diemdanh.html','Điểm danh','calendar-check']]],['GIẢNG DẠY',[['giangvien-giangday.html#exams','Bài tập','journal-text'],['giangvien-giangday.html#files','Tài liệu','file-earmark-text'],['giangvien-ketquahoctap.html','Bảng điểm','clipboard-data'],['giangvien-hocvien.html','Học viên','people']]]];
for(const [heading,items] of groups){nav.append(el('div','menu-group-title',heading));for(const [url,name,ico] of items){const a=link(url,'','menu-item');a.append(el('i','bi bi-'+ico),el('span','menu-text',name));nav.append(a)}}
const homeLink=link('index.html','','menu-item teacher-home10');homeLink.append(el('i','bi bi-house-door'),el('span','menu-text','Trang chủ ANI'));nav.append(homeLink);
function active(){for(const a of all('a',nav)){const yes=a.pathname===location.pathname&&(!a.hash||a.hash===(location.hash||'#exams'));a.classList.toggle('active',yes);if(yes)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')}}active();addEventListener('hashchange',active);
for(const n of all('.menu-item,.menu-group-title,.sidebar-heading,.extra10',side))if(n!==logout&&!n.contains(logout))n.remove();
const profile=el('div','teacher-profile10'),avatar=el('span','teacher-avatar10','GV'),info=el('div'),name=el('strong','','Giảng viên');info.append(name,el('small','','Giảng viên'));profile.append(avatar,info);
const user=$('#userName');function setName(v){if(!v?.trim())return;name.textContent=v.trim();avatar.textContent=v.trim().split(/\s+/).slice(-2).map(x=>x[0]).join('').toUpperCase()}if(user){setName(user.textContent);new MutationObserver(()=>setName(user.textContent)).observe(user,{childList:true,subtree:true,characterData:true})}else fetch('/api/me',{cache:'no-store'}).then(r=>r.ok?r.json():null).then(d=>setName(d?.HoTen)).catch(()=>{});
if(logout){logout.before(nav,profile)}else side.append(nav,profile);
}

function managerMenu(side){
const logout=$('#btnLogout',side)||$('a.logout',side);
const nav=el('nav','teacher-nav10');nav.setAttribute('aria-label','Chức năng quản lý');
const groups=[['KHÔNG GIAN LÀM VIỆC',[['quanly.html','Tổng quan','grid'],['quanly-hocvien.html','Học viên','people'],['quanly-giangvien.html','Giảng viên','mortarboard'],['quanly-khoahoc.html','Khóa học','book'],['quanly-lophoc.html','Lớp học','building']]],['ĐIỀU HÀNH',[['quanly-dieuhanh.html#finance','Tài chính','wallet2'],['ani-bookstore.html','Kho sách','bookshelf'],['quanly-dieuhanh.html#tasks','Việc cần xử lý','list-check']]],['QUẢN TRỊ',[['quanly-dangky.html','Đăng ký','person-plus'],['quanly-diemdanh.html','Điểm danh','calendar-check'],['quanly-hocphi.html','Học phí','receipt'],['quanly-ketquahoctap.html','Kết quả học tập','clipboard-data'],['quanly-dieuhanh.html#accounts','Tài khoản','person-gear']]]];
for(const [heading,items] of groups){nav.append(el('div','menu-group-title',heading));for(const [url,name,ico] of items){const a=link(url,'','menu-item');a.append(el('i','bi bi-'+ico),el('span','menu-text',name));nav.append(a)}}
const homeLink=link('index.html','','menu-item teacher-home10');homeLink.append(el('i','bi bi-house-door'),el('span','menu-text','Trang chủ ANI'));nav.append(homeLink);
function active(){for(const a of all('a',nav)){const yes=a.pathname===location.pathname&&a.hash===location.hash;a.classList.toggle('active',yes);if(yes)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')}}active();addEventListener('hashchange',active);
for(const n of all('.menu-item,.menu-group-title,.sidebar-heading,.extra10',side))if(n!==logout&&!n.contains(logout))n.remove();
const profile=el('div','teacher-profile10'),avatar=el('span','teacher-avatar10','QL'),info=el('div'),name=el('strong','','Quản lý');info.append(name,el('small','','Quản lý'));profile.append(avatar,info);
const user=$('#userName');function setName(v){if(!v?.trim())return;name.textContent=v.trim();avatar.textContent=v.trim().split(/\s+/).slice(-2).map(x=>x[0]).join('').toUpperCase()}if(user){setName(user.textContent);new MutationObserver(()=>setName(user.textContent)).observe(user,{childList:true,subtree:true,characterData:true})}else fetch('/api/me',{cache:'no-store'}).then(r=>r.ok?r.json():null).then(d=>setName(d?.HoTen)).catch(()=>{});
if(logout){logout.before(nav,profile)}else side.append(nav,profile);
}

function sidebar(){
const side=$('.sidebar')
if(!side)return
const mark=$('h5',side)
if(mark){mark.textContent='ANI';mark.append(el('small','','ENGLISH CENTER'))}
if(window.ANIStaff){window.ANIStaff.sidebar(side);return}
if(student){studentMenu(side);return}
if(role==='giangvien'){teacherMenu(side);return}
if(role==='quanly'){managerMenu(side);return}
let list=el('div','extra10')
for(let [url,name] of shortcuts[role]){
if(url.includes('?new')||all('a',side).some(a=>a.getAttribute('href')?.replace(/^\//,'')===url))continue
const a=link(url,'','menu-item')
const i=el('i','bi bi-'+(url.includes('bookstore')?'book':url.includes('tasks')?'list-check':'arrow-up-right-square'))
a.append(i,el('span','menu-text',name));list.append(a)
}
if(list.children.length){list.prepend(el('div','menu-group-title','TIỆN ÍCH'));let before=$('#btnLogout',side);if(before)before.before(list);else side.append(list)}
}
function header(){
let right=$('.topbar-right')||$('.topbar')
if(!right)return
let tools=el('div','buttons10')
if(student)tools.append(link(themeURL,'◉  Màu giao diện'))
let badge=$('#ani912badge'),bell=link('ani-thongbao.html','','bell10')
bell.title='Thông báo';bell.setAttribute('aria-label','Thông báo')
bell.append(el('i','bi bi-bell'))
if(badge){let wrap=badge.parentElement.parentElement;if(wrap?.parentElement?.classList.contains('content-area'))wrap.hidden=true;bell.append(badge)}
tools.append(bell);right.insertBefore(tools,$('.ani-account',right)||null)
}
function dashboard(){
const area=$('.content-area'),title=$('.content-area > h3,.ani-report-header h3')
if(!area||!title)return
const row=el('div','links10'),hero=el('div','hero10'),text=el('div','copy10'),acts=el('div','actions10')
const date=new Intl.DateTimeFormat('vi-VN',{dateStyle:'full',timeZone:'Asia/Ho_Chi_Minh'}).format(new Date())
text.append(el('div','date10','▣　'+date[0].toUpperCase()+date.slice(1)))
const h=el('h1'),user=$('#userName')
function greet(){h.textContent=student||role==='giangvien'?'Chào '+(user?.textContent.trim()||'bạn')+'!':'Tổng quan '+({quanly:'trung tâm',tuvan:'tư vấn',thungan:'tài chính'})[role]}
greet();if(user)new MutationObserver(greet).observe(user,{childList:true,subtree:true,characterData:true})
text.append(h)
const old=$('#ani99home'),score=$('#ani99score')
if(score)text.append(score);else text.append(el('p','',({quanly:'Theo dõi lớp học, tài chính và các việc cần xử lý.',giangvien:'Lịch dạy, bài nộp và kết quả học tập của lớp.',tuvan:'Tra cứu lớp còn chỗ và đăng ký học tại trung tâm.',thungan:'Theo dõi học phí, đơn sách và các khoản chi.'})[role]))
shortcuts[role].forEach(([url,name],i)=>(i<2?acts:row).append(link(url,name+'　→')))
text.append(acts);hero.append(text)
if(old){
let a=link('ani-play.html#pets','','pet10'),name=el('b','','Bạn đồng hành');name.id='name10'
let tag=el('span','tag10');tag.append(name,el('small','','Đổi linh vật & giao diện →'))
a.append($('#ani99face'),tag);hero.append(a);old.remove()
}
title.hidden=true
if(title.nextElementSibling?.matches('p'))title.nextElementSibling.hidden=true
for(const a of all(':scope > a,:scope > div.d-flex > a',area)){
if(a.href.includes('/ani-')&&!a.href.includes('thongbao')||shortcuts[role].some(([href])=>a.href.endsWith('/'+href)))a.remove()
}
area.prepend(hero);hero.after(row);window.ANIStaff?.dashboard(hero,row);if(role!=='quanly')chart10(row);else row.hidden=true
const targets={quanly:['hocvien','giangvien','khoahoc','lophoc'],tuvan:['hocvien','lophoc','dangky','dangky'],thungan:['hocphi','phieuthu','dangky','phieuthu'],giangvien:['lophoc','hocvien','lichhoc','ketquahoctap'],hocvien:['lophoc','lichhoc','hocphi','ketquahoctap']}
all('.stat-card',area).slice(0,4).forEach((c,i)=>{
if(c.closest('a')||$('a,button',c))return
const a=link(role+'-'+targets[role][i]+'.html','↗','jump10')
a.setAttribute('aria-label','Xem '+($('h6',c)?.textContent.trim()||'chi tiết'));c.append(a)
})
}
function filters(){
const map={'hocvien':[3,6],'giangvien':[3,7,8],'khoahoc':[2,4,5],'lophoc':[2,3,6,9]},keys=map[file.split('-')[1]?.split('.')[0]]
if(role!=='quanly'||!keys)return
const body=$('tbody[id^=danhSach]');if(!body)return
const table=body.closest('table'),bar=el('div','filters10')
const fold=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replaceAll('đ','d').toLowerCase()
const q=el('input','form-control');q.type='search';q.placeholder='Lọc nhanh không dấu…';q.setAttribute('aria-label','Lọc nhanh')
bar.append(q)
const sels=keys.map(k=>{const s=el('select','form-select');s.title=table.tHead.rows[0].cells[k]?.textContent.trim()||'Lọc';s.setAttribute('aria-label',s.title);bar.append(s);return s})
const reset=el('button','btn btn-light','Xóa lọc'),count=el('span');reset.type='button';bar.append(reset,count)
;(table.closest('.table-responsive')||table).before(bar)
function refresh(update=false){
let rows=[...body.rows].filter(tr=>tr.cells.length>Math.max(...keys))
const value=(tr,k)=>tr.cells[k]?.textContent.trim()||''
if(update)sels.forEach((s,i)=>{let v=s.value;s.replaceChildren(new Option(s.title,''));for(let t of [...new Set(rows.map(tr=>value(tr,keys[i])))].filter(Boolean).sort((a,b)=>a.localeCompare(b,'vi')))s.add(new Option(t,t));if([...s.options].some(o=>o.value===v))s.value=v})
let n=0;for(const tr of rows){const yes=fold(tr.textContent).includes(fold(q.value.trim()))&&sels.every((s,i)=>!s.value||s.value===value(tr,keys[i]));tr.classList.toggle('out10',!yes);if(yes)n++}
count.textContent=n+'/'+rows.length+' dòng'
}
new MutationObserver(()=>refresh(true)).observe(body,{childList:true,subtree:true,characterData:true})
bar.oninput=()=>refresh();reset.onclick=()=>{q.value='';sels.forEach(s=>s.value='');refresh()};refresh(true)
}
async function chart10(row){
if(!['quanly','thungan'].includes(role))return
const target=$('.stat-card')?.closest('.row')||row,manager=role==='quanly'
const panel=el('div','viz10'),left=el('div'),right=el('div')
const href=manager?'quanly-dieuhanh.html#finance':'thungan-taichinh.html'
const end=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Ho_Chi_Minh'}).format(new Date())
try{
const r=await fetch((manager?'/api/quanly/tong-hop':'/api/thungan/bao-cao')+'?tuNgay=&denNgay='+end,{cache:'no-store'})
if(!r.ok)throw Error('Không tải được báo cáo')
const d=await r.json(),rows=manager?d.monthly:[],amount=n=>Number(n).toLocaleString('vi-VN')+' ₫'
const totals=manager?['HocPhi','BanSach','TongThu','TongChi'].map(k=>rows.reduce((a,b)=>a+Number(b[k]),0)):['HocPhi','BanSach','TongThu','TongChi'].map(k=>d.total[k])
left.append(el('h4','',manager?'Lượt đăng ký theo tháng':'Cơ cấu thu và chi'),el('small','','Dữ liệu đến '+end.split('-').reverse().join('/')))
const bars=el('div','bars10'),list=manager?rows.slice(-12).map(x=>[x.Thang,+x.SoDK]):totals.map((x,i)=>[['Học phí','Sách','Tổng thu','Chi'][i],+x])
const max=Math.max(1,...list.map(x=>x[1]))
for(const [name,n] of list){let a=link(href,'','item10'),b=el('i');b.style.height=(n*110/max)+'px';a.title=name+' · '+(manager?n:amount(n));a.append(el('b','',manager?n:(n/1e6).toLocaleString('vi-VN',{maximumFractionDigits:2})),b,el('small','',name));bars.append(a)}
if(!list.length)bars.textContent='Chưa có phát sinh trong kỳ.'
left.append(bars,link(href,manager?'Xem báo cáo →':'Đơn vị triệu đồng · Xem chi tiết →','more10'))
right.append(el('h4','','Tài chính'))
totals.forEach((x,i)=>{const a=link(manager?'quanly-dieuhanh.html#finance':href,'','fin10');a.append(el('span','',['Học phí','Bán sách','Tổng thu','Tổng chi'][i]),el('b','',amount(x)+'　›'));right.append(a)})
panel.append(left,right);if(window.ANIStaff)window.ANIStaff.finance(d,panel);else target.after(panel)
}catch(e){window.ANIStaff?.finance(null);console.warn('ANI • Chưa tải được biểu đồ')}
}

function boot(){
if(tags.includes(role)){
sidebar();header();if(home)dashboard();filters()
if(file==='tuvan-dangky.html'){
let b=$('#btnThem')
if(b){b.textContent='＋ Đăng ký học'
}
}
}
apply()
}
if(document.readyState==='complete')boot();else addEventListener('load',boot,{once:true})
})()

;(()=> {
const configs={

 'tuvan.html':['Tình trạng thanh toán đăng ký',[['tongDangKy','Tổng đăng ký'],['tongChuaThanhToan','Chưa thanh toán']],'lượt'],
 'thungan.html':['Tình hình thu học phí',[['tongDaThu','Đã thu'],['tongChuaThu','Chưa thu']],'đ'],
 'giangvien.html':['Quy mô giảng dạy',[['tongHocVien','Học viên']],'người'],
 'hocvien-ketquahoctap.html':['Phân bố kết quả học tập',[['tongDat','Đạt'],['tongChuaDat','Chưa đạt'],['tongChoKetQua','Chờ kết quả']],'lớp']
};
function init(){
 const cfg=configs[location.pathname.split('/').pop()];if(!cfg||document.getElementById('aniStatsChart'))return;
 const [title,items,unit]=cfg;if(items.length<2)return;
 const nodes=items.map(([id])=>document.getElementById(id));if(nodes.some(n=>!n))return;
 const anchor=nodes[0].closest('.stat-card')?.closest('.row');if(!anchor)return;
 const panel=document.createElement('section');panel.id='aniStatsChart';panel.style.cssText='background:white;border:1px solid #e2eaf3;border-radius:20px;padding:22px;margin:20px 0;color:#143452';
 const heading=document.createElement('h4');heading.textContent=title;heading.style.cssText='font-size:17px;font-weight:700;margin-bottom:18px';panel.append(heading);
 const rows=items.map(([,label],i)=>{const row=document.createElement('div'),head=document.createElement('div'),name=document.createElement('span'),value=document.createElement('strong'),track=document.createElement('div'),fill=document.createElement('div');row.style.margin='15px 0';head.style.cssText='display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;font-size:13px';name.textContent=label;head.append(name,value);track.style.cssText='height:12px;background:#edf2f7;border-radius:8px;margin-top:8px;overflow:hidden';fill.style.cssText='height:100%;border-radius:8px;background:'+['var(--a10,#2477c1)','#e7ad45','#9baec4'][i]+';width:0';track.append(fill);row.append(head,track);panel.append(row);return {value,fill}});
 const note=document.createElement('small');note.style.color='#64748b';panel.append(note);if(window.ANIStaff){const extra=document.createElement('details'),label=document.createElement('summary');extra.className='staff-extra';label.textContent=title;extra.append(label,panel);document.querySelector('.content-area').append(extra)}else anchor.after(panel);
 const draw=()=>{const raw=nodes.map(n=>n.textContent.trim()),vals=raw.map(t=>/^\d[\d.,\s]*(?:đ|₫|VND)?$/i.test(t)?Number(t.replace(/[^0-9]/g,'')):NaN),ok=vals.every(Number.isFinite),max=Math.max(1,...(ok?vals:[0]));rows.forEach((r,i)=>{r.value.textContent=ok?vals[i].toLocaleString('vi-VN')+' '+unit:'—';r.fill.style.width=ok?100*vals[i]/max+'%':'0%'});note.textContent=ok?'So sánh theo cùng đơn vị; chiều dài thanh theo giá trị lớn nhất.':'Chưa có đủ dữ liệu thống kê.'};
 const obs=new MutationObserver(draw);nodes.forEach(n=>obs.observe(n,{childList:true,subtree:true,characterData:true}));draw();
}
if(document.readyState==='complete')init();else addEventListener('load',init,{once:true});
})();
