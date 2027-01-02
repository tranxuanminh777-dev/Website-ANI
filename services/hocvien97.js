'use strict';
const crypto=require('node:crypto'),fs=require('node:fs/promises'),path=require('node:path');
const dir=path.join(require('node:os').homedir(),'.ani-v2','audio97');
const root='/api/hv/ani97/',audioPrefix='/api/ani97/audio/';
const audioName=/^[a-f0-9]{32}\.(webm|ogg|mp4)$/;
function ensure(ok,msg,status=400){if(!ok)throw Object.assign(Error(msg),{ani97:status})}
function id(v){ensure(typeof v==='string'&&/^[a-z0-9]{1,10}$/i.test(v),'Mã không hợp lệ.');return v}
function query(sql,tx,params,stmt){
 const q=tx?new sql.Request(tx):new sql.Request();
 for(const [k,v] of Object.entries(params))q.input(k,['data','url'].includes(k)?sql.NVarChar(sql.MAX):sql.VarChar(10),v);
 return q.query(stmt).then(r=>r.recordset);
}
async function atomic(sql,fn){
 const tx=new sql.Transaction();
 await tx.begin(sql.ISOLATION_LEVEL.SERIALIZABLE);
 try{const value=await fn(tx);await tx.commit();return value}
 catch(e){try{await tx.rollback()}catch{}throw e}
}
const deadline=`OUTER APPLY (SELECT MIN(s.moment) AS finish FROM (VALUES
 (DATEADD(minute,d.ThoiLuongPhut,b.BatDau)),(d.DongLuc)) s(moment)) lim`;
const joins=`FROM dbo.DEKIEMTRA d JOIN dbo.PHIEUDK p ON p.MaLop=d.MaLop AND p.MaHV=@hv
 JOIN dbo.LOPHOC l ON l.MaLop=d.MaLop AND l.MaGV=d.MaGV
 LEFT JOIN dbo.BAILAM b ON b.MaDe=d.MaDe AND b.MaHV=p.MaHV
 LEFT JOIN dbo.KQKIEMTRA k ON k.MaBaiLam=b.MaBaiLam AND k.DaCongBo=1 AND b.NgayNop IS NOT NULL
 ${deadline}`;
const columns=`d.MaDe,d.TenDe,d.LoaiBai,d.MaLop,l.TenLop,d.ThoiLuongPhut,
 CONVERT(char(16),d.MoLuc,120) MoLuc,CONVERT(char(16),lim.finish,120) Han,
 CONVERT(char(19),b.NgayNop,120) NgayNop,b.MaBaiLam,
 CASE WHEN b.NgayNop IS NOT NULL THEN 'submitted' WHEN d.MoLuc>@now THEN 'future'
 WHEN lim.finish<=@now THEN 'closed' WHEN b.MaBaiLam IS NULL THEN 'ready' ELSE 'draft' END AS State97,
 DATEDIFF_BIG(second,@now,lim.finish) Giay,k.MaKQKT,k.DiemNghe,k.DiemNoi,k.DiemViet,k.DiemDoc,k.DiemTong,k.NhanXet`;
const clock='DECLARE @now datetime2(0)=SYSDATETIME(); ';
async function home(sql,u){
 const args={hv:id(u.MaNguoiDung)};
 const files=await query(sql,null,args,`SELECT t.MaTL,t.TieuDe,t.MoTa,t.DuongDan,l.TenLop,t.MaLop
 FROM dbo.TAILIEU t JOIN dbo.PHIEUDK p ON p.MaLop=t.MaLop AND p.MaHV=@hv
 JOIN dbo.LOPHOC l ON l.MaLop=t.MaLop AND l.MaGV=t.MaGV
 WHERE t.CongKhaiTrongLop=1 ORDER BY t.NgayDang DESC,t.MaTL`);
 const exams=await query(sql,null,args,clock+'SELECT '+columns+' '+joins+' WHERE d.DaPhatHanh=1 ORDER BY d.NgayTao DESC,d.MaDe');
 return {files,exams};
}
const questionSQL=`SELECT c.MaCH,c.ThuTu,c.DiemToiDa,q.KyNang,q.LoaiCau,q.NoiDung,q.TepDinhKem,
 q.LuaChonA,q.LuaChonB,q.LuaChonC,q.LuaChonD,a.LuaChon,a.TraLoi,a.TepTraLoi,
 CASE WHEN k.DaCongBo=1 AND b.NgayNop IS NOT NULL THEN a.DiemDat END DiemDat,
 CASE WHEN k.DaCongBo=1 AND b.NgayNop IS NOT NULL THEN a.NhanXet END NhanXet
 FROM dbo.CTDEKIEMTRA c JOIN dbo.CAUHOI q ON q.MaCH=c.MaCH
 JOIN dbo.BAILAM b ON b.MaDe=c.MaDe AND b.MaBaiLam=@bl AND b.MaHV=@hv
 LEFT JOIN dbo.CTBAILAM a ON a.MaBaiLam=b.MaBaiLam AND a.MaDe=c.MaDe AND a.MaCH=c.MaCH
 LEFT JOIN dbo.KQKIEMTRA k ON k.MaBaiLam=b.MaBaiLam
 WHERE c.MaDe=@de ORDER BY c.ThuTu`;
