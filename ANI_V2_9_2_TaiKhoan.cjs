// ANI 9.2 | Chạy bằng Node.js tại WEBSITE_ANI sau khi dừng server
'use strict';
const fs=require('node:fs'),crypto=require('node:crypto'),vm=require('node:vm');
const {spawnSync}=require('node:child_process');
const manifest={"server.js": "962858e60195851ec71a6d725c7301e64691d5bac2082b51b85704c0790b57bc", "services/reset.js": "6fd3d2d1c8aa5c9015bdf07c6dded79d0babea082a32185a5890b12305723824", "services/accounts.js": "7ca99722efe3120e63e7e9332060f479a9f4566002a405af2c74ecf22ada48ec"};
const extra={"services/ani92.js": "'use strict';\nconst bcrypt = require('bcryptjs');\nconst path = require('node:path');\nmodule.exports = function mount(app, sql) {\n    // Revalidate protected requests against the current account and profile.\n    app.use(async (req, res, next) => {\n        const p = req.path.toLowerCase().replace(/\\/$/, '');\n        const u = req.session?.user;\n        const api = p.startsWith('/api/');\n        if (!u || p === '/api/login' || p === '/api/logout' || p.startsWith('/api/reset/')) return next();\n        if (!api && p !== '' && !p.endsWith('.html') && !p.includes('%')) return next();\n        res.set('Cache-Control','no-store');\n        const check = await sql.query`\n            SELECT t.VaiTro,t.YeuCauDoiMatKhau,t.TenDN,\n              CASE t.VaiTro WHEN 'HocVien' THEN h.MaHV WHEN 'GiangVien' THEN g.MaGV\n                   WHEN 'NhanVien' THEN n.MaNV END AS MaNguoiDung,\n              CASE WHEN t.VaiTro='NhanVien' THEN n.ChucVu ELSE N'' END AS ChucVu\n            FROM dbo.TAIKHOAN t\n            LEFT JOIN dbo.HOCVIEN h ON h.MaTK=t.MaTK\n            LEFT JOIN dbo.GIANGVIEN g ON g.MaTK=t.MaTK\n            LEFT JOIN dbo.NHANVIEN n ON n.MaTK=t.MaTK\n            WHERE t.MaTK=${u.MaTK} AND t.TrangThai=1`;\n        const row = check.recordset[0];\n        if (!row || ['VaiTro','TenDN','MaNguoiDung','ChucVu'].some(k=>row[k]!==u[k])\n            || req.session.aniVersion !== app.locals.aniVersion(u.MaTK)) {\n            return req.session.destroy(()=>api\n                ? res.status(401).json({message:'Tài khoản hoặc quyền đã thay đổi. Hãy đăng nhập lại.'})\n                : res.redirect('/login.html'));\n        }\n        if (row.YeuCauDoiMatKhau && !['/doimatkhau.html','/api/doi-mat-khau'].includes(p)) {\n            if (!api) return res.redirect('/doimatkhau.html');\n            return res.status(403).json({message:'Bạn cần đổi mật khẩu trước khi tiếp tục.',redirect:'/doimatkhau.html'});\n        }\n        next();\n    });\n    app.get('/doimatkhau.html',(req,res)=>{\n        if (!req.session?.user) return res.redirect('/login.html');\n        res.sendFile(path.join(__dirname,'ani92.html'));\n    });\n    app.post('/api/doi-mat-khau',async(req,res)=>{\n        const id=req.session?.user?.MaTK;\n        const fail=(status,message)=>res.status(status).json({message});\n        if(!id) return fail(401,'Bạn cần đăng nhập lại.');\n        const {current,password}=req.body||{};\n        if(typeof current!=='string'||!current||Buffer.byteLength(current)>72||\n           typeof password!=='string'||[...password.trim()].length<12||Buffer.byteLength(password)>72)\n            return fail(400,'Nhập mật khẩu hiện tại và mật khẩu mới có ít nhất 12 ký tự, tối đa 72 byte.');\n        if(current===password) return fail(400,'Mật khẩu mới phải khác mật khẩu hiện tại.');\n        const result=await sql.query`SELECT MatKhau FROM dbo.TAIKHOAN WHERE MaTK=${id} AND TrangThai=1`;\n        const old=result.recordset[0]?.MatKhau;\n        if(!old||!await bcrypt.compare(current,old)) return fail(400,'Mật khẩu hiện tại không đúng.');\n        const hash=await bcrypt.hash(password,12);\n        const changed=await sql.query`\n          UPDATE dbo.TAIKHOAN\n          SET MatKhau=${hash}, NgayDoiMatKhau=SYSDATETIME(), YeuCauDoiMatKhau=0\n          WHERE MaTK=${id} AND TrangThai=1 AND MatKhau COLLATE Latin1_General_100_BIN2=${old}`;\n        if(changed.rowsAffected[0]!==1) return fail(409,'Tài khoản đã thay đổi. Hãy đăng nhập lại.');\n        app.locals.thuHoiTaiKhoanANI(id);\n        req.session.destroy(()=>res.json({message:'Đã đổi mật khẩu. Hãy đăng nhập lại.',redirect:'/login.html'}));\n    });\n};\n", "services/ani92.html": "<!doctype html><html lang=\"vi\"><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">\n<title>Đổi mật khẩu | ANI</title>\n<style>\n*{box-sizing:border-box}body{margin:0;background:linear-gradient(130deg,#e0f0ff,#f8fbff 58%,#fff0bf);min-height:100svh;display:grid;place-items:center;padding:20px;font:16px/1.5 system-ui;color:#103d69}\nmain{background:white;width:min(100%,460px);border-radius:25px;padding:clamp(22px,5vw,40px);box-shadow:0 20px 55px #153f6917}\nimg{width:86px}h1{font-size:28px;margin:18px 0 4px}p{color:#50657a;margin:6px 0 18px}label{display:block;font-weight:600;margin-top:14px}\ninput,button{display:block;width:100%;font:inherit;padding:12px;border:1px solid #bdcfe0;border-radius:11px;margin-top:6px}input:focus-visible,button:focus-visible{outline:3px solid #2576c7}\nbutton{background:#ffca39;color:#103d69;font-weight:700;border:0;cursor:pointer}button:disabled{opacity:.65}#exit{background:#fff;color:#2167a9}#msg{color:#ab3232;font-size:15px;margin:16px 0}\n</style><main><img alt=\"ANI\" src=\"/images/logo.webp\"><h1>Đổi mật khẩu</h1>\n<p>Dùng ít nhất 12 ký tự, tối đa 72 byte. Sau khi lưu, bạn sẽ đăng nhập lại bằng mật khẩu mới.</p>\n<form><label>Mật khẩu hiện tại<input type=\"password\" name=\"current\" required autocomplete=\"current-password\"></label>\n<label>Mật khẩu mới<input type=\"password\" name=\"password\" required autocomplete=\"new-password\"></label>\n<label>Nhập lại mật khẩu mới<input type=\"password\" name=\"repeat\" required autocomplete=\"new-password\"></label>\n<div id=\"msg\" role=\"status\"></div><button>Lưu mật khẩu mới</button></form>\n<button id=\"exit\">Đăng xuất</button></main>\n<script>\nconst form=document.querySelector('form'),msg=document.querySelector('#msg'),save=form.querySelector('button');\nform.onsubmit=async e=>{\n e.preventDefault();\n const {current,password,repeat}=Object.fromEntries(new FormData(form));\n if(password!==repeat){msg.textContent='Hai mật khẩu mới chưa khớp.';return}\n save.disabled=true;msg.textContent='Đang lưu…';\n try{\n const r=await fetch('/api/doi-mat-khau',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({current,password})});\n const a=await r.json();msg.textContent=a.message;\n if(r.ok||r.status===401){location.replace('/login.html');return}\n }catch{msg.textContent='Chưa xác nhận được kết quả. Hãy kiểm tra kết nối.'}\n save.disabled=false;\n};\ndocument.querySelector('#exit').onclick=async()=>{\n try{const r=await fetch('/api/logout',{method:'POST'});if(r.ok||r.status===401)return location.replace('/login.html')}catch{}\n msg.textContent='Không thể đăng xuất. Vui lòng thử lại.';\n};\n</script></html>\n", "tests/ani92.js": "// Kiểm thử luồng xử lý bằng dữ liệu giả, không gọi SQL, SMTP hoặc bcrypt thật.\n'use strict';\nconst fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm');\nconst server=fs.readFileSync(__dirname+'/../server.js','utf8');\nconst mount=fs.readFileSync(__dirname+'/../services/ani92.js','utf8');\nconst routes={},app={locals:{aniVersion:()=>0,thuHoiTaiKhoanANI(){revoked=true}},\n post(p,f){routes[p]=f},get(){},use(f){routes.guard=f}};\nlet role,job,locked=false,forced=false,revoked=false,changed=false;\nconst sql={async query(parts){\n const q=parts.join('?');\n const u={MaTK:'T1',TenDN:'test',VaiTro:role,ChucVu:job,MaNguoiDung:'ID',MaGV:'ID',MaNV:'ID',MaHV:'ID',MatKhau:'sample',YeuCauDoiMatKhau:forced};\n if(q.includes('UPDATE')){\n  if(q.includes('NgayDoiMatKhau'))changed=true;\n  return {rowsAffected:[locked?0:1]};\n }\n return {recordset:locked&&q.includes('TrangThai=1')?[]:[u]};\n}};\nconst bcrypt={compare:async(a,b)=>a===b,hash:async()=> 'mock-hash'};\nconst ctx={module:{},require:id=>id==='bcryptjs'?bcrypt:require(id),app,sql,bcrypt,Buffer,console,__dirname,localDemo:()=>false};\nconst start=server.indexOf(\"app.post('/api/login'\");\nassert(start>0);\nvm.runInNewContext(server.slice(start,server.indexOf('\\n});',start)+4),ctx);\nvm.runInNewContext(mount,ctx);\nctx.module.exports(app,sql);\nasync function call(p,req){\n let code=200,body;\n const res={status(n){code=n;return this},json(b){body=b},set(){},redirect(url){code=302;body=url}};\n await routes[p](req,res,()=>{code=204});\n return [code,body];\n}\nconst req={session:{regenerate(cb){cb()},save(cb){cb()},destroy(cb){cb()}},path:'/api/me',body:{TenDN:'test',MatKhau:'sample'}};\nasync function run(){\n for(const [r,c,page] of [['HocVien','','hocvien'],['GiangVien','','giangvien'],['NhanVien','Quản lý','quanly'],['NhanVien','Tư vấn viên','tuvan'],['NhanVien','Thu ngân','thungan']]){\n  role=r;job=c;\n  assert.equal((await call('/api/login',req))[1].redirect,'/'+page+'.html');\n  assert.equal((await call('guard',req))[0],204);\n }\n job='Quản lý';assert.equal((await call('guard',req))[0],401);\n job='Thu ngân';locked=true;\n assert.equal((await call('guard',req))[0],401);\n assert.equal((await call('/api/login',req))[0],401);\n locked=false;forced=true;\n assert.equal((await call('/api/login',req))[1].redirect,'/doimatkhau.html');\n assert.equal((await call('guard',req))[0],403);\n req.path='/api/doi-mat-khau';\n assert.equal((await call('guard',req))[0],204);\n req.body={current:'wrong',password:'new test string'};\n assert.equal((await call(req.path,req))[0],400);\n assert(!changed);\n req.body.current='sample';\n assert.equal((await call(req.path,req))[0],200);\n assert(changed&&revoked);\n console.log('OK 9.2 • 5 vai trò, khóa, đổi quyền, bắt buộc đổi mật khẩu, thu hồi phiên (mô phỏng).');\n}\nrun().catch(e=>{console.error(e);process.exitCode=1});\n"};
const assert=(ok,m)=>{if(!ok) throw Error(m)};
const norm=s=>s.replace(/^\uFEFF/,'').replace(/\r\n/g,'\n').trimEnd();
const hash=s=>crypto.createHash('sha256').update(norm(s)).digest('hex');
const read=p=>fs.readFileSync(p,'utf8');
function edit(s,a,b){
 assert(s.split(a).length===2,'Không xác định được điểm cập nhật: '+a.slice(0,40));
 return s.replace(a,()=>b);
}
function patch(p,s){
 if(p==='services/reset.js'){
   s=edit(s,'WHERE t.MaTK IN','WHERE t.TrangThai=1 AND t.MaTK IN');
   s=edit(s,'UPDATE t SET MatKhau=@hash','UPDATE t SET MatKhau=@hash,NgayDoiMatKhau=SYSDATETIME(),YeuCauDoiMatKhau=0');
   return edit(s,'WHERE t.MaTK=@id AND','WHERE t.TrangThai=1 AND t.MaTK=@id AND');
 }
 if(p==='services/accounts.js'){
    return edit(s,'(MaTK,TenDN,MatKhau,VaiTro) VALUES (@tk,@dn,@hash,@role)','(MaTK,TenDN,MatKhau,VaiTro,YeuCauDoiMatKhau) VALUES (@tk,@dn,@hash,@role,1)');
 }
 const reset="require('./services/reset')(app, sql);";
 s=edit(s,reset,reset+"\nrequire('./services/ani92')(app, sql);");
 s=edit(s,'SELECT MaTK, TenDN, MatKhau, VaiTro','SELECT MaTK, TenDN, MatKhau, VaiTro, YeuCauDoiMatKhau');
 s=edit(s,'WHERE TenDN = ${TenDN.trim()}','WHERE TenDN = ${TenDN.trim()} AND TrangThai=1');
 s=edit(s,'!TenDN.trim() || !MatKhau ||','!TenDN.trim() || !MatKhau || Buffer.byteLength(MatKhau)>72 ||');
 const start='        req.session.regenerate((err) => {';
 s=edit(s,start,`        const stamp = await sql.query\`
            UPDATE dbo.TAIKHOAN SET LanDangNhapCuoi=SYSDATETIME()
            WHERE MaTK=\${tk.MaTK} AND TrangThai=1 AND VaiTro=\${tk.VaiTro}
              AND MatKhau COLLATE Latin1_General_100_BIN2=\${tk.MatKhau}\`;
        if (stamp.rowsAffected[0]!==1 || aniVersion!==app.locals.aniVersion(tk.MaTK)) {
            return res.status(401).json({message:'Tài khoản vừa thay đổi. Hãy đăng nhập lại.'});
        }

`+start);
 return edit(s,'                    redirect: redirect','                    redirect: tk.YeuCauDoiMatKhau ? "/doimatkhau.html" : redirect');
}
function main(){
 const mode=process.argv[2]||'--check';
 assert(process.argv.length<=3&&['--apply','--check','--restore'].includes(mode),'Chọn --check, --apply hoặc --restore.');
 assert(fs.existsSync('server.js')&&fs.existsSync('config/db.js'),'Mở Terminal tại WEBSITE_ANI.');
 if(mode!=='--restore')assert(read('config/db.js').includes('QL_TRUNG_TAM_ANH_NGU_ANI_V2'),'Cần hoàn tất 9.1 trước.');
 const files=Object.keys(manifest), backup=p=>p+'.ani92.env';
 const changes=[];
 let installed=0;
 for(const p of files){
   const now=read(p),b=backup(p);
   const old=fs.existsSync(b)?read(b):now;
   assert(hash(old)===manifest[p],p+' khác bản GitHub được kiểm tra. Dừng, không ghi đè.');
   const next=patch(p,norm(old)+'\n').replace(/\n/g,old.includes('\r\n')?'\r\n':'\n');
   new vm.Script(next,{filename:p});
   assert(now===old||now===next,p+' đã được sửa riêng. Giữ nguyên.');
   if(now===next)installed++;
   changes.push([p,now,mode==='--restore'?old:next]);
 }
 for(const [p,s] of Object.entries(extra)){
   if(p.endsWith('.js'))new vm.Script(s,{filename:p});
   const now=fs.existsSync(p)?read(p):null;
   assert(now===null||now===s,p+' đã có nội dung riêng.');
   if(now===s)installed++;
   changes.push([p,now,mode==='--restore'?null:s]);
 }
 if(mode==='--check')return console.log('Đã kiểm tra tệp. Số tệp đã cập nhật:',installed,'/',changes.length);
 if(mode==='--restore')assert(installed>0&&files.every(p=>fs.existsSync(backup(p))),'Không đủ bản sao để hoàn tác.');
 if(mode==='--apply'&&installed===changes.length)return console.log('Đã có bản 9.2.');
 if(mode==='--apply')for(const p of files)if(!fs.existsSync(backup(p)))fs.copyFileSync(p,backup(p),fs.constants.COPYFILE_EXCL);
 const touched=[];
 try {
   for(const [p,now,target] of changes){
     if(target===now)continue;
     assert((fs.existsSync(p)?read(p):null)===now,p+' đang thay đổi.');
     touched.push([p,now]);
     if(target===null)fs.unlinkSync(p);
     else fs.writeFileSync(p,target,{flag:now===null?'wx':'w'});
   }
   if(mode==='--apply'){
     const r=spawnSync(process.execPath,['tests/ani92.js'],{stdio:'inherit',timeout:20000});
     assert(r.status===0,'Kiểm thử 9.2 không đạt.');
   }
 }catch(e){
   for(const [p,now] of touched.reverse())if(now===null)fs.rmSync(p,{force:true});else fs.writeFileSync(p,now);
   throw e;
 }
 console.log(mode==='--restore'?'Đã hoàn tác mã bước 9.2.':'Đã cài ANI 9.2. Bản sao nằm cạnh tệp gốc, đuôi .ani92.env.');
}
try{main()}catch(e){console.error('Dừng:',e.message);process.exitCode=1}
