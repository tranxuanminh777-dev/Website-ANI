
// ==========================================
// 1. HÀM GỌI API
// ==========================================

async function goiAPI(url) {

    const response = await fetch(url, {
        cache: 'no-store'
    });

    if (response.status === 401) {

        window.location.replace('/login.html');

        throw new Error(
            'Phiên đăng nhập đã hết hạn!'
        );
    }

    const data = await response.json();

    if (!response.ok) {

        throw new Error(
            data.message ||
            'Không thể tải dữ liệu!'
        );
    }

    return data;
}


// ==========================================
// 2. CÁC HÀM HỖ TRỢ
// ==========================================

function ganGiaTri(id, giaTri) {

    document.getElementById(id).textContent =
        giaTri ?? '--';
}


function dinhDangTien(soTien) {

    return new Intl.NumberFormat(
        'vi-VN',
        {
            style: 'currency',
            currency: 'VND'
        }
    ).format(Number(soTien || 0));
}


function dinhDangNgay(ngay) {

    if (!ngay) {
        return '--';
    }

    const p = String(ngay)
        .substring(0, 10)
        .split('-');

    if (p.length !== 3) {
        return '--';
    }

    return p[2] + '/' + p[1] + '/' + p[0];
}


function dinhDangGio(gio) {

    if (!gio) {
        return '--';
    }

    const ketQua = String(gio).match(
        /(?:^|T)(\d{2}:\d{2})/
    );

    return ketQua ? ketQua[1] : '--';
}


function layThoiGianVietNam() {

    const parts = new Intl.DateTimeFormat(
        'en-CA',
        {
            timeZone: 'Asia/Ho_Chi_Minh',
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
            hourCycle: 'h23'
        }
    ).formatToParts(new Date());

    const layPhan = type =>
        parts.find(p => p.type === type).value;

    return {

        ngay:
            layPhan('year') + '-' +
            layPhan('month') + '-' +
            layPhan('day'),

        gio:
            layPhan('hour') + ':' +
            layPhan('minute')

    };
}


// ==========================================
// 3. HIỂN THỊ THÔNG BÁO
// ==========================================

function hienThiLoi(id, noiDung) {

    const thongBao =
        document.getElementById(id);

    thongBao.textContent = noiDung;

    thongBao.classList.remove('d-none');
}


function anThongBao(id) {

    document.getElementById(id)
        .classList.add('d-none');
}


function hienThiDongThongBao(noiDung) {

    const tbody =
        document.getElementById('danhSachLichHoc');

    tbody.textContent = '';

    const dong = tbody.insertRow();

    const o = dong.insertCell();

    o.colSpan = 9;

    o.className = 'text-center text-muted py-3';

    o.textContent = noiDung;
}


// ==========================================
// 4. TẢI THỐNG KÊ TỔNG QUAN
// ==========================================

async function taiThongKe() {

    anThongBao('thongBaoThongKe');

    try {

        const data = await goiAPI(
            '/api/hv/thongke'
        );

        ganGiaTri(
            'tongLopHoc',
            data.TongLopHoc
        );

        ganGiaTri(
            'tongBuoiHomNay',
            data.TongBuoiHomNay
        );

        ganGiaTri(
            'tongChuaThanhToan',
            dinhDangTien(data.TongChuaThanhToan)
        );

        ganGiaTri(
            'tongKetQua',
            data.TongKetQua
        );

    } catch (error) {

        ganGiaTri('tongLopHoc', '--');

        ganGiaTri('tongBuoiHomNay', '--');

        ganGiaTri('tongChuaThanhToan', '--');

        ganGiaTri('tongKetQua', '--');

        hienThiLoi(
            'thongBaoThongKe',
            error.message
        );

        console.error(error);
    }
}


// ==========================================
// 5. LỌC LỊCH HỌC SẮP TỚI
// ==========================================

function locLichHocSapToi(danhSach) {

    const hienTai = layThoiGianVietNam();

    return danhSach.filter(lich => {

        if (
            !lich.NgayHoc ||
            !lich.GioBatDau ||
            !lich.GioKetThuc ||
            lich.TrangThai === 'Đã kết thúc'
        ) {
            return false;
        }

        const ngay = String(lich.NgayHoc)
            .substring(0, 10);

        const gioKetThuc =
            dinhDangGio(lich.GioKetThuc);

        if (ngay > hienTai.ngay) {

            return true;
        }

        if (ngay === hienTai.ngay) {

            return gioKetThuc !== '--' &&
                   gioKetThuc > hienTai.gio;
        }

        return false;

    }).sort((a, b) => {

        const ngayA = String(a.NgayHoc)
            .substring(0, 10);

        const ngayB = String(b.NgayHoc)
            .substring(0, 10);

        return ngayA.localeCompare(ngayB) ||

            dinhDangGio(a.GioBatDau)
                .localeCompare(
                    dinhDangGio(b.GioBatDau)
                ) ||

            String(a.MaCTLH)
                .localeCompare(String(b.MaCTLH));

    }).slice(0, 5);
}


