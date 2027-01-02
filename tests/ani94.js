'use strict';
const assert=require('node:assert/strict');
const m=require('../services/thungan94');
const u={VaiTro:'NhanVien',ChucVu:'Thu ngân',MaTK:'T3',MaNguoiDung:'NV003'};
async function mock(){
 const routes={};let saved=0,back=0,last,wrong=false;
 const sql={NVarChar:Number,VarChar:Number,Decimal:Number,DateTime2:Date,ISOLATION_LEVEL:{SERIALIZABLE:4},
  Transaction:class{async begin(){}async commit(){saved++}async rollback(){back++}},
  Request:class{
   constructor(){this.v={}}
   input(k,t,v){this.v[k]=v;return this}
   async query(q){
     if(this.v.proc){
       const names=this.v.proc.endsWith('PhieuChi')?'MaNV MaPhieuChi NgayChi LoaiChi NoiDungChi NguoiNhan SoTien PhuongThuc':
         this.v.proc.includes('CapNhat')?'MaDH MaNV TrangThaiMoi':'MaDH PhuongThuc MaNV MaGiaoDich';
       return {recordset:names.split(' ').map(k=>({Ten:'@'+k,DauRa:false,Kieu:k==='SoTien'?'decimal':'nvarchar'}))};
     }
     last=this.v;if(wrong)throw Object.assign(Error('Đơn đã đổi'),{number:51942});
     return {recordset:[]};
   }
  }};
 m({get:(p,f)=>routes[p]=f,post:(p,f)=>routes[p]=f},sql);
 const call=async(path,body,user=u)=>{
  let code=200;
  await routes[path]({session:{user},body,query:{}},{status(n){code=n;return this},set(){},json(){},redirect(){code=302}});
  return code;
 };
 for(const p in routes){
  assert.equal(await call(p,{},null),p.endsWith('html')?302:401);
  assert.equal(await call(p,{},{...u,ChucVu:'Tư vấn viên'}),403);
 }
 const base='/api/thungan/',c={MaPhieuChi:'PC12345678',LoaiChi:'Chi phí khác',NoiDungChi:'Văn phòng phẩm',NguoiNhan:'Test',SoTien:125000,PhuongThuc:'Tiền mặt',MaNV:'NV001'};
 assert.equal(await call(base+'chi',{...c,SoTien:-1}),400);
 assert.equal(await call(base+'chi',{...c,LoaiChi:'Nhập sách'}),400);
 assert.equal(await call(base+'chi',c),200);assert.equal(last.xMaNV,u.MaNguoiDung);
 const b={MaDH:'DH1',PhuongThuc:'Tiền mặt',XacNhanTien:15000000};
 assert.equal(await call(base+'duyet',b),200);assert.equal(last.xTrangThai,'Chờ nhận sách');
 assert.equal(await call(base+'thu',b),200);assert.equal(last.expected,150000);
 wrong=true;assert.equal(await call(base+'thu',b),409);
 assert.equal(saved,3);assert.equal(back,1);
 assert.throws(()=>m.range({tuNgay:'2026-02-31'}));
 assert.throws(()=>m.range({tuNgay:'2026-02-01',denNgay:'2026-01-01'}));
 assert.deepEqual(m.summarize([{SoTien:1000}],[{ThanhTien:300.50}],[{SoTien:410}],[{ConNo:890}]),
 {HocPhi:1000,BanSach:300.5,TongThu:1300.5,TongChi:410,ChenhLech:890.5,CongNo:890});
 console.log('OK 9.4 • Mô phỏng phân quyền, kỳ báo cáo, tính tiền, chi, duyệt, thu và hoàn tác.');
}
async function real(){
 const {sql,connectDB}=require('../config/db');
 try{
  await connectDB();
  const p=await sql.query`SELECT OBJECT_NAME(object_id) ThuTuc,name ThamSo,TYPE_NAME(user_type_id) Kieu,is_output DauRa
   FROM sys.parameters WHERE object_id IN(OBJECT_ID('dbo.sp_LapPhieuChi'),OBJECT_ID('dbo.sp_CapNhatTrangThaiDonHang'),OBJECT_ID('dbo.sp_ThanhToanDonHang'))
   ORDER BY object_id,parameter_id`;
  console.table(p.recordset);
  const errors=[];
  for(const k of ['chi','duyet','thu'])try{await m.plan(sql,k)}catch(e){errors.push(e.message)}
  const d=await m.report(sql,{}),pending=await m.orders(sql);
  console.table([{...d.total,SoPhieuThu:d.hp.length,SoPhieuChi:d.chi.length,SoDonCho:pending.length}]);
  const bytes=await m.book(d).xlsx.writeBuffer();
  const wb=new (require('exceljs').Workbook)();
  await wb.xlsx.load(bytes);
  assert.equal(wb.worksheets.length,5);
  assert.equal(wb.worksheets[0].getCell('B6').value,d.total.TongThu);
  for(const [i,k] of ['hp','sach','chi','no'].entries())assert.equal(wb.worksheets[i+1].rowCount,d[k].length+3);
  console.log('OK • Đọc dữ liệu và tạo, mở lại Excel 5 trang tính trong bộ nhớ.');
  if(errors.length)throw Error(errors.join('\n'));
  console.log('OK 9.4 • Đã kiểm tra tham số, không thực hiện giao dịch thật.');
 }finally{await sql.close()}
}
(process.argv.includes('--db')?real():mock()).catch(e=>{console.error(e.message);process.exitCode=1});
