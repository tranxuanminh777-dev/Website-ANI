'use strict';
const path=require('node:path'),{randomBytes}=require('node:crypto');
const categories='IELTS|TOEIC|Cambridge|VSTEP|Giao tiếp|Ngữ pháp|Từ vựng|Phát âm|Tiếng Anh thiếu nhi|Giáo trình ANI|Khác'.split('|');
const id=x=>typeof x==='string'&&/^[a-z0-9]{1,10}$/i.test(x);
const code=p=>p+randomBytes(4).toString('hex').toUpperCase();
const integer=(x,max,min=1)=>Number.isSafeInteger(x)&&x>=min&&x<=max;
function check(ok,msg='Kiểm tra dữ liệu nhập.',status=400){if(!ok)throw Object.assign(Error(msg),{ani98:status})}
function role(u){
 if(!id(u?.MaNguoiDung)||!id(u.MaTK))return '';
 if(u.VaiTro==='HocVien')return 'hv';
 if(u.VaiTro==='NhanVien')return u.ChucVu==='Thu ngân'?'tn':u.ChucVu==='Quản lý'?'ql':'';
 return '';
}
const catalog=`SELECT k.*,s.TacGia,s.NhaXuatBan,s.MoTa,s.NoiBat FROM dbo.vw_TonKhoSach k JOIN dbo.SACH s ON s.MaSach=k.MaSach
 WHERE k.TrangThai=1 OR @staff=1 ORDER BY s.NoiBat DESC,k.TenSach,k.MaSach`;
const orders=`SELECT d.MaDH,d.MaSach,d.TenSach,d.SoLuong,d.DonGiaBan,d.ThanhTien,d.TrangThai,d.PhuongThuc,
 CONVERT(char(16),d.NgayDat,120) Ngay,CONVERT(char(16),d.NgayThanhToan,120) DaThu
 FROM dbo.vw_ChiTietDonHang d WHERE d.MaHV=@who ORDER BY d.NgayDat DESC,d.MaDH,d.MaSach`;
const receipts=`SELECT n.MaPN,CONVERT(char(10),n.NgayNhap,23) Ngay,n.NhaCungCap,n.MaPhieuChi,n.GiaTriNhap,n.KetQua,
 (SELECT STRING_AGG(CONVERT(nvarchar(max),CONCAT(s.TenSach,N' × ',c.SoLuong,N' · ',c.DonGiaNhap,N' đ/cuốn')),N' / ') FROM dbo.CTNHAPSACH c JOIN dbo.SACH s ON s.MaSach=c.MaSach WHERE c.MaPN=n.MaPN) AS ChiTiet
 FROM dbo.vw_DoiSoatNhapSach n ORDER BY n.NgayNhap DESC,n.MaPN DESC`;