// ==========================================
// 6. HIỂN THỊ TRẠNG THÁI BUỔI HỌC
// ==========================================

function taoTrangThai(lich) {

    const hienTai = layThoiGianVietNam();

    const ngay = String(lich.NgayHoc)
        .substring(0, 10);

    const gioBatDau =
        dinhDangGio(lich.GioBatDau);

    const badge = document.createElement('span');

    if (ngay === hienTai.ngay) {

        if (gioBatDau <= hienTai.gio) {

            badge.className = 'badge bg-success';

            badge.textContent = 'Đang diễn ra';

        } else {

            badge.className = 'badge bg-warning text-dark';

            badge.textContent = 'Hôm nay';
        }

    } else {

        badge.className = 'badge bg-primary';

        badge.textContent = 'Sắp diễn ra';
    }

    return badge;
}


// ==========================================
// 7. HIỂN THỊ DANH SÁCH LỊCH HỌC
// ==========================================

function themO(dong, noiDung) {

    const o = dong.insertCell();

    o.textContent = noiDung ?? '--';

    return o;
}


function hienThiLichHoc(danhSach) {

    const tbody =
        document.getElementById('danhSachLichHoc');

    tbody.textContent = '';

    if (danhSach.length === 0) {

        hienThiDongThongBao(
            'Bạn không có buổi học nào sắp diễn ra.'
        );

        return;
    }

    danhSach.forEach((lich, index) => {

        const dong = tbody.insertRow();

        themO(dong, index + 1);

        themO(dong, lich.MaLop);

        themO(dong, lich.TenLop);

        themO(
            dong,
            dinhDangNgay(lich.NgayHoc)
        );

        themO(
            dong,
            dinhDangGio(lich.GioBatDau)
        );

        themO(
            dong,
            dinhDangGio(lich.GioKetThuc)
        );

        themO(dong, lich.PhongHoc);

        themO(dong, lich.TenGiangVien);

        const oTrangThai = dong.insertCell();

        oTrangThai.appendChild(
            taoTrangThai(lich)
        );
    });
}


// ==========================================
// 8. TẢI LỊCH HỌC
// ==========================================

async function taiLichHoc() {

    anThongBao('thongBaoLichHoc');

    hienThiDongThongBao(
        'Đang tải lịch học...'
    );

    try {

        const data = await goiAPI(
            '/api/hv/lichhoc'
        );

        if (!Array.isArray(data)) {

            throw new Error(
                'Dữ liệu lịch học không hợp lệ!'
            );
        }

        const lichSapToi =
            locLichHocSapToi(data);

        hienThiLichHoc(lichSapToi);

    } catch (error) {

        hienThiLoi(
            'thongBaoLichHoc',
            error.message
        );

        hienThiDongThongBao(
            'Không thể tải lịch học!'
        );

        console.error(error);
    }
}


// ==========================================
// 9. KHỞI TẠO TRANG
// ==========================================

async function khoiTaoTrang() {

    await Promise.all([

        taiThongKe(),

        taiLichHoc()

    ]);
}


document.addEventListener(
    'DOMContentLoaded',
    khoiTaoTrang
);


window.addEventListener(
    'pageshow',
    function(event) {

        if (event.persisted) {

            khoiTaoTrang();
        }
    }
);

