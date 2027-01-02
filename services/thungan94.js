'use strict';
const path=require('node:path');
const methods=['Tiền mặt','Chuyển khoản'];
const types=['Lương giảng viên','Lương nhân viên','Thuê mặt bằng','Điện nước và Internet','Quảng cáo','Mua quà tặng','Chi phí khác'];
const today=()=>new Date(Date.now()+25200000).toISOString().slice(0,10);
const valid=v=>typeof v==='string'&&/^[1-9]\d{3}-\d\d-\d\d$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v;
const id=v=>typeof v==='string'&&/^[a-z0-9]{1,10}$/i.test(v);
function demand(ok,message,status=400){if(!ok)throw Object.assign(new Error(message),{ani94:status})}
function range(q){
 const start=q.tuNgay||'1900-01-01',end=q.denNgay||today();
 demand(valid(start)&&valid(end)&&start<=end&&end<=today(),'Khoảng ngày không hợp lệ hoặc vượt quá hôm nay.');
 return {start,end};
}
async function transaction(sql,fn){
 const tx=new sql.Transaction();
 await tx.begin(sql.ISOLATION_LEVEL.SERIALIZABLE);
 try{const data=await fn(tx);await tx.commit();return data}
 catch(e){try{await tx.rollback()}catch{}throw e}
}
function summarize(hp,sach,chi,no){
 const sum=(rows,k)=>rows.reduce((a,b)=>a+Math.round(Number(b[k])*100),0);
 const h=sum(hp,'SoTien'),s=sum(sach,'ThanhTien'),c=sum(chi,'SoTien'),d=sum(no,'ConNo');
 demand([h,s,c,d,h+s,h+s-c].every(Number.isSafeInteger),'Tổng vượt giới hạn tính chính xác.',409);
 return {HocPhi:h/100,BanSach:s/100,TongThu:(h+s)/100,TongChi:c/100,ChenhLech:(h+s-c)/100,CongNo:d/100};
}
async function report(sql,q){
 const {start,end}=range(q);
 const [hp,sach,chi,no]=await transaction(sql,async tx=>{
   const out=[];
   for(const stmt of [
    `SELECT p.MaPhieuThu,CONVERT(char(10),p.NgayThanhToan,23) Ngay,p.MaDK,d.MaHV,h.HoTen,d.MaLop,p.SoTien,p.PhuongThuc,p.MaNV
     FROM dbo.PHIEUTHUHP p JOIN dbo.PHIEUDK d ON d.MaDK=p.MaDK JOIN dbo.HOCVIEN h ON h.MaHV=d.MaHV
     WHERE p.NgayThanhToan BETWEEN @a AND @b ORDER BY p.NgayThanhToan DESC,p.MaPhieuThu`,
    `SELECT MaDH,CONVERT(char(10),NgayThanhToan,23) Ngay,MaHV,MaSach,TenSach,SoLuong,DonGiaBan,ThanhTien,PhuongThuc,MaNV
     FROM dbo.vw_ChiTietDonHang WHERE TrangThai=N'Hoàn thành' AND CAST(NgayThanhToan AS date) BETWEEN @a AND @b ORDER BY NgayThanhToan DESC,MaDH`,
    `SELECT MaPhieuChi,CONVERT(char(10),NgayChi,23) Ngay,LoaiChi,NoiDungChi,NguoiNhan,SoTien,PhuongThuc,MaNV,GhiChu
     FROM dbo.PHIEUCHI WHERE NgayChi BETWEEN @a AND @b ORDER BY NgayChi DESC,MaPhieuChi`,
    `SELECT d.MaDK,d.MaHV,h.HoTen,d.MaLop,CONVERT(char(10),d.NgayDangKy,23) Ngay,CONVERT(char(10),d.HanThanhToan,23) Han,
     d.TongHocPhi ConNo,CASE WHEN d.HanThanhToan<@b THEN N'Quá hạn' ELSE N'Chưa đến hạn hoặc đến hạn hôm nay' END TinhTrang
     FROM dbo.PHIEUDK d JOIN dbo.HOCVIEN h ON h.MaHV=d.MaHV
     WHERE d.NgayDangKy<=@b AND d.TongHocPhi>0 AND NOT EXISTS
     (SELECT 1 FROM dbo.PHIEUTHUHP p WHERE p.MaDK=d.MaDK AND p.NgayThanhToan<=@b)
     ORDER BY d.HanThanhToan,d.MaDK`
   ]){
     const r=await new sql.Request(tx).input('start',sql.VarChar(10),start).input('endDay',sql.VarChar(10),end)
       .query('DECLARE @a date=CONVERT(date,@start,23),@b date=CONVERT(date,@endDay,23); '+stmt);
     out.push(r.recordset);
   }
   return out;
 });
 return {start,end,hp,sach,chi,no,total:summarize(hp,sach,chi,no)};
}
const labels={HocPhi:'Thu học phí',BanSach:'Thu bán sách',TongThu:'Tổng thu',TongChi:'Tổng chi',ChenhLech:'Thu trừ chi',CongNo:'Nợ học phí cuối kỳ',Ngay:'Ngày',MaPhieuThu:'Phiếu thu',MaHV:'Mã HV',MaDK:'Mã ĐK',HoTen:'Học viên',MaLop:'Lớp',SoTien:'Số tiền',PhuongThuc:'Phương thức',MaNV:'Mã NV',MaDH:'Đơn hàng',MaSach:'Mã sách',TenSach:'Tên sách',SoLuong:'Số lượng',DonGiaBan:'Đơn giá',ThanhTien:'Thành tiền',MaPhieuChi:'Phiếu chi',LoaiChi:'Loại chi',NoiDungChi:'Nội dung',NguoiNhan:'Người nhận',GhiChu:'Ghi chú',Han:'Hạn thanh toán',ConNo:'Còn nợ',TinhTrang:'Tình trạng',Muc:'Khoản mục'};
function book(data){
 const wb=new (require('exceljs').Workbook)();
 const sheets=[
 ['Tổng hợp',Object.entries(data.total).map(([k,v])=>({Muc:labels[k],SoTien:v})),'Muc SoTien'],
 ['Học phí',data.hp,'MaPhieuThu Ngay MaDK MaHV HoTen MaLop SoTien PhuongThuc MaNV'],
 ['Bán sách',data.sach,'MaDH Ngay MaHV MaSach TenSach SoLuong DonGiaBan ThanhTien PhuongThuc MaNV'],
 ['Khoản chi',data.chi,'MaPhieuChi Ngay LoaiChi NoiDungChi NguoiNhan SoTien PhuongThuc MaNV GhiChu'],
 ['Công nợ',data.no,'MaDK MaHV HoTen MaLop Ngay Han ConNo TinhTrang']];
 for(const [name,rows,fields] of sheets){
   const keys=fields.split(' '),sheet=wb.addWorksheet(name,{views:[{state:'frozen',ySplit:3}]});
   sheet.mergeCells(1,1,1,keys.length);sheet.getCell('A1').value='ANI  /  '+name.toUpperCase()+'  •  VND';
   sheet.mergeCells(2,1,2,keys.length);sheet.getCell('A2').value=(name==='Công nợ'?'Tính đến '+data.end:(data.start==='1900-01-01'?'Đến '+data.end:data.start+' đến '+data.end));
   sheet.getRow(3).values=keys.map(k=>labels[k]);
   keys.forEach((k,i)=>{const c=sheet.getColumn(i+1);c.width=['Muc','HoTen','TenSach','NoiDungChi','LoaiChi','NguoiNhan','GhiChu','TinhTrang'].includes(k)?36:20;
     if(['SoTien','ThanhTien','DonGiaBan','ConNo'].includes(k))c.numFmt='#,##0.00;[Red](#,##0.00);0'});
   for(const r of rows)sheet.addRow(keys.map(k=>r[k]??''));
   for(const n of [1,3]){const line=sheet.getRow(n);line.height=26;line.eachCell(cell=>{
     cell.font={bold:true,color:{argb:n===1?'FFFFFFFF':'FF123C64'}};
     cell.fill={type:'pattern',pattern:'solid',fgColor:{argb:n===1?'FF114877':'FFFFD155'}};
   })}
   if(name!=='Tổng hợp')sheet.autoFilter={from:{row:3,column:1},to:{row:3,column:keys.length}};
   else {sheet.getCell('A11').value='Công nợ tính đến ngày cuối kỳ.';sheet.getCell('A12').value='Thu trừ chi là dòng tiền thuần.'}
 }
 return wb;
}
async function orders(sql){
 return (await sql.query`SELECT d.MaDH,d.MaHV,h.HoTen,d.TrangThai,d.MaNV,CONVERT(char(10),d.NgayDat,23) Ngay,
 SUM(d.ThanhTien) SoTien,STRING_AGG(CONVERT(nvarchar(max),CONCAT(d.TenSach,N' × ',d.SoLuong)),N', ') Sach
 FROM dbo.vw_ChiTietDonHang d JOIN dbo.HOCVIEN h ON h.MaHV=d.MaHV
 WHERE d.TrangThai IN (N'Chờ xác nhận',N'Chờ nhận sách')
 GROUP BY d.MaDH,d.MaHV,h.HoTen,d.TrangThai,d.MaNV,d.NgayDat ORDER BY d.NgayDat,d.MaDH`).recordset;
}
const procs={chi:'sp_LapPhieuChi',duyet:'sp_CapNhatTrangThaiDonHang',thu:'sp_ThanhToanDonHang'};
const fields={chi:'MaPhieuChi NgayChi LoaiChi NoiDungChi SoTien NguoiNhan PhuongThuc GhiChu',duyet:'MaDH TrangThai GhiChu',thu:'MaDH PhuongThuc MaGiaoDich GhiChu NgayThanhToan'};
async function plan(sql,kind){
 const proc=procs[kind];
 const r=await new sql.Request().input('proc',sql.NVarChar(128),'dbo.'+proc).query(`SELECT name AS Ten,is_output AS DauRa,TYPE_NAME(user_type_id) AS Kieu
 FROM sys.parameters WHERE object_id=OBJECT_ID(@proc,'P') AND parameter_id>0 ORDER BY parameter_id`);
 const keys=(fields[kind]+' MaNV MaTK').split(' ');
 const aliases={manvthungan:'MaNV',mathungan:'MaNV',manvlap:'MaNV',mapc:'MaPhieuChi',trangthaimoi:'TrangThai',noidung:'NoiDungChi',madonhang:'MaDH',magd:'MaGiaoDich'};
 const slots=r.recordset.map(x=>{
  const name=x.Ten.slice(1).toLowerCase(),key=keys.find(k=>k.toLowerCase()===name)||aliases[name];
  demand(/^@[a-z0-9_]+$/i.test(x.Ten)&&keys.includes(key)&&!x.DauRa&&['varchar','nvarchar','date','datetime2','datetime','char','decimal','numeric','money','bigint','int'].includes(x.Kieu),
    proc+' chưa hỗ trợ '+x.Ten+' ('+x.Kieu+').',503);
  return [x.Ten,key];
 });
 const has=k=>slots.some(x=>x[1]===k);
 demand((has('MaNV')||has('MaTK'))&&({chi:['MaPhieuChi','SoTien','LoaiChi','NoiDungChi','NguoiNhan','PhuongThuc'],duyet:['MaDH','TrangThai'],thu:['MaDH','PhuongThuc']})[kind].every(has),'Cần kiểm tra tham số dbo.'+proc,503);
 return {proc,slots};
}
function prepare(kind,b,u){
 const d={MaTK:u.MaTK,MaNV:u.MaNguoiDung,GhiChu:null};
 if(kind!=='duyet'){
   demand(methods.includes(b.PhuongThuc),'Chọn phương thức thanh toán.');
   d.PhuongThuc=b.PhuongThuc;
 }
 if(kind==='chi'){
   demand(typeof b.MaPhieuChi==='string'&&/^PC[A-Z0-9]{8}$/.test(b.MaPhieuChi),'Thiếu mã phiếu chi.');
   demand(types.includes(b.LoaiChi),'Loại chi chưa hợp lệ.');
   demand(Number.isSafeInteger(b.SoTien)&&b.SoTien>0&&b.SoTien<=999999999999,'Số tiền phải là số nguyên dương tối đa 12 chữ số.');
   for(const [k,n] of [['NguoiNhan',150],['NoiDungChi',500]]){
    demand(typeof b[k]==='string'&&b[k].trim()&&b[k].length<=n,'Kiểm tra người nhận và nội dung chi.');
    d[k]=b[k].trim();
   }
   Object.assign(d,{MaPhieuChi:b.MaPhieuChi,NgayChi:today(),LoaiChi:b.LoaiChi,SoTien:b.SoTien});
 }else{
   demand(id(b.MaDH),'Mã đơn hàng không hợp lệ.');
   d.MaDH=b.MaDH;
   if(kind==='duyet')d.TrangThai='Chờ nhận sách';
   else{
     demand(Number.isSafeInteger(b.XacNhanTien)&&b.XacNhanTien>0,'Hãy kiểm tra lại số tiền.');
     d.NgayThanhToan=new Date();
     d.MaGiaoDich=b.MaGiaoDich||null;
     demand(d.MaGiaoDich===null||(d.PhuongThuc==='Chuyển khoản'&&typeof d.MaGiaoDich==='string'&&/^[A-Za-z0-9._-]{1,100}$/.test(d.MaGiaoDich)),'Mã giao dịch không hợp lệ.');
   }
 }
 return d;
}
async function write(sql,kind,b,u){
 const d=prepare(kind,b,u),{proc,slots}=await plan(sql,kind);
 if(d.MaGiaoDich)demand(slots.some(x=>x[1]==='MaGiaoDich'),'Thủ tục chưa nhận mã giao dịch.',409);
 return transaction(sql,async tx=>{
   const q=new sql.Request(tx);
   for(const [k,v] of Object.entries(d)){
     const type=k==='SoTien'?sql.Decimal(18,2):k==='NgayThanhToan'?sql.DateTime2:
      ['MaNV','MaTK','MaPhieuChi','MaDH','NgayChi','MaGiaoDich'].includes(k)?sql.VarChar(100):sql.NVarChar(500);
     q.input('x'+k,type,v);
   }
   if(kind==='thu')q.input('expected',sql.Decimal(18,2),b.XacNhanTien/100);
   const before=kind==='chi'?`IF EXISTS(SELECT 1 FROM dbo.PHIEUCHI WITH(UPDLOCK,HOLDLOCK) WHERE MaPhieuChi=@xMaPhieuChi)
       THROW 51941,N'Mã phiếu đã tồn tại. Hãy đối chiếu trước khi lập lại.',1;`:
    `IF NOT EXISTS(SELECT 1 FROM dbo.DONHANG WITH(UPDLOCK,HOLDLOCK) WHERE MaDH=@xMaDH AND TrangThai=N'${kind==='duyet'?'Chờ xác nhận':'Chờ nhận sách'}')
       THROW 51942,N'Đơn hàng đã đổi trạng thái. Hãy tải lại.',1;
     ${kind==='thu'?`IF ISNULL((SELECT SUM(SoLuong*DonGiaBan) FROM dbo.CTDONHANG WHERE MaDH=@xMaDH),0)<>@expected
       THROW 51943,N'Số tiền đã thay đổi. Hãy kiểm tra lại.',1;`:''}`;
   const after=kind==='chi'?`SELECT 1 FROM dbo.PHIEUCHI WHERE MaPhieuChi=@xMaPhieuChi AND MaNV=@xMaNV AND SoTien=@xSoTien AND LoaiChi=@xLoaiChi AND NguoiNhan=@xNguoiNhan AND NoiDungChi=@xNoiDungChi AND PhuongThuc=@xPhuongThuc AND NgayChi=CONVERT(date,@xNgayChi,23)`:
     `SELECT 1 FROM dbo.DONHANG WHERE MaDH=@xMaDH AND MaNV=@xMaNV AND ${kind==='duyet'?'TrangThai=@xTrangThai':"TrangThai=N'Hoàn thành' AND NgayThanhToan IS NOT NULL AND PhuongThuc=@xPhuongThuc AND ISNULL(MaGiaoDich,'')=ISNULL(@xMaGiaoDich,'')"}`;
   await q.query(`SET XACT_ABORT ON;
     IF NOT EXISTS(SELECT 1 FROM dbo.NHANVIEN n JOIN dbo.TAIKHOAN t ON t.MaTK=n.MaTK
       WHERE n.MaNV=@xMaNV AND n.MaTK=@xMaTK AND n.ChucVu=N'Thu ngân' AND t.TrangThai=1 AND t.VaiTro='NhanVien')
       THROW 51940,N'Không xác nhận được thu ngân.',1;
     ${before}
     ${kind==='duyet'?`IF NOT EXISTS(SELECT 1 FROM dbo.CTDONHANG WHERE MaDH=@xMaDH) OR EXISTS(SELECT 1 FROM dbo.CTDONHANG c LEFT JOIN dbo.vw_TonKhoSach k ON k.MaSach=c.MaSach WHERE c.MaDH=@xMaDH AND (k.KhaDung IS NULL OR k.KhaDung<c.SoLuong OR k.TrangThai=0)) THROW 51942,N'Sách ngừng bán hoặc không đủ tồn kho.',1;`:''}
     DECLARE @rc int;
     EXEC @rc=dbo.${proc} ${slots.map(([name,k])=>name+'=@x'+k).join(',')};
     IF @rc<>0 OR NOT EXISTS(${after}) THROW 51944,N'Không đối chiếu được kết quả ghi.',1;`);
   return {message:kind==='chi'?'Đã lập phiếu '+d.MaPhieuChi:kind==='thu'?'Đã ghi nhận thanh toán sách.':'Đã xác nhận đơn hàng.'};
 });
}
function mount(app,sql){
 function route(verb,url,fn){
  app[verb](url,async(req,res)=>{
    const u=req.session?.user;
    res.set('Cache-Control','no-store');
    if(!u)return url.endsWith('.html')?res.redirect('/login.html'):res.status(401).json({message:'Cần đăng nhập.'});
    if(u.VaiTro!=='NhanVien'||u.ChucVu!=='Thu ngân'||!id(u.MaTK)||!id(u.MaNguoiDung))
       return res.status(403).json({message:'Chức năng dành cho thu ngân.'});
    try{await fn(req,res,u)}catch(e){
      if(e.ani94)return res.status(e.ani94).json({message:e.message});
      const n=Number(e.number||e.originalError?.info?.number);
      if(n>=51000&&n<=51999)return res.status(409).json({message:e.message});
      if([2601,2627].includes(n))return res.status(409).json({message:'Mã phiếu hoặc giao dịch đã có. Hãy kiểm tra lại.'});
      console.error('ANI 9.4',e.code,n,e.procName,e.lineNumber);
      res.status(500).json({message:'Chưa xác nhận được kết quả. Hãy tải lại và đối chiếu trước khi thử tiếp.'});
    }
  });
 }
 route('get','/thungan-taichinh.html',(req,res)=>res.sendFile(path.join(__dirname,'taichinh94.html')));
 const base='/api/thungan/';
 route('get',base+'bao-cao',async(req,res)=>res.json(await report(sql,req.query)));
 route('get',base+'don-hang',async(req,res)=>res.json(await orders(sql)));
 route('get',base+'excel',async(req,res)=>{
    const d=await report(sql,req.query),bin=await book(d).xlsx.writeBuffer();
    res.attachment('ANI_ThuChi_'+d.start+'_'+d.end+'.xlsx').send(Buffer.from(bin));
 });
 for(const kind of Object.keys(procs))route('post',base+kind,async(req,res,u)=>res.json(await write(sql,kind,req.body||{},u)));
}
module.exports=Object.assign(mount,{plan,report,orders,book,summarize,range,prepare,types});
