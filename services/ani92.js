'use strict';
const bcrypt = require('bcryptjs');
const path = require('node:path');
module.exports = function mount(app, sql) {
    // Revalidate protected requests against the current account and profile.
    app.use(async (req, res, next) => {
        const p = req.path.toLowerCase().replace(/\/$/, '');
        const u = req.session?.user;
        const api = p.startsWith('/api/');
        if (!u || p === '/api/login' || p === '/api/logout' || p.startsWith('/api/reset/')) return next();
        if (!api && p !== '' && !p.endsWith('.html') && !p.includes('%')) return next();
        res.set('Cache-Control','no-store');
        const check = await sql.query`
            SELECT t.VaiTro,t.YeuCauDoiMatKhau,t.TenDN,
              CASE t.VaiTro WHEN 'HocVien' THEN h.MaHV WHEN 'GiangVien' THEN g.MaGV
                   WHEN 'NhanVien' THEN n.MaNV END AS MaNguoiDung,
              CASE WHEN t.VaiTro='NhanVien' THEN n.ChucVu ELSE N'' END AS ChucVu
            FROM dbo.TAIKHOAN t
            LEFT JOIN dbo.HOCVIEN h ON h.MaTK=t.MaTK
            LEFT JOIN dbo.GIANGVIEN g ON g.MaTK=t.MaTK
            LEFT JOIN dbo.NHANVIEN n ON n.MaTK=t.MaTK
            WHERE t.MaTK=${u.MaTK} AND t.TrangThai=1`;
        const row = check.recordset[0];
        if (!row || ['VaiTro','TenDN','MaNguoiDung','ChucVu'].some(k=>row[k]!==u[k])
            || req.session.aniVersion !== app.locals.aniVersion(u.MaTK)) {
            return req.session.destroy(()=>api
                ? res.status(401).json({message:'Tài khoản hoặc quyền đã thay đổi. Hãy đăng nhập lại.'})
                : res.redirect('/login.html'));
        }
        if (row.YeuCauDoiMatKhau && !['/doimatkhau.html','/api/doi-mat-khau'].includes(p)) {
            if (!api) return res.redirect('/doimatkhau.html');
            return res.status(403).json({message:'Bạn cần đổi mật khẩu trước khi tiếp tục.',redirect:'/doimatkhau.html'});
        }
        next();
    });
    app.get('/doimatkhau.html',(req,res)=>{
        if (!req.session?.user) return res.redirect('/login.html');
        res.sendFile(path.join(__dirname,'ani92.html'));
    });
    app.post('/api/doi-mat-khau',async(req,res)=>{
        const id=req.session?.user?.MaTK;
        const fail=(status,message)=>res.status(status).json({message});
        if(!id) return fail(401,'Bạn cần đăng nhập lại.');
        const {current,password}=req.body||{};
        if(typeof current!=='string'||!current||Buffer.byteLength(current)>72||
           typeof password!=='string'||[...password.trim()].length<12||Buffer.byteLength(password)>72)
            return fail(400,'Nhập mật khẩu hiện tại và mật khẩu mới có ít nhất 12 ký tự, tối đa 72 byte.');
        if(current===password) return fail(400,'Mật khẩu mới phải khác mật khẩu hiện tại.');
        const result=await sql.query`SELECT MatKhau FROM dbo.TAIKHOAN WHERE MaTK=${id} AND TrangThai=1`;
        const old=result.recordset[0]?.MatKhau;
        if(!old||!await bcrypt.compare(current,old)) return fail(400,'Mật khẩu hiện tại không đúng.');
        const hash=await bcrypt.hash(password,12);
        const changed=await sql.query`
          UPDATE dbo.TAIKHOAN
          SET MatKhau=${hash}, NgayDoiMatKhau=SYSDATETIME(), YeuCauDoiMatKhau=0
          WHERE MaTK=${id} AND TrangThai=1 AND MatKhau COLLATE Latin1_General_100_BIN2=${old}`;
        if(changed.rowsAffected[0]!==1) return fail(409,'Tài khoản đã thay đổi. Hãy đăng nhập lại.');
        app.locals.thuHoiTaiKhoanANI(id);
        req.session.destroy(()=>res.json({message:'Đã đổi mật khẩu. Hãy đăng nhập lại.',redirect:'/login.html'}));
    });
};
