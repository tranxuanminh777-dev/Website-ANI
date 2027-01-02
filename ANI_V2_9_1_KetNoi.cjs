// ANI 9.1 • Chạy tại thư mục WEBSITE_ANI bằng Node.js.
// Không tham số: thử kết nối. --apply: kiểm tra rồi áp dụng. --restore: hoàn tác.
// Không khởi động web. Không ghi dữ liệu vào SQL Server.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const {createRequire} = require('node:module');
const {Script} = require('node:vm');
const root = process.cwd();
const file = path.join(root,'config','db.js');
const backup = file+'.ani91.env'; // *.env đã được .gitignore trong dự án ANI
const v1 = 'QL_TRUNG_TAM_ANH_NGU_ANI';
const v2 = v1+'_V2';
const original = "const sql = require('mssql/msnodesqlv8');\nconst config = {\n    server: 'localhost',\n    database: 'QL_TRUNG_TAM_ANH_NGU_ANI',\n\n    driver: 'ODBC Driver 18 for SQL Server',\n\n    options: {\n        trustedConnection: true,\n        trustServerCertificate: true\n    }\n};\n\nconst connectDB = async () => {\n    try {\n        await sql.connect(config);\n        console.log('Kết nối SQL Server thành công!');\n    } catch (err) {\n        console.error('Lỗi kết nối SQL Server:', err.message);\n    }\n};\n\nmodule.exports = { sql, connectDB };\n";
const target = original.replace("database: '"+v1+"'", "database: '"+v2+"'")
.replace("await sql.connect(config);",`const pool = await sql.connect(config);
        const result = await pool.request().query('SELECT DB_NAME() AS CSDL');
        if (result.recordset[0]?.CSDL !== config.database) {
            throw new Error('Sai cơ sở dữ liệu ANI V2.');
        }`)
.replace("console.log('Kết nối SQL Server thành công!');","console.log('Đã kết nối SQL Server:', config.database);\n        return pool;")
.replace("console.error('Lỗi kết nối SQL Server:', err.message);","await sql.close().catch(() => {});\n        throw err;");
const norm = s => s.replace(/^\uFEFF/,'').replace(/\r\n/g,'\n').trim();
function assert(ok,msg){ if (!ok) throw new Error(msg); }
function read(p){return fs.readFileSync(p,'utf8');}
function change(before,after) {
    assert(read(file)===before,'Cấu hình vừa thay đổi. Dừng để tránh ghi đè.');
    new Script(after);
    const tmp = file+'.ani91-'+process.pid+'.tmp';
    fs.writeFileSync(tmp,after,{flag:'wx'});
    try {
        assert(read(file)===before,'Cấu hình vừa thay đổi.');
        fs.renameSync(tmp,file);
    } finally { if(fs.existsSync(tmp))fs.unlinkSync(tmp); }
}
async function main(){
    const args=process.argv.slice(2);
    const mode=args[0]||'--check';
    assert(args.length<=1 && ['--check','--apply','--restore'].includes(mode),'Chỉ dùng --check, --apply hoặc --restore.');
    assert(fs.existsSync(file)&&fs.existsSync('server.js')&&fs.existsSync('package.json'),'Mở Terminal tại WEBSITE_ANI rồi chạy lại.');
    assert(fs.lstatSync(file).isFile(),'config/db.js phải là tệp thông thường.');
    const before=read(file);
    const current=norm(before);
    assert(current===norm(original)||current===norm(target),'config/db.js khác bản GitHub đã kiểm tra. Giữ nguyên tệp và gửi thông báo này.');
    if(mode==='--restore'){
        assert(current===norm(target)&&fs.existsSync(backup),'Không có cặp V2 và bản sao V1 phù hợp.');
        const saved=read(backup);
        assert(norm(saved)===norm(original),'Bản sao khác cấu hình V1 dự kiến.');
        change(before,saved);
        console.log('Đã khôi phục config/db.js về ANI V1. Khởi động lại web.');
        return;
    }
    assert(read('server.js').includes('await connectDB();'),'server.js đã đổi cách kết nối. Dừng để kiểm tra.');
    const localRequire=createRequire(path.join(root,'package.json'));
    const sql=localRequire('mssql/msnodesqlv8');
    const pool=new sql.ConnectionPool({
        server:'localhost',database:v2,driver:'ODBC Driver 18 for SQL Server',
        options:{trustedConnection:true,trustServerCertificate:true}
    });
    try {
        await pool.connect();
        const db=(await pool.request().query('SELECT DB_NAME() AS CSDL')).recordset[0]?.CSDL;
        assert(db===v2,'Kết nối sai CSDL. Dừng.');
        console.log('Kết nối thử:',db);
        const row=(await pool.request().query(`
          SELECT (SELECT COUNT(*) FROM sys.tables WHERE schema_id=SCHEMA_ID(N'dbo') AND is_ms_shipped=0 AND name<>N'sysdiagrams') AS SoBang,
            (SELECT COUNT(*) FROM dbo.TAIKHOAN) AS TaiKhoan,
            (SELECT COUNT(*) FROM dbo.HOCVIEN) AS HocVien,
            (SELECT COUNT(*) FROM dbo.PHIEUDK) AS DangKy,
            (SELECT COUNT(*) FROM dbo.PHIEUTHUHP) AS PhieuThu,
            (SELECT COUNT(*) FROM dbo.fn_ANI_PhanBoPhutHoc(7,9,7,10,45)) AS KyNang,
            (SELECT COUNT(*) FROM dbo.vw_DiemVaXepHang) AS XepHang,
            (SELECT COUNT(*) FROM dbo.LOTRINHHOCTAP WHERE MaKQKT LIKE 'A86K%') AS LoTrinhMau,
            CASE WHEN OBJECT_ID(N'dbo.sp_ANI_TaoLoTrinh',N'P') IS NOT NULL
                  AND COL_LENGTH(N'dbo.TAIKHOAN',N'TrangThai') IS NOT NULL
                  AND COL_LENGTH(N'dbo.TAIKHOAN',N'YeuCauDoiMatKhau') IS NOT NULL THEN 1 ELSE 0 END AS SanSang
        `)).recordset[0];
        console.table([row]);
        assert(row.SoBang>=36 && row.KyNang===4 && row.SanSang===1 && row.HocVien===row.XepHang,'Kiểm tra V2 chưa đạt. Không áp dụng thay đổi.');
        if(!row.LoTrinhMau) console.warn('Chưa thấy lộ trình mẫu A86. Kiểm tra lại chế độ lưu ở bước 8.6.');
    } finally { await pool.close(); }
    if(current===norm(target)){console.log('Cấu hình đã là ANI V2.');return;}
    if(mode==='--check'){console.log('Thử kết nối đạt. Cấu hình web vẫn là V1.');return;}
    if(fs.existsSync(backup)) assert(read(backup)===before,'Đã có bản sao khác. Không ghi đè.');
    else fs.writeFileSync(backup,before,{flag:'wx',mode:0o600});
    assert(read(backup)===before,'Không xác minh được bản sao V1.');
    change(before,target.replace(/\n/g,before.includes('\r\n')?'\r\n':'\n'));
    console.log('Đã chuyển config/db.js sang ANI V2. Bản sao V1 tại config/db.js.ani91.env');
}
main().catch(err=>{console.error('Dừng bước 9.1:',err.message);process.exitCode=1;});
