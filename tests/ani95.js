'use strict';
const assert=require('node:assert/strict');
const m=require('../services/quanly95');
const fs=require('node:fs');
new (require('node:vm').Script)(fs.readFileSync(__dirname+'/../services/dieuhanh95.html','utf8').split('<script>')[1].split('</script>')[0]);
async function mock(){
 const src=()=>({monthly:[{Thang:'2026-08',SoDK:2,HocPhi:1000,BanSach:200,TongChi:340.25}],advisors:[{SoDK:2}],courses:[{SoDK:2}],
 classes:[{DaDD:1,CoMat:1,LuotDG:0},{DaDD:9,CoMat:6,LuotDG:2}],debt:[{ConNo:400,QuaHan:100}],expense:[{TongChi:340.25}]});
 const a=m.aggregate(src());
 assert.deepEqual(a.overview.map(r=>r.GiaTriSo),[2,1000,200,1200,340.25,859.75,400,100,70,2]);
 assert.throws(()=>m.aggregate({...src(),advisors:[]}));
 const empty=m.aggregate({...src(),classes:[]});assert.equal(empty.overview[8].GiaTriSo,null);
 const routes={},user={VaiTro:'NhanVien',ChucVu:'Quản lý',MaTK:'T1'};
 let count=0,revoked=[],found=true;
 const sql={VarChar:Number,Request:class{
 input(){return this}async query(){count++;return {recordset:found?[{MaTK:'T2'}]:[]}}
 }};
 m({get:(k,f)=>routes[k]=f,post:(k,f)=>routes['POST '+k]=f,locals:{thuHoiTaiKhoanANI:k=>revoked.push(k)}},sql);
 async function call(k,u,body){
  let status=200;
  await routes[k]({session:{user:u},body,query:{tuNgay:'2026-02-30'},is:()=>true},
    {set(){},status(n){status=n;return this},json(){},redirect(){status=302}});
  return status;
 }
 for(const p in routes){
  assert.equal(await call(p,null),p.endsWith('.html')?302:401);
  for(const role of ['Tư vấn viên','Thu ngân','Giảng viên','Học viên'])
   assert.equal(await call(p,{...user,ChucVu:role}),403);
 }
 assert.equal(await call('/api/quanly/tong-hop',user),400);
 const endpoint='POST /api/quanly/tai-khoan';
 assert.equal(await call(endpoint,user,{MaTK:'t1',action:'lock'}),403);
 assert.equal(await call(endpoint,user,{MaTK:'T2',action:'delete'}),400);
 assert.equal(count,0);
 for(const action of ['lock','unlock','password'])assert.equal(await call(endpoint,user,{MaTK:'T2',action}),200);
 found=false;assert.equal(await call(endpoint,user,{MaTK:'T3',action:'lock'}),409);
 assert.deepEqual(revoked,['T2','T2','T2']);
 console.log('OK 9.5 • Mô phỏng quyền, tài khoản, thống kê, đối soát và cú pháp giao diện.');
}
async function real(){
 const {sql,connectDB}=require('../config/db');
 try{
  await connectDB();
  const db=(await sql.query`SELECT DB_NAME() AS Ten`).recordset[0].Ten;
  assert.equal(db,'QL_TRUNG_TAM_ANH_NGU_ANI_V2');
  const data=await m.report(sql,{}),acc=await m.accounts(sql);
  assert.equal(new Set(acc.map(x=>x.MaTK)).size,acc.length);
  assert(acc.every(r=>!('MatKhau' in r)));
  const finance=await require('../services/thungan94').report(sql,{denNgay:data.end});
  const total=data.overview.map(r=>r.GiaTriSo);
  assert.deepEqual(total.slice(1,7),['HocPhi','BanSach','TongThu','TongChi','ChenhLech','CongNo'].map(k=>finance.total[k]),'Tổng tiền khác 9.4. Kiểm tra thay đổi dữ liệu giữa hai lần đọc.');
  console.table(data.overview);
  console.log('Số tài khoản',acc.length);
  const buf=await m.excel(data).xlsx.writeBuffer();
  const wb=new (require('exceljs').Workbook)();await wb.xlsx.load(buf);
  assert.equal(wb.worksheets.length,7);
  for(const [i,[key,name]] of m.specs.entries()){
   assert.equal(wb.worksheets[i].name,name);
   if(i)assert.equal(wb.worksheets[i].rowCount,data[key].length+3);
  }
  assert.equal(wb.worksheets[0].getCell('B7').value,finance.total.TongThu);
  console.log('OK 9.5 • Đối soát 9.4, đọc tài khoản và mở lại Excel 7 trang tính. Không ghi SQL.');
 }finally{await sql.close()}
}
(process.argv.includes('--db')?real():mock()).catch(e=>{console.error(e.message);process.exitCode=1});
