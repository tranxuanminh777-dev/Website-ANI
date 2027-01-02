'use strict';
const path=require('node:path'),crypto=require('node:crypto');
const skills=['Nghe','Nói','Viết','Đọc'];
const kinds=['Bài tập về nhà','Kiểm tra thường xuyên','Kiểm tra giữa khóa','Kiểm tra cuối khóa','Bài luyện tập','Kiểm tra đầu vào'];
const forms=['Tự luận','Trắc nghiệm','Điền từ','Ghi âm'];
const code=p=>p+crypto.randomBytes(4).toString('hex').toUpperCase();
function ok(v,msg,status=400){if(!v)throw Object.assign(Error(msg),{ani96:status})}
function id(v){ok(typeof v==='string'&&/^[a-zA-Z0-9]{1,10}$/.test(v),'Mã không hợp lệ.');return v}
function text(v,max,optional=false){
 if(optional&&(v==null||v===''))return null;
 ok(typeof v==='string'&&v.trim()&&v.trim().length<=max,'Thiếu nội dung hoặc vượt '+max+' ký tự.');
 return v.trim();
}
function link(v){
 const s=text(v,500);
 if(/^\/ani86\/bai-(0[1-9]|10)\.html$/.test(s))return s;
 let url;try{url=new URL(s)}catch{}
 ok(url&&url.protocol==='https:'&&!url.username&&!url.password&&/^https:\/\//i.test(s),'Dùng liên kết HTTPS hoặc bài ANI86.');
 return s;
}
function exam(b){
 const name=text(b.TenDe,200),minutes=b.ThoiLuongPhut;
 ok(kinds.includes(b.LoaiBai)&&Number.isInteger(minutes)&&minutes>=1&&minutes<=1440,'Kiểm tra loại bài và thời lượng 1–1440 phút.');
 ok(Array.isArray(b.questions)&&b.questions.length>=1&&b.questions.length<=60,'Đề cần từ 1 đến 60 câu.');
 const questions=b.questions.map(c=>{
   ok(c&&skills.includes(c.KyNang)&&forms.includes(c.LoaiCau),'Sai kỹ năng hoặc dạng câu hỏi.');
   const mc=c.LoaiCau==='Trắc nghiệm';
   let opts=[null,null,null,null];
   if(mc){
    ok(Array.isArray(c.options)&&c.options.length===4&&['A','B','C','D'].includes(c.key),'Cần bốn lựa chọn và đáp án đúng.');
    opts=c.options.map(s=>text(s,1000));ok(new Set(opts).size===4,'Lựa chọn trắc nghiệm bị trùng.');
   }
   return {skill:c.KyNang,form:c.LoaiCau,content:text(c.NoiDung,5000),sample:text(c.DapAnMau,2000,true),opts,key:mc?c.key:null,url:c.url?link(c.url):null};
 });
 return {name,minutes,kind:b.LoaiBai,note:text(b.HuongDan,3000,true),questions};
}
function grade(rows,marks){
 ok(rows.length&&Array.isArray(marks)&&marks.length===rows.length,'Cần chấm đủ các câu.');
 const seen=new Map();
 for(const m of marks){
  ok(m&&typeof m.DiemDat==='number'&&Number.isFinite(m.DiemDat)&&m.DiemDat>=0&&Number(m.DiemDat.toFixed(2))===m.DiemDat,'Điểm phải là số không âm, tối đa 2 chữ số thập phân.');
  const key=id(m.MaCH);ok(!seen.has(key),'Trùng câu hỏi.');seen.set(key,m.DiemDat);
 }
 const scores=skills.map(skill=>{
  const part=rows.filter(r=>r.KyNang===skill);if(!part.length)return null;
  let sum=0,max=0;
  for(const r of part){
    const v=seen.get(r.MaCH);ok(v!==undefined&&v<=r.DiemToiDa&&r.DiemToiDa>0,'Điểm câu vượt mức tối đa hoặc sai mã câu.');
    sum+=Math.round(v*100);max+=Math.round(r.DiemToiDa*100);
  }
  return Math.round(1000*sum/max)/100;
 });
 const valid=scores.filter(v=>v!==null);
 ok(valid.length&&rows.every(r=>skills.includes(r.KyNang)),'Không xác định được kỹ năng.');
 return [...scores,Math.round(valid.reduce((s,v)=>s+Math.round(v*100),0)/valid.length)/100];
}
async function transaction(sql,fn){
 const tx=new sql.Transaction();await tx.begin(sql.ISOLATION_LEVEL.SERIALIZABLE);
 try{const r=await fn(tx);await tx.commit();return r}catch(e){try{await tx.rollback()}catch{}throw e}
}
function request(sql,tx,vars){
 const q=tx?new sql.Request(tx):new sql.Request();
 for(const [k,v] of Object.entries(vars)){
  const type=typeof v==='boolean'?sql.Bit:typeof v==='number'||k.startsWith('score')?sql.Decimal(10,2):
   /^(gv|lop|de|ch|bl|tl|kq|tk)$/.test(k)?sql.VarChar(10):sql.NVarChar(sql.MAX);
  q.input(k,type,v);
 }
 return q;
}
async function run(sql,tx,vars,stmt){return (await request(sql,tx,vars).query(stmt)).recordset}
async function scope(sql,tx,u,lop){
 const vars={gv:id(u.MaNguoiDung),tk:id(u.MaTK),lop:id(lop)};
 const rows=await run(sql,tx,vars,`SELECT l.MaLop,l.TrangThai FROM dbo.LOPHOC l
 JOIN dbo.GIANGVIEN g ON l.MaGV=g.MaGV JOIN dbo.TAIKHOAN t ON g.MaTK=t.MaTK
 WHERE l.MaLop=@lop AND l.MaGV=@gv AND t.MaTK=@tk AND t.VaiTro='GiangVien' AND t.TrangThai=1 AND t.YeuCauDoiMatKhau=0`);
 ok(rows.length===1,'Bạn không phụ trách lớp này.',403);
 return vars;
}
async function classes(sql,u){
 return run(sql,null,{gv:id(u.MaNguoiDung),tk:id(u.MaTK)},`SELECT l.MaLop,l.TenLop,l.TrangThai,
 (SELECT COUNT(*) FROM dbo.PHIEUDK d WHERE d.MaLop=l.MaLop) SiSo
 FROM dbo.LOPHOC l JOIN dbo.GIANGVIEN g ON g.MaGV=l.MaGV WHERE l.MaGV=@gv AND g.MaTK=@tk
 ORDER BY CASE l.TrangThai WHEN N'Đang học' THEN 0 ELSE 1 END,l.MaLop`);
}
const submitted=` FROM dbo.BAILAM b JOIN dbo.DEKIEMTRA d ON d.MaDe=b.MaDe
 JOIN dbo.HOCVIEN h ON h.MaHV=b.MaHV JOIN dbo.PHIEUDK p ON p.MaHV=b.MaHV AND p.MaLop=d.MaLop
 LEFT JOIN dbo.KQKIEMTRA k ON k.MaBaiLam=b.MaBaiLam
 WHERE d.MaGV=@gv AND d.MaLop=@lop AND b.NgayNop IS NOT NULL`;
async function detail(sql,tx,v){
 const rows=await run(sql,tx,v,`SELECT b.MaBaiLam,b.MaDe,b.MaHV,h.HoTen,d.TenDe,b.NoiDungNop,b.TepBaiNop,
 k.MaKQKT,k.NhanXet,k.DaCongBo,k.DiemTong,k.DiemNghe,k.DiemNoi,k.DiemViet,k.DiemDoc`+submitted+' AND b.MaBaiLam=@bl');
 ok(rows.length===1,'Không tìm thấy bài đã nộp trong lớp.',404);
 const items=await run(sql,tx,{...v,de:rows[0].MaDe},`SELECT c.MaCH,c.ThuTu,c.DiemToiDa,q.KyNang,q.LoaiCau,q.NoiDung,
 q.LuaChonA,q.LuaChonB,q.LuaChonC,q.LuaChonD,q.DapAnDung,q.DapAnMau,q.TepDinhKem,
 a.LuaChon,a.TraLoi,a.TepTraLoi,a.DiemDat
 FROM dbo.CTDEKIEMTRA c JOIN dbo.CAUHOI q ON c.MaCH=q.MaCH
 LEFT JOIN dbo.CTBAILAM a ON a.MaCH=c.MaCH AND a.MaDe=c.MaDe AND a.MaBaiLam=@bl
 WHERE c.MaDe=@de ORDER BY c.ThuTu`);
 return {...rows[0],items};
}
async function read(sql,u,lop,bl){
 return transaction(sql,async tx=>{
  const v=await scope(sql,tx,u,lop);
  if(bl!==undefined)return detail(sql,tx,{...v,bl:id(bl)});
  const query=s=>run(sql,tx,v,s);
  const files=await query(`SELECT MaTL,TieuDe,DuongDan,CongKhaiTrongLop FROM dbo.TAILIEU WHERE MaLop=@lop AND MaGV=@gv ORDER BY NgayDang DESC`);
  const exams=await query(`SELECT d.MaDe,d.TenDe,d.LoaiBai,d.DaPhatHanh,d.ThoiLuongPhut,
    (SELECT COUNT(*) FROM dbo.CTDEKIEMTRA c WHERE c.MaDe=d.MaDe) SoCau,
    (SELECT COUNT(*) FROM dbo.BAILAM b WHERE b.MaDe=d.MaDe AND b.NgayNop IS NOT NULL) DaNop
    FROM dbo.DEKIEMTRA d WHERE d.MaLop=@lop AND d.MaGV=@gv ORDER BY d.NgayTao DESC`);
  const submissions=await query(`SELECT b.MaBaiLam,b.MaHV,h.HoTen,d.TenDe,k.MaKQKT,k.DaCongBo,k.DiemTong,
    CONVERT(char(16),b.NgayNop,120) NgayNop`+submitted+' ORDER BY b.NgayNop DESC');
  return {files,exams,submissions};
 });
}
async function write(sql,u,op,b){
 return transaction(sql,async tx=>{
  const v=await scope(sql,tx,u,b.MaLop);
  const exec=(args,s)=>run(sql,tx,{...v,...args},s);
  if(op==='tai-lieu'){
   const tl=code('TL');
   await exec({tl,title:text(b.TieuDe,200),url:link(b.DuongDan)},`INSERT dbo.TAILIEU(MaTL,MaLop,MaGV,TieuDe,DuongDan,CongKhaiTrongLop)
   VALUES(@tl,@lop,@gv,@title,@url,0)`);
   return {message:'Đã lưu tài liệu ở chế độ ẩn.',MaTL:tl};
  }
  if(op==='hien-thi'){
   ok(typeof b.hien==='boolean','Trạng thái không hợp lệ.');
   const rows=await exec({tl:id(b.MaTL),showFile:b.hien},`UPDATE dbo.TAILIEU SET CongKhaiTrongLop=@showFile OUTPUT INSERTED.MaTL
    WHERE MaTL=@tl AND MaLop=@lop AND MaGV=@gv AND CongKhaiTrongLop<>@showFile`);
   ok(rows?.length===1,'Tài liệu đã thay đổi hoặc không thuộc lớp.',409);
   return {message:b.hien?'Đã chia sẻ trong lớp.':'Đã ẩn tài liệu.'};
  }
  if(op==='tao-de'){
   const x=exam(b),de=code('DE');
   await exec({de,title:x.name,kind:x.kind,note:x.note,minutes:x.minutes},`INSERT dbo.DEKIEMTRA
     (MaDe,TenDe,LoaiBai,MaLop,MaGV,HuongDan,ThoiLuongPhut,DaPhatHanh)
     VALUES(@de,@title,@kind,@lop,@gv,@note,@minutes,0)`);
   for(const [i,c] of x.questions.entries()){
    const [oa,ob,oc,od]=c.opts;
    await exec({de,ch:code('CH'),skill:c.skill,topic:x.name.slice(0,100),form:c.form,content:c.content,url:c.url,oa,ob,oc,od,answer:c.key,sample:c.sample,idx:i+1},
    `INSERT dbo.CAUHOI(MaCH,MaGV,KyNang,ChuDe,LoaiCau,NoiDung,TepDinhKem,LuaChonA,LuaChonB,LuaChonC,LuaChonD,DapAnDung,DapAnMau)
     VALUES(@ch,@gv,@skill,@topic,@form,@content,@url,@oa,@ob,@oc,@od,@answer,@sample);
     INSERT dbo.CTDEKIEMTRA(MaDe,MaCH,ThuTu,DiemToiDa) VALUES(@de,@ch,@idx,10);`);
   }
   return {message:'Đã lưu đề nháp. Chọn Phát hành để giao cho lớp.',MaDe:de};
  }
  if(op==='phat-hanh'){
   const rows=await exec({de:id(b.MaDe)},`UPDATE dbo.DEKIEMTRA SET DaPhatHanh=1,MoLuc=COALESCE(MoLuc,SYSDATETIME()) OUTPUT INSERTED.MaDe
     WHERE MaDe=@de AND MaGV=@gv AND MaLop=@lop AND DaPhatHanh=0 AND (DongLuc IS NULL OR DongLuc>SYSDATETIME())
     AND EXISTS(SELECT 1 FROM dbo.CTDEKIEMTRA WHERE MaDe=@de)`);
   ok(rows?.length===1,'Đề trống, đã đóng, đã phát hành hoặc không thuộc lớp.',409);
   return {message:'Đã phát hành đề cho lớp.'};
  }
  ok(op==='cham','Thao tác không hợp lệ.');
  const bl=id(b.MaBaiLam);
  const record=await detail(sql,tx,{...v,bl});
  ok(!record.DaCongBo,'Điểm đã công bố, không thể ghi đè.',409);
  ok(typeof b.congBo==='boolean','Hãy chọn lưu nháp hoặc công bố.');
  const values=grade(record.items,b.marks);
  if(b.congBo&&values.every(x=>x!==null)){
   const enabled=await exec({},`SELECT 1 AS Ready FROM sys.triggers
     WHERE object_id=OBJECT_ID('dbo.trg_ANI_LoTrinhKhiCongBo','TR') AND parent_id=OBJECT_ID('dbo.KQKIEMTRA')
     AND is_disabled=0 AND OBJECT_ID('dbo.sp_ANI_TaoLoTrinh','P') IS NOT NULL`);
   ok(enabled.length===1,'Chưa thể công bố vì chức năng tạo lộ trình chưa sẵn sàng. Bạn vẫn có thể lưu nháp.',409);
  }
  const note=text(b.NhanXet,3000,true);
  for(const mark of b.marks){
   await exec({bl,de:record.MaDe,ch:mark.MaCH,score:mark.DiemDat},`
    UPDATE dbo.CTBAILAM SET DiemDat=@score WHERE MaBaiLam=@bl AND MaCH=@ch AND MaDe=@de;
    IF @@ROWCOUNT=0 INSERT dbo.CTBAILAM(MaBaiLam,MaDe,MaCH,DiemDat) VALUES(@bl,@de,@ch,@score);`);
  }
  const [scoreN,scoreS,scoreW,scoreR,scoreT]=values;
  const kq=record.MaKQKT||code('KQ');
  await exec({bl,kq,scoreN,scoreS,scoreW,scoreR,scoreT,note,publish:b.congBo},record.MaKQKT?
   `UPDATE dbo.KQKIEMTRA SET MaGV=@gv,DiemNghe=@scoreN,DiemNoi=@scoreS,DiemViet=@scoreW,DiemDoc=@scoreR,
    DiemTong=@scoreT,NhanXet=@note,NgayCham=SYSDATETIME(),DaCongBo=@publish
    WHERE MaKQKT=@kq AND MaBaiLam=@bl AND DaCongBo=0 AND (MaGV=@gv OR MaGV IS NULL);
    IF @@ROWCOUNT<>1 THROW 51967,N'Không cập nhật được kết quả.',1;`:
   `INSERT dbo.KQKIEMTRA(MaKQKT,MaBaiLam,MaGV,DiemNghe,DiemNoi,DiemViet,DiemDoc,DiemTong,NhanXet,DaCongBo)
    VALUES(@kq,@bl,@gv,@scoreN,@scoreS,@scoreW,@scoreR,@scoreT,@note,@publish);`);
  return {message:(b.congBo?'Đã công bố':'Đã lưu điểm nháp')+' • '+scoreT+'/10',MaKQKT:kq,DiemTong:scoreT};
 });
}
function mount(app,sql){
 const root='/api/gv/ani96/';
 function route(method,url,fn){
  app[method](url,async(req,res)=>{
   res.set('Cache-Control','no-store');
   const u=req.session?.user;
   if(!u)return url.endsWith('.html')?res.redirect('/login.html'):res.status(401).json({message:'Bạn cần đăng nhập.'});
   if(u.VaiTro!=='GiangVien')return res.status(403).json({message:'Chỉ dành cho giảng viên.'});
   try{
    if(method==='post')ok(req.is('application/json'),'Cần dữ liệu JSON.',415);
    await fn(req,res,u);
   }catch(e){
    if(e.ani96)return res.status(e.ani96).json({message:e.message});
    console.error('ANI 9.6',e.code,e.number,e.lineNumber);
    res.status(500).json({message:'Chưa xử lý được. Hãy tải lại để đối chiếu trước khi thử tiếp.'});
   }
  });
 }
 route('get','/giangvien-giangday.html',(req,res)=>res.sendFile(path.join(__dirname,'giangday96.html')));
 route('get',root+'lop',async(req,res,u)=>res.json(await classes(sql,u)));
 route('get',root+'chi-tiet',async(req,res,u)=>res.json(await read(sql,u,req.query.MaLop,req.query.MaBaiLam)));
 for(const op of ['tai-lieu','hien-thi','tao-de','phat-hanh','cham'])
   route('post',root+op,async(req,res,u)=>res.json(await write(sql,u,op,req.body||{})));
}
module.exports=Object.assign(mount,{classes,read,exam,grade,link,write});
