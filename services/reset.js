'use strict';
const crypto = require('node:crypto');
const bcrypt = require('bcryptjs');
const nodemailer = require('nodemailer');
const path = require('node:path');
const digest = value => crypto.createHash('sha256').update(value).digest('hex');
const profiles = `
 WITH HoSo AS (
 SELECT MaTK, Email FROM dbo.HOCVIEN
 UNION ALL SELECT MaTK, Email FROM dbo.GIANGVIEN
 UNION ALL SELECT MaTK, Email FROM dbo.NHANVIEN
 ), Khop AS (
 SELECT DISTINCT MaTK FROM HoSo WHERE LOWER(LTRIM(RTRIM(Email))) = @email
 )
`;
function database(sql) {
 return {
  async lookup(email) {
   const r = await new sql.Request().input('email',sql.NVarChar(254),email).query(profiles+`
    SELECT t.MaTK,t.MatKhau,h.Email FROM dbo.TAIKHOAN t
    JOIN HoSo h ON t.MaTK=h.MaTK
    WHERE t.TrangThai=1 AND t.MaTK IN (SELECT MaTK FROM Khop) AND (SELECT COUNT(*) FROM Khop)=1`);
   const a=r.recordset;
   if(a.length!==1 || a[0].Email?.trim().toLowerCase()!==email)return null;
   return a[0];
  },
  async update(email,user,hash) {
   const r=await new sql.Request()
    .input('email',sql.NVarChar(254),email).input('id',user.MaTK)
    .input('old',user.MatKhau).input('hash',hash).query(profiles+`
     UPDATE t SET MatKhau=@hash,NgayDoiMatKhau=SYSDATETIME(),YeuCauDoiMatKhau=0
     FROM dbo.TAIKHOAN t
     WHERE t.TrangThai=1 AND t.MaTK=@id AND t.MatKhau COLLATE Latin1_General_100_BIN2=@old
     AND (SELECT COUNT(*) FROM Khop)=1 AND t.MaTK IN (SELECT MaTK FROM Khop)
     AND (SELECT COUNT(*) FROM HoSo WHERE MaTK=@id)=1`);
   return r.rowsAffected[0]===1;
  }
 };
}
module.exports=function mount(app,sql,options={}){
 const db=options.db||database(sql);
 const {SMTP_HOST,SMTP_USER,SMTP_PASS,SMTP_PORT='465',SMTP_FROM}=process.env;
 const mail=options.mail||(SMTP_HOST&&SMTP_USER&&SMTP_PASS&&nodemailer.createTransport({
   host:SMTP_HOST,port:Number(SMTP_PORT),secure:SMTP_PORT==='465',requireTLS:true,
   auth:{user:SMTP_USER,pass:SMTP_PASS},connectionTimeout:10000,socketTimeout:20000,
   disableFileAccess:true,disableUrlAccess:true
 }));
 if(!mail)console.warn('ANI chưa cấu hình SMTP. Chức năng gửi OTP đang tắt.');
 const codes=new Map(),grants=new Map(),limits=new Map(),versions=new Map();
 const now=options.now||Date.now;
 const key=crypto.randomBytes(32);
 const sign=(email,code)=>crypto.createHmac('sha256',key).update(email+'|'+code).digest();
 const minute=60000;
 setInterval(()=>{
  for(const m of [codes,grants,limits])for(const [id,v] of m)if(v.end<=now())m.delete(id);
 },minute).unref();
 function allowed(id,max,ttl){
  let v=limits.get(id);
  if(!v||v.end<=now()){v={end:now()+ttl,count:0};limits.set(id,v)}
  return ++v.count<=max;
 }
 app.locals.aniVersion=id=>versions.get(id)||0;
 app.locals.thuHoiTaiKhoanANI = function(id) {
   versions.set(id, (versions.get(id) || 0) + 1);
   for (const [email, entry] of codes) {
     if (entry.user?.MaTK === id) codes.delete(email);
   }
   for (const [key, grant] of grants) {
     if (grant.user?.MaTK === id) grants.delete(key);
   }
 };
 // Phiên đăng nhập tạo trước lần đổi mật khẩu sẽ hết hiệu lực.
 app.use((req,res,next)=>{
  const s=req.session;
  if(s?.user){
   const id=s.user.MaTK,version=versions.get(id)||0;
   if((s.aniVersion||0)!==version){
    // Xóa phiên cũ nhưng vẫn cho phép xác thực lại ngay trong yêu cầu này.
    const url=req.path.toLowerCase().replace(/\/$/,'');
    if(req.method==='POST' && (url==='/api/login'||url.startsWith('/api/reset/'))){
     return s.regenerate(err=>{
      if(err)return res.status(500).json({message:'Không thể tạo phiên mới. Vui lòng thử lại.'});
      next();
     });
    }
    return s.destroy(()=>{
     if(url.startsWith('/api/'))return res.status(401).json({message:'Phiên đã hết hạn. Vui lòng đăng nhập lại.'});
     res.redirect('/login.html');
    });
   }
  }
  next();
 });
 app.get('/login.html',(req,res)=>res.set('Cache-Control','no-store').sendFile(path.join(__dirname,'..','public','login.html')));
 const fail=(res,status,message)=>res.status(status).json({message});
 const invalid=res=>fail(res,400,'Mã không đúng hoặc đã hết hạn. Hãy kiểm tra lại hoặc yêu cầu mã mới.');
 const expired=res=>fail(res,410,'Phiên xác thực hết hạn. Vui lòng yêu cầu mã mới.');
 const slow=res=>fail(res,429,'Bạn đã thử quá nhiều lần. Vui lòng thử lại sau.');
 function route(name,handler){
  app.post('/api/reset/'+name,async(req,res)=>{
   res.set('Cache-Control','no-store');
   if(!req.is('application/json'))return fail(res,415,'Yêu cầu không hợp lệ.');
   if(!allowed(name+':'+req.ip,30,10*minute))return slow(res);
   const body=req.body||{};
   const email=typeof body.email==='string'?body.email.trim().toLowerCase():'';
   if(name!=='finish' && (email.length>254||!/^[a-z0-9._%+'-]+@[a-z0-9.-]+\.[a-z]{2,63}$/.test(email)))
     return fail(res,400,'Email không hợp lệ.');
   try{await handler(res,body,email)}
   catch{fail(res,503,'Hệ thống tạm thời chưa xử lý được yêu cầu.')}
  });
 }
 app.locals.validEmail=e=>typeof e==='string' && e.length<=100 && /^[a-z0-9._%+'-]+@[a-z0-9.-]+\.[a-z]{2,63}$/.test(e);
 app.locals.invite=async(email,id,login)=>{
  if (!mail) {
    console.log('OTP: Chưa cấu hình SMTP.');
    return false;
  }

  if (!allowed('wait:' + email, 1, minute)) {
      console.log('OTP: Chưa đủ 60 giây để gửi lại.');
      return false;
  }

  if (!allowed('hour:' + email, 5, 60 * minute)) {
      console.log('OTP: Đã vượt quá 5 lần gửi trong 1 giờ.');
      return false;
  }

  const user = await db.lookup(email);

  if (!user) {
      console.log('OTP: Không tìm thấy tài khoản liên kết duy nhất.');
      return false;
  }

  if (user.MaTK !== id) {
      console.log('OTP: Mã tài khoản không khớp.');
      return false;
  }
  const code=String(crypto.randomInt(1000000)).padStart(6,'0');
  const entry={user,mac:sign(email,code),end:now()+5*minute,tries:0};
  codes.set(email,entry);
  try{
   await mail.sendMail({from:SMTP_FROM||SMTP_USER,to:{address:user.Email.trim(),name:''},
    subject:'ANI English Center – Thiết lập tài khoản',
    text:'Tên đăng nhập của bạn là '+login+'. Mã OTP là '+code+'. Trong 5 phút, mở trang đăng nhập ANI, chọn “Đã có mã OTP?”, nhập email và mã để đặt mật khẩu. Nếu hết hạn, chọn Quên mật khẩu để xin mã mới. Không chia sẻ mã này.'});
   return true;
  }catch(err){
   if(codes.get(email)===entry)codes.delete(email);
   console.error('Lỗi gửi OTP:', err.code, err.responseCode, err.command);
   return false;
  }
 };
 route('request',(res,body,email)=>{
  if(!mail)return fail(res,503,'Trung tâm chưa cấu hình gửi email.');
  if(!allowed('wait:'+email,1,minute)||!allowed('hour:'+email,5,60*minute))return slow(res);
  const entry={end:now()+5*minute,tries:0};
  codes.set(email,entry);
  for(const [id,g] of grants)if(g.email===email)grants.delete(id);
  res.status(202).json({ok:true});
  setImmediate(async()=>{
   try{
    const user=await db.lookup(email);
    if(!user||codes.get(email)!==entry||entry.end<=now())return;
    const otp=String(crypto.randomInt(1000000)).padStart(6,'0');
    entry.user=user;entry.mac=sign(email,otp);
    await mail.sendMail({from:SMTP_FROM||SMTP_USER,to:{address:user.Email.trim(),name:''},
     subject:'ANI English Center – Mã đặt lại mật khẩu',
     text:'Mã OTP của bạn là '+otp+'. Mã có hiệu lực 5 phút và chỉ dùng một lần. Không chia sẻ mã với bất kỳ ai. Nếu bạn không yêu cầu, hãy bỏ qua thư này.'});
   }catch{
    if(codes.get(email)===entry)codes.delete(email);
    console.error('ANI không thể tra cứu hồ sơ hoặc gửi OTP. Kiểm tra SQL Server và SMTP.');
   }
  });
 });
 route('verify',(res,{otp},email)=>{
  const entry=codes.get(email);
  if(!entry?.mac||entry.end<=now())return invalid(res);
  if(typeof otp!=='string'||!/^\d{6}$/.test(otp)||!crypto.timingSafeEqual(sign(email,otp),entry.mac)){
   if(++entry.tries>=5)codes.delete(email);
   return invalid(res);
  }
  codes.delete(email);
  const token=crypto.randomBytes(32).toString('hex');
  grants.set(digest(token),{email,user:entry.user,end:now()+5*minute});
  res.json({token});
 });
 route('finish',async(res,{token,password})=>{
  if(typeof token!=='string'||token.length!==64)return expired(res);
  const id=digest(token),g=grants.get(id);
  if(!g||g.end<=now())return expired(res);
  if(typeof password!=='string'||[...password.trim()].length<12||Buffer.byteLength(password)>72)
    return fail(res,400,'Mật khẩu cần ít nhất 12 ký tự, tối đa 72 byte.');
  grants.delete(id);
  const hash=await bcrypt.hash(password,12);
  if(!await db.update(g.email,g.user,hash))return expired(res);
  const uid=g.user.MaTK;
  versions.set(uid,(versions.get(uid)||0)+1);
  codes.delete(g.email);
  res.json({ok:true});
 });
};
