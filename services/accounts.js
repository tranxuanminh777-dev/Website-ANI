'use strict';
const crypto = require('node:crypto');
const bcrypt = require('bcryptjs');

// Chỉ dùng tên bảng và tên cột từ cấu hình nội bộ.
const profiles = {
    HOCVIEN: ['HV','MaHV','HocVien'],
    GIANGVIEN: ['GV','MaGV','GiangVien'],
    NHANVIEN: ['NV','MaNV','NhanVien']
};
module.exports = function accounts(sql, app, error) {
    return async function create(table, id, data, fields, demo=false) {
        // ANI demo HV v1
        const sample = demo && table==='HOCVIEN';
        const [prefix, key, role] = profiles[table];
        const existing = !fields;
        const auto = table==='GIANGVIEN' && !existing;
        if (!auto && (typeof id !== 'string' || !new RegExp('^'+prefix+'[0-9]{3,6}$').test(id)))
            error('Mã phải bắt đầu bằng '+prefix+' và có từ 3 đến 6 chữ số.');
        const email = typeof data.Email==='string' ? data.Email.trim().toLowerCase() : '';
        if (!app.locals.validEmail(email)) error('Cần email hợp lệ để nhận OTP.');
        let MaTK, TenDN;
        // Chỉ học viên demo nội bộ dùng mật khẩu mẫu. Các vai trò khác vẫn dùng OTP.
        const hash = await bcrypt.hash(sample?'Ani@123':crypto.randomBytes(32).toString('hex'),12);
        const tx = new sql.Transaction();
        await tx.begin(sql.ISOLATION_LEVEL.SERIALIZABLE);
        try {
            const query = () => new sql.Request(tx);
            if(auto) id=await nextTeacherCode(query(),true);
            MaTK='TK'+id;
            TenDN=id.toLowerCase();
            const result = await query().input('id',sql.VarChar(10),id).query(`
                SELECT MaTK,Email FROM dbo.${table} WITH (UPDLOCK,HOLDLOCK)
                WHERE ${key}=@id`);
            const row=result.recordset[0];
            if (existing) {
                if (!row) error('Không tìm thấy hồ sơ.',404);
                if (row.MaTK!==null) error('Hồ sơ đã có tài khoản.',409);
                if (row.Email?.trim().toLowerCase()!==email)
                    error('Email không trùng với email đang lưu trong hồ sơ.',409);
            } else if (row) error('Mã hồ sơ đã tồn tại.',409);
            const matches = await query()
                .input('id',sql.VarChar(10),id)
                .input('tk',sql.VarChar(10),MaTK)
                .input('dn',sql.VarChar(50),TenDN)
                .input('mail',sql.VarChar(100),email)
                .query(`
                    SELECT 1 AS found FROM dbo.TAIKHOAN WITH (UPDLOCK,HOLDLOCK)
                      WHERE MaTK=@tk OR LOWER(LTRIM(RTRIM(TenDN)))=@dn
                    ${Object.entries(profiles).map(([name,[,col]])=>`
                    UNION ALL SELECT 1 FROM dbo.${name} WITH (UPDLOCK,HOLDLOCK)
                      WHERE LOWER(LTRIM(RTRIM(Email)))=@mail
                      ${existing && name===table?'AND '+col+'<>@id':''}`).join('')}`);
            if (matches.recordset.length) error('Trùng email, mã tài khoản hoặc tên đăng nhập.',409);
            await query().input('tk',sql.VarChar(10),MaTK)
                .input('dn',sql.VarChar(50),TenDN)
                .input('hash',sql.VarChar(255),hash)
                .input('role',sql.NVarChar(50),role)
                .query('INSERT INTO dbo.TAIKHOAN (MaTK,TenDN,MatKhau,VaiTro,YeuCauDoiMatKhau) VALUES (@tk,@dn,@hash,@role,1)');
            const request = query().input('id',sql.VarChar(10),id).input('tk',sql.VarChar(10),MaTK);
            if (existing) {
                const saved=await request.query(`UPDATE dbo.${table} SET MaTK=@tk WHERE ${key}=@id AND MaTK IS NULL`);
                if(saved.rowsAffected[0]!==1) error('Không liên kết được hồ sơ.',409);
            } else {
                const cols=Object.keys(fields);
                for(const col of cols) request.input(col,fields[col].type,col==='Email'?email:data[col]);
                await request.query(`INSERT INTO dbo.${table} (${key},MaTK,${cols.join(',')})
                    VALUES (@id,@tk,${cols.map(c=>'@'+c).join(',')})`);
            }
            await tx.commit();
        } catch (e) {
            try { await tx.rollback(); } catch {}
            throw e;
        }
        // Không giữ khóa SQL trong khi kết nối máy chủ thư.
        if(sample) return {MaTK,TenDN,otpSent:false,message:'Đã cấp tài khoản '+TenDN+' với mật khẩu mẫu của lớp demo.'};
        let sent=false;
        try {
            sent = await app.locals.invite(email, MaTK, TenDN);

            if (!sent) {
                console.log('Gửi OTP thất bại cho tài khoản:', TenDN);
            }

        } catch (err) {
            console.error('Lỗi tự động gửi OTP:', err.code, err.message);
        }
        return {MaTK,TenDN,...(auto?{MaGV:id}:{}),otpSent:sent,message:(auto?'Đã thêm giảng viên '+id+' ('+MaTK+'). ':'')+'Đã cấp tài khoản '+TenDN+'. '+
            (sent?'Máy chủ thư đã nhận yêu cầu gửi OTP.':'')};
    };
};

// ANI-MaGV-v1
async function nextTeacherCode(request,locked=false){
    // Chỉ thêm gợi ý khóa do máy chủ chọn. Đọc cả mã tài khoản còn tồn tại.
    const hints=locked?' WITH (UPDLOCK,HOLDLOCK)':'';
    const result=await request.query(`
       SELECT MAX(TRY_CONVERT(int, suffix)) AS lastNumber
       FROM (
         SELECT SUBSTRING(MaGV,3,10) AS suffix FROM dbo.GIANGVIEN${hints} WHERE UPPER(LEFT(MaGV,2))='GV'
         UNION ALL
         SELECT SUBSTRING(MaTK,5,10) FROM dbo.TAIKHOAN${hints} WHERE UPPER(LEFT(MaTK,4))='TKGV'
         UNION ALL
         SELECT SUBSTRING(TenDN,3,50) FROM dbo.TAIKHOAN${hints} WHERE UPPER(LEFT(TenDN,2))='GV'
       ) AS codes
       WHERE LEN(suffix) BETWEEN 1 AND 6 AND suffix NOT LIKE '%[^0-9]%'
    `);
    const n=Number(result.recordset[0].lastNumber??0)+1;
    if(!Number.isSafeInteger(n)||n<1||n>999999)throw Object.assign(new Error('Đã hết dải mã giảng viên.'),{statusCode:409});
    return 'GV'+String(n).padStart(3,'0');
}
module.exports.nextTeacherCode=nextTeacherCode;
