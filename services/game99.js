'use strict';
const {randomUUID,randomInt}=require('node:crypto'),path=require('node:path');
const modes=['WORD_MATCH','WORD_SCRAMBLE','SENTENCE_BUILDER','GRAMMAR_CHALLENGE','LISTENING_CHALLENGE','VOCABULARY_QUIZ'];
const words='library:thư viện|garden:khu vườn|island:hòn đảo|passport:hộ chiếu|bridge:cây cầu|quiet:yên tĩnh|careful:cẩn thận|umbrella:cái ô|museum:bảo tàng|window:cửa sổ|journey:chuyến đi|breakfast:bữa sáng|bicycle:xe đạp|teacher:giáo viên|kitchen:nhà bếp|pencil:bút chì|mountain:ngọn núi|forest:khu rừng|butterfly:con bướm|robot:người máy|ocean:đại dương|curious:tò mò|friendly:thân thiện|rainbow:cầu vồng|bear:con gấu|village:ngôi làng|mirror:gương soi|winter:mùa đông|airport:sân bay|market:chợ'.split('|').map(s=>s.split(':'));
const sentences='I love reading books|She works at the library|My sister plays the piano|We are learning English|He has a blue bike|Can you help me|They live near the river|Where is your school|I would like some tea|How old are you|The cat is sleeping|We enjoy playing football|He likes chocolate ice cream|My friends are very kind|I have two brothers|When does class start|She wants to be a doctor|The children are playing outside|This book is mine|My mother loves flowers'.split('|');
const grammar=['I ___ a student.|am|is|are|be','She ___ not like tea.|does|do|doing|done','We ___ at home yesterday.|were|was|are|be','This bag belongs to ___.|me|my|mine|I','I saw ___ elephant.|an|a|many|two','There is ___ milk left.|some|many|a|few'].map(s=>{const [NoiDung,LuaChonA,LuaChonB,LuaChonC,LuaChonD]=s.split('|');return {NoiDung,LuaChonA,LuaChonB,LuaChonC,LuaChonD,DapAnDung:'A'}});
function check(ok,message='Dữ liệu chưa hợp lệ.',status=400){if(!ok)throw Object.assign(Error(message),{ani99:status})}
function mix(source){
 const a=[...source];for(let i=a.length-1;i>0;i--){const j=randomInt(i+1);[a[i],a[j]]=[a[j],a[i]]}return a
}
function scrambled(a){const x=mix(a);if(x.join('|')===a.join('|'))x.push(x.shift());return x}
const bank=`SELECT ChuDe,NoiDung,LuaChonA,LuaChonB,LuaChonC,LuaChonD,DapAnDung,GiaiThich FROM dbo.CAUHOI
 WHERE DungChoTroChoi=1 AND DangSuDung=1 AND LoaiCau=N'Trắc nghiệm' AND MaCH BETWEEN 'GMC001' AND 'GMC020'`;
function make(mode,rows=[]){
 check(modes.includes(mode));
 const k=modes.indexOf(mode);
 if(k===2)return mix(sentences).slice(0,10).map(answer=>({prompt:'Xếp các từ thành câu',parts:scrambled(answer.split(' ')),answer}));
 if(k===3||k===5){
 const list=rows.filter(x=>(x.ChuDe==='Grammar')===(k===3));if(k===3)list.push(...grammar);
 check(list.length>=10,'Thiếu câu hỏi mẫu GMC001–GMC020.',409);
 return mix(list).slice(0,10).map(x=>({prompt:x.NoiDung,choices:mix([... 'ABCD'].map(c=>x['LuaChon'+c])),answer:x['LuaChon'+x.DapAnDung.trim()],why:x.GiaiThich}))
 }
 return mix(words).slice(0,10).map(([en,vi])=>k===1?{prompt:'Ghép chữ · '+vi,parts:scrambled([...en]),answer:en}:{prompt:k===4?'Nghe và chọn nghĩa':en,audio:k===4?en:undefined,choices:mix([vi,...mix(words.filter(x=>x[0]!==en)).slice(0,3).map(x=>x[1])]),answer:vi})
}
const visible=({prompt,choices,parts,audio})=>({prompt,choices,parts,audio});
async function query(sql,params,q){
 const req=new sql.Request();
 for(const [k,v] of Object.entries(params))req.input(k,typeof v==='number'?sql.Int:['why'].includes(k)?sql.NVarChar(200):sql.VarChar(100),v);
 return (await req.query(q)).recordset||[];
}
const balance='SELECT DiemKhaDung,TongXP,XepHang FROM dbo.vw_DiemVaXepHang WHERE MaHV=@hv';
const items=`SELECT v.MaVP,v.TenVP,v.ViTri,v.LoaiVP,v.DiemMoKhoa,v.MoTa,h.DangSuDung FROM dbo.VATPHAM v LEFT JOIN dbo.VATPHAMHOCVIEN h ON h.MaVP=v.MaVP AND h.MaHV=@hv WHERE v.DangMo=1 ORDER BY v.MaVP`;
const slips=`SELECT TOP(100) CONVERT(varchar(20),p.MaDoi) AS Phieu,p.MaHV,q.TenQua,p.SoLuong,p.DiemMoiQua,p.TrangThai,CONVERT(char(16),p.NgayDoi,120) AS Ngay
 FROM dbo.PHIEUDOIQUA p JOIN dbo.QUATANG q ON q.MaQua=p.MaQua WHERE `;
