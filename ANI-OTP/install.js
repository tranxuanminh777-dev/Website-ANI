const fs=require('node:fs'),path=require('node:path');
const file=path.resolve(__dirname,'../server.js');
const src=fs.readFileSync(file,'utf8');
const line="require('./ANI-OTP/reset')(app, sql);";
if(src.includes(line)){console.log('Đã cài đặt.');process.exit(0)}
const point=/app\.post\(\s*['"]\/api\/login['"]/;
const pos=src.search(point);
if(pos<0||!src.slice(0,pos).includes('app.use(session(')||!src.includes('connectDB')||!src.includes('const tk = result.recordset[0];')||!src.includes('req.session.user = {')||src.slice(0,pos).includes('express.static')){
 throw Error('Phiên bản server.js khác bản dự kiến. Chưa sửa tệp. Xem HUONG-DAN.txt.');
}
require('./reset');
const backup=fs.mkdtempSync(path.join(require('node:os').homedir(),'ANI-backup-'));
fs.copyFileSync(file,path.join(backup,'server.js'));
console.log('Đã sao lưu server.js vào',backup);
fs.writeFileSync(file,src.slice(0,pos)+line+'\n\n'+src.slice(pos).replace('const tk = result.recordset[0];', 'const tk = result.recordset[0];\n        const aniVersion = app.locals.aniVersion(tk.MaTK);').replace('req.session.user = {','req.session.aniVersion = aniVersion;\n            req.session.user = {'));
console.log('Đã cài trang đăng nhập và API OTP.');