function run(sql,tx,args,stmt){
 const req=tx?new sql.Request(tx):new sql.Request();
 for(const [k,v] of Object.entries(args))req.input(k,typeof v==='number'?sql.Decimal(18,2):typeof v==='boolean'?sql.Bit:['who','book','dh','pn','pc','newid'].includes(k)?sql.VarChar(10):sql.NVarChar(500),v);
 return req.query(stmt).then(r=>r.recordset||[]);
}
async function read(sql,r,who){
 const books=await run(sql,null,{staff:r!=='hv'},catalog);
 const lines=r==='hv'?await run(sql,null,{who},orders):[];
 const slips=r==='hv'?[]:await run(sql,null,{},receipts);
 if(r==='hv')for(const x of books)for(const k of ['DaBan','TongNhap','DaGiu','TonThucTe','MucTonToiThieu'])delete x[k];
 return {r,books,lines,slips,categories};
}
function prepare(a,b){
 const book=b.book,qty=b.qty,dh=b.dh,pn=b.pn;
 if(['cart','stock','save'].includes(a))check(id(book));
 if(a==='cart'){
  check(integer(qty,999,0)&&integer(b.old,999,0)&&(!b.old||id(dh))&&(!qty||Number.isFinite(b.price)&&b.price>0&&b.price<=999999999999));
  return {book,qty,old:b.old,dh:b.old?dh:null,price:qty?b.price:0,newid:code('DH')};
 }
 if(a==='cancel'||a==='order'){check(id(dh));return {dh}}
 if(a==='save'){
  check(typeof b.title==='string'&&b.title.trim()&&b.title.length<=200&&typeof b.author==='string'&&b.author.length<=150&&categories.includes(b.cat));
  check(integer(b.price,999999999999)&&integer(b.low,999999,0)&&typeof b.active==='boolean'&&typeof b.create==='boolean');
  return {book,title:b.title.trim(),author:b.author.trim()||null,cat:b.cat,price:b.price,low:b.low,active:b.active,create:b.create};
 }
 if(a==='stock'){
  check(id(pn)&&integer(qty,99999)&&integer(b.cost,999999999)&&qty*b.cost<=999999999999&&typeof b.vendor==='string'&&b.vendor.trim()&&b.vendor.length<=150);
  return {pn,book,qty,cost:b.cost,vendor:b.vendor.trim()};
 }
 check(a==='pay'&&id(pn)&&integer(b.amount,999999999999)&&['Tiền mặt','Chuyển khoản'].includes(b.method));
 return {pn,amount:b.amount,method:b.method,pc:code('PC')};
}
const writes={
 cart:`DECLARE @g varchar(10);
 SELECT @g=MaDH FROM dbo.DONHANG WITH(UPDLOCK,HOLDLOCK) WHERE MaHV=@who AND TrangThai=N'Giỏ hàng';
 IF (@old>0 AND (@g IS NULL OR @g<>@dh)) OR ISNULL((SELECT SoLuong FROM dbo.CTDONHANG WHERE MaDH=@g AND MaSach=@book),0)<>@old
 THROW 51980,N'Giỏ đã thay đổi. Tải lại trang.',1;
 IF @qty=0 BEGIN DELETE dbo.CTDONHANG WHERE MaDH=@g AND MaSach=@book; END
 ELSE BEGIN
 IF NOT EXISTS(SELECT 1 FROM dbo.vw_TonKhoSach WHERE MaSach=@book AND TrangThai=1 AND KhaDung>=@qty AND GiaBan=@price)
 THROW 51981,N'Giá hoặc tồn kho đã thay đổi. Tải lại trang.',1;
 IF @g IS NULL BEGIN SET @g=@newid; INSERT dbo.DONHANG(MaDH,MaHV) VALUES(@g,@who); END;
 IF @old=0 INSERT dbo.CTDONHANG(MaDH,MaSach,SoLuong,DonGiaBan) VALUES(@g,@book,@qty,@price);
 ELSE UPDATE dbo.CTDONHANG SET SoLuong=@qty,DonGiaBan=@price WHERE MaDH=@g AND MaSach=@book;
 END;`,
 order:`UPDATE dbo.DONHANG SET TrangThai=N'Chờ xác nhận',NgayDat=SYSDATETIME() WHERE MaDH=@dh AND MaHV=@who AND TrangThai=N'Giỏ hàng';
 IF @@ROWCOUNT<>1 THROW 51982,N'Giỏ đã thay đổi.',1;`,
 cancel:`UPDATE dbo.DONHANG SET TrangThai=N'Đã hủy' WHERE MaDH=@dh AND MaHV=@who AND TrangThai=N'Chờ xác nhận';
 IF @@ROWCOUNT<>1 THROW 51983,N'Chỉ hủy được đơn của bạn đang chờ xác nhận.',1;`,
 save:`IF @create=1 INSERT dbo.SACH(MaSach,TenSach,TacGia,LoaiSach,GiaBan,MucTonToiThieu,TrangThai) VALUES(@book,@title,@author,@cat,@price,@low,@active);
 ELSE BEGIN UPDATE dbo.SACH SET TenSach=@title,TacGia=@author,LoaiSach=@cat,GiaBan=@price,MucTonToiThieu=@low,TrangThai=@active WHERE MaSach=@book;
 IF @@ROWCOUNT<>1 THROW 51984,N'Không tìm thấy sách.',1; END;`,
 stock:`INSERT dbo.PHIEUNHAPSACH(MaPN,NhaCungCap,MaNV) VALUES(@pn,@vendor,@who);
 INSERT dbo.CTNHAPSACH(MaPN,MaSach,SoLuong,DonGiaNhap) VALUES(@pn,@book,@qty,@cost);`,
 pay:`INSERT dbo.PHIEUCHI(MaPhieuChi,LoaiChi,NoiDungChi,SoTien,NguoiNhan,PhuongThuc,MaNV)
 SELECT @pc,N'Nhập sách',CONCAT(N'Nhập sách ',MaPN),GiaTriNhap,NhaCungCap,@method,@who FROM dbo.vw_DoiSoatNhapSach
 WHERE MaPN=@pn AND MaPhieuChi IS NULL AND GiaTriNhap=@amount AND LEN(NhaCungCap)<=150;
 IF @@ROWCOUNT<>1 THROW 51985,N'Phiếu đã chi hoặc cần đối soát.',1;
 UPDATE dbo.PHIEUNHAPSACH SET MaPhieuChi=@pc WHERE MaPN=@pn AND MaPhieuChi IS NULL;
 IF @@ROWCOUNT<>1 OR NOT EXISTS(SELECT 1 FROM dbo.vw_DoiSoatNhapSach WHERE MaPN=@pn AND KetQua=N'Khớp') THROW 51986,N'Không khớp tiền nhập.',1;`
};
const snapshot=`SELECT c.MaSach,c.SoLuong,c.DonGiaBan,k.GiaBan,k.TrangThai,k.KhaDung FROM dbo.DONHANG d WITH(UPDLOCK,HOLDLOCK)
 JOIN dbo.CTDONHANG c ON c.MaDH=d.MaDH JOIN dbo.vw_TonKhoSach k ON k.MaSach=c.MaSach WHERE d.MaDH=@dh AND d.MaHV=@who AND d.TrangThai=N'Giỏ hàng' ORDER BY c.MaSach`;
