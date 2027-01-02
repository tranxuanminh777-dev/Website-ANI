'use strict';
const path=require('node:path');
const {range}=require('./thungan94');
const queries={
 monthly:`WITH events AS (
 SELECT NgayDangKy AS dt,1 reg,0 hp,0 books,0 cost FROM dbo.PHIEUDK
 UNION ALL SELECT NgayThanhToan,0,SoTien,0,0 FROM dbo.PHIEUTHUHP
 UNION ALL SELECT CAST(NgayThanhToan AS date),0,0,ThanhTien,0 FROM dbo.vw_ChiTietDonHang WHERE TrangThai=N'Hoàn thành'
 UNION ALL SELECT NgayChi,0,0,0,SoTien FROM dbo.PHIEUCHI)
 SELECT CONVERT(char(7),dt,126) Thang,SUM(reg) SoDK,SUM(hp) HocPhi,SUM(books) BanSach,SUM(cost) TongChi
 FROM events WHERE dt BETWEEN @a AND @b GROUP BY CONVERT(char(7),dt,126) ORDER BY Thang`,
 advisors:`SELECT n.MaNV,n.HoTen,COUNT(d.MaDK) SoDK,COUNT(DISTINCT d.MaHV) SoHV,ISNULL(SUM(d.TongHocPhi),0) GiaTri
 FROM dbo.NHANVIEN n LEFT JOIN dbo.PHIEUDK d ON d.MaNV=n.MaNV AND d.NgayDangKy BETWEEN @a AND @b
 WHERE n.ChucVu=N'Tư vấn viên' OR d.MaDK IS NOT NULL GROUP BY n.MaNV,n.HoTen ORDER BY SoDK DESC,n.MaNV`,
 courses:`SELECT k.MaKH,k.TenKH,COUNT(d.MaDK) SoDK,COUNT(DISTINCT d.MaHV) SoHV,ISNULL(SUM(d.TongHocPhi),0) GiaTri
 FROM dbo.KHOAHOC k LEFT JOIN dbo.LOPHOC l ON k.MaKH=l.MaKH
 LEFT JOIN dbo.PHIEUDK d ON d.MaLop=l.MaLop AND d.NgayDangKy BETWEEN @a AND @b
 GROUP BY k.MaKH,k.TenKH ORDER BY SoDK DESC,k.MaKH`,
 classes:`WITH attendance AS (
 SELECT h.MaLop,COUNT(*) DaDD,SUM(CASE WHEN p.TrangThai=N'Có mặt' THEN 1 ELSE 0 END) CoMat
 FROM dbo.PHIEUDD p JOIN dbo.CTLICHHOC c ON c.MaCTLH=p.MaCTLH JOIN dbo.LICHHOC h ON h.MaLich=c.MaLich
 WHERE c.NgayHoc BETWEEN @a AND @b GROUP BY h.MaLop),
 feedback AS (
 SELECT d.MaLop,COUNT(*) LuotDG,CAST(AVG(CAST(g.DiemKhoaHoc AS decimal(6,2))) AS decimal(6,2)) DiemKH,
 CAST(AVG(CAST(g.DiemGiangVien AS decimal(6,2))) AS decimal(6,2)) DiemGV
 FROM dbo.DANHGIA g JOIN dbo.PHIEUDK d ON d.MaDK=g.MaDK WHERE CAST(g.NgayDanhGia AS date) BETWEEN @a AND @b GROUP BY d.MaLop)
 SELECT l.MaLop,l.TenLop,ISNULL(a.DaDD,0) DaDD,ISNULL(a.CoMat,0) CoMat,
 CAST(100.0*a.CoMat/NULLIF(a.DaDD,0) AS decimal(6,2)) TyLe,ISNULL(f.LuotDG,0) LuotDG,f.DiemKH,f.DiemGV
 FROM dbo.LOPHOC l LEFT JOIN attendance a ON a.MaLop=l.MaLop LEFT JOIN feedback f ON f.MaLop=l.MaLop
 WHERE a.MaLop IS NOT NULL OR f.MaLop IS NOT NULL OR (l.NgayBatDau<=@b AND l.NgayKetThuc>=@a) ORDER BY l.MaLop`,
 debt:`SELECT d.MaLop,l.TenLop,COUNT(*) SoNo,SUM(d.TongHocPhi) ConNo,
 SUM(CASE WHEN d.HanThanhToan<@b THEN d.TongHocPhi ELSE 0 END) QuaHan
 FROM dbo.PHIEUDK d JOIN dbo.LOPHOC l ON l.MaLop=d.MaLop WHERE d.NgayDangKy<=@b AND d.TongHocPhi>0
 AND NOT EXISTS (SELECT 1 FROM dbo.PHIEUTHUHP p WHERE p.MaDK=d.MaDK AND p.NgayThanhToan<=@b)
 GROUP BY d.MaLop,l.TenLop ORDER BY ConNo DESC,d.MaLop`,
 expense:`SELECT LoaiChi,COUNT(*) SoPhieu,SUM(SoTien) TongChi FROM dbo.PHIEUCHI WHERE NgayChi BETWEEN @a AND @b GROUP BY LoaiChi ORDER BY TongChi DESC`
};
const head={Thang:'Tháng',SoDK:'Lượt đăng ký',HocPhi:'Thu học phí',BanSach:'Thu bán sách',TongChi:'Tổng chi',TongThu:'Tổng thu',Net:'Thu trừ chi',MaNV:'Mã NV',HoTen:'Tư vấn viên',SoHV:'Học viên riêng biệt',GiaTri:'Giá trị đăng ký',MaKH:'Mã khóa',TenKH:'Khóa học',MaLop:'Mã lớp',TenLop:'Tên lớp',DaDD:'Lượt điểm danh',CoMat:'Có mặt',TyLe:'Chuyên cần (%)',LuotDG:'Lượt đánh giá',DiemKH:'Điểm khóa / 5',DiemGV:'Điểm GV / 5',SoNo:'Phiếu còn nợ',ConNo:'Nợ cuối kỳ',QuaHan:'Nợ quá hạn',LoaiChi:'Loại chi',SoPhieu:'Số phiếu',Muc:'Chỉ tiêu',GiaTriSo:'Giá trị'};
const specs=[
 ['overview','Tổng hợp','Muc GiaTriSo'],['monthly','Theo tháng','Thang SoDK HocPhi BanSach TongThu TongChi Net'],
 ['advisors','Tư vấn viên','MaNV HoTen SoDK SoHV GiaTri'],['courses','Khóa học','MaKH TenKH SoDK SoHV GiaTri'],
 ['classes','Chất lượng lớp','MaLop TenLop DaDD CoMat TyLe LuotDG DiemKH DiemGV'],
 ['debt','Công nợ','MaLop TenLop SoNo ConNo QuaHan'],['expense','Khoản chi','LoaiChi SoPhieu TongChi']];