function answers(items,input){
 ensure(Array.isArray(input)&&input.length<=items.length,'Danh sách câu trả lời không hợp lệ.');
 const seen=new Set();
 return input.map(a=>{
  const key=id(a?.MaCH),q=items.find(x=>x.MaCH===key);
  ensure(q&&!seen.has(key),'Câu không thuộc đề hoặc bị trùng.');seen.add(key);
  if(q.LoaiCau==='Trắc nghiệm'){
    ensure(['A','B','C','D',null,''].includes(a.LuaChon),'Lựa chọn không hợp lệ.');
    return {ch:key,pick:a.LuaChon||null,body:null};
  }
  ensure(typeof a.TraLoi==='string'&&a.TraLoi.length<=12000,'Mỗi câu tối đa 12.000 ký tự.');
  return {ch:key,pick:null,body:a.TraLoi.trim()||null};
 });
}
function audioExt(buffer){
 ensure(Buffer.isBuffer(buffer)&&buffer.length>=16&&buffer.length<=8*1024*1024,'Bản ghi trống hoặc quá 8 MB.');
 if(buffer.readUInt32BE(0)===0x1a45dfa3)return 'webm';
 if(buffer.toString('ascii',0,4)==='OggS')return 'ogg';
 if(buffer.toString('ascii',4,8)==='ftyp')return 'mp4';
 ensure(false,'Dùng âm thanh WebM, Ogg hoặc MP4.');
}
async function attempt(sql,u,op,body,binary){
 const v={hv:id(u.MaNguoiDung),de:id(body.MaDe)};
 return atomic(sql,async tx=>{
  const exec=(params,s)=>query(sql,tx,{...v,...params},s);
  await exec({},`DECLARE @key nvarchar(255)=CONCAT(N'ANI97:',UPPER(@hv),':',UPPER(@de)),@r int;
   EXEC @r=sys.sp_getapplock @Resource=@key,@LockMode='Exclusive',@LockOwner='Transaction',@LockTimeout=8000;
   IF @r<0 THROW 51970,N'Bài đang được lưu.',1;`);
  const state=async()=>{
   const [r]=await exec({},clock+'SELECT '+columns+',d.HuongDan '+joins+' WHERE d.MaDe=@de AND d.DaPhatHanh=1');
   ensure(r,'Đề chưa phát hành hoặc không thuộc lớp của bạn.',403);return r;
  };
  let r=await state();
  ensure(!['future','closed'].includes(r.State97),'Chưa đến giờ hoặc đã hết giờ làm bài.',409);
  if(op==='start'&&r.State97==='ready'){
    const bl='B7'+crypto.randomBytes(4).toString('hex').toUpperCase();
    await exec({bl},`INSERT dbo.BAILAM(MaBaiLam,MaHV,MaDe,BatDau) VALUES(@bl,@hv,@de,SYSDATETIME())`);
    r=await state();
  }
  ensure(r.MaBaiLam&&['submitted','draft'].includes(r.State97),'Hãy bắt đầu bài trước.',409);
  const bl=r.MaBaiLam;
  if(op!=='start')ensure(body.MaBaiLam===bl&&r.State97==='draft','Bài đã nộp hoặc không còn hợp lệ.',409);
  const items=await exec({bl},questionSQL);
  ensure(items.length,'Đề chưa có câu hỏi.',409);
  if(op==='start')return {...r,items};
  if(op==='audio'){
    const ch=id(body.MaCH),question=items.find(i=>i.MaCH===ch);
    ensure(question?.LoaiCau==='Ghi âm','Câu hỏi không nhận bản ghi.');
    const ext=audioExt(binary),name=crypto.randomBytes(16).toString('hex')+'.'+ext,url=audioPrefix+name;
    await fs.mkdir(dir,{recursive:true,mode:0o700});
    await fs.writeFile(path.join(dir,name),binary,{flag:'wx',mode:0o600});
    try{
      await exec({bl,ch,url},`UPDATE dbo.CTBAILAM SET TepTraLoi=@url WHERE MaBaiLam=@bl AND MaCH=@ch AND MaDe=@de;
      IF @@ROWCOUNT=0 INSERT dbo.CTBAILAM(MaBaiLam,MaDe,MaCH,TepTraLoi) VALUES(@bl,@de,@ch,@url);`);
    }catch(e){await fs.unlink(path.join(dir,name)).catch(()=>{});throw e}
    return {url,old:question.TepTraLoi};
  }
  ensure(['save','submit'].includes(op),'Thao tác không hợp lệ.');
  const rows=answers(items,body.answers);
  if(rows.length)await exec({bl,data:JSON.stringify(rows)},`
   DECLARE @a TABLE(ch varchar(10) PRIMARY KEY,pick char(1),txt nvarchar(max));
   INSERT @a SELECT ch,pick,txt FROM OPENJSON(@data) WITH(ch varchar(10) '$.ch',pick char(1) '$.pick',txt nvarchar(max) '$.body');
   UPDATE c SET LuaChon=a.pick,TraLoi=a.txt FROM dbo.CTBAILAM c JOIN @a a ON a.ch=c.MaCH
   WHERE c.MaBaiLam=@bl AND c.MaDe=@de;
   INSERT dbo.CTBAILAM(MaBaiLam,MaDe,MaCH,LuaChon,TraLoi)
   SELECT @bl,@de,a.ch,a.pick,a.txt FROM @a a WHERE NOT EXISTS
   (SELECT 1 FROM dbo.CTBAILAM c WHERE c.MaBaiLam=@bl AND c.MaCH=a.ch);`);
  if(op==='submit'){
   await exec({bl},clock+`UPDATE b SET NgayNop=CASE WHEN lim.finish<@now THEN lim.finish ELSE @now END
    FROM dbo.BAILAM b JOIN dbo.DEKIEMTRA d ON d.MaDe=b.MaDe ${deadline}
    WHERE b.MaBaiLam=@bl AND b.MaHV=@hv AND b.MaDe=@de AND b.NgayNop IS NULL;
    IF @@ROWCOUNT<>1 THROW 51971,N'Bài đã nộp.',1;`);
  }
  return {message:op==='submit'?'Đã nộp bài.':'Đã lưu nháp.'};
 });
}
async function expire(sql){
 await sql.query(clock+`UPDATE b SET NgayNop=lim.finish FROM dbo.BAILAM b
 JOIN dbo.DEKIEMTRA d ON b.MaDe=d.MaDe ${deadline}
 WHERE b.NgayNop IS NULL AND b.MaHV IS NOT NULL AND b.MaBaiLam LIKE 'B7________' AND SUBSTRING(b.MaBaiLam,3,8) NOT LIKE '%[^0-9A-F]%'
 AND lim.finish<=@now AND lim.finish>=b.BatDau;`);
}
async function allowAudio(sql,u,name){
 ensure(audioName.test(name),'Không tìm thấy bản ghi.',404);
 const learner=u.VaiTro==='HocVien';
 const rows=await query(sql,null,{url:audioPrefix+name,who:id(u.MaNguoiDung)},`SELECT TOP(1) 1 AS DuocXem
 FROM dbo.CTBAILAM a JOIN dbo.BAILAM b ON a.MaBaiLam=b.MaBaiLam AND b.MaDe=a.MaDe
 JOIN dbo.DEKIEMTRA d ON d.MaDe=b.MaDe JOIN dbo.LOPHOC l ON l.MaLop=d.MaLop AND l.MaGV=d.MaGV
 JOIN dbo.PHIEUDK p ON p.MaHV=b.MaHV AND p.MaLop=l.MaLop
 WHERE a.TepTraLoi=@url AND d.DaPhatHanh=1 AND ${learner?'b.MaHV=@who':'d.MaGV=@who AND b.NgayNop IS NOT NULL'}`);
 ensure(rows.length,'Không tìm thấy bản ghi.',404);
}
function mount(app,sql){
 const express=require('express');
 function route(method,url,fn,parser=null,teacher=false){
  const guard=(req,res,next)=>{
   res.set('Cache-Control','no-store');const u=req.session?.user;
   if(!u)return url.endsWith('.html')?res.redirect('/login.html'):res.status(401).json({message:'Hãy đăng nhập.'});
   if(u.VaiTro!=='HocVien'&&!(teacher&&u.VaiTro==='GiangVien'))return res.status(403).json({message:'Không có quyền.'});
   next();
  };
  app[method](url,guard,...(parser?[parser]:[]),async(req,res)=>{
   try{
    if(method==='post'&&!parser)ensure(req.is('application/json'),'Cần gửi JSON.',415);
    await fn(req,res,req.session.user);
   }catch(e){
    if(e.ani97)return res.status(e.ani97).json({message:e.message});
    console.error('ANI 9.7',e.code,e.number,e.lineNumber);
    res.status(500).json({message:'Chưa xác nhận được kết quả. Hãy kiểm tra lại.'});
   }
  });
 }
 route('get','/hocvien-hoctap.html',(req,res)=>res.sendFile(path.join(__dirname,'hoctap97.html')));
 route('get',root+'home',async(req,res,u)=>res.json(await home(sql,u)));
 for(const op of ['start','save','submit'])route('post',root+op,async(req,res,u)=>res.json(await attempt(sql,u,op,req.body||{})),express.json({limit:'2mb'}));
 route('post',root+'audio',async(req,res,u)=>{
  const result=await attempt(sql,u,'audio',req.query,req.body);
  if(result.old?.startsWith(audioPrefix)&&audioName.test(result.old.slice(audioPrefix.length)))
    await fs.unlink(path.join(dir,result.old.slice(audioPrefix.length))).catch(()=>{});
  res.json({url:result.url});
 },express.raw({type:['audio/webm','audio/mp4','audio/ogg'],limit:'8mb'}));
 route('get',audioPrefix+':name',async(req,res,u)=>{
   const name=req.params.name;await allowAudio(sql,u,name);
   res.set('X-Content-Type-Options','nosniff');res.type('audio/'+name.split('.')[1]);
   res.sendFile(name,{root:dir,dotfiles:'deny',cacheControl:false},err=>{if(err&&!res.headersSent)res.sendStatus(404)});
 },null,true);
 // Tệp cũ nằm trong public. Kiểm tra quyền trước express.static.
 app.use(async(req,res,next)=>{
  let p;
  try{p=path.posix.normalize(decodeURIComponent(req.path).replaceAll('\\','/')).toLowerCase()}catch{return res.sendStatus(400)}
  if(!p.startsWith('/ani86/'))return next();
  res.set('Cache-Control','no-store');
  if(!/^\/ani86\/bai-(0[1-9]|10)\.html$/.test(p))return res.sendStatus(404);
  const u=req.session?.user;
  if(!u)return res.redirect('/login.html');
  if(!['HocVien','GiangVien'].includes(u.VaiTro))return res.sendStatus(403);
  try{
   const teacher=u.VaiTro==='GiangVien';
   const rows=await query(sql,null,{url:p,who:id(u.MaNguoiDung)},`
    SELECT t.MaTL FROM dbo.TAILIEU t JOIN dbo.LOPHOC l ON l.MaLop=t.MaLop AND l.MaGV=t.MaGV
    WHERE t.DuongDan=@url AND ${teacher?'t.MaGV=@who':'t.CongKhaiTrongLop=1 AND EXISTS (SELECT 1 FROM dbo.PHIEUDK p WHERE p.MaHV=@who AND p.MaLop=t.MaLop)'}
    UNION ALL SELECT d.MaDe FROM dbo.DEKIEMTRA d JOIN dbo.CTDEKIEMTRA c ON d.MaDe=c.MaDe
     JOIN dbo.CAUHOI q ON q.MaCH=c.MaCH JOIN dbo.LOPHOC l ON l.MaLop=d.MaLop AND l.MaGV=d.MaGV
     WHERE q.TepDinhKem=@url AND ${teacher?'d.MaGV=@who':`d.DaPhatHanh=1 AND EXISTS(
     SELECT 1 FROM dbo.BAILAM b JOIN dbo.PHIEUDK p ON p.MaHV=b.MaHV AND p.MaLop=d.MaLop
     WHERE b.MaHV=@who AND b.MaDe=d.MaDe)`}`);
   if(!rows.length)return res.sendStatus(403);
   return res.sendFile(path.join(__dirname,'..','public',p.slice(1)),{cacheControl:false});
  }catch{return res.sendStatus(500)}
 });
 let running=false;
 async function sweep(){if(running)return;running=true;try{await expire(sql)}catch(e){console.error('ANI 9.7 hết hạn',e.code,e.number)}finally{running=false}}
 app.locals.startANI97=()=>{const timer=setInterval(sweep,15000);timer.unref();sweep()};
}
module.exports=Object.assign(mount,{home,attempt,answers,audioExt,allowAudio,questionSQL,expire});