async function mutate(sql,who,a,b){
 const args={who,...prepare(a,b)},tx=new sql.Transaction();
 await tx.begin(sql.ISOLATION_LEVEL.SERIALIZABLE);
 try{
  if(a==='order'){
   const rows=await run(sql,tx,args,snapshot);
   check(rows.length&&rows.every(x=>x.TrangThai&&+x.KhaDung>=x.SoLuong&&x.GiaBan===x.DonGiaBan)&&JSON.stringify(rows.map(x=>[x.MaSach,x.SoLuong,x.DonGiaBan]))===JSON.stringify(b.items),'Giỏ rỗng, giá hoặc tồn đã thay đổi. Tải lại và kiểm tra giỏ.',409);
  }
  await run(sql,tx,args,writes[a]);await tx.commit();
  return {message:({stock:'Đã nhập kho '+args.pn,save:'Đã lưu sách',pay:'Đã lập phiếu chi '+args.pc,order:'Đã đặt đơn '+args.dh,cancel:'Đã hủy đơn',cart:'Đã cập nhật giỏ'})[a]};
 }catch(e){try{await tx.rollback()}catch{}throw e}
}
function mount(app,sql){
 function route(method,url,roles,a){
  app[method](url,async(req,res)=>{
   res.set('Cache-Control','no-store');
   const u=req.session?.user,r=role(u);
   if(!u&&url.endsWith('.html'))return res.redirect('/login.html');
   if(!roles.includes(r))return res.status(u?403:401).json({message:'Hãy đăng nhập đúng vai trò.'});
   if(url.endsWith('.html'))return res.sendFile(path.join(__dirname,'bookstore98.html'));
   try{
    if(!a)return res.json(await read(sql,r,u.MaNguoiDung));
    check(req.is('application/json')&&req.body&&typeof req.body==='object'&&req.get('Sec-Fetch-Site')!=='cross-site');
    res.json(await mutate(sql,u.MaNguoiDung,a,req.body));
   }catch(e){
    const known=e.number>=51980&&e.number<=51986,dup=[2627,2601].includes(e.number);
    if(!e.ani98&&!known&&!dup)console.error('ANI98',e.number,e.code);
    res.status(e.ani98||(known||dup?409:500)).json({message:e.ani98||known?e.message:dup?'Mã đã tồn tại. Kiểm tra lại.':'Không thể xử lý. Tải lại để đối chiếu trước khi thử lại.'});
   }
  });
 }
 const all=['hv','ql','tn'];
 route('get','/ani-bookstore.html',all);
 route('get','/api/bookstore',all);
 for(const [a,r] of Object.entries({cart:'hv',order:'hv',cancel:'hv',stock:'ql',save:'ql',pay:'tn'}))route('post','/api/bookstore/'+a,[r],a);
}
module.exports=Object.assign(mount,{read,snapshot,run});
