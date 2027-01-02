// Kiểm thử luồng xử lý bằng dữ liệu giả, không gọi SQL, SMTP hoặc bcrypt thật.
'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm');
const server=fs.readFileSync(__dirname+'/../server.js','utf8');
const mount=fs.readFileSync(__dirname+'/../services/ani92.js','utf8');
const routes={},app={locals:{aniVersion:()=>0,thuHoiTaiKhoanANI(){revoked=true}},
 post(p,f){routes[p]=f},get(){},use(f){routes.guard=f}};
let role,job,locked=false,forced=false,revoked=false,changed=false;
const sql={async query(parts){
 const q=parts.join('?');
 const u={MaTK:'T1',TenDN:'test',VaiTro:role,ChucVu:job,MaNguoiDung:'ID',MaGV:'ID',MaNV:'ID',MaHV:'ID',MatKhau:'sample',YeuCauDoiMatKhau:forced};
 if(q.includes('UPDATE')){
  if(q.includes('NgayDoiMatKhau'))changed=true;
  return {rowsAffected:[locked?0:1]};
 }
 return {recordset:locked&&q.includes('TrangThai=1')?[]:[u]};
}};
const bcrypt={compare:async(a,b)=>a===b,hash:async()=> 'mock-hash'};
const ctx={module:{},require:id=>id==='bcryptjs'?bcrypt:require(id),app,sql,bcrypt,Buffer,console,__dirname,localDemo:()=>false};
const start=server.indexOf("app.post('/api/login'");
assert(start>0);
vm.runInNewContext(server.slice(start,server.indexOf('\n});',start)+4),ctx);
vm.runInNewContext(mount,ctx);
ctx.module.exports(app,sql);
async function call(p,req){
 let code=200,body;
 const res={status(n){code=n;return this},json(b){body=b},set(){},redirect(url){code=302;body=url}};
 await routes[p](req,res,()=>{code=204});
 return [code,body];
}
const req={session:{regenerate(cb){cb()},save(cb){cb()},destroy(cb){cb()}},path:'/api/me',body:{TenDN:'test',MatKhau:'sample'}};
async function run(){
 for(const [r,c,page] of [['HocVien','','hocvien'],['GiangVien','','giangvien'],['NhanVien','Quản lý','quanly'],['NhanVien','Tư vấn viên','tuvan'],['NhanVien','Thu ngân','thungan']]){
  role=r;job=c;
  assert.equal((await call('/api/login',req))[1].redirect,'/'+page+'.html');
  assert.equal((await call('guard',req))[0],204);
 }
 job='Quản lý';assert.equal((await call('guard',req))[0],401);
 job='Thu ngân';locked=true;
 assert.equal((await call('guard',req))[0],401);
 assert.equal((await call('/api/login',req))[0],401);
 locked=false;forced=true;
 assert.equal((await call('/api/login',req))[1].redirect,'/doimatkhau.html');
 assert.equal((await call('guard',req))[0],403);
 req.path='/api/doi-mat-khau';
 assert.equal((await call('guard',req))[0],204);
 req.body={current:'wrong',password:'new test string'};
 assert.equal((await call(req.path,req))[0],400);
 assert(!changed);
 req.body.current='sample';
 assert.equal((await call(req.path,req))[0],200);
 assert(changed&&revoked);
 console.log('OK 9.2 • 5 vai trò, khóa, đổi quyền, bắt buộc đổi mật khẩu, thu hồi phiên (mô phỏng).');
}
run().catch(e=>{console.error(e);process.exitCode=1});