function check(ok,msg,status=400){if(!ok)throw Object.assign(Error(msg),{status95:status})}
function money(v){const c=Math.round(Number(v)*100);check(Number.isSafeInteger(c),'Vượt giới hạn tiền tệ.',409);return c}
function aggregate(data){
 const sum=(rows,k)=>rows.reduce((a,r)=>a+Number(r[k]),0);
 const cash=(rows,k)=>rows.reduce((a,r)=>a+money(r[k]),0)/100;
 for(const r of data.monthly){
  r.TongThu=(money(r.HocPhi)+money(r.BanSach))/100;
  r.Net=(money(r.TongThu)-money(r.TongChi))/100;
 }
 const t={SoDK:sum(data.monthly,'SoDK')};
 for(const k of ['HocPhi','BanSach','TongThu','TongChi','Net'])t[k]=cash(data.monthly,k);
 for(const k of ['ConNo','QuaHan'])t[k]=cash(data.debt,k);
 check(t.SoDK===sum(data.advisors,'SoDK')&&t.SoDK===sum(data.courses,'SoDK')&&t.TongChi===cash(data.expense,'TongChi'),'Số liệu tổng hợp chưa khớp. Kiểm tra đăng ký hoặc khoản chi.',409);
 const count=sum(data.classes,'DaDD');
 t.TyLe=count?Math.round(sum(data.classes,'CoMat')*10000/count)/100:null;
 t.LuotDG=sum(data.classes,'LuotDG');
 data.overview=Object.entries(t).map(([k,v])=>({Muc:head[k],GiaTriSo:v}));
 return data;
}
async function report(sql,q){
 const data=range(q);
 const tx=new sql.Transaction();
 await tx.begin(sql.ISOLATION_LEVEL.SERIALIZABLE);
 try{
  for(const [k,stmt] of Object.entries(queries)){
   const result=await new sql.Request(tx).input('startDay',sql.VarChar(10),data.start).input('endDay',sql.VarChar(10),data.end)
    .query('DECLARE @a date=CONVERT(date,@startDay,23),@b date=CONVERT(date,@endDay,23); '+stmt);
   data[k]=result.recordset;
  }
  await tx.commit();
 }catch(e){try{await tx.rollback()}catch{}throw e}
 return aggregate(data);
}
function excel(data,group){
 const wb=new (require('exceljs').Workbook)();
 const finance={overview:[['monthly','Thu chi theo tháng','Thang HocPhi BanSach TongThu TongChi'],specs[5],specs[6]],income:[['monthly','Khoản thu','Thang HocPhi BanSach TongThu']],expense:[specs[6],['monthly','Chi theo tháng','Thang TongChi']],debt:[specs[5]]};
 for(const [key,name,keys] of finance[group]||specs){
  const cols=keys.split(' '),sh=wb.addWorksheet(name,{views:[{state:'frozen',ySplit:3}]});
  for(const i of [1,2])sh.mergeCells(i,1,i,cols.length);
  sh.getCell('A1').value='ANI   /   '+name.toUpperCase();
  sh.getCell('A2').value=(key==='debt'||data.start==='1900-01-01'?'Đến '+data.end:data.start+' → '+data.end)+'   •   VND';
  sh.getRow(3).values=cols.map(c=>head[c]);
  cols.forEach((k,j)=>{const c=sh.getColumn(j+1);c.width=['Muc','GiaTriSo','TenKH','TenLop','HoTen','LoaiChi'].includes(k)?34:22});
  for(const row of data[key]){
   const cells=sh.addRow(cols.map(c=>row[c]??null));
   cells.eachCell(cell=>{if(typeof cell.value==='number')cell.numFmt='#,##0.00;[Red](#,##0.00);0'});
  }
  for(const i of [1,3]){
    sh.getRow(i).height=25;sh.getRow(i).eachCell(c=>{
     c.font={bold:true,color:{argb:i===1?'FFFFFFFF':'FF133358'}};
     c.fill={type:'pattern',pattern:'solid',fgColor:{argb:i===1?'FF124D85':'FFFFD353'}};
    });
  }
  if(key!=='overview')sh.autoFilter={from:{row:3,column:1},to:{row:3,column:cols.length}};
  else for(const note of ['Thu theo ngày nhận tiền. Giá trị đăng ký theo ngày lập phiếu.','Công nợ tính đến cuối kỳ, gồm nợ từ trước kỳ.','Chuyên cần tính trên số lượt đã điểm danh. Ô trống nghĩa là chưa có dữ liệu.','Bảng theo tháng chỉ liệt kê các tháng có phát sinh.']){
    const n=sh.rowCount+1;sh.mergeCells(n,1,n,2);sh.getRow(n).height=34;sh.getCell('A'+n).value=note;sh.getCell('A'+n).alignment={wrapText:true};
  }
 }
 return wb;
}
async function accounts(sql){
 return (await sql.query`SELECT t.MaTK,t.TenDN,t.TrangThai,t.YeuCauDoiMatKhau,
 CONVERT(char(16),t.LanDangNhapCuoi,120) LanCuoi,
 CASE t.VaiTro WHEN 'HocVien' THEN N'Học viên' WHEN 'GiangVien' THEN N'Giảng viên' ELSE n.ChucVu END AS Nhom,
 COALESCE(h.HoTen,g.HoTen,n.HoTen) HoTen
 FROM dbo.TAIKHOAN t LEFT JOIN dbo.HOCVIEN h ON t.MaTK=h.MaTK
 LEFT JOIN dbo.GIANGVIEN g ON t.MaTK=g.MaTK LEFT JOIN dbo.NHANVIEN n ON t.MaTK=n.MaTK
 ORDER BY t.TenDN`).recordset;
}
async function change(sql,app,user,body){
 const {MaTK,action}=body||{};
 check(typeof MaTK==='string'&&/^[A-Za-z0-9]{1,10}$/.test(MaTK)&&['lock','unlock','password'].includes(action),'Yêu cầu không hợp lệ.');
 check(MaTK.toLowerCase()!==user.MaTK.toLowerCase(),'Không tự thay đổi tài khoản quản lý tại đây.',403);
 check(typeof app.locals.thuHoiTaiKhoanANI==='function','Chưa có chức năng thu hồi phiên của bước 9.2.',503);
 const r=await new sql.Request().input('actor',sql.VarChar(10),user.MaTK).input('target',sql.VarChar(10),MaTK)
 .input('op',sql.VarChar(10),action).query(`
 UPDATE t SET TrangThai=CASE @op WHEN 'lock' THEN 0 WHEN 'unlock' THEN 1 ELSE t.TrangThai END,
 YeuCauDoiMatKhau=CASE WHEN @op='password' THEN 1 ELSE t.YeuCauDoiMatKhau END
 OUTPUT INSERTED.MaTK AS MaTK
 FROM dbo.TAIKHOAN t WHERE t.MaTK=@target AND t.MaTK<>@actor
 AND ((@op='lock' AND t.TrangThai=1) OR (@op='unlock' AND t.TrangThai=0)
 OR (@op='password' AND t.TrangThai=1 AND t.YeuCauDoiMatKhau=0))
 AND NOT EXISTS(SELECT 1 FROM dbo.NHANVIEN n WHERE n.MaTK=t.MaTK AND n.ChucVu=N'Quản lý')
 AND EXISTS(SELECT 1 FROM dbo.NHANVIEN n JOIN dbo.TAIKHOAN m ON m.MaTK=n.MaTK
 WHERE n.MaTK=@actor AND n.ChucVu=N'Quản lý' AND m.VaiTro='NhanVien' AND m.TrangThai=1 AND m.YeuCauDoiMatKhau=0)`);
 check(r.recordset.length===1,'Tài khoản quản lý được bảo vệ hoặc trạng thái đã thay đổi. Hãy tải lại.',409);
 app.locals.thuHoiTaiKhoanANI(r.recordset[0].MaTK);
 return {message:'Đã cập nhật tài khoản và thu hồi phiên cũ.'};
}
function mount(app,sql){
 function route(method,url,fn){
  app[method](url,async(req,res)=>{
   res.set('Cache-Control','no-store');
   const u=req.session?.user;
   if(!u)return url.endsWith('.html')?res.redirect('/login.html'):res.status(401).json({message:'Cần đăng nhập.'});
   if(u.VaiTro!=='NhanVien'||u.ChucVu!=='Quản lý'||!u.MaTK)return res.status(403).json({message:'Chỉ dành cho quản lý.'});
   try{await fn(req,res,u)}catch(e){
    if(e.status95||e.ani94)return res.status(e.status95||e.ani94).json({message:e.message});
    console.error('ANI 9.5',e.code,e.number,e.lineNumber);
    res.status(500).json({message:'Không xử lý được yêu cầu quản lý. Hãy xem Terminal.'});
   }
  });
 }
 const root='/api/quanly/';
 route('get','/quanly-dieuhanh.html',(req,res)=>res.sendFile(path.join(__dirname,'dieuhanh95.html')));
 route('get',root+'kpi-trend',async(req,res)=>{
 const result=await sql.query(`DECLARE @today date=CAST(SYSDATETIMEOFFSET() AT TIME ZONE 'SE Asia Standard Time' AS date);
 WITH months AS (SELECT DATEADD(month,-v.n,DATEFROMPARTS(YEAR(@today),MONTH(@today),1)) a FROM (VALUES(0),(1),(2),(3),(4),(5)) v(n)),
 periods AS (SELECT a,CASE WHEN EOMONTH(a)<@today THEN EOMONTH(a) ELSE @today END b FROM months)
 SELECT CONVERT(char(7),a,126) Thang,
 (SELECT COUNT(DISTINCT MaHV) FROM dbo.PHIEUDK WHERE NgayDangKy BETWEEN a AND b) HocVien,
 (SELECT COUNT(DISTINCT MaGV) FROM dbo.LOPHOC WHERE NgayBatDau<=b AND NgayKetThuc>=a) GiangVien,
 (SELECT COUNT(DISTINCT MaKH) FROM dbo.LOPHOC WHERE NgayBatDau<=b AND NgayKetThuc>=a) KhoaHoc,
 (SELECT COUNT(*) FROM dbo.LOPHOC WHERE NgayBatDau<=b AND NgayKetThuc>=a) LopHoc,
 ISNULL((SELECT SUM(SoTien) FROM dbo.PHIEUTHUHP WHERE NgayThanhToan BETWEEN a AND b),0)+
 ISNULL((SELECT SUM(ThanhTien) FROM dbo.vw_ChiTietDonHang WHERE TrangThai=N'Hoàn thành' AND CAST(NgayThanhToan AS date) BETWEEN a AND b),0) DoanhThu
 FROM periods ORDER BY a`);
 res.json(result.recordset);
 });
 route('get',root+'tong-hop',async(req,res)=>res.json(await report(sql,req.query)));
 route('get',root+'excel',async(req,res)=>{
  const d=await report(sql,req.query),bin=await excel(d,req.query.group).xlsx.writeBuffer();
  res.attachment('ANI_QuanLy_'+d.start+'_'+d.end+'.xlsx').send(Buffer.from(bin));
 });
 route('get',root+'tai-khoan',async(req,res)=>res.json(await accounts(sql)));
 route('post',root+'tai-khoan',async(req,res,u)=>{
   check(req.is('application/json'),'Cần gửi dữ liệu JSON.',415);
   res.json(await change(sql,app,u,req.body));
 });
}
module.exports=Object.assign(mount,{report,accounts,aggregate,excel,specs});