async function data(sql,hv,mini=false){
 if(!hv)return {staff:true,slips:await query(sql,{},slips+"p.TrangThai=N'Chờ nhận' ORDER BY p.MaDoi")};
 const get=q=>query(sql,{hv},q),[score]=await get(balance);
 check(score,'Chưa tìm thấy học viên.',403);
 const d={score,items:await get(items)};
 if(mini)return d;
 d.gifts=await get('SELECT MaQua,TenQua,MoTa,DiemCan,SoLuongTon FROM dbo.QUATANG WHERE DangMoDoi=1 ORDER BY DiemCan,MaQua');
 d.slips=await get(slips+'p.MaHV=@hv ORDER BY p.MaDoi DESC');
 d.history=await get('SELECT TOP(40) CONVERT(char(16),ThoiGian,120) Ngay,BienDongDiem,XPCong,LyDo FROM dbo.LICHSUDIEM WHERE MaHV=@hv ORDER BY MaLS DESC');
 d.top=await get('SELECT TOP(10) x.XepHang,x.TongXP,CASE WHEN x.MaHV=@hv THEN 1 ELSE 0 END LaBan,CASE WHEN x.MaHV=@hv THEN h.HoTen ELSE NULL END TenHienThi FROM dbo.vw_DiemVaXepHang x INNER JOIN dbo.HOCVIEN h ON h.MaHV=x.MaHV WHERE x.TongXP>0 ORDER BY x.XepHang,x.MaHV');
 return d
}
const atomic=q=>`SET XACT_ABORT ON;
 SET ANSI_NULLS ON; SET QUOTED_IDENTIFIER ON; SET ANSI_PADDING ON;
 SET ANSI_WARNINGS ON; SET ARITHABORT ON; SET CONCAT_NULL_YIELDS_NULL ON; SET NUMERIC_ROUNDABORT OFF;
 BEGIN TRY
 BEGIN TRANSACTION;
 DECLARE @l int;
 EXEC @l=sys.sp_getapplock @Resource='ANI_GAMIFICATION',@LockMode='Exclusive',@LockOwner='Transaction',@LockTimeout=10000;
 IF @l<0 THROW 51990,N'Hệ thống bận. Thử lại sau.',1;
 ${q}
 COMMIT TRANSACTION;
 END TRY BEGIN CATCH
 IF XACT_STATE()<>0 ROLLBACK TRANSACTION;
 THROW;
 END CATCH;`;
const record=atomic(`DECLARE @now datetime2(0)=SYSDATETIME(),@ma bigint;
 INSERT dbo.LUOTCHOI(MaHV,MaTroChoi,BatDau,KetThuc,TongCau,SoCauDung,DiemSo)
 VALUES(@hv,@mode,DATEADD(second,-@duration,@now),@now,10,@correct,@correct*10);
 SET @ma=CONVERT(bigint,SCOPE_IDENTITY());
 IF @correct>0 INSERT dbo.LICHSUDIEM(MaHV,MaSuKien,BienDongDiem,XPCong,LyDo,MaLuot)
 VALUES(@hv,@event,@correct*10,@correct*5,CONCAT(N'ANI Play · ',@mode,N' · ',@correct,N'/10'),@ma);`);
