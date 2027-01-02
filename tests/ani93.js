'use strict';
const assert=require('node:assert/strict');
const mount=require('../services/tuvan93');
async function real(){
 const {sql,connectDB}=require('../config/db');
 try{
  await connectDB();
  const cols=await sql.query`
    SELECT OBJECT_NAME(object_id) AS ThuTuc,name AS ThamSo,TYPE_NAME(user_type_id) AS Kieu,is_output AS DauRa
    FROM sys.parameters WHERE object_id IN (OBJECT_ID('dbo.sp_DangKyLopHoc'),OBJECT_ID('dbo.sp_ChuyenLopHocVien'))
    ORDER BY object_id,parameter_id`;
  console.table(cols.recordset);
  for(const m of [false,true])await mount.plan(sql,m);
  const r=await sql.query`SELECT DB_NAME() AS CSDL,COUNT(*) AS SoDK,SUM(DaThu) AS DaThu,SUM(ConNo) AS ConNo,
    (SELECT SUM(SoDangKy) FROM dbo.vw_TuyenSinhTheoThang) AS TongTheoThang
    FROM dbo.vw_CongNoHocPhi`;
  console.table(r.recordset);
  const row=r.recordset[0];
  assert.equal(row.CSDL,'QL_TRUNG_TAM_ANH_NGU_ANI_V2');
  assert.equal(row.SoDK,Number(row.TongTheoThang));
  const staff=(await sql.query`SELECT TOP(1) n.MaNV AS MaNguoiDung,n.MaTK,t.VaiTro,n.ChucVu
     FROM dbo.NHANVIEN n JOIN dbo.TAIKHOAN t ON t.MaTK=n.MaTK
     WHERE n.ChucVu=N'Tư vấn viên' AND t.TrangThai=1 ORDER BY n.MaNV`).recordset[0];
  assert(staff,'Chưa có tư vấn viên đang hoạt động.');
  const routes={};
  mount({get:(p,f)=>routes[p]=f,post(){}},sql);
  async function read(url){
    let data;
    await routes[url]({session:{user:staff},query:{nam:'2026'}},{status(){return this},json(d){data=d}});
    assert(Array.isArray(data),data?.message||'Lỗi đọc dữ liệu.');
    return data;
  }
  const list=await read('/api/tuvan/dang-ky'),months=await read('/api/tuvan/tuyen-sinh');
  assert.equal(list.length,row.SoDK);
  assert.equal(months.length,12);
  assert.equal(months.reduce((n,m)=>n+m.SoDangKy,0),list.filter(d=>d.MaNV===staff.MaNguoiDung&&new Date(d.NgayDangKy).getUTCFullYear()===2026).length);
  console.log('OK 9.3 • Đã đọc tham số và đối chiếu tổng đăng ký. Không ghi SQL.');
 }finally{await sql.close()}
}
async function mock(){
 const routes={};let commits=0,rollbacks=0,fail=false,unknown=false,last;
 const sql={NVarChar:Number,VarChar:Number,Int:Number,
 Transaction:class{async begin(){}async commit(){commits++}async rollback(){rollbacks++}},
 Request:class{
  constructor(){this.v={}}
  input(k,t,v){this.v[k]=v;return this}
  async query(q){
   if(this.v.proc){
    const keys=this.v.proc.endsWith('HocVien')?['MaDK','MaLopMoi','MaNV','LyDo']:['MaDK','MaNV','MaHV','MaLop','NgayDangKy','HanThanhToan'];
    if(unknown)keys.push('ThamSoLa');
    return {recordset:keys.map(k=>({Ten:'@'+k,Kieu:k.startsWith('Ma')?'varchar':k==='LyDo'?'nvarchar':'date'}))};
   }
   last=this.v;
   if(fail)throw Object.assign(Error('Lớp đầy'),{number:51105});
   return {recordset:[]};
  }
 },query:async()=>({recordset:[]})};
 mount({post:(k,f)=>routes[k]=f,get:(k,f)=>routes[k]=f},sql);
 const u={MaNguoiDung:'NV002',MaTK:'TK02',VaiTro:'NhanVien',ChucVu:'Tư vấn viên'};
 async function call(k,body,user=u,query={}){
  let status=200;
  await routes[k]({session:{user},body,query},{status(n){status=n;return this},json(){}});
  return status;
 }
 const reg='/api/dangky',move='/api/tuvan/chuyen-lop',stat='/api/tuvan/tuyen-sinh';
 for(const k of Object.keys(routes)){
   assert.equal(await call(k,{},null),401);
   assert.equal(await call(k,{}, {...u,ChucVu:'Thu ngân'}),403);
 }
 const d={MaDK:'DK01',MaHV:'HV01',MaLop:'L01',NgayDangKy:'2025-10-01',HanThanhToan:'2025-10-02',MaNV:'NV009',TongHocPhi:2};
 assert.equal(await call(reg,{...d,NgayDangKy:'2025-02-30'}),400);
 assert.equal(await call(reg,{...d,HanThanhToan:'2025-09-01'}),400);
 assert.equal(await call(reg,d),201);
 assert.equal(last.aniMaNV,'NV002');assert(!('aniTongHocPhi'in last));
 const b={...d,MaLopCu:'L01',MaLopMoi:'L02',LyDo:'Đổi ca'};
 assert.equal(await call(move,{...b,MaLopMoi:'L01'}),400);
 assert.equal(await call(move,b),200);
 assert.equal(last.aniMaLopMoi,'L02');
 fail=true;assert.equal(await call(reg,d),409);fail=false;
 unknown=true;assert.equal(await call(move,b),503);
 assert.equal(commits,2);assert.equal(rollbacks,1);
 assert.equal(await call(stat,{},u,{nam:'abc'}),400);
 assert.equal(await call(stat,{},u,{nam:'2026'}),200);
 assert.equal(last.nv,'NV002');
 console.log('OK 9.3 • Mô phỏng phân quyền, đăng ký, chuyển lớp, thống kê, hoàn tác.');
}
(process.argv.includes('--db')?real():mock()).catch(e=>{console.error(e.message);process.exitCode=1});