;(function(){
'use strict'
const one=(s,root=document)=>root.querySelector(s)
function node(tag,cls='',t=''){const e=document.createElement(tag);e.className=cls;e.textContent=t;return e}
function link(url,text,cls=''){const e=node('a',cls,text);e.href='/'+url;return e}
function btn(t,title,fn){const b=node('button','',t);b.type='button';b.title=title;b.setAttribute('aria-label',title);b.onclick=fn;return b}
const dayStr=d=>String(d||'').slice(0,10),dateOf=d=>new Date(d+'T00:00:00Z')
function offset(day,n){let d=dateOf(day);d.setUTCDate(d.getUTCDate()+n);return dayStr(d.toISOString())}
function monday(day){return offset(day,-((dateOf(day).getUTCDay()+6)%7))}
function streak(rows,today){
const days=[...new Set(rows.map(x=>x.Ngay).filter(d=>d&&d<=today))].sort()
let last='',n=0,best=0
for(const d of days){n=last&&offset(last,1)===d?n+1:1;best=Math.max(best,n);last=d}
return {best,now:last>=offset(today,-1)?n:0,active:last===today}
}
function attendance(rows,today){
const marked=rows.filter(x=>dayStr(x.NgayHoc)<=today&&['Có mặt','Vắng'].includes(x.TrangThai))
const present=marked.filter(x=>x.TrangThai==='Có mặt').length
return {present,total:marked.length,ratio:marked.length?Math.round(present*100/marked.length)+'%':'—'}
}
function progress(c,events,today,time){
let rows=events.filter(x=>x.MaLop===c.MaLop)
let count=rows.filter(x=>dayStr(x.NgayHoc)<today||(dayStr(x.NgayHoc)===today&&dinhDangGio(x.GioKetThuc)<=time)).length
return {count,total:rows.length,percent:rows.length?Math.round(100*count/rows.length):0}
}
const format=n=>Number(n).toLocaleString('vi-VN')
const metrics=[
 ['Chuỗi ngày học','fire','hocvien-lotrinh.html'],['Điểm đổi quà','star','ani-play.html#gifts'],['Chuyên cần','bullseye','hocvien-diemdanh.html'],['Xếp hạng','trophy','ani-play.html#rank']]
const makePanel=(t,url)=>{const p=node('div','hvbox'),h=node('div','hvtitle');h.append(node('h2','',t),link(url,'Xem tất cả →'));p.append(h);return p}
function calendar(p,events,today){
let active=today
const controls=node('div','hvctl'),week=node('div','hvweek'),list=node('div','hvlist'),range=node('strong')
function choose(d){active=d;paint()}
const prev=btn('‹','Tuần trước',()=>choose(offset(active,-7))),next=btn('›','Tuần sau',()=>choose(offset(active,7)))
controls.append(range,prev,btn('Hôm nay','Về hôm nay',()=>choose(today)),next)
p.append(controls,week,list)
function paint(){
 const start=monday(active),end=offset(start,6)
 range.textContent=dinhDangNgay(start).slice(0,5)+' – '+dinhDangNgay(end)
 week.replaceChildren();list.replaceChildren()
 for(let i=0;i<7;i++){
 const date=offset(start,i),b=btn(i===6?'CN':'T'+(i+2),dinhDangNgay(date),()=>choose(date))
 b.append(node('strong','',date.slice(-2)))
 b.setAttribute('aria-pressed',date===active)
 if(events.some(x=>dayStr(x.NgayHoc)===date))b.classList.add('hasLesson')
 week.append(b)}
 let selected=events.filter(x=>dayStr(x.NgayHoc)===active)
 if(!selected.length){
 list.append(node('p','','Không có lịch học ngày '+dinhDangNgay(active)+'.'))
 const closest=events.find(x=>dayStr(x.NgayHoc)>active)||events.at(-1)
 if(closest)list.append(btn('Đến buổi '+dinhDangNgay(closest.NgayHoc),'Xem buổi học',()=>choose(dayStr(closest.NgayHoc))))}
 for(const x of selected){
 const row=link('hocvien-lichhoc.html','','hvlesson'),label=node('div')
 label.append(node('strong','',x.TenLop||x.MaLop),node('small','',[x.PhongHoc,x.TenGiangVien].filter(Boolean).join(' · ')))
 row.append(node('b','',dinhDangGio(x.GioBatDau)+' – '+dinhDangGio(x.GioKetThuc)),label);list.append(row)}
}
paint()
}
async function start(){
const hero=one('.hero10'),old=one('.stat-card')?.closest('.row')
if(!hero||!old||one('.hv101'))return
const css=node('style');css.textContent="@media screen{\n.hv101{--hvborder:1px solid #e7ebf2;--hvtext:#143452}\n.hv101 .hero10{min-height:195px;margin:0 0 18px;background:linear-gradient(112deg,#fff 2%,var(--bg10) 32%,var(--light10))!important}\n.hv101 .date10{font-size:0}.hv101 .date10 i{font-size:14px;margin-right:8px}\n.hv101 .date10::after{content:attr(data-date);font-size:13px}\n.hv101 .pet10{width:49%;padding:0;gap:8px}\n.hv101 .pet10:after{content:'\u2726';color:#f9b639;top:18%;left:11%;text-shadow:140px -24px white,210px 85px #ffb43b}\n.hv101 .pet10:before{background:radial-gradient(ellipse at 35% 112%,#ffe6ee 0 25%,transparent 25.5%),radial-gradient(circle at 45% 51%,#ffffff99 0 31%,transparent 31.5%),radial-gradient(ellipse at 90% 106%,#ffffff99 0 32%,transparent 32.5%)}\n.hv101 .tag10{padding:13px 16px;border-radius:16px;white-space:nowrap}\n.hv101 .copy10{width:51%}.hv101 .actions10 a{font-size:13px;padding:11px 17px}\n.hv101 .hero10 h1{font-size:clamp(26px,2.35vw,36px);letter-spacing:-1px}.hv101 .hero10 p{font-size:14px}\n.hv101 #ani99face svg{width:clamp(122px,13vw,164px);height:auto}\n.hvstats,.hvpair{display:grid;gap:17px;margin-bottom:17px}\n.hvstats{grid-template-columns:repeat(4,minmax(0,1fr))}\n.hvpair{grid-template-columns:minmax(0,1.75fr) minmax(290px,1fr)}\n.hvbox,.hvmetric{background:white;border:var(--hvborder);border-radius:20px;box-shadow:0 4px 18px #1c346205;color:var(--hvtext)}\n.hvnew a{text-decoration:none}.hvmetric{padding:16px 18px;display:block;transition:.18s}.hvmetric:hover{color:var(--hvtext);transform:translateY(-3px);border-color:var(--a10)}\n.hvmetric>div,.hvtitle,.hvclass,.hvlesson,.hvctl{display:flex;align-items:center;gap:9px}\n.hvmetric>div{font-size:13px;color:#53617b;font-weight:500}\n.hvmetric>div>b{margin-left:auto;border-radius:50%;background:#f6f8fc;color:#75839c;width:24px;height:24px;display:grid;place-items:center}\n.hvmetric i,.hvclass i{display:grid;place-items:center;flex-shrink:0;width:38px;height:38px;border-radius:12px;font-size:19px;color:#ac43aa;background:#fbe8fa}\n.hvmetric:nth-child(2) i,.hvclass i{color:#3567ed;background:#e8efff}\n.hvmetric:nth-child(3) i{color:#814cdd;background:#f2ebff}\n.hvmetric:nth-child(4) i{color:#00856c;background:#dff9f3}\n.hvmetric>strong{font-size:clamp(22px,2.15vw,31px);letter-spacing:-.8px;display:block;margin-top:8px}\n.hvnew small{font-size:12px;color:#687892;display:block}\n.hvbox{padding:21px;min-width:0}.hvtitle{justify-content:space-between;margin-bottom:16px}.hvtitle h2,.hvother{margin:0;font-weight:700;font-size:16px;color:var(--hvtext)}\n.hvtitle a,.hvclass span{color:var(--a10);font-size:12px;font-weight:600;white-space:nowrap}\n.hvctl{margin:0 0 11px;gap:5px;flex-wrap:wrap}.hvctl strong{font-size:13px;margin-right:auto}\n.hvnew button{font:500 12px ANI10,sans-serif;background:#f5f8fc;border:1px solid transparent;color:var(--a10);border-radius:9px;padding:7px 11px}\n.hvnew button:hover,.hvnew button:focus-visible{border-color:var(--a10)}\n.hvweek{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:7px}\n.hvweek button{color:#133859;padding:9px 0 12px;font-size:12px;position:relative;border-radius:12px}\n.hvweek strong{display:block;font-size:19px;margin-top:4px}\n.hvweek button[aria-pressed=true]{color:#fff;background:var(--a10);box-shadow:0 6px 14px color-mix(in srgb,var(--a10) 20%,transparent)}\n.hvweek .hasLesson:after{content:'';position:absolute;bottom:5px;left:calc(50% - 2px);width:5px;height:5px;border-radius:50%;background:#ffb82d}\n.hvlist{margin-top:17px}.hvbox p{font-size:13px;color:#60708a;margin:10px 0}\n.hvlesson,.hvclass{padding:15px 0;color:#15395a;font-size:13px;border-bottom:var(--hvborder)}\n.hvclass:hover,.hvlesson:hover,.hvlesson b{color:var(--a10)}.hvlesson b{padding-right:10px}\n.hvclass>div{flex:1;overflow-wrap:anywhere}.hvclass:last-child,.hvlesson:last-child{border:0}\n.hvtrack{height:7px;border-radius:10px;background:#eef1f7;overflow:hidden;margin-top:9px}.hvtrack div{height:100%;background:var(--a10);border-radius:inherit}.hvclass:nth-child(even) .hvtrack div{background:#b33fac}\n.hvother{margin-top:24px}.hvother+.row{margin-top:0!important}\n@media(max-width:1240px){.hvmetric{padding:13px}.hvmetric>div{font-size:12px;gap:6px}.hvmetric>div>b{display:none}.hvpair{grid-template-columns:minmax(0,1.4fr) minmax(270px,1fr)}.hvstats,.hvpair{gap:10px}}\n@media(max-width:920px){.hvstats{grid-template-columns:repeat(2,minmax(0,1fr))}.hvpair{grid-template-columns:1fr}.hv101 .copy10,.hv101 .pet10{width:100%}.hv101 .hero10{flex-wrap:wrap}.hv101 .pet10{justify-content:center}.hv101 #ani99face svg{max-width:118px}.hvbox{padding:15px}}\n@media(max-width:520px){.hvweek{gap:3px}.hvweek button{font-size:10px}.hvweek strong{font-size:15px}.hvnew small{font-size:11px}.hvmetric i{width:27px;height:29px;font-size:15px}.hv101 .tag10{padding:9px;font-size:13px}.hv101 .tag10 small{font-size:10px}.hv101 .actions10 a{padding:9px}.hv101 .pet10:after{display:none}.hvtitle h2{font-size:14px}.hvmetric{padding:10px}.hvlesson{flex-wrap:wrap}}\n}\n";document.head.append(css)
document.body.classList.add('hv101')
const time=new Date(Date.now()+7*3600000).toISOString(),today=dayStr(time)
const root=node('div','hvnew'),stats=node('div','hvstats'),pair=node('div','hvpair')
const cards=metrics.map(([title,icon,url])=>{
 const a=link(url,'','hvmetric'),top=node('div'),value=node('strong','','…'),sub=node('small','','Đang tải')
 top.append(node('i','bi bi-'+icon),node('span','',title),node('b','','↗'));a.append(top,value,sub);stats.append(a)
 return (v,t)=>{value.textContent=v;sub.textContent=t}
})
const week=makePanel('Lịch học của bạn','hocvien-lichhoc.html'),courses=makePanel('Tiến độ khóa học','hocvien-lophoc.html')
pair.append(week,courses);root.append(stats,pair);hero.after(root)
old.before(node('h2','hvother','Thông tin học vụ'))
const shortcuts=one('.links10');if(shortcuts){shortcuts.append(link('ani-play.html#pets','Bộ sưu tập →','quick10'));root.append(shortcuts)}
const score=one('#ani99score'),hint=node('p','','Tiếp tục học cùng bạn đồng hành ANI nhé!')
if(score){score.hidden=true;score.after(hint)}
const stamp=one('.date10');if(stamp)stamp.dataset.date=stamp.textContent.replace('▣','').trim();if(stamp)stamp.prepend(node('i','bi bi-calendar3'))
const tasks=[]
function load(url,ok,fail){tasks.push(goiAPI(url).then(ok).catch(fail))}
const unavailable=i=>cards[i]('—','Chưa tải được dữ liệu')
load('/api/ani99/study-days',rows=>{
 const s=streak(rows,today)
 cards[0](s.now+' ngày','Kỷ lục '+s.best+' ngày')
 hint.textContent=s.now?(s.active?'Bạn đã học '+s.now+' ngày liên tiếp. Tiếp tục phát huy nhé!':'Học hôm nay để nối dài chuỗi '+s.now+' ngày nhé!'):'Bắt đầu chuỗi ngày học bằng một bài luyện tập nhé!'
},()=>unavailable(0))
load('/api/ani99/home',d=>{
 const x=d.score;cards[1](format(x.DiemKhaDung),'Đã tích lũy '+format(x.TongXP)+' XP')
 cards[3](Number(x.XepHang)>0?'Top '+format(x.XepHang):'—',Number(x.XepHang)>0?'Theo tổng XP tại ANI':'Chưa có thứ hạng')
},()=>{unavailable(1);unavailable(3)})
load('/api/hv/diemdanh',a=>{
 const s=a.thongKe;
 if(!s||!Array.isArray(a.danhSach))throw new Error('Du lieu diem danh khong hop le');
 const present=Number(s.TongCoMat),absent=Number(s.TongVang),total=Number(s.TongBuoiHoc),marked=present+absent;
 if(![present,absent,total].every(Number.isFinite))throw new Error('Thong ke khong hop le');
 const ratio=marked?present*100/marked:0, pct=ratio.toLocaleString('vi-VN',{maximumFractionDigits:2})+'%';
 cards[2](marked?pct:'—',marked?present+' trên '+marked+' buổi':'Chưa có điểm danh');
 const charts=node('div','hvpair'),donut=makePanel('Tỷ lệ chuyên cần','hocvien-diemdanh.html'),bars=makePanel('Tiến độ buổi học','hocvien-diemdanh.html');
 const ring=node('div');ring.style.cssText='width:150px;height:150px;border-radius:50%;margin:20px auto;display:grid;place-items:center;background:conic-gradient(var(--a10) 0 '+ratio+'%, '+(marked?'#f1a0a0':'#e8eef5')+' '+ratio+'% 100%)';
 const center=node('strong','',marked?pct:'—');center.style.cssText='width:116px;height:116px;border-radius:50%;background:white;display:grid;place-items:center;font-size:24px';ring.append(center);donut.append(ring,node('p','','Có mặt: '+present+' · Vắng: '+absent));
 const pending=Math.max(0,total-marked);
 for(const [label,value,color] of [['Có mặt',present,'var(--a10)'],['Vắng',absent,'#e47c7c'],['Chưa ghi nhận có mặt/vắng',pending,'#a9bfd9']]){
 const line=node('div');line.style.margin='18px 0';const track=node('div','hvtrack'),fill=node('div');fill.style.width=(total?100*value/total:0)+'%';fill.style.background=color;track.append(fill);line.append(node('b','',label+' · '+value),track);bars.append(line);
 }
 bars.append(node('small','','Tổng số buổi đã lên lịch: '+total));charts.append(donut,bars);pair.after(charts);
},()=>unavailable(2))
const lessons=goiAPI('/api/hv/lichhoc')
tasks.push(lessons.then(a=>calendar(week,a,today)).catch(()=>week.append(node('p','','Chưa tải được lịch. Bấm Xem tất cả để thử lại.'))))
tasks.push(Promise.all([goiAPI('/api/hv/lophoc'),lessons]).then(([classes,events])=>{
 if(!classes.length)courses.append(node('p','','Bạn chưa đăng ký lớp học.'))
 for(const c of classes.sort((a,b)=>Number(b.TrangThai==='Đang học')-Number(a.TrangThai==='Đang học'))){
 const x=progress(c,events,today,time.slice(11,16)),a=link('hocvien-lophoc.html','','hvclass'),text=node('div'),track=node('div','hvtrack'),fill=node('div')
 fill.style.width=x.percent+'%';track.append(fill)
 text.append(node('b','',c.TenKH||c.TenLop),node('small','',(c.TenLop||c.MaLop)+' · '+(x.total?x.count+'/'+x.total+' buổi đã qua':'Chưa có lịch')),track)
 a.append(node('i','bi bi-book'),text,node('span','',x.total?x.percent+'%':'—'));courses.append(a)}
}).catch(()=>courses.append(node('p','','Chưa tải được tiến độ lớp học.'))))
await Promise.all(tasks)
}
window.addEventListener('load',()=>setTimeout(start,0),{once:true})
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
})()