const spend=`DECLARE @du bigint=(SELECT DiemKhaDung FROM dbo.vw_DiemVaXepHang WHERE MaHV=@hv);
 IF @du IS NULL OR @du<>CONVERT(bigint,@expected) OR @du<@cost THROW 51991,N'Điểm đã thay đổi hoặc chưa đủ. Hãy tải lại.',1;`;
const gift=atomic(spend+`
 IF NOT EXISTS(SELECT 1 FROM dbo.QUATANG WITH(UPDLOCK,HOLDLOCK) WHERE MaQua=@item AND DangMoDoi=1 AND DiemCan=@cost AND SoLuongTon>0)
 THROW 51992,N'Quà hết hoặc giá đã thay đổi.',1;
 EXEC dbo.sp_DoiQua @MaHV=@hv,@MaQua=@item,@SoLuong=1;`);
const equip=atomic(`DECLARE @slot nvarchar(50),@price int;
 SELECT @slot=ViTri,@price=DiemMoKhoa FROM dbo.VATPHAM WHERE MaVP=@item AND DangMo=1;
 IF @slot IS NULL THROW 51993,N'Vật phẩm chưa mở.',1;
 IF @action='off' BEGIN
 UPDATE dbo.VATPHAMHOCVIEN SET DangSuDung=0 WHERE MaHV=@hv AND MaVP=@item AND DangSuDung=1;
 END ELSE BEGIN
 IF NOT EXISTS(SELECT 1 FROM dbo.VATPHAMHOCVIEN WHERE MaHV=@hv AND MaVP=@item)
 BEGIN
 ${spend}
 IF @action<>'unlock' OR @cost<>@price THROW 51994,N'Hãy xác nhận giá mở khóa.',1;
 INSERT dbo.VATPHAMHOCVIEN(MaHV,MaVP,ViTri) VALUES(@hv,@item,@slot);
 IF @price>0 INSERT dbo.LICHSUDIEM(MaHV,MaSuKien,BienDongDiem,LyDo,MaVP)
 VALUES(@hv,CONCAT('ANI99:VP:',@item),-@price,N'Mở khóa vật phẩm',@item);
 END;
 UPDATE dbo.VATPHAMHOCVIEN SET DangSuDung=0 WHERE MaHV=@hv AND ViTri=@slot AND DangSuDung=1;
 UPDATE dbo.VATPHAMHOCVIEN SET DangSuDung=1 WHERE MaHV=@hv AND MaVP=@item;
 END;`);