// ANI-STUDENT-101

;(()=>{
'use strict'
if(location.pathname!='/hocvien.html'||window.ani102)return
window.ani102=true
const dialog=document.createElement('dialog')
dialog.setAttribute('aria-labelledby','title102')
dialog.id='ani102'
dialog.innerHTML=`<style>#ani102{--ink:#2477c1;--sky:#dceeff;--sun:#fff6cf;box-sizing:border-box;position:fixed;inset:0;margin:auto;padding:0 28px;width:min(1050px,95vw);max-width:none;max-height:92dvh;border:none;border-radius:30px;background:white;color:#103352;box-shadow:0 18px 80px #0c20422b;font:inherit;overscroll-behavior:contain;scrollbar-width:thin}
#ani102::backdrop{background:#11243f55;backdrop-filter:blur(5px)}
#ani102 *{box-sizing:border-box}
#ani102 button{font:inherit;color:inherit;background:none;border:none;cursor:pointer;transition:background .15s,box-shadow .15s;padding:0}
#ani102 button:focus-visible{outline:3px solid #ffba18;outline-offset:2px}
#ani102 header,#ani102 footer{display:flex;align-items:center;justify-content:space-between;gap:10px;background:#fff;position:sticky;z-index:2}
#ani102 header{top:0;padding:23px 0 18px}
#ani102 h2{font-size:24px;font-weight:750;margin:0;color:#103352}
#ani102 .close102{font-size:29px;border-radius:50%;width:40px;height:40px;line-height:1}
#ani102 .close102:hover{background:#edf3fa}
#ani102 .layout102{display:grid;grid-template-columns:32% 1fr;gap:26px}
#ani102 aside{display:flex;align-items:center;justify-content:center;flex-direction:column;text-align:center;padding:16px 10px;border-radius:24px;background:linear-gradient(145deg,var(--sky),var(--sun));min-width:0}
#ani102 .pic102{width:min(94%,240px);aspect-ratio:1;background:radial-gradient(circle,#ffffff90 0 55%,transparent 56%);position:relative}
#ani102 .pic102:before,#ani102 .pic102:after{content:"✦";position:absolute;top:21%;left:3%;color:#ffb61f;font-size:30px}
#ani102 .pic102:after{top:69%;left:91%;font-size:23px}
#ani102 svg{display:block;max-width:100%;height:auto;margin:auto}
#ani102 aside strong{font-size:21px}
#ani102 aside p{font-size:14px;color:#536276;margin:6px 0 15px}
#ani102 aside b{display:inline-block;background:white;border-radius:35px;padding:9px 16px;font-size:15px;color:#815108}
#ani102 .tabs102{display:flex;padding:5px;border-radius:15px;background:#f1f4f9;margin-bottom:16px}
#ani102 .tabs102 button{flex:1;font-size:16px;font-weight:550;border-radius:11px;color:#526275;padding:10px 0}
#ani102 .tabs102 [aria-pressed=true]{background:#fff;color:var(--ink);box-shadow:0 3px 8px #183c6312}
#ani102 .grid102{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}
#ani102 .grid102 button{padding:9px 4px;border-radius:17px;border:1px solid #e0e6ec;line-height:1.4}
#ani102 .grid102 button:hover{border-color:var(--ink);box-shadow:0 5px 12px #1935560e}
#ani102 .grid102 [aria-pressed=true]{border-color:var(--ink);box-shadow:inset 0 0 0 1px var(--ink);background:color-mix(in srgb,var(--sky) 75%,white)}
#ani102 .grid102 button div{border-radius:12px;margin-bottom:3px}
#ani102 .grid102 b,#ani102 small{display:block;font-size:14px}
#ani102 small{color:#59697c;font-size:12px;margin-top:2px}
#ani102 footer{bottom:0;margin-top:18px;padding:13px 0 18px;border-top:1px solid #e6ebf2;color:#526275;font-size:14px}
#ani102 .save102{background:var(--ink);padding:11px 19px;color:white;border-radius:12px;font-weight:650;flex-shrink:0}
#ani102 button:disabled{opacity:.55;cursor:default}
@media(max-width:850px){#ani102{padding:0 16px;border-radius:20px}#ani102 .layout102{grid-template-columns:1fr;gap:14px}#ani102 aside{flex-direction:row;gap:12px;text-align:left;padding:8px}#ani102 .pic102{width:105px;flex-shrink:0}#ani102 aside p{margin:1px 0 5px;font-size:12px}#ani102 aside b{padding:4px 9px;font-size:13px}#ani102 header{padding:10px 0}#ani102 h2{font-size:20px}#ani102 .tabs102 button{font-size:14px}#ani102 footer{font-size:12px;flex-wrap:wrap;padding:10px 0}#ani102 .save102{padding:9px 14px}#ani102 .grid102{gap:6px;grid-template-columns:repeat(3,minmax(0,1fr))}#ani102 .grid102 b{font-size:12px}#ani102 small{font-size:11px}#ani102 .grid102 svg{width:58px}}
@media(max-width:380px){#ani102 .grid102{grid-template-columns:repeat(2,minmax(0,1fr))}}
</style>
<header><h2 id="title102">Bạn đồng hành ANI</h2><button aria-label="Đóng" class="close102">×</button></header>
<div class="layout102"><aside><div class="pic102"></div><div class="desc102"><strong></strong><p></p><b></b></div></aside>
<section><div class="tabs102"></div><div class="grid102"></div></section></div>
<footer><span role="status"></span><button class="save102"></button></footer>`
document.body.append(dialog)
const $=s=>dialog.querySelector(s),tabs=['Linh vật','Phụ kiện','Giao diện'],fmt=n=>Number(n).toLocaleString('vi-VN')+' điểm'
const palette={'ANI cổ điển':['#2477c1','#dceeff','#fff6cf'],'Đại dương':['#007894','#d4f5ff','#a0eee4'],'Rừng xanh':['#08745d','#ddf7ea','#e6f7bf'],'Vũ trụ':['#7651b6','#e7ddff','#ffe0f0']}
let tab,items,points,selected,busy=false,stale=false,previous
const status=$('footer span'),save=$('.save102'),grid=$('.grid102')
const button=t=>{let b=document.createElement('button');b.type='button';b.textContent=t;return b}
const active=()=>items.filter(x=>x.DangSuDung)
const extras=a=>a.filter(x=>x.LoaiVP===tabs[1])
const color=a=>a.find(x=>x.ViTri===tabs[2])?.TenVP||'ANI cổ điển'
const theme=a=>window.dispatchEvent(new CustomEvent('ani10-theme',{detail:a}))
const preview=x=>x.clear?active().filter(i=>i.LoaiVP!==tabs[1]):[...active().filter(i=>i.ViTri!==x.ViTri),{...x,DangSuDung:true}]
function show(a){
 const {name}=ANI99.style(a),c=color(a),[ink,sky,sun]=palette[c]||palette['ANI cổ điển']
 for(const [k,v] of Object.entries({ink,sky,sun}))dialog.style.setProperty('--'+k,v)
 $('.pic102').innerHTML=ANI99.draw(name,a,240)
 $('aside strong').textContent=name
 $('aside p').textContent=(extras(a).map(x=>x.TenVP).join(' + ')||'Không đeo')+' · '+c
 $('aside b').textContent='★ '+fmt(points)
 theme(a)
}
function sync(){
 const a=active(),{name}=ANI99.style(a),set=(s,t)=>{let n=document.querySelector(s);if(n)n.textContent=t}
 const face=document.querySelector('#ani99face')
 if(face)face.innerHTML=ANI99.draw(name,a,146)
 set('#name10',name+' ✧');set('.hvmetric:nth-child(2) strong',Number(points).toLocaleString('vi-VN'))
 const root=document.querySelector('#ani-chat911')?.shadowRoot
 if(root)for(const [s,t,size] of [['#launch span','#launch b',78],['header span','strong',52]]){
 const n=root.querySelector(s),l=root.querySelector(t)
 if(n)n.innerHTML=ANI99.draw(name,a,size)
 if(l)l.textContent=(size===78?'Hỏi ':'')+name
 }
 theme(a)
}
function pick(x,b){
 if(busy||stale)return
 selected=x
 for(const el of grid.children)el.setAttribute('aria-pressed',String(b===el))
 show(preview(x))
 const price=x.DangSuDung==null&&!x.clear?Number(x.DiemMoKhoa):0
 save.disabled=price>points||!!x.DangSuDung
 save.textContent=x.DangSuDung?'Đang dùng':price?'Mở khóa · '+fmt(price):x.clear?'Tháo phụ kiện':'Sử dụng'
 status.textContent=x.DangSuDung?'Đang sử dụng '+x.TenVP:price>points?'Còn thiếu '+fmt(price-points):'Xem thử · '+x.TenVP
}
function render(message='Chọn một mẫu để xem thử'){
 selected=null;save.disabled=true;save.textContent='Sử dụng';status.textContent=message
 show(active())
 Array.from($('.tabs102').children).forEach((b,i)=>b.setAttribute('aria-pressed',String(tab===i)))
 const list=items.filter(x=>x.LoaiVP===tabs[tab])
 if(tab===1)list.unshift({clear:true,TenVP:'Không đeo',DangSuDung:!extras(active()).length})
 grid.replaceChildren()
 for(const x of list){
 const b=button(''),art=document.createElement('div'),label=document.createElement('b'),sub=document.createElement('small')
 const a=preview(x),{name}=ANI99.style(a)
 art.innerHTML=ANI99.draw(name,a,78)
 if(tab===2){
 const [ink,sky,sun]=palette[x.TenVP]||palette['ANI cổ điển']
 art.style.background='linear-gradient(125deg,'+sky+','+sun+')';art.style.borderBottom='4px solid '+ink
 }
 label.textContent=x.TenVP
 sub.textContent=x.DangSuDung?'Đang dùng':x.clear?'Tháo tất cả':x.DangSuDung!=null?'Đã sở hữu':Number(x.DiemMoKhoa)?fmt(x.DiemMoKhoa):x.MoTa||'Miễn phí'
 b.setAttribute('aria-pressed',String(!!x.DangSuDung));b.append(art,label,sub);b.onclick=()=>pick(x,b);grid.append(b)
 }
 if(!list.length)status.textContent='Chưa có vật phẩm trong mục này.'
}
tabs.forEach((t,i)=>{const b=button(t);b.onclick=()=>{if(!busy&&!stale){tab=i;render()}};$('.tabs102').append(b)})
async function api(path,payload){
 const r=await fetch('/api/ani99/'+path,{cache:'no-store',signal:AbortSignal.timeout(12000),...(payload?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)}:{})})
 const d=await r.json()
 if(!r.ok)throw Error(d.message||'Không tải được bộ sưu tập.')
 return d
}
async function refresh(msg){
 const d=await api('home')
 items=d.items;points=Number(d.score.DiemKhaDung);stale=false
 sync();render(msg)
}
function lock(on){busy=on;$('.close102').disabled=on;dialog.setAttribute('aria-busy',String(on));if(on)save.disabled=true}
function failed(){stale=true;status.textContent='Chưa xác nhận được dữ liệu. Tải lại để kiểm tra trước khi tiếp tục.';save.textContent='Tải lại';save.disabled=false}
async function load(){
 lock(true);status.textContent='Đang tải bộ sưu tập…'
 try{await refresh()}catch{failed()}finally{lock(false)}
}
save.onclick=async()=>{
 if(busy)return
 if(stale)return load()
 const x=selected
 if(!x||x.DangSuDung)return
 const price=x.DangSuDung==null&&!x.clear?Number(x.DiemMoKhoa):0
 if(price>points||price&&!confirm('Dùng '+fmt(price)+' để mở khóa và sử dụng '+x.TenVP+'?'))return
 lock(true);status.textContent='Đang lưu…'
 let msg='Đã lưu lựa chọn của bạn.'
 try{
 if(x.clear){for(const item of extras(active()))await api('off',{item:item.MaVP,cost:0,expected:points})}
 else await api(x.DangSuDung==null?'unlock':'use',{item:x.MaVP,cost:price,expected:points})
 }catch(e){msg='Kiểm tra lại lựa chọn. '+e.message}
 try{await refresh(msg)}catch{failed()}finally{lock(false)}
}
function close(){if(!busy)dialog.close()}
$('.close102').onclick=close
dialog.oncancel=e=>{if(busy)e.preventDefault()}
dialog.onclick=e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close()}}
dialog.onclose=()=>{document.documentElement.style.overflow=previous;if(items)sync()}
document.addEventListener('click',e=>{
 const a=e.target.closest('a')
 if(!a||a.origin!==location.origin||a.pathname!='/ani-play.html'||a.hash!=='#pets'||e.ctrlKey||e.metaKey||e.shiftKey||!window.ANI99)return
 e.preventDefault()
 if(dialog.open)return
 tab=a.search.includes('theme=1')?2:0;items=null;stale=false
 grid.replaceChildren();$('.pic102').replaceChildren();for(const el of dialog.querySelectorAll('.desc102>*'))el.textContent=''
 previous=document.documentElement.style.overflow;document.documentElement.style.overflow='hidden'
 dialog.showModal();dialog.scrollTop=0;load()
},true)
})()