function mount(app,sql){
 const games=new Map();
 const stale=g=>Date.now()-g.time>1800000;
 function add(method,url,allowed,fn){
 app[method](url,async(req,res)=>{
 res.set('Cache-Control','no-store');
 const u=req.session?.user;
 if(!u)return url.endsWith('.html')?res.redirect('/login.html'):res.status(401).json({message:'Phiên đã hết hạn.'});
 const role=u.VaiTro==='HocVien'?'hv':u.VaiTro==='NhanVien'&&u.ChucVu==='Thu ngân'?'tn':'';
 if(!role||!allowed.includes(role)||!u.MaNguoiDung||!u.MaTK)return res.status(403).json({message:'Không có quyền.'});
 if(url.endsWith('.html'))return res.sendFile(path.join(__dirname,'game99.html'));
 try{
 if(method==='post')check(req.is('application/json')&&req.get('Sec-Fetch-Site')!=='cross-site'&&req.body);
 res.json(await fn(role==='hv'?u.MaNguoiDung:null,req.body,u.MaTK))
 }catch(e){
 const known=e.number>=51990&&e.number<=51994;
 if(!known&&!e.ani99)console.error('ANI99',e.number,e.code);
 res.status(e.ani99||(known?409:500)).json({message:known||e.ani99?e.message:'Chưa xác nhận được kết quả. Tải lại và xem lịch sử trước khi thử lại.'})
 }
 })
 }
 const base='/api/ani99/',both=['hv','tn'],student=['hv'];
 add('get','/ani-play.html',both);
 add('get',base+'study-days',student,h=>query(sql,{hv:h},`
 WITH DaysActive(d) AS (
 SELECT c.NgayHoc FROM dbo.PHIEUDD p JOIN dbo.CTLICHHOC c ON p.MaCTLH=c.MaCTLH
 WHERE p.MaHV=@hv AND p.TrangThai=N'Có mặt'
 UNION SELECT CAST(NgayNop AS date) FROM dbo.BAILAM WHERE MaHV=@hv AND NgayNop IS NOT NULL
 UNION SELECT CAST(KetThuc AS date) FROM dbo.LUOTCHOI WHERE MaHV=@hv AND KetThuc IS NOT NULL
 UNION SELECT CAST(n.NgayHoanThanh AS date) FROM dbo.NHIEMVUHOCTAP n
 JOIN dbo.LOTRINHHOCTAP l ON l.MaLoTrinh=n.MaLoTrinh
 JOIN dbo.KQKIEMTRA k ON k.MaKQKT=l.MaKQKT
 JOIN dbo.BAILAM b ON b.MaBaiLam=k.MaBaiLam
 WHERE b.MaHV=@hv AND n.NgayHoanThanh IS NOT NULL
 )
 SELECT CONVERT(char(10),d,23) AS Ngay FROM DaysActive
 WHERE d<=CONVERT(date,DATEADD(hour,7,SYSUTCDATETIME())) ORDER BY d`));

 add('get',base+'home',student,h=>data(sql,h,true));
 add('get',base+'all',both,h=>data(sql,h));
 add('post',base+'start',student,async(h,b)=>{
 check(modes.includes(b.mode));
 const questions=make(b.mode,[3,5].includes(modes.indexOf(b.mode))?await query(sql,{},bank):[]);
 for(const [key,g] of games)if(stale(g)&&!g.busy)games.delete(key);
 check(!games.get(h)?.busy,'Đang chấm lượt trước.',409);
 const g={id:randomUUID(),time:Date.now(),questions,mode:b.mode};
 games.set(h,g);return {id:g.id,questions:questions.map(visible)}
 });
 add('post',base+'finish',student,async(h,b)=>{
 const g=games.get(h);
 check(g&&!g.busy&&!stale(g)&&g.id===b.id,'Lượt đã nộp hoặc hết hạn. Hãy chơi lượt mới.',409);
 check(Array.isArray(b.answers)&&b.answers.length===10&&b.answers.every(s=>typeof s==='string'&&s.length<=1000));
 const review=g.questions.map((x,i)=>({ok:x.answer===b.answers[i],answer:x.answer,why:x.why}));
 const correct=review.filter(x=>x.ok).length;
 g.busy=true;
 try{
 await query(sql,{hv:h,mode:g.mode,event:'ANI99:'+g.id,duration:Math.floor((Date.now()-g.time)/1000),correct},record);
 return {correct,review}
 }finally{games.delete(h)}
 });
 for(const a of ['gift','unlock','use','off'])add('post',base+a,student,async(h,b)=>{
 check(typeof b.item==='string'&&/^[a-z0-9]{1,10}$/i.test(b.item)&&Number.isInteger(b.cost)&&b.cost>=0&&b.cost<=2147483647&&Number.isSafeInteger(b.expected)&&b.expected>=0);
 await query(sql,{hv:h,action:a,item:b.item,cost:b.cost,expected:String(b.expected)},a==='gift'?gift:equip);
 return {ok:true}
 });
 for(const a of ['receive','cancel'])add('post',base+a,['tn'],async(h,b,tk)=>{
 check(typeof b.id==='string'&&/^[1-9]\d{0,18}$/.test(b.id));
 const args={tk,id:b.id};if(a==='cancel'){check(typeof b.why==='string'&&b.why.trim()&&b.why.length<=200);args.why=b.why.trim()}
 await query(sql,args,atomic(a==='receive'?'EXEC dbo.sp_XacNhanNhanQua @MaTK=@tk,@MaDoi=@id;':'EXEC dbo.sp_HuyDoiQua @MaTK=@tk,@MaDoi=@id,@LyDo=@why;'));
 return {ok:true}
 })
}
module.exports=Object.assign(mount,{data,make,modes,bank,query});

// ANI-STUDENT-101
