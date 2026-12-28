
const express = require('express');
const session = require('express-session');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const { sql, connectDB } = require('./config/db');

const app = express();
const PORT = 3000;
// ANI demo HV v1
function localDemo(req) {
    return ['127.0.0.1','::1','::ffff:127.0.0.1'].includes(req.socket.remoteAddress)
        && ['localhost','127.0.0.1','[::1]'].includes(req.hostname)
        && !Object.keys(req.headers).some(h=>h.startsWith('x-forwarded-')||h==='forwarded'||h==='via');
}

app.use(express.json());

// ==========================================
// 1. CẤU HÌNH SESSION
// ==========================================

app.use(session({
    secret: process.env.SESSION_SECRET ||
        crypto.randomBytes(32).toString('hex'),
    resave: false,
    saveUninitialized: false,
    cookie: {
        httpOnly: true,
        secure: false,
        sameSite: 'lax',
        maxAge: 8 * 60 * 60 * 1000
    }
}));

app.use('/api', (req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
});

// ==========================================
// 2. API ĐĂNG NHẬP
// ==========================================

require('./services/reset')(app, sql);
const capTaiKhoan = require('./services/accounts')(sql, app, baoLoi);

app.post('/api/login', async (req, res) => {

    const { TenDN, MatKhau } = req.body || {};

    if (typeof TenDN !== 'string' ||
        typeof MatKhau !== 'string' ||
        !TenDN.trim() || !MatKhau ||
        TenDN.length > 50) {

        return res.status(400).json({
            message: 'Thông tin đăng nhập không hợp lệ!'
        });
    }

    try {

        const result = await sql.query`
            SELECT MaTK, TenDN, MatKhau, VaiTro
            FROM TAIKHOAN
            WHERE TenDN = ${TenDN.trim()}
        `;

        if (result.recordset.length !== 1) {
            return res.status(401).json({
                message: 'Tên đăng nhập hoặc mật khẩu không đúng!'
            });
        }

        const tk = result.recordset[0];
        const aniVersion = app.locals.aniVersion(tk.MaTK);

        const hopLe = await bcrypt.compare(
            MatKhau,
            tk.MatKhau
        );

        if (tk.VaiTro === 'HocVien' && MatKhau === 'Ani@123' && !localDemo(req)) {
            return res.status(403).json({message:'Mật khẩu mẫu chỉ dùng trên máy chạy ANI.'});
        }
        if (!hopLe) {
            return res.status(401).json({
                message: 'Tên đăng nhập hoặc mật khẩu không đúng!'
            });
        }

        let hoTen = '';
        let chucVu = '';
        let maNguoiDung = '';
        let redirect = '';

        // Học viên
        if (tk.VaiTro === 'HocVien') {

            const hv = await sql.query`
                SELECT MaHV, HoTen
                FROM HOCVIEN
                WHERE MaTK = ${tk.MaTK}
            `;

            if (hv.recordset.length === 1) {
                hoTen = hv.recordset[0].HoTen;
                maNguoiDung = hv.recordset[0].MaHV;
                redirect = '/hocvien.html';
            }
        }

        // Giảng viên
        else if (tk.VaiTro === 'GiangVien') {

            const gv = await sql.query`
                SELECT MaGV, HoTen
                FROM GIANGVIEN
                WHERE MaTK = ${tk.MaTK}
            `;

            if (gv.recordset.length === 1) {
                hoTen = gv.recordset[0].HoTen;
                maNguoiDung = gv.recordset[0].MaGV;
                redirect = '/giangvien.html';
            }
        }

        // Nhân viên
        else if (tk.VaiTro === 'NhanVien') {

            const nv = await sql.query`
                SELECT MaNV, HoTen, ChucVu
                FROM NHANVIEN
                WHERE MaTK = ${tk.MaTK}
            `;

            if (nv.recordset.length === 1) {

                hoTen = nv.recordset[0].HoTen;
                maNguoiDung = nv.recordset[0].MaNV;
                chucVu = nv.recordset[0].ChucVu;

                if (chucVu === 'Quản lý') {
                    redirect = '/quanly.html';
                }

                else if (chucVu === 'Thu ngân') {
                    redirect = '/thungan.html';
                }

                else if (chucVu === 'Tư vấn viên') {
                    redirect = '/tuvan.html';
                }
            }
        }

        if (!redirect) {
            return res.status(403).json({
                message: 'Tài khoản chưa được phân quyền hợp lệ!'
            });
        }

        req.session.regenerate((err) => {

            if (err) {
                return res.status(500).json({
                    message: 'Không thể tạo phiên đăng nhập!'
                });
            }

            req.session.aniVersion = aniVersion;
            req.session.user = {
                MaTK: tk.MaTK,
                TenDN: tk.TenDN,
                VaiTro: tk.VaiTro,
                HoTen: hoTen,
                ChucVu: chucVu,
                MaNguoiDung: maNguoiDung,
                redirect: redirect
            };

            req.session.save((err) => {

                if (err) {
                    return res.status(500).json({
                        message: 'Không thể lưu phiên đăng nhập!'
                    });
                }

                res.json({
                    message: 'Đăng nhập thành công!',
                    redirect: redirect
                });
            });
        });

    } catch (err) {

        console.error(err);

        res.status(500).json({
            message: 'Lỗi máy chủ!'
        });
    }
});

// ==========================================
// 3. API THÔNG TIN NGƯỜI ĐĂNG NHẬP
// ==========================================

app.get('/api/me', (req, res) => {

    if (!req.session.user) {
        return res.status(401).json({
            message: 'Bạn chưa đăng nhập!'
        });
    }

    res.json(req.session.user);
});
// ==========================================
// 3.1. API THÔNG TIN CÁ NHÂN
// NHÂN VIÊN VÀ GIẢNG VIÊN
// ==========================================

// Kiểm tra quyền truy cập hồ sơ cá nhân

function kiemTraQuyenHoSoANI(req, res, next) {

    const user = req.session.user;

    if (!user) {

        return res.status(401).json({
            message: 'Bạn chưa đăng nhập!'
        });

    }

    const laNhanVien =
        user.VaiTro === 'NhanVien' &&
        [
            'Quản lý',
            'Tư vấn viên',
            'Thu ngân'
        ].includes(user.ChucVu);

    const laGiangVien =
        user.VaiTro === 'GiangVien';

    if (!laNhanVien && !laGiangVien) {

        return res.status(403).json({
            message: 'Bạn không có quyền truy cập!'
        });

    }

    next();

}


// ==========================================
// LẤY THÔNG TIN CÁ NHÂN
// ==========================================

app.get(
    '/api/thongtincanhan',
    kiemTraQuyenHoSoANI,
    async (req, res) => {

        try {

            const user = req.session.user;

            const request = new sql.Request();

            request.input(
                'MaTK',
                sql.VarChar(10),
                user.MaTK
            );

            request.input(
                'MaNguoiDung',
                sql.VarChar(10),
                user.MaNguoiDung
            );

            let result;

            // Thông tin giảng viên

            if (user.VaiTro === 'GiangVien') {

                result = await request.query(`

                    SELECT
                        G.MaGV,
                        G.HoTen,
                        G.NgaySinh,
                        G.GioiTinh,
                        G.SoDienThoai,
                        G.Email,
                        G.DiaChi,
                        G.TrinhDo,
                        G.BangCap,
                        G.MaTK,
                        T.TenDN,
                        T.VaiTro

                    FROM GIANGVIEN G, TAIKHOAN T

                    WHERE G.MaTK = T.MaTK
                      AND G.MaTK = @MaTK
                      AND G.MaGV = @MaNguoiDung
                      AND T.VaiTro = N'GiangVien'

                `);

            }

            // Thông tin nhân viên

            else {

                result = await request.query(`

                    SELECT
                        N.MaNV,
                        N.HoTen,
                        N.SoDienThoai,
                        N.Email,
                        N.ChucVu,
                        N.MaTK,
                        T.TenDN,
                        T.VaiTro

                    FROM NHANVIEN N, TAIKHOAN T

                    WHERE N.MaTK = T.MaTK
                      AND N.MaTK = @MaTK
                      AND N.MaNV = @MaNguoiDung
                      AND T.VaiTro = N'NhanVien'

                `);

            }

            if (result.recordset.length !== 1) {

                return res.status(404).json({

                    message:
                        'Không tìm thấy thông tin cá nhân!'

                });

            }

            res.json(result.recordset[0]);

        } catch (err) {

            xuLyLoi(res, err);

        }

    }
);


// ==========================================
// 3.2. CẬP NHẬT THÔNG TIN CÁ NHÂN
// ==========================================

app.put(
    '/api/thongtincanhan',
    kiemTraQuyenHoSoANI,
    async (req, res) => {

        try {

            const user = req.session.user;

            const laGiangVien =
                user.VaiTro === 'GiangVien';

            const data = req.body;

            if (
                !data ||
                typeof data !== 'object' ||
                Array.isArray(data)
            ) {

                return res.status(400).json({

                    message: 'Dữ liệu không hợp lệ!'

                });

            }

            // Chỉ cho phép chỉnh sửa
            // các trường thông tin liên hệ

            const truongChoPhep = laGiangVien

                ? ['SoDienThoai', 'DiaChi']

                : ['SoDienThoai'];

            if (
                Object.keys(data).some(
                    key => !truongChoPhep.includes(key)
                )
            ) {

                return res.status(400).json({

                    message:
                        'Không được phép chỉnh sửa trường này!'

                });

            }

            // Kiểm tra số điện thoại

            const SoDienThoai =

                typeof data.SoDienThoai === 'string'

                    ? data.SoDienThoai.trim()

                    : '';

            if (!/^0[0-9]{9}$/.test(SoDienThoai)) {

                return res.status(400).json({

                    message:
                        'Số điện thoại phải gồm 10 chữ số và bắt đầu bằng số 0!'

                });

            }

            const request = new sql.Request();

            request.input(
                'MaTK',
                sql.VarChar(10),
                user.MaTK
            );

            request.input(
                'MaNguoiDung',
                sql.VarChar(10),
                user.MaNguoiDung
            );

            request.input(
                'SoDienThoai',
                sql.VarChar(15),
                SoDienThoai
            );

            let result;

            // Cập nhật giảng viên

            if (laGiangVien) {

                if (typeof data.DiaChi !== 'string') {

                    return res.status(400).json({

                        message: 'Địa chỉ không hợp lệ!'

                    });

                }

                const DiaChi = data.DiaChi.trim();

                if (DiaChi.length > 200) {

                    return res.status(400).json({

                        message:
                            'Địa chỉ không được vượt quá 200 ký tự!'

                    });

                }

                request.input(
                    'DiaChi',
                    sql.NVarChar(200),
                    DiaChi
                );

                result = await request.query(`

                    UPDATE GIANGVIEN

                    SET SoDienThoai = @SoDienThoai,
                        DiaChi = @DiaChi

                    WHERE MaTK = @MaTK
                      AND MaGV = @MaNguoiDung

                      AND EXISTS (
                          SELECT 1 FROM TAIKHOAN
                          WHERE MaTK = @MaTK
                            AND VaiTro = N'GiangVien'
                      )

                `);

            }

            // Cập nhật nhân viên

            else {

                result = await request.query(`

                    UPDATE NHANVIEN

                    SET SoDienThoai = @SoDienThoai

                    WHERE MaTK = @MaTK
                      AND MaNV = @MaNguoiDung

                      AND EXISTS (
                          SELECT 1 FROM TAIKHOAN
                          WHERE MaTK = @MaTK
                            AND VaiTro = N'NhanVien'
                      )

                `);

            }

            if (result.rowsAffected[0] !== 1) {

                return res.status(404).json({

                    message:
                        'Không tìm thấy hồ sơ cần cập nhật!'

                });

            }

            res.json({

                message:
                    'Cập nhật thông tin cá nhân thành công!'

            });

        } catch (err) {

            xuLyLoi(res, err);

        }

    }
);
// ==========================================
// 4. API ĐĂNG XUẤT
// ==========================================

app.post('/api/logout', (req, res) => {

    req.session.destroy((err) => {

        if (err) {
            return res.status(500).json({
                message: 'Đăng xuất thất bại!'
            });
        }

        res.clearCookie('connect.sid');

        res.json({
            message: 'Đăng xuất thành công!',
            redirect: '/login.html'
        });
    });
});

// ==========================================

// ==========================================

// ==========================================
// 5. PHÂN QUYỀN TRUY CẬP
// ==========================================

app.use((req, res, next) => {

    let path;

    try {

        path = decodeURIComponent(req.path)
            .replace(/\\/g, '/')
            .toLowerCase();

    } catch (err) {

        return res.status(400).json({
            message: 'Đường dẫn không hợp lệ!'
        });

    }

    if (path.split('/').includes('..')) {

        return res.status(400).json({
            message: 'Đường dẫn không hợp lệ!'
        });

    }

    const user = req.session.user;

    const method = req.method;

    // Xác định nhóm người dùng

    const laQuanLy =
        user &&
        user.VaiTro === 'NhanVien' &&
        user.ChucVu === 'Quản lý';

    const laTuVan =
        user &&
        user.VaiTro === 'NhanVien' &&
        user.ChucVu === 'Tư vấn viên';

    const laThuNgan =
        user &&
        user.VaiTro === 'NhanVien' &&
        user.ChucVu === 'Thu ngân';
    const laGiangVien =
        user &&
        user.VaiTro === 'GiangVien';
    const laHocVien =
        user &&
        user.VaiTro === 'HocVien';


    // ======================================
    // 5.1. TRANG ĐĂNG NHẬP
    // ======================================

    if (path === '/login.html') {

        return next();

    }


    // ======================================
    // 5.2. PHÂN QUYỀN API
    // ======================================

    if (path === '/api' || path.startsWith('/api/')) {

        if (!user) {

            return res.status(401).json({
                message: 'Bạn chưa đăng nhập!'
            });

        }

        const apiPath = req.path
            .toLowerCase()
            .replace(/\/$/, '');

        const laThaoTacDoc =
            method === 'GET' ||
            method === 'HEAD';
    // ======================================
    // PHÂN QUYỀN API HOẠT ĐỘNG GẦN ĐÂY
    // ======================================

    if (apiPath === '/api/hoatdong-ganday') {

        if (laQuanLy && laThaoTacDoc) {
            return next();
        }

        return res.status(403).json({
            message: 'Bạn không có quyền truy cập hoạt động gần đây!'
        });
    }
    // ======================================
    // PHÂN QUYỀN API BÁO CÁO TÀI CHÍNH
    // ======================================

    if (
        apiPath === '/api/baocao' ||
        apiPath.startsWith('/api/baocao/')
    ) {

        if (!laQuanLy && !laThuNgan) {

            return res.status(403).json({
                message: 'Bạn không có quyền xem báo cáo tài chính!'
            });

        }

        if (
            laThaoTacDoc &&
            apiPath === '/api/baocao/taichinh'
        ) {

            return next();

        }

        return res.status(403).json({
            message: 'Thao tác báo cáo không được phép!'
        });

    }
    // ======================================
    // PHÂN QUYỀN API RIÊNG CỦA HỌC VIÊN
    // ======================================

    if (
        apiPath === '/api/hv' ||
        apiPath.startsWith('/api/hv/')
    ) {

        if (!laHocVien) {

            return res.status(403).json({
                message: 'API chỉ dành cho học viên!'
            });
        }
        // Cho phép học viên cập nhật thông tin liên hệ
        if (
            req.method === 'PUT' &&
            apiPath === '/api/hv/thongtincanhan'
        ) {
            return next();
        }
        const apiHocVien = [

            '/api/hv/thongke',
            '/api/hv/thongtincanhan',
            '/api/hv/khoahoc',
            '/api/hv/lophoc',
            '/api/hv/lichhoc',
            '/api/hv/diemdanh',
            '/api/hv/hocphi',
            '/api/hv/phieuthu',
            '/api/hv/ketquahoctap'

        ];

        const laAPIChiTiet =
            /^\/api\/hv\/(khoahoc|lophoc)\/[a-z0-9]{1,10}$/
                .test(apiPath);

        if (
            laThaoTacDoc &&
            (
                apiHocVien.includes(apiPath) ||
                laAPIChiTiet
            )
        ) {

            return next();
        }

        return res.status(403).json({
            message: 'Học viên chỉ được xem dữ liệu!'
        });
    }    
    // API riêng chỉ dành cho giảng viên
    if (apiPath === '/api/gv' ||
        apiPath.startsWith('/api/gv/')) {

        if (!laGiangVien) {
            return res.status(403).json({
                message: 'API chỉ dành cho giảng viên!'
            });
        }
    }    


        // ==================================
        // A. QUẢN LÝ
        // ==================================

        if (laQuanLy) {

            if (method === 'POST' && ['/api/cap-taikhoan','/api/nhanvien'].includes(apiPath)) return next();
            // Chỉ quản lý được xóa nhân viên
            if (method === 'DELETE' && /^\/api\/nhanvien\/[a-z0-9]{1,10}$/.test(apiPath)) {
                return next();
            }

            // Được xem toàn bộ dữ liệu

            if (laThaoTacDoc) {

                return next();

            }

            // Thêm giảng viên, khóa học,
            // lớp học và buổi học

            if (
                method === 'POST' &&
                (
                    /^\/api\/(giangvien|khoahoc|lophoc)$/
                        .test(apiPath)

                    ||

                    /^\/api\/lichhoc-lop\/[a-z0-9]{1,10}$/
                        .test(apiPath)
                )
            ) {

                return next();

            }

            // Sửa và xóa dữ liệu được phép

            if (
                ['PUT', 'DELETE'].includes(method) &&
                (
                    /^\/api\/(giangvien|khoahoc|lophoc)\/[a-z0-9]{1,10}$/
                        .test(apiPath)

                    ||

                    /^\/api\/lichhoc-lop\/[a-z0-9]{1,10}\/[a-z0-9]{1,10}$/
                        .test(apiPath)
                )
            ) {

                return next();

            }

        }


        // ==================================
        // B. NHÂN VIÊN TƯ VẤN
        // ==================================

        if (laTuVan) {

            const apiDuocXem = [

                '/api/hocvien',
                '/api/timkiem-hocvien',

                '/api/khoahoc',
                '/api/timkiem-khoahoc',

                '/api/lophoc',
                '/api/timkiem-lophoc',
                '/api/danhsach-lophoc',

                '/api/dangky',
                '/api/timkiem-dangky',
                '/api/danhsach-dangky'

            ];

            // Quyền xem dữ liệu

            if (
                laThaoTacDoc &&
                (
                    apiDuocXem.includes(apiPath)

                    ||

                    /^\/api\/(hocvien|khoahoc|lophoc|dangky)\/[a-z0-9]{1,10}$/
                        .test(apiPath)

                    ||

                    /^\/api\/lichhoc-lop\/[a-z0-9]{1,10}$/
                        .test(apiPath)
                )
            ) {

                return next();

            }

            // Thêm học viên và đăng ký

            if (
                method === 'POST' &&
                (
                    apiPath === '/api/hocvien' ||
                    apiPath === '/api/dangky'
                )
            ) {

                return next();

            }

            // Sửa học viên

            if (
                method === 'PUT' &&
                /^\/api\/hocvien\/[a-z0-9]{1,10}$/
                    .test(apiPath)
            ) {

                return next();

            }

            // Xóa học viên hoặc hủy đăng ký

            if (
                method === 'DELETE' &&
                /^\/api\/(hocvien|dangky)\/[a-z0-9]{1,10}$/
                    .test(apiPath)
            ) {

                return next();

            }

        }


        // ==================================
        // C. NHÂN VIÊN THU NGÂN
        // ==================================

        if (laThuNgan) {

            const apiDuocXem = [

                // Tra cứu học viên

                '/api/hocvien',
                '/api/timkiem-hocvien',

                // Tra cứu đăng ký

                '/api/dangky',
                '/api/timkiem-dangky',
                '/api/danhsach-dangky',

                // Tra cứu lớp học

                '/api/lophoc',
                '/api/danhsach-lophoc',

                // Theo dõi học phí

                '/api/danhsach-hocphi',
                '/api/thongke-hocphi',

                // Phiếu thu học phí

                '/api/hocphi',
                '/api/timkiem-hocphi'

            ];

            // Quyền xem và tra cứu

            if (
                laThaoTacDoc &&
                (
                    apiDuocXem.includes(apiPath)

                    ||

                    /^\/api\/(hocvien|dangky|lophoc|hocphi)\/[a-z0-9]{1,10}$/
                        .test(apiPath)
                )
            ) {

                return next();

            }

            // Quyền thu học phí

            if (
                method === 'POST' &&
                apiPath === '/api/hocphi'
            ) {

                return next();

            }

        }

        // ==================================
        // D. GIẢNG VIÊN
        // ==================================

        if (laGiangVien) {

            const apiDuocXem = [
                '/api/gv/thongke',
                '/api/gv/lophoc',
                '/api/gv/lichhoc'
            ];

            // Quyền xem dữ liệu

            if (
                laThaoTacDoc &&
                (
                    apiDuocXem.includes(apiPath) ||

                    /^\/api\/gv\/(lophoc|hocvien|lichhoc|diemdanh|ketquahoctap)\/[a-z0-9]{1,10}$/
                        .test(apiPath)
                )
            ) {
                return next();
            }

            // Quyền lập phiếu điểm danh

            if (
                method === 'POST' &&
                apiPath === '/api/gv/diemdanh'
            ) {
                return next();
            }

            // Quyền cập nhật điểm danh và kết quả học tập

            if (
                method === 'PUT' &&
                /^\/api\/gv\/(diemdanh|ketquahoctap)\/[a-z0-9]{1,10}$/
                    .test(apiPath)
            ) {
                return next();
            }
        }
        // ==================================
        // TỪ CHỐI CÁC API KHÔNG CÓ QUYỀN
        // ==================================

        return res.status(403).json({

            message:
                'Bạn không có quyền thực hiện thao tác này!'

        });

    }


    // ======================================
    // 5.3. PHÂN QUYỀN TRANG HTML
    // ======================================

    if (path.endsWith('.html')) {

        res.set('Cache-Control', 'no-store');

        if (!user) {

            return res.redirect('/login.html');

        }

        const allowedPages = [

            user.redirect

        ];


        // Trang dành cho quản lý

        if (laQuanLy) {

            allowedPages.push(

                '/cap-taikhoan.html',
                '/quanly-hocvien.html',
                '/quanly-giangvien.html',
                '/quanly-khoahoc.html',
                '/quanly-lophoc.html',
                '/quanly-dangky.html',
                '/quanly-diemdanh.html',
                '/quanly-hocphi.html',
                '/quanly-ketquahoctap.html'

            );

        }


        // Trang dành cho nhân viên tư vấn

        if (laTuVan) {

            allowedPages.push(

                '/tuvan-hocvien.html',
                '/tuvan-khoahoc.html',
                '/tuvan-lophoc.html',
                '/tuvan-dangky.html'

            );

        }


        // Trang dành cho nhân viên thu ngân

        if (laThuNgan) {

            allowedPages.push(

                '/thungan-hocvien.html',
                '/thungan-dangky.html',
                '/thungan-hocphi.html',
                '/thungan-phieuthu.html'

            );

        }

        // Trang dành cho giảng viên

        if (laGiangVien) {

            allowedPages.push(
                '/giangvien-lophoc.html',
                '/giangvien-hocvien.html',
                '/giangvien-lichhoc.html',
                '/giangvien-diemdanh.html',
                '/giangvien-ketquahoctap.html'
            );
        }
        // Trang dành cho học viên

        if (laHocVien) {

            allowedPages.push(

                '/hocvien-thongtincanhan.html',
                '/hocvien-khoahoc.html',
                '/hocvien-lophoc.html',
                '/hocvien-lichhoc.html',
                '/hocvien-diemdanh.html',
                '/hocvien-hocphi.html',
                '/hocvien-phieuthu.html',
                '/hocvien-ketquahoctap.html'

            );

        }
        // Chuyển về trang đúng quyền

        if (!allowedPages.includes(path)) {

            return res.redirect(user.redirect);

        }

    }

    next();

});




app.get('/cap-taikhoan.html', (req,res) => {
    if (req.session.user?.VaiTro !== 'NhanVien' || req.session.user.ChucVu !== 'Quản lý') return res.sendStatus(403);
    res.sendFile(require('node:path').join(__dirname,'public','cap-taikhoan.html'));
});
app.post('/api/cap-taikhoan', async (req,res) => {
    try {
        if (req.session.user?.VaiTro !== 'NhanVien' || req.session.user.ChucVu !== 'Quản lý') return res.sendStatus(403);
        if (!req.is('application/json')) baoLoi('Yêu cầu không hợp lệ.',415);
        const id = req.body?.Ma;
        kiemTraMa(id);
        const table = {HV:'HOCVIEN',GV:'GIANGVIEN',NV:'NHANVIEN'}[id.slice(0,2)];
        if (!table) baoLoi('Mã hồ sơ không hợp lệ.');
        res.status(201).json(await capTaiKhoan(table,id,req.body));
    } catch (e) { xuLyLoi(res,e); }
});

// ANI-MaGV-v1
app.get('/api/ani-ma-gv-tiep',async(req,res)=>{
    const u=req.session?.user;
    if(u?.VaiTro!=='NhanVien'||u.ChucVu!=='Quản lý')return res.sendStatus(403);
    try{
        const MaGV=await require('./services/accounts').nextTeacherCode(new sql.Request());
        res.set('Cache-Control','no-store').json({MaGV});
    } catch(e){xuLyLoi(res,e)}
});
// Cung cấp các file giao diện
app.use(express.static('public', {
    index: false,
    redirect: false
}));

// ==========================================
// 6. HÀM XỬ LÝ LỖI CHUNG
// ==========================================

function xuLyLoi(res, err) {

    console.error(err);

    const maLoi = err.number ||
        err.originalError?.info?.number;

    if (err.statusCode) {
        return res.status(err.statusCode).json({
            message: err.message
        });
    }

    if (maLoi === 2627 || maLoi === 2601) {
        return res.status(409).json({
            message: 'Mã hoặc dữ liệu đã tồn tại!'
        });
    }

    if (maLoi === 547) {
        return res.status(409).json({
            message: 'Dữ liệu vi phạm ràng buộc hoặc đang có dữ liệu liên quan!'
        });
    }

    if ([245, 8114, 8152, 2628].includes(maLoi)) {
        return res.status(400).json({
            message: 'Kiểu dữ liệu hoặc độ dài dữ liệu không hợp lệ!'
        });
    }

    res.status(500).json({
        message: 'Không thể thực hiện yêu cầu!'
    });
}

function baoLoi(message, statusCode = 400) {
    const err = new Error(message);
    err.statusCode = statusCode;
    throw err;
}

// ==========================================
// 7. API THỐNG KÊ TỔNG QUAN
// ==========================================

app.get('/api/thongke-quanly', async (req, res) => {

    try {

        const result = await sql.query(`
            SELECT
                (SELECT COUNT(*) FROM HOCVIEN)
                    AS TongHocVien,

                (SELECT COUNT(*) FROM GIANGVIEN)
                    AS TongGiangVien,

                (SELECT COUNT(*) FROM KHOAHOC)
                    AS TongKhoaHoc,

                (SELECT COUNT(*) FROM LOPHOC)
                    AS TongLopHoc
        `);

        res.json(result.recordset[0]);

    } catch (err) {
        xuLyLoi(res, err);
    }
});

// ==========================================
// 8. KIỂM TRA DỮ LIỆU
// ==========================================

function kiemTraMa(ma) {

    if (typeof ma !== 'string' ||
        !/^[A-Z0-9]{1,10}$/.test(ma)) {

        baoLoi('Mã dữ liệu không hợp lệ!');
    }
}

function ngayHopLe(ngay) {

    if (typeof ngay !== 'string' ||
        !/^\d{4}-\d{2}-\d{2}$/.test(ngay)) {
        return false;
    }

    const d = new Date(ngay);

    return !isNaN(d.getTime()) &&
        d.toISOString().substring(0, 10) === ngay;
}

function kiemTraNguoi(data) {

    if (!ngayHopLe(data.NgaySinh) ||
        new Date(data.NgaySinh) > new Date()) {

        baoLoi('Ngày sinh không hợp lệ!');
    }

    if (!['Nam', 'Nữ'].includes(data.GioiTinh)) {
        baoLoi('Giới tính không hợp lệ!');
    }

    if (!/^[0-9]{9,15}$/.test(data.SoDienThoai)) {
        baoLoi('Số điện thoại không hợp lệ!');
    }

    if (data.Email &&
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.Email)) {

        baoLoi('Email không hợp lệ!');
    }
}

// ==========================================
// 9. HÀM TẠO API QUẢN LÝ CHUNG
// ==========================================

function taoAPI(cauHinh) {

    const {
        api,
        bang,
        khoaChinh,
        ten,
        truong,
        timKiem,
        kiemTra,
        dieuKienXoa,
        tuCapTK = false,
        giaTriThem = {},
        chiDoc = false,
        choThem = true,
        choSua = true,
        choXoa = true
    } = cauHinh;

    // Lấy danh sách
    app.get('/api/' + api, async (req, res) => {

        try {

            const result = await sql.query(`
                SELECT *
                FROM ${bang}
                ORDER BY ${khoaChinh}
            `);

            res.json(result.recordset);

        } catch (err) {
            xuLyLoi(res, err);
        }
    });

    // Tìm kiếm
    app.get('/api/timkiem-' + api, async (req, res) => {

        try {

            const keyword = req.query.keyword || '';

            if (typeof keyword !== 'string' ||
                keyword.length > 200) {

                baoLoi('Từ khóa tìm kiếm không hợp lệ!');
            }

            const request = new sql.Request();

            request.input(
                'keyword',
                sql.NVarChar(402),
                '%' + keyword + '%'
            );

            const dieuKien = timKiem.map(cot =>
                `CONVERT(NVARCHAR(4000), ${cot}) LIKE @keyword`
            ).join(' OR ');

            const result = await request.query(`
                SELECT *
                FROM ${bang}
                WHERE ${dieuKien}
                ORDER BY ${khoaChinh}
            `);

            res.json(result.recordset);

        } catch (err) {
            xuLyLoi(res, err);
        }
    });

    // Xem chi tiết
    app.get('/api/' + api + '/:id', async (req, res) => {

        try {

            kiemTraMa(req.params.id);

            const request = new sql.Request();

            request.input(
                'id',
                sql.VarChar(10),
                req.params.id
            );

            const result = await request.query(`
                SELECT *
                FROM ${bang}
                WHERE ${khoaChinh} = @id
            `);

            if (result.recordset.length === 0) {
                baoLoi('Không tìm thấy ' + ten + '!', 404);
            }

            res.json(result.recordset[0]);

        } catch (err) {
            xuLyLoi(res, err);
        }
    });

    if (chiDoc) {
        return;
    }

    // Kiểm tra các trường trước khi lưu
    function chuanHoa(data) {

        if (!data || typeof data !== 'object') {
            baoLoi('Dữ liệu không hợp lệ!');
        }

        const ketQua = {};

        for (const [cot, quyTac] of Object.entries(truong)) {

            let value = data[cot];

            if (typeof value === 'string') {
                value = value.trim();
            }

            if (value === undefined ||
                value === null ||
                value === '') {

                if (quyTac.required) {
                    baoLoi('Vui lòng nhập ' + cot + '!');
                }

                ketQua[cot] = null;
                continue;
            }

            if (quyTac.date && !ngayHopLe(value)) {
                baoLoi(cot + ' không hợp lệ!');
            }

            if (quyTac.number) {

                if (typeof value !== 'number' &&
                    typeof value !== 'string') {
                    baoLoi(cot + ' không hợp lệ!');
                }

                value = Number(value);

                if (!Number.isFinite(value)) {
                    baoLoi(cot + ' phải là số!');
                }

                if (quyTac.integer &&
                    !Number.isInteger(value)) {
                    baoLoi(cot + ' phải là số nguyên!');
                }

                if (quyTac.min !== undefined &&
                    value < quyTac.min) {
                    baoLoi(cot + ' không hợp lệ!');
                }

                if (quyTac.max !== undefined &&
                    value > quyTac.max) {
                    baoLoi(cot + ' không hợp lệ!');
                }

            } else {

                if (typeof value !== 'string') {
                    baoLoi(cot + ' không hợp lệ!');
                }

                if (quyTac.length &&
                    value.length > quyTac.length) {
                    baoLoi(cot + ' vượt quá độ dài cho phép!');
                }
            }

            if (quyTac.values &&
                !quyTac.values.includes(value)) {

                baoLoi(cot + ' không hợp lệ!');
            }

            ketQua[cot] = value;
        }

        if (kiemTra) {
            kiemTra(ketQua);
        }

        return ketQua;
    }

    // Thêm dữ liệu
    if (choThem) {

        app.post('/api/' + api, async (req, res) => {

            try {

                const id = bang==='GIANGVIEN' && tuCapTK ? 'AUTO' : req.body?.[khoaChinh];

                kiemTraMa(id);

                const data = chuanHoa(req.body);
                if (tuCapTK) {
                    if (!req.is('application/json')) baoLoi('Yêu cầu không hợp lệ.',415);
                    return res.status(201).json(
                        await capTaiKhoan(bang, id, data, truong, false)
                    );
                }

                const request = new sql.Request();

                request.input(
                    khoaChinh,
                    sql.VarChar(10),
                    id
                );

                for (const cot of Object.keys(truong)) {

                    request.input(
                        cot,
                        truong[cot].type,
                        data[cot]
                    );
                }

                const cacCot = [
                    khoaChinh,
                    ...Object.keys(truong),
                    ...Object.keys(giaTriThem)
                ];

                const cacGiaTri = [
                    '@' + khoaChinh,
                    ...Object.keys(truong).map(cot => '@' + cot),
                    ...Object.values(giaTriThem)
                ];

                await request.query(`
                    INSERT INTO ${bang}
                    (${cacCot.join(', ')})
                    VALUES
                    (${cacGiaTri.join(', ')})
                `);

                res.status(201).json({
                    message: 'Thêm ' + ten + ' thành công!'
                });

            } catch (err) {
                xuLyLoi(res, err);
            }
        });
    }

    // Cập nhật dữ liệu
    if (choSua) {

        app.put('/api/' + api + '/:id', async (req, res) => {

            try {

                kiemTraMa(req.params.id);

                const data = chuanHoa(req.body);

                const request = new sql.Request();

                request.input(
                    'id',
                    sql.VarChar(10),
                    req.params.id
                );

                for (const cot of Object.keys(truong)) {

                    request.input(
                        cot,
                        truong[cot].type,
                        data[cot]
                    );
                }

                const capNhat = Object.keys(truong)
                    .map(cot => `${cot} = @${cot}`)
                    .join(', ');

                const result = await request.query(`
                    UPDATE ${bang}
                    SET ${capNhat}
                    WHERE ${khoaChinh} = @id
                    ${tuCapTK ? "AND (MaTK IS NULL OR LOWER(ISNULL(Email,'')) COLLATE Latin1_General_100_BIN2=LOWER(ISNULL(@Email,'')))" : ''}
                `);

                if (result.rowsAffected[0] === 0) {
                    if (tuCapTK) baoLoi('Không tìm thấy hồ sơ hoặc đã thay đổi email khôi phục. Hãy giữ nguyên email đã liên kết.',409);
                    baoLoi('Không tìm thấy ' + ten + '!', 404);
                }

                res.json({
                    message: 'Cập nhật ' + ten + ' thành công!'
                });

            } catch (err) {
                xuLyLoi(res, err);
            }
        });
    }

    // Xóa dữ liệu
    if (choXoa) {

        app.delete('/api/' + api + '/:id', async (req, res) => {

            try {

                kiemTraMa(req.params.id);

                const request = new sql.Request();

                request.input(
                    'id',
                    sql.VarChar(10),
                    req.params.id
                );

                const result = await request.query(`
                    DELETE FROM ${bang}
                    WHERE ${khoaChinh} = @id
                    ${dieuKienXoa || ''}
                `);

                if (result.rowsAffected[0] === 0) {

                    const kt = await request.query(`
                        SELECT ${khoaChinh}
                        FROM ${bang}
                        WHERE ${khoaChinh} = @id
                    `);

                    if (kt.recordset.length === 0) {
                        baoLoi('Không tìm thấy ' + ten + '!', 404);
                    }

                    baoLoi(
                        'Không thể xóa vì đang có dữ liệu liên quan!',
                        409
                    );
                }

                res.json({
                    message: 'Xóa ' + ten + ' thành công!'
                });

            } catch (err) {
                xuLyLoi(res, err);
            }
        });
    }
}

// ==========================================
// 10. KHAI BÁO KIỂU DỮ LIỆU
// ==========================================

function chuoi(n, required = true) {
    return {
        type: sql.NVarChar(n),
        length: n,
        required: required
    };
}

function varchar(n, required = true) {
    return {
        type: sql.VarChar(n),
        length: n,
        required: required
    };
}

function ngay(required = true) {
    return {
        type: sql.Date,
        date: true,
        required: required
    };
}

function soNguyen(min = 0) {
    return {
        type: sql.Int,
        number: true,
        integer: true,
        min: min,
        required: true
    };
}

function soThuc(min = 0, max) {
    return {
        type: sql.Decimal(18, 2),
        number: true,
        min: min,
        max: max,
        required: true
    };
}

// 11. API NHÂN VIÊN VÀ HỌC VIÊN
// ==========================================

taoAPI({
    api:'nhanvien', bang:'NHANVIEN', khoaChinh:'MaNV', ten:'nhân viên',
    truong:{
        HoTen:chuoi(100), SoDienThoai:varchar(15), Email:varchar(100),
        ChucVu:{...chuoi(50),values:['Tư vấn viên','Thu ngân','Quản lý']}
    },
    timKiem:['MaNV','HoTen','ChucVu'],
    tuCapTK:true, choSua:false, choXoa:false,
    kiemTra(data) {
        if (!/^[0-9]{9,15}$/.test(data.SoDienThoai)) baoLoi('Số điện thoại không hợp lệ!');
    }
});

const truongHocVien = {
    HoTen: chuoi(100),
    NgaySinh: ngay(),
    GioiTinh: chuoi(10),
    SoDienThoai: varchar(15),
    DiaChi: chuoi(200),
    Email: varchar(100, false)
};

taoAPI({
    api: 'hocvien',
    bang: 'HOCVIEN',
    khoaChinh: 'MaHV',
    ten: 'học viên',

    truong: truongHocVien,

    timKiem: [
        'MaHV',
        'HoTen',
        'SoDienThoai'
    ],

    kiemTra: kiemTraNguoi,

    tuCapTK: true,

    choXoa: false
});

// Chỉ dùng tên bảng và cột từ hai lời gọi cố định bên dưới.
function dangKyXoaHoSo(api, bang, khoa, vaiTro, ten, rangBuoc) {
    app.delete('/api/' + api + '/:id', async (req, res) => {
        const u = req.session.user;
        const nv = bang === 'NHANVIEN';
        const chucVu = nv ? 'Quản lý' : 'Tư vấn viên';
        if (u?.VaiTro !== 'NhanVien' || u.ChucVu !== chucVu) {
            return res.status(403).json({message: 'Bạn không có quyền xóa hồ sơ này!'});
        }

        let tx, dangMo = false;
        try {
            const id = req.params.id;
            kiemTraMa(id);
            tx = new sql.Transaction();
            await tx.begin(sql.ISOLATION_LEVEL.SERIALIZABLE);
            dangMo = true;
            const request = () => new sql.Request(tx).input('id', sql.VarChar(10), id);
            const kq = await request().query(`
                SELECT MaTK FROM dbo.${bang} WITH (UPDLOCK, HOLDLOCK)
                WHERE ${khoa} = @id
            `);
            const row = kq.recordset[0];
            if (!row) baoLoi('Không tìm thấy ' + ten + '!', 404);
            const maTK = row.MaTK;
            if (nv && (id === u.MaNguoiDung || maTK === u.MaTK)) {
                baoLoi('Không thể tự xóa tài khoản đang đăng nhập!', 403);
            }

            for (const [table, lyDo] of rangBuoc) {
                const lienQuan = await request().query(`
                    SELECT TOP 1 1 AS CoDuLieu FROM dbo.${table}
                    WHERE ${khoa} = @id
                `);
                if (lienQuan.recordset.length) baoLoi('Không thể xóa vì ' + lyDo, 409);
            }

            const hoSo = await request().query(`
                DELETE FROM dbo.${bang} WHERE ${khoa} = @id
            `);
            if (hoSo.rowsAffected[0] !== 1) baoLoi('Không xóa được hồ sơ!', 409);

            if (maTK !== null) {
                const tk = await new sql.Request(tx)
                    .input('tk', sql.VarChar(10), maTK)
                    .input('vt', sql.NVarChar(50), vaiTro)
                    .query(`
                        DELETE FROM dbo.TAIKHOAN
                        WHERE MaTK = @tk AND VaiTro = @vt
                          AND NOT EXISTS (SELECT 1 FROM dbo.HOCVIEN WHERE MaTK = @tk)
                          AND NOT EXISTS (SELECT 1 FROM dbo.GIANGVIEN WHERE MaTK = @tk)
                          AND NOT EXISTS (SELECT 1 FROM dbo.NHANVIEN WHERE MaTK = @tk)
                    `);
                if (tk.rowsAffected[0] !== 1) {
                    baoLoi('Tài khoản không khớp hoặc còn liên kết với hồ sơ khác!', 409);
                }
            }

            if (maTK && typeof app.locals.thuHoiTaiKhoanANI !== 'function') {
                baoLoi('Chưa cài phần thu hồi phiên trong services/reset.js.', 500);
            }
            await tx.commit();
            dangMo = false;
            if (maTK) app.locals.thuHoiTaiKhoanANI(maTK);
            res.json({message: 'Đã xóa ' + ten + ' ' + id +
                (maTK ? ' và tài khoản liên kết.' : '.')});
        } catch (err) {
            if (dangMo) {
                try { await tx.rollback(); }
                catch (e) { console.error('Lỗi hoàn tác', e.message); }
            }
            xuLyLoi(res, err);
        }
    });
}

dangKyXoaHoSo('hocvien', 'HOCVIEN', 'MaHV', 'HocVien', 'học viên', [
    ['PHIEUDK', 'học viên đã có phiếu đăng ký!'],
    ['PHIEUDD', 'học viên đã có dữ liệu điểm danh!']
]);

dangKyXoaHoSo('nhanvien', 'NHANVIEN', 'MaNV', 'NhanVien', 'nhân viên', [
    ['PHIEUDK', 'nhân viên đã lập phiếu đăng ký!'],
    ['PHIEUTHUHP', 'nhân viên đã lập phiếu thu học phí!']
]);
// ==========================================
// 12. API QUẢN LÝ GIẢNG VIÊN
// ==========================================

taoAPI({
    api: 'giangvien',
    bang: 'GIANGVIEN',
    khoaChinh: 'MaGV',
    ten: 'giảng viên',

    truong: {
        ...truongHocVien,
        TrinhDo: chuoi(100),
        BangCap: chuoi(100)
    },

    timKiem: [
        'MaGV',
        'HoTen',
        'SoDienThoai',
        'TrinhDo',
        'BangCap'
    ],

    kiemTra: kiemTraNguoi,

    tuCapTK: true,

    // Tắt chức năng xóa chung
    choXoa: false
});

// ==========================================
// API XÓA GIẢNG VIÊN VÀ TÀI KHOẢN
// ==========================================

app.delete('/api/giangvien/:id', async (req, res) => {

    const transaction = new sql.Transaction();
    let daBatDau = false;

    try {

        const user = req.session.user;

        // Kiểm tra quyền quản lý
        if (
            user?.VaiTro !== 'NhanVien' ||
            user.ChucVu !== 'Quản lý'
        ) {
            return res.status(403).json({
                message: 'Bạn không có quyền xóa giảng viên!'
            });
        }

        const maGV = req.params.id;

        kiemTraMa(maGV);

        await transaction.begin(
            sql.ISOLATION_LEVEL.SERIALIZABLE
        );

        daBatDau = true;

        // 1. Kiểm tra thông tin giảng viên
        const result = await new sql.Request(transaction)
            .input('MaGV', sql.VarChar(10), maGV)
            .query(`
                SELECT MaGV, MaTK
                FROM GIANGVIEN WITH (UPDLOCK, HOLDLOCK)
                WHERE MaGV = @MaGV
            `);

        if (result.recordset.length === 0) {
            baoLoi('Không tìm thấy giảng viên!', 404);
        }

        const maTK = result.recordset[0].MaTK;

        // 2. Kiểm tra lớp học đang phụ trách
        const lopHoc = await new sql.Request(transaction)
            .input('MaGV', sql.VarChar(10), maGV)
            .query(`
                SELECT TOP 1 MaLop
                FROM LOPHOC
                WHERE MaGV = @MaGV
            `);

        if (lopHoc.recordset.length > 0) {
            baoLoi(
                'Không thể xóa vì giảng viên đã được phân công giảng dạy!',
                409
            );
        }

        // 3. Kiểm tra kết quả học tập
        const ketQua = await new sql.Request(transaction)
            .input('MaGV', sql.VarChar(10), maGV)
            .query(`
                SELECT TOP 1 MaGV
                FROM KQHOCTAP
                WHERE MaGV = @MaGV
            `);

        if (ketQua.recordset.length > 0) {
            baoLoi(
                'Không thể xóa vì giảng viên đã có dữ liệu kết quả học tập!',
                409
            );
        }

        // 4. Xóa hồ sơ giảng viên
        const xoaGV = await new sql.Request(transaction)
            .input('MaGV', sql.VarChar(10), maGV)
            .query(`
                DELETE FROM GIANGVIEN
                WHERE MaGV = @MaGV
            `);

        if (xoaGV.rowsAffected[0] !== 1) {
            baoLoi('Không thể xóa giảng viên!', 409);
        }

        // 5. Xóa tài khoản đăng nhập tương ứng
        if (maTK) {

            const xoaTK = await new sql.Request(transaction)
                .input('MaTK', sql.VarChar(10), maTK)
                .query(`
                    DELETE FROM TAIKHOAN
                    WHERE MaTK = @MaTK
                    AND VaiTro = N'GiangVien'
                `);

            if (xoaTK.rowsAffected[0] !== 1) {
                baoLoi(
                    'Không thể xóa tài khoản giảng viên!',
                    409
                );
            }
        }

        // 6. Xác nhận hoàn tất giao dịch
        await transaction.commit();

        daBatDau = false;

        res.json({
            message: 'Xóa giảng viên thành công!'
        });

    } catch (err) {

        // Hoàn tác nếu xảy ra lỗi
        if (daBatDau) {
            try {
                await transaction.rollback();
            } catch (rollbackErr) {
                console.error(rollbackErr);
            }
        }

        xuLyLoi(res, err);
    }
});
// ==========================================
// 13. API QUẢN LÝ KHÓA HỌC
// ==========================================

taoAPI({
    api: 'khoahoc',
    bang: 'KHOAHOC',
    khoaChinh: 'MaKH',
    ten: 'khóa học',

    truong: {
        TenKH: chuoi(100),
        TrinhDo: chuoi(50),

        NoiDungKH: {
            type: sql.NVarChar(sql.MAX),
            required: true
        },

        ThoiLuong: soNguyen(1),
        HocPhi: soThuc(0)
    },

    timKiem: [
        'MaKH',
        'TenKH',
        'TrinhDo',
        'NoiDungKH'
    ],

    dieuKienXoa: `
        AND NOT EXISTS (
            SELECT 1
            FROM LOPHOC
            WHERE MaKH = @id
        )
    `
});
// ==========================================
// 14. API QUẢN LÝ LỚP HỌC
// ==========================================

taoAPI({
    api: 'lophoc',
    bang: 'LOPHOC',
    khoaChinh: 'MaLop',
    ten: 'lớp học',

    truong: {
        TenLop: chuoi(100),
        NgayBatDau: ngay(),
        NgayKetThuc: ngay(),
        CaHoc: chuoi(50),
        SiSoToiDa: soNguyen(1),
        PhongHoc: chuoi(50),
        TrangThai: chuoi(50),
        MaKH: varchar(10),
        MaGV: varchar(10)
    },

    timKiem: [
        'MaLop',
        'TenLop',
        'MaKH',
        'MaGV',
        'PhongHoc',
        'TrangThai'
    ],

    kiemTra: function(data) {

        if (data.NgayKetThuc < data.NgayBatDau) {
            baoLoi('Ngày kết thúc phải từ ngày bắt đầu trở đi!');
        }

        kiemTraMa(data.MaKH);
        kiemTraMa(data.MaGV);
    },

    // Cần kiểm tra sĩ số và trùng lịch
    // trước khi cho phép thay đổi lớp học.
    choSua: false,

    dieuKienXoa: `
        AND NOT EXISTS (
            SELECT 1
            FROM PHIEUDK
            WHERE MaLop = @id
        )

        AND NOT EXISTS (
            SELECT 1
            FROM LICHHOC
            WHERE MaLop = @id
        )
    `
});

// Danh sách lớp học có tên khóa học,
// tên giảng viên và số lượng đăng ký

app.get('/api/danhsach-lophoc', async (req, res) => {

    try {

        const result = await sql.query(`
            SELECT
                L.*,
                K.TenKH,
                G.HoTen AS TenGiangVien,

                (
                    SELECT COUNT(*)
                    FROM PHIEUDK D
                    WHERE D.MaLop = L.MaLop
                ) AS SiSoHienTai

            FROM LOPHOC L

            LEFT JOIN KHOAHOC K
                ON L.MaKH = K.MaKH

            LEFT JOIN GIANGVIEN G
                ON L.MaGV = G.MaGV

            ORDER BY L.MaLop
        `);

        res.json(result.recordset);

    } catch (err) {
        xuLyLoi(res, err);
    }
});

// ==========================================
// 15. API LỊCH HỌC
// ==========================================

taoAPI({
    api: 'lichhoc',
    bang: 'LICHHOC',
    khoaChinh: 'MaLich',
    ten: 'lịch học',

    timKiem: [
        'MaLich',
        'MaLop'
    ],

    chiDoc: true
});

taoAPI({
    api: 'chitietlichhoc',
    bang: 'CTLICHHOC',
    khoaChinh: 'MaCTLH',
    ten: 'chi tiết lịch học',

    timKiem: [
        'MaCTLH',
        'MaLich',
        'NgayHoc'
    ],

    chiDoc: true
});

// Xem lịch học của một lớp

app.get('/api/lichhoc-lop/:maLop', async (req, res) => {

    try {

        const maLop = req.params.maLop;

        kiemTraMa(maLop);

        const result = await sql.query`
            SELECT
                C.MaCTLH,
                C.NgayHoc,
                C.GioBatDau,
                C.GioKetThuc,
                L.MaLich,
                L.MaLop

            FROM CTLICHHOC C

            INNER JOIN LICHHOC L
                ON C.MaLich = L.MaLich

            WHERE L.MaLop = ${maLop}

            ORDER BY C.NgayHoc, C.GioBatDau
        `;

        res.json(result.recordset);

    } catch (err) {
        xuLyLoi(res, err);
    }
});

// ==========================================
// 16. API QUẢN LÝ ĐĂNG KÝ
// ==========================================

taoAPI({
    api: 'dangky',
    bang: 'PHIEUDK',
    khoaChinh: 'MaDK',
    ten: 'phiếu đăng ký',

    timKiem: [
        'MaDK',
        'MaHV',
        'MaLop',
        'MaNV',
        'TrangThai'
    ],

    chiDoc: true
});

// Danh sách đăng ký đầy đủ thông tin

app.get('/api/danhsach-dangky', async (req, res) => {

    try {

        const result = await sql.query(`
            SELECT
                D.*,
                H.HoTen AS TenHocVien,
                L.TenLop,
                K.TenKH,
                N.HoTen AS TenNhanVien

            FROM PHIEUDK D

            LEFT JOIN HOCVIEN H
                ON D.MaHV = H.MaHV

            LEFT JOIN LOPHOC L
                ON D.MaLop = L.MaLop

            LEFT JOIN KHOAHOC K
                ON L.MaKH = K.MaKH

            LEFT JOIN NHANVIEN N
                ON D.MaNV = N.MaNV

            ORDER BY D.MaDK
        `);

        res.json(result.recordset);

    } catch (err) {
        xuLyLoi(res, err);
    }
});


// Thêm phiếu đăng ký

app.post('/api/dangky', async (req, res) => {

    const transaction = new sql.Transaction();

    let daBatDau = false;

    try {

        const {
            MaDK,
            MaHV,
            MaLop,
            NgayDangKy,
            HanThanhToan
        } = req.body || {};

        kiemTraMa(MaDK);
        kiemTraMa(MaHV);
        kiemTraMa(MaLop);

        if (!ngayHopLe(NgayDangKy) ||
            !ngayHopLe(HanThanhToan) ||
            HanThanhToan < NgayDangKy) {

            baoLoi('Ngày đăng ký hoặc hạn thanh toán không hợp lệ!');
        }

        await transaction.begin(
            sql.ISOLATION_LEVEL.SERIALIZABLE
        );

        daBatDau = true;

        const request = new sql.Request(transaction);

        // Đồng bộ với chức năng cập nhật lịch học

        await request.query(`
            DECLARE @KetQuaKhoa INT;

            EXEC @KetQuaKhoa = sp_getapplock
                @Resource = 'ANI_LICHHOC',
                @LockMode = 'Exclusive',
                @LockOwner = 'Transaction',
                @LockTimeout = 10000;

            IF @KetQuaKhoa < 0
                THROW 50001, N'Không thể khóa dữ liệu lịch học!', 1;
        `);

        request.input('MaDK', sql.VarChar(10), MaDK);
        request.input('MaHV', sql.VarChar(10), MaHV);
        request.input('MaLop', sql.VarChar(10), MaLop);

        request.input(
            'MaNV',
            sql.VarChar(10),
            req.session.user.MaNguoiDung
        );

        request.input(
            'NgayDangKy',
            sql.Date,
            NgayDangKy
        );

        request.input(
            'HanThanhToan',
            sql.Date,
            HanThanhToan
        );

        // Kiểm tra học viên tồn tại

        const hocVien = await request.query(`
            SELECT MaHV
            FROM HOCVIEN WITH (UPDLOCK, HOLDLOCK)
            WHERE MaHV = @MaHV
        `);

        if (hocVien.recordset.length === 0) {
            baoLoi('Học viên không tồn tại!');
        }

        // Kiểm tra thông tin lớp học

        const lop = await request.query(`
            SELECT
                L.SiSoToiDa,
                L.TrangThai,
                K.HocPhi,

                (
                    SELECT COUNT(*)
                    FROM PHIEUDK D
                    WHERE D.MaLop = @MaLop
                ) AS SiSoHienTai

            FROM LOPHOC L WITH (UPDLOCK, HOLDLOCK)

            INNER JOIN KHOAHOC K
                ON L.MaKH = K.MaKH

            WHERE L.MaLop = @MaLop
        `);

        if (lop.recordset.length === 0) {
            baoLoi('Lớp học không tồn tại!');
        }

        const thongTinLop = lop.recordset[0];

        // Kiểm tra trạng thái lớp

        if (thongTinLop.TrangThai !== 'Đang mở') {
            baoLoi('Lớp học không nhận đăng ký!');
        }

        // Kiểm tra sĩ số

        if (thongTinLop.SiSoToiDa == null ||
            Number(thongTinLop.SiSoToiDa) <= 0) {

            baoLoi('Sĩ số tối đa của lớp không hợp lệ!');
        }

        if (thongTinLop.SiSoHienTai >=
            thongTinLop.SiSoToiDa) {

            baoLoi('Lớp học đã đủ sĩ số!');
        }

        // Kiểm tra đăng ký trùng lớp

        const trung = await request.query(`
            SELECT MaDK
            FROM PHIEUDK
            WHERE MaHV = @MaHV
              AND MaLop = @MaLop
        `);

        if (trung.recordset.length > 0) {
            baoLoi('Học viên đã đăng ký lớp này!', 409);
        }

        // Kiểm tra lớp mới đã có lịch học hay chưa

        const lichHoc = await request.query(`
            SELECT TOP 1 C.MaCTLH
            FROM LICHHOC H, CTLICHHOC C
            WHERE H.MaLich = C.MaLich
              AND H.MaLop = @MaLop
        `);

        if (lichHoc.recordset.length === 0) {

            baoLoi(
                'Lớp học chưa có lịch học. Vui lòng thiết lập lịch học trước khi đăng ký!',
                409
            );
        }

        // Kiểm tra trùng lịch học viên

        const trungLich = await request.query(`
            SELECT TOP 1
                D.MaLop AS MaLopDaDangKy,
                L.TenLop AS TenLopDaDangKy,

                CONVERT(VARCHAR(10),
                    C1.NgayHoc, 103) AS NgayTrung,

                CONVERT(VARCHAR(5),
                    C1.GioBatDau, 108) AS GioBatDau,

                CONVERT(VARCHAR(5),
                    C1.GioKetThuc, 108) AS GioKetThuc

            FROM PHIEUDK D,
                 LOPHOC L,
                 LICHHOC H1,
                 LICHHOC H2,
                 CTLICHHOC C1,
                 CTLICHHOC C2

            WHERE D.MaHV = @MaHV

                AND D.MaLop = L.MaLop

                AND D.MaLop = H1.MaLop

                AND H1.MaLich = C1.MaLich

                AND H2.MaLop = @MaLop

                AND H2.MaLich = C2.MaLich

                AND D.MaLop <> @MaLop

                AND C1.NgayHoc = C2.NgayHoc

                AND C1.GioBatDau < C2.GioKetThuc

                AND C1.GioKetThuc > C2.GioBatDau

            ORDER BY C1.NgayHoc, C1.GioBatDau
        `);

        if (trungLich.recordset.length > 0) {

            const lich = trungLich.recordset[0];

            baoLoi(
                'Học viên bị trùng lịch với lớp ' +
                lich.MaLopDaDangKy + ' - ' +
                lich.TenLopDaDangKy +
                ' vào ngày ' + lich.NgayTrung +
                ', từ ' + lich.GioBatDau +
                ' đến ' + lich.GioKetThuc + '!',
                409
            );
        }

        // Kiểm tra học phí

        if (thongTinLop.HocPhi == null ||
            Number(thongTinLop.HocPhi) < 0) {

            baoLoi('Học phí khóa học không hợp lệ!');
        }

        request.input(
            'TongHocPhi',
            sql.Decimal(18, 2),
            thongTinLop.HocPhi
        );

        // Thêm phiếu đăng ký

        await request.query(`
            INSERT INTO PHIEUDK
            (
                MaDK,
                NgayDangKy,
                TongHocPhi,
                HanThanhToan,
                TrangThai,
                MaNV,
                MaHV,
                MaLop
            )
            VALUES
            (
                @MaDK,
                @NgayDangKy,
                @TongHocPhi,
                @HanThanhToan,
                N'Chưa thanh toán',
                @MaNV,
                @MaHV,
                @MaLop
            )
        `);

        await transaction.commit();

        daBatDau = false;

        res.status(201).json({
            message: 'Đăng ký học thành công!'
        });

    } catch (err) {

        if (daBatDau) {
            try {
                await transaction.rollback();
            } catch (rollbackErr) {
                console.error(rollbackErr);
            }
        }

        xuLyLoi(res, err);
    }
});


// Xóa đăng ký chưa thanh toán

app.delete('/api/dangky/:id', async (req, res) => {

    try {

        const id = req.params.id;

        kiemTraMa(id);

        const result = await sql.query`
            DELETE FROM PHIEUDK

            WHERE MaDK = ${id}
              AND TrangThai = N'Chưa thanh toán'

              AND NOT EXISTS (
                  SELECT 1
                  FROM PHIEUTHUHP
                  WHERE MaDK = ${id}
              )

              AND NOT EXISTS (
                  SELECT 1
                  FROM KQHOCTAP
                  WHERE MaDK = ${id}
              )

              AND NOT EXISTS (
                  SELECT 1
                  FROM PHIEUDD P
                  INNER JOIN CTLICHHOC C
                      ON P.MaCTLH = C.MaCTLH
                  INNER JOIN LICHHOC L
                      ON C.MaLich = L.MaLich
                  WHERE P.MaHV = PHIEUDK.MaHV
                    AND L.MaLop = PHIEUDK.MaLop
              )
        `;

        if (result.rowsAffected[0] === 0) {
            baoLoi(
                'Không tìm thấy đăng ký có thể xóa hoặc đã có dữ liệu liên quan!',
                409
            );
        }

        res.json({
            message: 'Xóa phiếu đăng ký thành công!'
        });

    } catch (err) {
        xuLyLoi(res, err);
    }
});

// ==========================================
// 17. API QUẢN LÝ ĐIỂM DANH
// ==========================================

taoAPI({
    api: 'diemdanh',
    bang: 'PHIEUDD',
    khoaChinh: 'MaPDD',
    ten: 'phiếu điểm danh',

    timKiem: [
        'MaPDD',
        'MaHV',
        'MaCTLH',
        'TrangThai'
    ],

    chiDoc: true
});

// Danh sách điểm danh đầy đủ thông tin

app.get('/api/danhsach-diemdanh', async (req, res) => {

    try {

        const result = await sql.query(`
            SELECT
                P.*,
                H.HoTen AS TenHocVien,
                C.NgayHoc,
                C.GioBatDau,
                C.GioKetThuc,
                L.MaLop,
                LH.TenLop

            FROM PHIEUDD P

            LEFT JOIN HOCVIEN H
                ON P.MaHV = H.MaHV

            LEFT JOIN CTLICHHOC C
                ON P.MaCTLH = C.MaCTLH

            LEFT JOIN LICHHOC L
                ON C.MaLich = L.MaLich

            LEFT JOIN LOPHOC LH
                ON L.MaLop = LH.MaLop

            ORDER BY C.NgayHoc, P.MaPDD
        `);

        res.json(result.recordset);

    } catch (err) {
        xuLyLoi(res, err);
    }
});

// Cập nhật trạng thái điểm danh

app.put('/api/diemdanh/:id', async (req, res) => {

    try {

        const id = req.params.id;
        const { TrangThai } = req.body || {};

        kiemTraMa(id);

        if (!['Có mặt', 'Vắng'].includes(TrangThai)) {
            baoLoi('Trạng thái điểm danh không hợp lệ!');
        }

        const result = await sql.query`
            UPDATE PHIEUDD
            SET TrangThai = ${TrangThai}
            WHERE MaPDD = ${id}
        `;

        if (result.rowsAffected[0] === 0) {
            baoLoi('Không tìm thấy phiếu điểm danh!', 404);
        }

        res.json({
            message: 'Cập nhật điểm danh thành công!'
        });

    } catch (err) {
        xuLyLoi(res, err);
    }
});

// ==========================================
// 18. API QUẢN LÝ HỌC PHÍ
// ==========================================

taoAPI({
    api: 'hocphi',
    bang: 'PHIEUTHUHP',
    khoaChinh: 'MaPhieuThu',
    ten: 'phiếu thu học phí',

    timKiem: [
        'MaPhieuThu',
        'MaDK',
        'MaNV',
        'PhuongThuc'
    ],

    chiDoc: true
});

// ==========================================
// API THU HỌC PHÍ - NHÂN VIÊN THU NGÂN
// ==========================================

app.post('/api/hocphi', async (req, res) => {

    let transaction = null;

    let daBatDau = false;

    try {

        // ==================================
        // 1. KIỂM TRA QUYỀN THU NGÂN
        // ==================================

        const user = req.session.user;

        if (!user) {

            baoLoi('Bạn chưa đăng nhập!', 401);

        }

        if (
            user.VaiTro !== 'NhanVien' ||
            user.ChucVu !== 'Thu ngân'
        ) {

            baoLoi(
                'Chỉ nhân viên thu ngân được thu học phí!',
                403
            );

        }

        // Lấy mã nhân viên từ phiên đăng nhập

        const MaNV = user.MaNguoiDung;

        if (
            typeof MaNV !== 'string' ||
            !/^[A-Z0-9]{1,10}$/.test(MaNV)
        ) {

            baoLoi(
                'Không xác định được nhân viên thu ngân!',
                403
            );

        }


        // ==================================
        // 2. NHẬN DỮ LIỆU TỪ FRONTEND
        // ==================================

        const body = req.body || {};

        const MaDK =
            typeof body.MaDK === 'string'
                ? body.MaDK.trim().toUpperCase()
                : '';

        const PhuongThuc =
            typeof body.PhuongThuc === 'string'
                ? body.PhuongThuc.trim()
                : '';


        // ==================================
        // 3. KIỂM TRA DỮ LIỆU
        // ==================================

        if (!/^[A-Z0-9]{1,10}$/.test(MaDK)) {

            baoLoi('Mã đăng ký không hợp lệ!');

        }

        if (
            !['Tiền mặt', 'Chuyển khoản']
                .includes(PhuongThuc)
        ) {

            baoLoi(
                'Phương thức thanh toán không hợp lệ!'
            );

        }

        // Không nhận số tiền, mã nhân viên,
        // mã phiếu thu hoặc ngày thanh toán
        // tùy ý từ phía Frontend

        const truongChoPhep = [

            'MaDK',
            'PhuongThuc'

        ];

        if (
            Object.keys(body).some(
                key => !truongChoPhep.includes(key)
            )
        ) {

            baoLoi(
                'Yêu cầu chứa trường dữ liệu không được phép!'
            );

        }


        // ==================================
        // 4. BẮT ĐẦU TRANSACTION
        // ==================================

        transaction = new sql.Transaction();

        await transaction.begin(
            sql.ISOLATION_LEVEL.SERIALIZABLE
        );

        daBatDau = true;


        // ==================================
        // 5. KHÓA NGHIỆP VỤ THANH TOÁN
        // ==================================

        await new sql.Request(transaction).query(`

            DECLARE @KetQua INT;

            EXEC @KetQua = sp_getapplock

                @Resource = 'ANI_THUHOCPHI',

                @LockMode = 'Exclusive',

                @LockOwner = 'Transaction',

                @LockTimeout = 10000;

            IF @KetQua < 0

                THROW 50001,
                    N'Hệ thống đang xử lý thanh toán.',
                    1;

        `);


        // ==================================
        // 6. KIỂM TRA NHÂN VIÊN
        // ==================================

        const ketQuaNhanVien =
            await new sql.Request(transaction)

                .input('MaNV', sql.VarChar(10), MaNV)

                .query(`

                    SELECT MaNV

                    FROM NHANVIEN WITH (HOLDLOCK)

                    WHERE MaNV = @MaNV

                    AND ChucVu = N'Thu ngân'

                `);

        if (ketQuaNhanVien.recordset.length !== 1) {

            baoLoi(
                'Nhân viên không có quyền thu học phí!',
                403
            );

        }


        // ==================================
        // 7. KIỂM TRA PHIẾU ĐĂNG KÝ
        // ==================================

        const ketQuaDangKy =
            await new sql.Request(transaction)

                .input('MaDK', sql.VarChar(10), MaDK)

                .query(`

                    SELECT

                        MaDK,
                        MaHV,
                        MaLop,
                        NgayDangKy,
                        TongHocPhi,
                        TrangThai

                    FROM PHIEUDK
                        WITH (UPDLOCK, HOLDLOCK)

                    WHERE MaDK = @MaDK

                `);

        if (ketQuaDangKy.recordset.length === 0) {

            baoLoi(
                'Không tìm thấy phiếu đăng ký!',
                404
            );

        }

        const dangKy = ketQuaDangKy.recordset[0];


        // Kiểm tra trạng thái thanh toán

        if (dangKy.TrangThai === 'Đã thanh toán') {

            baoLoi(
                'Phiếu đăng ký này đã thanh toán!',
                409
            );

        }

        if (dangKy.TrangThai !== 'Chưa thanh toán') {

            baoLoi(
                'Trạng thái đăng ký không hợp lệ để thu học phí!',
                409
            );

        }


        // ==================================
        // 8. KIỂM TRA PHIẾU THU ĐÃ TỒN TẠI
        // ==================================

        const ketQuaPhieuThu =
            await new sql.Request(transaction)

                .input('MaDK', sql.VarChar(10), MaDK)

                .query(`

                    SELECT MaPhieuThu

                    FROM PHIEUTHUHP
                        WITH (UPDLOCK, HOLDLOCK)

                    WHERE MaDK = @MaDK

                `);

        if (ketQuaPhieuThu.recordset.length > 0) {

            baoLoi(
                'Phiếu đăng ký đã có phiếu thu học phí!',
                409
            );

        }


        // ==================================
        // 9. XÁC ĐỊNH SỐ TIỀN CẦN THU
        // ==================================

        const SoTien = Number(dangKy.TongHocPhi);

        if (
            dangKy.TongHocPhi == null ||
            !Number.isFinite(SoTien) ||
            SoTien <= 0
        ) {

            baoLoi(
                'Tổng học phí của đăng ký không hợp lệ!',
                409
            );

        }


        // ==================================
        // 10. TỰ ĐỘNG TẠO MÃ PHIẾU THU
        // ==================================

        const ketQuaMa =
            await new sql.Request(transaction)

                .query(`

                    SELECT ISNULL(

                        MAX(

                            TRY_CONVERT(
                                BIGINT,
                                SUBSTRING(
                                    MaPhieuThu,
                                    3,
                                    8
                                )
                            )

                        ), 0

                    ) AS SoLonNhat

                    FROM PHIEUTHUHP
                        WITH (UPDLOCK, HOLDLOCK)

                    WHERE MaPhieuThu LIKE 'PT%'

                `);

        const soMoi =
            Number(
                ketQuaMa.recordset[0].SoLonNhat
            ) + 1;

        const MaPhieuThu =
            'PT' + String(soMoi).padStart(3, '0');

        if (MaPhieuThu.length > 10) {

            baoLoi(
                'Không thể tạo mã phiếu thu mới!',
                409
            );

        }


        // ==================================
        // 11. TẠO PHIẾU THU VÀ CẬP NHẬT
        //     TRẠNG THÁI THANH TOÁN
        // ==================================

        const ketQua =
            await new sql.Request(transaction)

                .input(
                    'MaPhieuThu',
                    sql.VarChar(10),
                    MaPhieuThu
                )

                .input(
                    'MaDK',
                    sql.VarChar(10),
                    MaDK
                )

                .input(
                    'MaNV',
                    sql.VarChar(10),
                    MaNV
                )

                .input(
                    'PhuongThuc',
                    sql.NVarChar(50),
                    PhuongThuc
                )

                .query(`

                    -- Ngày hiện tại theo giờ Việt Nam

                    DECLARE @NgayThanhToan DATE;

                    SET @NgayThanhToan = CONVERT(
                        DATE,
                        DATEADD(
                            HOUR,
                            7,
                            SYSUTCDATETIME()
                        )
                    );

                    -- Không thu trước ngày đăng ký

                    IF EXISTS (

                        SELECT 1

                        FROM PHIEUDK

                        WHERE MaDK = @MaDK

                        AND (
                            NgayDangKy IS NULL
                            OR NgayDangKy > @NgayThanhToan
                        )

                    )

                        THROW 50002,
                            N'Ngày thanh toán không hợp lệ.',
                            1;


                    -- Thêm phiếu thu học phí
                    -- Số tiền lấy trực tiếp từ PHIEUDK

                    INSERT INTO PHIEUTHUHP (

                        MaPhieuThu,
                        MaDK,
                        MaNV,
                        NgayThanhToan,
                        SoTien,
                        PhuongThuc

                    )

                    SELECT

                        @MaPhieuThu,
                        MaDK,
                        @MaNV,
                        @NgayThanhToan,
                        TongHocPhi,
                        @PhuongThuc

                    FROM PHIEUDK

                    WHERE MaDK = @MaDK;


                    -- Cập nhật trạng thái đăng ký

                    UPDATE PHIEUDK

                    SET TrangThai = N'Đã thanh toán'

                    WHERE MaDK = @MaDK

                    AND TrangThai = N'Chưa thanh toán';


                    -- Kiểm tra kết quả cập nhật

                    IF @@ROWCOUNT <> 1

                        THROW 50003,
                            N'Không thể cập nhật trạng thái.',
                            1;


                    -- Trả về thông tin phiếu thu

                    SELECT

                        P.MaPhieuThu,
                        P.MaDK,
                        P.MaNV,
                        P.NgayThanhToan,
                        P.SoTien,
                        P.PhuongThuc,

                        D.MaHV,
                        H.HoTen AS TenHocVien,

                        D.MaLop,
                        L.TenLop,

                        D.TrangThai,

                        N.HoTen AS TenNhanVien

                    FROM PHIEUTHUHP P

                    INNER JOIN PHIEUDK D
                        ON P.MaDK = D.MaDK

                    LEFT JOIN HOCVIEN H
                        ON D.MaHV = H.MaHV

                    LEFT JOIN LOPHOC L
                        ON D.MaLop = L.MaLop

                    LEFT JOIN NHANVIEN N
                        ON P.MaNV = N.MaNV

                    WHERE P.MaPhieuThu = @MaPhieuThu;

                `);


        // ==================================
        // 12. XÁC NHẬN TRANSACTION
        // ==================================

        await transaction.commit();

        daBatDau = false;

        res.status(201).json({

            message: 'Thu học phí thành công!',

            phieuThu: ketQua.recordset[0]

        });

    } catch (err) {


        // ==================================
        // 13. HOÀN TÁC NẾU XẢY RA LỖI
        // ==================================

        if (transaction && daBatDau) {

            try {

                await transaction.rollback();

            } catch (rollbackError) {

                console.error(
                    'Lỗi rollback:',
                    rollbackError.message
                );

            }

        }

        const maLoi =
            err.number ||
            err.originalError?.info?.number;

        if (maLoi === 50001) {

            return res.status(409).json({

                message:
                    'Hệ thống đang xử lý thanh toán. Vui lòng thử lại!'

            });

        }

        if (maLoi === 50002) {

            return res.status(400).json({

                message:
                    'Ngày thanh toán không được trước ngày đăng ký!'

            });

        }

        if (maLoi === 50003) {

            return res.status(409).json({

                message:
                    'Không thể cập nhật trạng thái thanh toán!'

            });

        }

        xuLyLoi(res, err);

    }

});


// Danh sách học phí theo phiếu đăng ký

app.get('/api/danhsach-hocphi', async (req, res) => {

    try {

        const result = await sql.query(`
            SELECT
                D.MaDK,
                D.MaHV,
                H.HoTen AS TenHocVien,
                D.MaLop,
                L.TenLop,
                D.TongHocPhi,
                D.HanThanhToan,
                D.TrangThai,

                P.MaPhieuThu,
                P.NgayThanhToan,
                P.PhuongThuc,

                ISNULL(P.SoTien, 0) AS SoTienDaThu,

                N.HoTen AS TenNhanVien

            FROM PHIEUDK D

            LEFT JOIN HOCVIEN H
                ON D.MaHV = H.MaHV

            LEFT JOIN LOPHOC L
                ON D.MaLop = L.MaLop

            LEFT JOIN PHIEUTHUHP P
                ON D.MaDK = P.MaDK

            LEFT JOIN NHANVIEN N
                ON P.MaNV = N.MaNV

            ORDER BY D.MaDK
        `);

        res.json(result.recordset);

    } catch (err) {
        xuLyLoi(res, err);
    }
});

// Thống kê học phí

app.get('/api/thongke-hocphi', async (req, res) => {

    try {

        const result = await sql.query(`
            SELECT

                (
                    SELECT ISNULL(SUM(TongHocPhi), 0)
                    FROM PHIEUDK
                ) AS TongHocPhi,

                (
                    SELECT ISNULL(SUM(SoTien), 0)
                    FROM PHIEUTHUHP
                ) AS TongDaThu,

                (
                    SELECT ISNULL(SUM(D.TongHocPhi), 0)
                    FROM PHIEUDK D
                    WHERE NOT EXISTS (
                        SELECT 1
                        FROM PHIEUTHUHP P
                        WHERE P.MaDK = D.MaDK
                    )
                ) AS TongChuaThu,

                (
                    SELECT COUNT(*)
                    FROM PHIEUTHUHP
                ) AS TongPhieuThu,

                (
                    SELECT COUNT(*)
                    FROM PHIEUDK D
                    WHERE NOT EXISTS (
                        SELECT 1
                        FROM PHIEUTHUHP P
                        WHERE P.MaDK = D.MaDK
                    )
                ) AS SoPhieuChuaThanhToan
        `);

        res.json(result.recordset[0]);

    } catch (err) {
        xuLyLoi(res, err);
    }
});

// ==========================================
// 19. API QUẢN LÝ KẾT QUẢ HỌC TẬP
// ==========================================

taoAPI({
    api: 'ketquahoctap',
    bang: 'KQHOCTAP',
    khoaChinh: 'MaKQ',
    ten: 'kết quả học tập',

    timKiem: [
        'MaKQ',
        'MaDK',
        'MaGV',
        'NhanXet'
    ],

    chiDoc: true
});

// Danh sách kết quả học tập đầy đủ thông tin

app.get('/api/danhsach-ketquahoctap', async (req, res) => {

    try {

        const result = await sql.query(`
            SELECT
                K.*,
                D.MaHV,
                H.HoTen AS TenHocVien,
                D.MaLop,
                L.TenLop,
                G.HoTen AS TenGiangVien

            FROM KQHOCTAP K

            LEFT JOIN PHIEUDK D
                ON K.MaDK = D.MaDK

            LEFT JOIN HOCVIEN H
                ON D.MaHV = H.MaHV

            LEFT JOIN LOPHOC L
                ON D.MaLop = L.MaLop

            LEFT JOIN GIANGVIEN G
                ON K.MaGV = G.MaGV

            ORDER BY K.MaKQ
        `);

        res.json(result.recordset);

    } catch (err) {
        xuLyLoi(res, err);
    }
});

// Cập nhật điểm và nhận xét

app.put('/api/ketquahoctap/:id', async (req, res) => {

    try {

        const id = req.params.id;
        const { Diem, NhanXet } = req.body || {};

        kiemTraMa(id);

        if (Diem === null ||
            Diem === undefined ||
            String(Diem).trim() === '' ||
            !['number', 'string'].includes(typeof Diem)) {

            baoLoi('Vui lòng nhập điểm!');
        }

        const diem = Number(Diem);

        if (!Number.isFinite(diem) ||
            diem < 0 || diem > 10) {

            baoLoi('Điểm phải nằm trong khoảng từ 0 đến 10!');
        }

        if (NhanXet != null &&
            (typeof NhanXet !== 'string' ||
             NhanXet.length > 500)) {

            baoLoi('Nhận xét không hợp lệ!');
        }

        const request = new sql.Request();

        request.input('MaKQ', sql.VarChar(10), id);

        request.input(
            'Diem',
            sql.Decimal(4, 2),
            diem
        );

        request.input(
            'NhanXet',
            sql.NVarChar(500),
            NhanXet || null
        );

        const result = await request.query(`
            UPDATE KQHOCTAP
            SET
                Diem = @Diem,
                NhanXet = @NhanXet
            WHERE MaKQ = @MaKQ
        `);

        if (result.rowsAffected[0] === 0) {
            baoLoi('Không tìm thấy kết quả học tập!', 404);
        }

        res.json({
            message: 'Cập nhật kết quả học tập thành công!'
        });

    } catch (err) {
        xuLyLoi(res, err);
    }
});

// ==========================================
// API BỔ SUNG QUẢN LÝ LỚP HỌC VÀ LỊCH HỌC
// ==========================================

// Hàm thực hiện giao dịch SQL Server
async function giaoDichLopHoc(hamXuLy) {

    const transaction = new sql.Transaction();

    await transaction.begin(
        sql.ISOLATION_LEVEL.SERIALIZABLE
    );

    try {

        // Tuần tự hóa các thao tác thay đổi lịch học
        await new sql.Request(transaction).query(`
            DECLARE @KetQua INT;

            EXEC @KetQua = sp_getapplock
                @Resource = 'ANI_LICHHOC',
                @LockMode = 'Exclusive',
                @LockOwner = 'Transaction',
                @LockTimeout = 10000;

            IF @KetQua < 0
                THROW 50001, N'Không thể khóa lịch học', 1;
        `);

        const result = await hamXuLy(transaction);

        await transaction.commit();

        return result;

    } catch (err) {

        try {
            await transaction.rollback();
        } catch (rollbackErr) {
            console.error(rollbackErr);
        }

        throw err;
    }
}

// ==========================================
// API CẬP NHẬT LỚP HỌC
// ==========================================

app.put('/api/lophoc/:id', async (req, res) => {

    try {

        const id = req.params.id;

        const {
            TenLop,
            NgayBatDau,
            NgayKetThuc,
            CaHoc,
            SiSoToiDa,
            PhongHoc,
            TrangThai,
            MaKH,
            MaGV
        } = req.body || {};

        kiemTraMa(id);
        kiemTraMa(MaKH);
        kiemTraMa(MaGV);

        const cacChuoi = [
            [TenLop, 100],
            [CaHoc, 50],
            [PhongHoc, 50],
            [TrangThai, 50]
        ];

        for (const [value, length] of cacChuoi) {

            if (typeof value !== 'string' ||
                !value.trim() ||
                value.length > length) {

                baoLoi('Thông tin lớp học không hợp lệ!');
            }
        }

        if (!ngayHopLe(NgayBatDau) ||
            !ngayHopLe(NgayKetThuc) ||
            NgayKetThuc < NgayBatDau) {

            baoLoi('Ngày bắt đầu hoặc kết thúc không hợp lệ!');
        }

        const siSo = Number(SiSoToiDa);

        if (!Number.isInteger(siSo) ||
            siSo <= 0 ||
            siSo > 2147483647) {

            baoLoi('Sĩ số tối đa không hợp lệ!');
        }

        await giaoDichLopHoc(async transaction => {

            const request = new sql.Request(transaction);

            request.input('MaLop', sql.VarChar(10), id);
            request.input('TenLop', sql.NVarChar(100), TenLop);
            request.input('NgayBatDau', sql.Date, NgayBatDau);
            request.input('NgayKetThuc', sql.Date, NgayKetThuc);
            request.input('CaHoc', sql.NVarChar(50), CaHoc);
            request.input('SiSoToiDa', sql.Int, siSo);
            request.input('PhongHoc', sql.NVarChar(50), PhongHoc);
            request.input('TrangThai', sql.NVarChar(50), TrangThai);
            request.input('MaKH', sql.VarChar(10), MaKH);
            request.input('MaGV', sql.VarChar(10), MaGV);

            const lop = await request.query(`
                SELECT *
                FROM LOPHOC WITH (UPDLOCK, HOLDLOCK)
                WHERE MaLop = @MaLop
            `);

            if (lop.recordset.length === 0) {
                baoLoi('Không tìm thấy lớp học!', 404);
            }

            const siSoHienTai = await request.query(`
                SELECT COUNT(*) AS Tong
                FROM PHIEUDK
                WHERE MaLop = @MaLop
            `);

            const tong = siSoHienTai.recordset[0].Tong;

            if (tong > siSo) {

                baoLoi(
                    'Sĩ số tối đa nhỏ hơn sĩ số hiện tại!'
                );
            }

            if (tong > 0 &&
                lop.recordset[0].MaKH !== MaKH) {

                baoLoi(
                    'Không thể đổi khóa học khi lớp đã có đăng ký!'
                );
            }

            const kiemTraGV = await request.query(`
                SELECT K.MaKQ
                FROM KQHOCTAP K
                INNER JOIN PHIEUDK D
                    ON K.MaDK = D.MaDK
                WHERE D.MaLop = @MaLop
            `);

            if (kiemTraGV.recordset.length > 0 &&
                lop.recordset[0].MaGV !== MaGV) {

                baoLoi(
                    'Không thể đổi giảng viên khi lớp đã có kết quả học tập!'
                );
            }

            const kiemTraNgay = await request.query(`
                SELECT C.MaCTLH
                FROM CTLICHHOC C
                INNER JOIN LICHHOC L
                    ON C.MaLich = L.MaLich

                WHERE L.MaLop = @MaLop

                  AND (
                      C.NgayHoc < @NgayBatDau
                      OR C.NgayHoc > @NgayKetThuc
                  )
            `);

            if (kiemTraNgay.recordset.length > 0) {

                baoLoi(
                    'Ngày bắt đầu hoặc kết thúc không phù hợp với lịch học hiện có!'
                );
            }

            const trungLich = await request.query(`
                SELECT TOP 1 B.MaLop

                FROM CTLICHHOC C1

                INNER JOIN LICHHOC L1
                    ON C1.MaLich = L1.MaLich

                INNER JOIN CTLICHHOC C2
                    ON C1.NgayHoc = C2.NgayHoc

                INNER JOIN LICHHOC L2
                    ON C2.MaLich = L2.MaLich

                INNER JOIN LOPHOC B
                    ON L2.MaLop = B.MaLop

                WHERE L1.MaLop = @MaLop
                  AND B.MaLop <> @MaLop

                  AND C1.GioBatDau < C2.GioKetThuc
                  AND C1.GioKetThuc > C2.GioBatDau

                  AND (
                      B.MaGV = @MaGV
                      OR B.PhongHoc = @PhongHoc
                  )
            `);

            if (trungLich.recordset.length > 0) {

                baoLoi(
                    'Trùng lịch giảng viên hoặc phòng học với lớp ' +
                    trungLich.recordset[0].MaLop
                );
            }

            await request.query(`
                UPDATE LOPHOC

                SET TenLop = @TenLop,
                    NgayBatDau = @NgayBatDau,
                    NgayKetThuc = @NgayKetThuc,
                    CaHoc = @CaHoc,
                    SiSoToiDa = @SiSoToiDa,
                    PhongHoc = @PhongHoc,
                    TrangThai = @TrangThai,
                    MaKH = @MaKH,
                    MaGV = @MaGV

                WHERE MaLop = @MaLop
            `);
        });

        res.json({
            message: 'Cập nhật lớp học thành công!'
        });

    } catch (err) {

        xuLyLoi(res, err);
    }
});

// ==========================================
// KIỂM TRA THÔNG TIN BUỔI HỌC
// ==========================================

function kiemTraBuoiHoc(data) {

    kiemTraMa(data.MaCTLH);

    if (!ngayHopLe(data.NgayHoc)) {
        baoLoi('Ngày học không hợp lệ!');
    }

    const mauGio = /^([01]\d|2[0-3]):[0-5]\d$/;

    if (!mauGio.test(data.GioBatDau) ||
        !mauGio.test(data.GioKetThuc)) {

        baoLoi('Giờ học không hợp lệ!');
    }

    if (data.GioKetThuc <= data.GioBatDau) {

        baoLoi(
            'Giờ kết thúc phải lớn hơn giờ bắt đầu!'
        );
    }
}

// ==========================================
// THÊM HOẶC SỬA BUỔI HỌC
// ==========================================

async function luuBuoiHoc(req, res, cheDo) {

    try {

        const data = req.body || {};

        const maLop = req.params.maLop;

        kiemTraMa(maLop);
        kiemTraBuoiHoc(data);

        if (cheDo === 'sua' &&
            req.params.id !== data.MaCTLH) {

            baoLoi('Không được thay đổi mã buổi học!');
        }

        await giaoDichLopHoc(async transaction => {

            const request = new sql.Request(transaction);

            request.input(
                'MaLop', sql.VarChar(10), maLop
            );

            request.input(
                'MaCTLH', sql.VarChar(10), data.MaCTLH
            );

            request.input(
                'NgayHoc', sql.Date, data.NgayHoc
            );

            request.input(
                'GioBatDau', sql.VarChar(8),
                data.GioBatDau + ':00'
            );

            request.input(
                'GioKetThuc', sql.VarChar(8),
                data.GioKetThuc + ':00'
            );

            const lop = await request.query(`
                SELECT MaGV, PhongHoc

                FROM LOPHOC

                WHERE MaLop = @MaLop
                  AND @NgayHoc BETWEEN
                      NgayBatDau AND NgayKetThuc
            `);

            if (lop.recordset.length === 0) {

                baoLoi(
                    'Lớp không tồn tại hoặc ngày học nằm ngoài thời gian đào tạo!'
                );
            }

            const trungLich = await request.query(`
                SELECT TOP 1 B.MaLop

                FROM CTLICHHOC C

                INNER JOIN LICHHOC L
                    ON C.MaLich = L.MaLich

                INNER JOIN LOPHOC B
                    ON L.MaLop = B.MaLop

                INNER JOIN LOPHOC A
                    ON A.MaLop = @MaLop

                WHERE C.NgayHoc = @NgayHoc

                  AND C.GioBatDau <
                      CAST(@GioKetThuc AS TIME)

                  AND C.GioKetThuc >
                      CAST(@GioBatDau AS TIME)

                  AND (
                      A.MaGV = B.MaGV
                      OR A.PhongHoc = B.PhongHoc
                      OR A.MaLop = B.MaLop
                  )

                  ${cheDo === 'sua'
                      ? 'AND C.MaCTLH <> @MaCTLH'
                      : ''}
            `);

            if (trungLich.recordset.length > 0) {

                baoLoi(
                    'Trùng lịch với lớp ' +
                    trungLich.recordset[0].MaLop
                );
            }

            if (cheDo === 'sua') {

                const result = await request.query(`
                    UPDATE C

                    SET NgayHoc = @NgayHoc,

                        GioBatDau =
                            CAST(@GioBatDau AS TIME),

                        GioKetThuc =
                            CAST(@GioKetThuc AS TIME)

                    FROM CTLICHHOC C

                    INNER JOIN LICHHOC L
                        ON C.MaLich = L.MaLich

                    WHERE C.MaCTLH = @MaCTLH
                      AND L.MaLop = @MaLop

                      AND NOT EXISTS (
                          SELECT 1
                          FROM PHIEUDD P
                          WHERE P.MaCTLH = C.MaCTLH
                      )
                `);

                if (result.rowsAffected[0] === 0) {

                    baoLoi(
                        'Buổi học không tồn tại hoặc đã có điểm danh!',
                        409
                    );
                }

            } else {

                const lich = await request.query(`
                    SELECT MaLich
                    FROM LICHHOC
                    WHERE MaLop = @MaLop
                `);

                let maLich;

                if (lich.recordset.length > 1) {

                    baoLoi(
                        'Lớp có nhiều lịch học, cần kiểm tra dữ liệu!',
                        409
                    );
                }

                if (lich.recordset.length === 1) {

                    maLich = lich.recordset[0].MaLich;

                } else {

                    maLich = data.MaLich;

                    kiemTraMa(maLich);

                    request.input(
                        'MaLichMoi',
                        sql.VarChar(10),
                        maLich
                    );

                    await request.query(`
                        INSERT INTO LICHHOC
                            (MaLich, MaLop)

                        VALUES
                            (@MaLichMoi, @MaLop)
                    `);
                }

                request.input(
                    'MaLich',
                    sql.VarChar(10),
                    maLich
                );

                await request.query(`
                    INSERT INTO CTLICHHOC
                    (
                        MaCTLH,
                        NgayHoc,
                        GioBatDau,
                        GioKetThuc,
                        MaLich
                    )

                    VALUES
                    (
                        @MaCTLH,
                        @NgayHoc,
                        CAST(@GioBatDau AS TIME),
                        CAST(@GioKetThuc AS TIME),
                        @MaLich
                    )
                `);
            }
        });

        res.status(cheDo === 'them' ? 201 : 200).json({
            message: cheDo === 'them'
                ? 'Thêm buổi học thành công!'
                : 'Cập nhật buổi học thành công!'
        });

    } catch (err) {

        xuLyLoi(res, err);
    }
}

// API thêm buổi học
app.post('/api/lichhoc-lop/:maLop', (req, res) => {

    return luuBuoiHoc(req, res, 'them');
});

// API sửa buổi học
app.put('/api/lichhoc-lop/:maLop/:id', (req, res) => {

    return luuBuoiHoc(req, res, 'sua');
});

// API xóa buổi học
app.delete('/api/lichhoc-lop/:maLop/:id', async (req, res) => {

    try {

        const { maLop, id } = req.params;

        kiemTraMa(maLop);
        kiemTraMa(id);

        await giaoDichLopHoc(async transaction => {

            const request = new sql.Request(transaction);

            request.input('MaLop', sql.VarChar(10), maLop);
            request.input('MaCTLH', sql.VarChar(10), id);

            const result = await request.query(`
                DELETE C

                FROM CTLICHHOC C

                INNER JOIN LICHHOC L
                    ON C.MaLich = L.MaLich

                WHERE C.MaCTLH = @MaCTLH
                  AND L.MaLop = @MaLop

                  AND NOT EXISTS (
                      SELECT 1
                      FROM PHIEUDD P
                      WHERE P.MaCTLH = C.MaCTLH
                  )
            `);

            if (result.rowsAffected[0] === 0) {

                baoLoi(
                    'Buổi học không tồn tại hoặc đã có điểm danh!',
                    409
                );
            }
        });

        res.json({
            message: 'Xóa buổi học thành công!'
        });

    } catch (err) {

        xuLyLoi(res, err);
    }
});


 // ==========================================
 // API DÀNH RIÊNG CHO GIẢNG VIÊN
 // ==========================================

// Lấy mã giảng viên từ session

function layMaGV(req) {
    const user = req.session.user;

    if (!user) {
        baoLoi('Bạn chưa đăng nhập!', 401);
    }

    if (user.VaiTro !== 'GiangVien') {
        baoLoi('Bạn không có quyền giảng viên!', 403);
    }

    const MaGV = user.MaNguoiDung;

    kiemTraMa(MaGV);

    return MaGV;
}

// Tạo request có mã giảng viên

function requestGV(req, transaction = null) {
    const request = transaction
        ? new sql.Request(transaction)
        : new sql.Request();

    request.input(
        'MaGV',
        sql.VarChar(10),
        layMaGV(req)
    );

    return request;
}

// Kiểm tra lớp thuộc giảng viên

async function kiemTraLopGV(request, maLop) {
    kiemTraMa(maLop);

    request.input('MaLop', sql.VarChar(10), maLop);

    const result = await request.query(`
        SELECT L.MaLop, L.TenLop
        FROM LOPHOC L
        WHERE L.MaLop = @MaLop
          AND L.MaGV = @MaGV
    `);

    if (result.recordset.length !== 1) {
        baoLoi(
            'Bạn không được phân công lớp học này!',
            403
        );
    }

    return result.recordset[0];
}

// Kiểm tra buổi học thuộc giảng viên

async function kiemTraBuoiHocGV(request, maCTLH) {
    kiemTraMa(maCTLH);

    request.input(
        'MaCTLH',
        sql.VarChar(10),
        maCTLH
    );

    const result = await request.query(`
        SELECT
            C.MaCTLH,
            C.NgayHoc,
            C.GioBatDau,
            C.GioKetThuc,
            L.MaLop,
            L.TenLop,
            L.PhongHoc,

            CASE
                WHEN C.NgayHoc <= CONVERT(
                    DATE,
                    DATEADD(HOUR, 7, SYSUTCDATETIME())
                )
                THEN 1
                ELSE 0
            END AS DuocDiemDanh

        FROM CTLICHHOC C
        INNER JOIN LICHHOC H
            ON C.MaLich = H.MaLich
        INNER JOIN LOPHOC L
            ON H.MaLop = L.MaLop

        WHERE C.MaCTLH = @MaCTLH
          AND L.MaGV = @MaGV
    `);

    if (result.recordset.length !== 1) {
        baoLoi(
            'Bạn không có quyền truy cập buổi học này!',
            403
        );
    }

    return result.recordset[0];
}

// Kiểm tra các trường dữ liệu gửi lên

function kiemTraBodyGV(body, truongChoPhep) {
    if (
        !body ||
        typeof body !== 'object' ||
        Array.isArray(body) ||
        Object.keys(body).some(
            key => !truongChoPhep.includes(key)
        )
    ) {
        baoLoi('Dữ liệu gửi lên không hợp lệ!');
    }
}

// Tự động tạo mã điểm danh hoặc kết quả học tập
// Chỉ sử dụng cấu hình bảng cố định từ Backend

async function taoMaGV(transaction, loai) {

    const cauHinh = {
        diemdanh: {
            bang: 'PHIEUDD',
            cot: 'MaPDD',
            tienTo: 'PDD'
        },
        ketqua: {
            bang: 'KQHOCTAP',
            cot: 'MaKQ',
            tienTo: 'KQ'
        }
    };

    const config = cauHinh[loai];

    if (!config) {
        baoLoi('Loại mã không hợp lệ!');
    }

    const result = await new sql.Request(transaction)
        .input(
            'TienTo',
            sql.VarChar(3),
            config.tienTo
        )
        .query(`
            SELECT ISNULL(
                MAX(
                    TRY_CONVERT(
                        BIGINT,
                        SUBSTRING(
                            ${config.cot},
                            LEN(@TienTo) + 1,
                            10
                        )
                    )
                ), 0
            ) AS SoLonNhat

            FROM ${config.bang}
                WITH (UPDLOCK, HOLDLOCK)

            WHERE ${config.cot} LIKE @TienTo + '%'
        `);

    const soMoi =
        Number(result.recordset[0].SoLonNhat) + 1;

    const maMoi =
        config.tienTo +
        String(soMoi).padStart(3, '0');

    if (maMoi.length > 10) {
        baoLoi('Không thể tạo mã mới!', 409);
    }

    return maMoi;
}

// ==========================================
// 1. THỐNG KÊ TỔNG QUAN GIẢNG VIÊN
// ==========================================

app.get('/api/gv/thongke', async (req, res) => {
    try {
        const request = requestGV(req);

        const result = await request.query(`
            SELECT

                (
                    SELECT COUNT(*)
                    FROM LOPHOC
                    WHERE MaGV = @MaGV
                ) AS TongLopHoc,

                (
                    SELECT COUNT(DISTINCT D.MaHV)
                    FROM PHIEUDK D
                    INNER JOIN LOPHOC L
                        ON D.MaLop = L.MaLop
                    WHERE L.MaGV = @MaGV
                ) AS TongHocVien,

                (
                    SELECT COUNT(*)
                    FROM CTLICHHOC C
                    INNER JOIN LICHHOC H
                        ON C.MaLich = H.MaLich
                    INNER JOIN LOPHOC L
                        ON H.MaLop = L.MaLop
                    WHERE L.MaGV = @MaGV
                      AND C.NgayHoc = CONVERT(
                          DATE,
                          DATEADD(HOUR, 7, SYSUTCDATETIME())
                      )
                ) AS TongBuoiHomNay,

                (
                    SELECT COUNT(*)
                    FROM KQHOCTAP K
                    INNER JOIN PHIEUDK D
                        ON K.MaDK = D.MaDK
                    INNER JOIN LOPHOC L
                        ON D.MaLop = L.MaLop
                    WHERE L.MaGV = @MaGV
                      AND K.MaGV = @MaGV
                      AND K.Diem IS NOT NULL
                ) AS TongKetQua
        `);

        res.json(result.recordset[0]);

    } catch (err) {
        xuLyLoi(res, err);
    }
});

// ==========================================
// 2. DANH SÁCH LỚP ĐƯỢC PHÂN CÔNG
// ==========================================

app.get('/api/gv/lophoc', async (req, res) => {
    try {
        const request = requestGV(req);

        const result = await request.query(`
            SELECT
                L.*,
                K.TenKH,
                K.TrinhDo,
                K.ThoiLuong,

                (
                    SELECT COUNT(*)
                    FROM PHIEUDK D
                    WHERE D.MaLop = L.MaLop
                ) AS SiSoHienTai

            FROM LOPHOC L
            LEFT JOIN KHOAHOC K
                ON L.MaKH = K.MaKH

            WHERE L.MaGV = @MaGV

            ORDER BY L.MaLop
        `);

        res.json(result.recordset);

    } catch (err) {
        xuLyLoi(res, err);
    }
});

// ==========================================
// 3. CHI TIẾT LỚP HỌC
// ==========================================

app.get('/api/gv/lophoc/:maLop', async (req, res) => {
    try {
        const request = requestGV(req);

        await kiemTraLopGV(
            request,
            req.params.maLop
        );

        const result = await request.query(`
            SELECT
                L.*,
                K.TenKH,
                K.TrinhDo,
                K.NoiDungKH,
                K.ThoiLuong,

                (
                    SELECT COUNT(*)
                    FROM PHIEUDK D
                    WHERE D.MaLop = L.MaLop
                ) AS SiSoHienTai

            FROM LOPHOC L
            LEFT JOIN KHOAHOC K
                ON L.MaKH = K.MaKH

            WHERE L.MaLop = @MaLop
              AND L.MaGV = @MaGV
        `);

        if (result.recordset.length !== 1) {
            baoLoi('Không có quyền truy cập lớp!', 403);
        }

        res.json(result.recordset[0]);

    } catch (err) {
        xuLyLoi(res, err);
    }
});

// ==========================================
// 4. DANH SÁCH HỌC VIÊN THEO LỚP
// ==========================================

app.get('/api/gv/hocvien/:maLop', async (req, res) => {
    try {
        const request = requestGV(req);

        await kiemTraLopGV(
            request,
            req.params.maLop
        );

        const result = await request.query(`
            SELECT
                D.MaDK,
                H.MaHV,
                H.HoTen AS TenHocVien,
                H.NgaySinh,
                H.GioiTinh,
                D.NgayDangKy,
                L.MaLop,
                L.TenLop

            FROM PHIEUDK D
            INNER JOIN HOCVIEN H
                ON D.MaHV = H.MaHV
            INNER JOIN LOPHOC L
                ON D.MaLop = L.MaLop

            WHERE L.MaLop = @MaLop
              AND L.MaGV = @MaGV

            ORDER BY H.HoTen, H.MaHV
        `);

        res.json(result.recordset);

    } catch (err) {
        xuLyLoi(res, err);
    }
});

// ==========================================
// 5. TOÀN BỘ LỊCH GIẢNG DẠY
// ==========================================

app.get('/api/gv/lichhoc', async (req, res) => {
    try {
        const request = requestGV(req);

        const result = await request.query(`
            SELECT
                C.MaCTLH,
                C.NgayHoc,
                C.GioBatDau,
                C.GioKetThuc,
                H.MaLich,
                L.MaLop,
                L.TenLop,
                L.CaHoc,
                L.PhongHoc,
                L.TrangThai

            FROM CTLICHHOC C
            INNER JOIN LICHHOC H
                ON C.MaLich = H.MaLich
            INNER JOIN LOPHOC L
                ON H.MaLop = L.MaLop

            WHERE L.MaGV = @MaGV

            ORDER BY
                C.NgayHoc,
                C.GioBatDau,
                C.MaCTLH
        `);

        res.json(result.recordset);

    } catch (err) {
        xuLyLoi(res, err);
    }
});

// ==========================================
// 6. LỊCH HỌC THEO LỚP
// ==========================================

app.get('/api/gv/lichhoc/:maLop', async (req, res) => {
    try {
        const request = requestGV(req);

        await kiemTraLopGV(
            request,
            req.params.maLop
        );

        const result = await request.query(`
            SELECT
                C.MaCTLH,
                C.NgayHoc,
                C.GioBatDau,
                C.GioKetThuc,
                H.MaLich,
                L.MaLop,
                L.TenLop,
                L.PhongHoc,

                (
                    SELECT COUNT(*)
                    FROM PHIEUDD P
                    WHERE P.MaCTLH = C.MaCTLH
                ) AS SoDaDiemDanh,

                CASE
                    WHEN C.NgayHoc <= CONVERT(
                        DATE,
                        DATEADD(HOUR, 7, SYSUTCDATETIME())
                    )
                    THEN 1
                    ELSE 0
                END AS DuocDiemDanh

            FROM CTLICHHOC C
            INNER JOIN LICHHOC H
                ON C.MaLich = H.MaLich
            INNER JOIN LOPHOC L
                ON H.MaLop = L.MaLop

            WHERE L.MaLop = @MaLop
              AND L.MaGV = @MaGV

            ORDER BY
                C.NgayHoc,
                C.GioBatDau,
                C.MaCTLH
        `);

        res.json(result.recordset);

    } catch (err) {
        xuLyLoi(res, err);
    }
});

// ==========================================
// 7. DANH SÁCH ĐIỂM DANH THEO BUỔI HỌC
// ==========================================

app.get('/api/gv/diemdanh/:maCTLH', async (req, res) => {
    try {
        const request = requestGV(req);

        const buoiHoc = await kiemTraBuoiHocGV(
            request,
            req.params.maCTLH
        );

        const result = await request.query(`
            SELECT
                D.MaDK,
                H.MaHV,
                H.HoTen AS TenHocVien,
                P.MaPDD,

                ISNULL(
                    P.TrangThai,
                    N'Chưa điểm danh'
                ) AS TrangThai

            FROM CTLICHHOC C
            INNER JOIN LICHHOC LH
                ON C.MaLich = LH.MaLich
            INNER JOIN LOPHOC L
                ON LH.MaLop = L.MaLop
            INNER JOIN PHIEUDK D
                ON D.MaLop = L.MaLop
            INNER JOIN HOCVIEN H
                ON D.MaHV = H.MaHV
            LEFT JOIN PHIEUDD P
                ON P.MaHV = H.MaHV
               AND P.MaCTLH = C.MaCTLH

            WHERE C.MaCTLH = @MaCTLH
              AND L.MaGV = @MaGV

            ORDER BY H.HoTen, H.MaHV
        `);

        res.json({
            buoiHoc: buoiHoc,
            danhSach: result.recordset
        });

    } catch (err) {
        xuLyLoi(res, err);
    }
});

// ==========================================
// 8. LẬP PHIẾU ĐIỂM DANH
// ==========================================

app.post('/api/gv/diemdanh', async (req, res) => {
    try {
        kiemTraBodyGV(req.body, [
            'MaHV',
            'MaCTLH',
            'TrangThai'
        ]);

        const {
            MaHV,
            MaCTLH,
            TrangThai
        } = req.body;

        kiemTraMa(MaHV);
        kiemTraMa(MaCTLH);

        if (!['Có mặt', 'Vắng'].includes(TrangThai)) {
            baoLoi('Trạng thái điểm danh không hợp lệ!');
        }

        const phieu = await giaoDichLopHoc(
            async transaction => {

                const request = requestGV(
                    req,
                    transaction
                );

                const buoiHoc = await kiemTraBuoiHocGV(
                    request,
                    MaCTLH
                );

                if (!buoiHoc.DuocDiemDanh) {
                    baoLoi(
                        'Không được điểm danh trước ngày học!',
                        409
                    );
                }

                request.input(
                    'MaHV',
                    sql.VarChar(10),
                    MaHV
                );

                request.input(
                    'MaLop',
                    sql.VarChar(10),
                    buoiHoc.MaLop
                );

                const hocVien = await request.query(`
                    SELECT D.MaDK
                    FROM PHIEUDK D
                        WITH (UPDLOCK, HOLDLOCK)
                    WHERE D.MaHV = @MaHV
                      AND D.MaLop = @MaLop
                `);

                if (hocVien.recordset.length !== 1) {
                    baoLoi(
                        'Học viên không thuộc lớp hoặc đăng ký không hợp lệ!',
                        403
                    );
                }

                const trung = await request.query(`
                    SELECT MaPDD
                    FROM PHIEUDD
                        WITH (UPDLOCK, HOLDLOCK)
                    WHERE MaHV = @MaHV
                      AND MaCTLH = @MaCTLH
                `);

                if (trung.recordset.length > 0) {
                    baoLoi(
                        'Học viên đã được điểm danh buổi này!',
                        409
                    );
                }

                const MaPDD = await taoMaGV(
                    transaction,
                    'diemdanh'
                );

                request.input(
                    'MaPDD',
                    sql.VarChar(10),
                    MaPDD
                );

                request.input(
                    'TrangThai',
                    sql.NVarChar(50),
                    TrangThai
                );

                await request.query(`
                    INSERT INTO PHIEUDD
                    (
                        MaPDD,
                        MaHV,
                        MaCTLH,
                        TrangThai
                    )
                    VALUES
                    (
                        @MaPDD,
                        @MaHV,
                        @MaCTLH,
                        @TrangThai
                    )
                `);

                return {
                    MaPDD,
                    MaHV,
                    MaCTLH,
                    TrangThai
                };
            }
        );

        res.status(201).json({
            message: 'Điểm danh thành công!',
            phieuDiemDanh: phieu
        });

    } catch (err) {
        xuLyLoi(res, err);
    }
});

// ==========================================
// 9. CẬP NHẬT PHIẾU ĐIỂM DANH
// ==========================================

app.put('/api/gv/diemdanh/:id', async (req, res) => {
    try {
        const MaPDD = req.params.id;

        kiemTraMa(MaPDD);

        kiemTraBodyGV(req.body, ['TrangThai']);

        const { TrangThai } = req.body;

        if (!['Có mặt', 'Vắng'].includes(TrangThai)) {
            baoLoi('Trạng thái điểm danh không hợp lệ!');
        }

        await giaoDichLopHoc(async transaction => {

            const request = requestGV(
                req,
                transaction
            );

            request.input(
                'MaPDD',
                sql.VarChar(10),
                MaPDD
            );

            request.input(
                'TrangThai',
                sql.NVarChar(50),
                TrangThai
            );

            const result = await request.query(`
                SELECT
                    P.MaPDD,
                    P.MaHV,
                    P.MaCTLH,

                    CASE
                        WHEN C.NgayHoc <= CONVERT(
                            DATE,
                            DATEADD(HOUR, 7, SYSUTCDATETIME())
                        )
                        THEN 1
                        ELSE 0
                    END AS DuocDiemDanh

                FROM PHIEUDD P
                INNER JOIN CTLICHHOC C
                    ON P.MaCTLH = C.MaCTLH
                INNER JOIN LICHHOC H
                    ON C.MaLich = H.MaLich
                INNER JOIN LOPHOC L
                    ON H.MaLop = L.MaLop

                WHERE P.MaPDD = @MaPDD
                  AND L.MaGV = @MaGV

                  AND EXISTS (
                      SELECT 1
                      FROM PHIEUDK D
                      WHERE D.MaHV = P.MaHV
                        AND D.MaLop = L.MaLop
                  )
            `);

            if (result.recordset.length !== 1) {
                baoLoi(
                    'Bạn không có quyền sửa phiếu điểm danh này!',
                    403
                );
            }

            if (!result.recordset[0].DuocDiemDanh) {
                baoLoi(
                    'Không được sửa điểm danh trước ngày học!',
                    409
                );
            }

            const capNhat = await request.query(`
                UPDATE PHIEUDD
                SET TrangThai = @TrangThai
                WHERE MaPDD = @MaPDD
            `);

            if (capNhat.rowsAffected[0] !== 1) {
                baoLoi(
                    'Không thể cập nhật điểm danh!',
                    409
                );
            }
        });

        res.json({
            message: 'Cập nhật điểm danh thành công!'
        });

    } catch (err) {
        xuLyLoi(res, err);
    }
});

// ==========================================
// 10. KẾT QUẢ HỌC TẬP THEO LỚP
// ==========================================

app.get(
    '/api/gv/ketquahoctap/:maLop',
    async (req, res) => {

        try {
            const request = requestGV(req);

            await kiemTraLopGV(
                request,
                req.params.maLop
            );

            const result = await request.query(`
                SELECT
                    D.MaDK,
                    H.MaHV,
                    H.HoTen AS TenHocVien,
                    L.MaLop,
                    L.TenLop,
                    K.MaKQ,
                    K.Diem,
                    K.NhanXet,

                    CASE
                        WHEN K.MaKQ IS NULL
                          OR K.Diem IS NULL
                        THEN N'Chưa nhập điểm'
                        ELSE N'Đã nhập điểm'
                    END AS TrangThai

                FROM PHIEUDK D
                INNER JOIN HOCVIEN H
                    ON D.MaHV = H.MaHV
                INNER JOIN LOPHOC L
                    ON D.MaLop = L.MaLop
                LEFT JOIN KQHOCTAP K
                    ON D.MaDK = K.MaDK
                   AND K.MaGV = @MaGV

                WHERE L.MaLop = @MaLop
                  AND L.MaGV = @MaGV

                ORDER BY H.HoTen, H.MaHV
            `);

            res.json(result.recordset);

        } catch (err) {
            xuLyLoi(res, err);
        }
    }
);

// ==========================================
// 11. NHẬP HOẶC CẬP NHẬT KẾT QUẢ HỌC TẬP
// ==========================================

app.put(
    '/api/gv/ketquahoctap/:maDK',
    async (req, res) => {

        try {
            const MaDK = req.params.maDK;

            kiemTraMa(MaDK);

            kiemTraBodyGV(req.body, [
                'Diem',
                'NhanXet'
            ]);

            const { Diem, NhanXet } = req.body;

            if (
                Diem == null ||
                !['number', 'string'].includes(typeof Diem) ||
                String(Diem).trim() === ''
            ) {
                baoLoi('Vui lòng nhập điểm!');
            }

            const diem = Number(Diem);

            if (
                !Number.isFinite(diem) ||
                diem < 0 ||
                diem > 10
            ) {
                baoLoi('Điểm phải từ 0 đến 10!');
            }

            if (
                Math.abs(
                    diem * 100 - Math.round(diem * 100)
                ) > 0.000001
            ) {
                baoLoi('Điểm chỉ được có tối đa 2 chữ số thập phân!');
            }

            if (
                NhanXet != null &&
                (
                    typeof NhanXet !== 'string' ||
                    NhanXet.length > 500
                )
            ) {
                baoLoi('Nhận xét không hợp lệ!');
            }

            const ketQua = await giaoDichLopHoc(
                async transaction => {

                    const request = requestGV(
                        req,
                        transaction
                    );

                    request.input(
                        'MaDK',
                        sql.VarChar(10),
                        MaDK
                    );

                    request.input(
                        'Diem',
                        sql.Decimal(4, 2),
                        diem
                    );

                    request.input(
                        'NhanXet',
                        sql.NVarChar(500),
                        NhanXet?.trim() || null
                    );

                    // Kiểm tra quyền và trạng thái lớp học
                    const dangKy = await request.query(`
                        SELECT
                            D.MaDK,
                            L.MaLop,
                            L.TrangThai,
                            L.NgayKetThuc
                        FROM PHIEUDK D
                            WITH (UPDLOCK, HOLDLOCK)
                        INNER JOIN LOPHOC L
                            ON D.MaLop = L.MaLop

                        WHERE D.MaDK = @MaDK
                          AND L.MaGV = @MaGV
                    `);

                    if (dangKy.recordset.length !== 1) {
                        baoLoi(
                            'Bạn không có quyền nhập điểm học viên này!',
                            403
                        );
                    }

                    // Chỉ cho phép nhập điểm lớp đã kết thúc
                    const lop = dangKy.recordset[0];

                    if (lop.TrangThai !== 'Đã kết thúc') {
                        baoLoi(
                            'Chỉ được nhập kết quả học tập cho lớp đã kết thúc!',
                            409
                        );
                    }

                    // Kiểm tra ngày kết thúc thực tế
                    const homNay = new Intl.DateTimeFormat(
                        'en-CA',
                        {
                            timeZone: 'Asia/Ho_Chi_Minh',
                            year: 'numeric',
                            month: '2-digit',
                            day: '2-digit'
                        }
                    ).format(new Date());

                    if (
                        !lop.NgayKetThuc ||
                        lop.NgayKetThuc.toISOString()
                            .substring(0, 10) >= homNay
                    ) {
                        baoLoi(
                            'Lớp học chưa kết thúc theo thời gian thực tế!',
                            409
                        );
                    }

                    // Kiểm tra kết quả học tập hiện có
                    const daCo = await request.query(`
                        SELECT MaKQ, MaGV
                        FROM KQHOCTAP
                            WITH (UPDLOCK, HOLDLOCK)
                        WHERE MaDK = @MaDK
                    `);

                    // Không cho phép nhiều kết quả
                    // trên cùng một phiếu đăng ký
                    if (daCo.recordset.length > 1) {
                        baoLoi(
                            'Phát hiện kết quả học tập bị trùng!',
                            409
                        );
                    }

                    // Cập nhật kết quả đã tồn tại
                    if (daCo.recordset.length === 1) {

                        const kq = daCo.recordset[0];

                        if (kq.MaGV !== layMaGV(req)) {
                            baoLoi(
                                'Kết quả thuộc giảng viên khác!',
                                403
                            );
                        }

                        const capNhat = await request.query(`
                            UPDATE KQHOCTAP

                            SET Diem = @Diem,
                                NhanXet = @NhanXet

                            WHERE MaDK = @MaDK
                              AND MaGV = @MaGV
                        `);

                        if (capNhat.rowsAffected[0] !== 1) {
                            baoLoi(
                                'Không thể cập nhật kết quả!',
                                409
                            );
                        }

                        return {
                            MaKQ: kq.MaKQ,
                            MaDK,
                            Diem: diem,
                            NhanXet: NhanXet?.trim() || null,
                            themMoi: false
                        };
                    }

                    // Tạo mã kết quả học tập mới
                    const MaKQ = await taoMaGV(
                        transaction,
                        'ketqua'
                    );

                    request.input(
                        'MaKQ',
                        sql.VarChar(10),
                        MaKQ
                    );

                    // Thêm kết quả học tập
                    await request.query(`
                        INSERT INTO KQHOCTAP
                        (
                            MaKQ,
                            MaDK,
                            MaGV,
                            Diem,
                            NhanXet
                        )
                        VALUES
                        (
                            @MaKQ,
                            @MaDK,
                            @MaGV,
                            @Diem,
                            @NhanXet
                        )
                    `);

                    return {
                        MaKQ,
                        MaDK,
                        Diem: diem,
                        NhanXet: NhanXet?.trim() || null,
                        themMoi: true
                    };
                }
            );

            res.status(ketQua.themMoi ? 201 : 200).json({
                message: ketQua.themMoi
                    ? 'Nhập điểm thành công!'
                    : 'Cập nhật điểm thành công!',

                ketQua: ketQua
            });

        } catch (err) {
            xuLyLoi(res, err);
        }
    }
);

// ==========================================
// API DÀNH CHO HỌC VIÊN
// ==========================================


// ==========================================
// 1. HÀM HỖ TRỢ HỌC VIÊN
// ==========================================

function layMaHV(req) {

    const user = req.session.user;

    if (!user) {

        baoLoi(
            'Bạn chưa đăng nhập!',
            401
        );
    }

    if (user.VaiTro !== 'HocVien') {

        baoLoi(
            'Bạn không có quyền học viên!',
            403
        );
    }

    const MaHV = user.MaNguoiDung;

    if (!MaHV) {

        baoLoi(
            'Không tìm thấy mã học viên!',
            403
        );
    }

    kiemTraMa(MaHV);

    return MaHV;
}


function requestHV(req) {

    const request = new sql.Request();

    request.input(
        'MaHV',
        sql.VarChar(10),
        layMaHV(req)
    );

    return request;
}


// ==========================================
// 2. THỐNG KÊ TỔNG QUAN
// GET /api/hv/thongke
// ==========================================

app.get('/api/hv/thongke', async (req, res) => {

    try {

        const request = requestHV(req);

        const result = await request.query(`

            DECLARE @HomNay DATE =
                CONVERT(
                    DATE,
                    SYSUTCDATETIME()
                    AT TIME ZONE 'UTC'
                    AT TIME ZONE 'SE Asia Standard Time'
                );

            SELECT

                (
                    SELECT COUNT(DISTINCT MaLop)
                    FROM PHIEUDK
                    WHERE MaHV = @MaHV
                ) AS TongLopHoc,

                (
                    SELECT COUNT(*)
                    FROM CTLICHHOC C
                    INNER JOIN LICHHOC LH
                        ON C.MaLich = LH.MaLich
                    WHERE C.NgayHoc = @HomNay

                    AND EXISTS (
                        SELECT 1
                        FROM PHIEUDK D
                        WHERE D.MaLop = LH.MaLop
                          AND D.MaHV = @MaHV
                    )
                ) AS TongBuoiHomNay,

                (
                    SELECT ISNULL(
                        SUM(D.TongHocPhi),
                        0
                    )
                    FROM PHIEUDK D
                    WHERE D.MaHV = @MaHV
                ) AS TongHocPhi,

                (
                    SELECT ISNULL(
                        SUM(P.SoTien),
                        0
                    )
                    FROM PHIEUTHUHP P
                    INNER JOIN PHIEUDK D
                        ON P.MaDK = D.MaDK
                    WHERE D.MaHV = @MaHV
                ) AS TongDaThanhToan,

                (
                    SELECT ISNULL(
                        SUM(D.TongHocPhi),
                        0
                    )
                    FROM PHIEUDK D
                    WHERE D.MaHV = @MaHV
                )
                -
                (
                    SELECT ISNULL(
                        SUM(P.SoTien),
                        0
                    )
                    FROM PHIEUTHUHP P
                    INNER JOIN PHIEUDK D
                        ON P.MaDK = D.MaDK
                    WHERE D.MaHV = @MaHV
                ) AS TongChuaThanhToan,

                (
                    SELECT COUNT(*)
                    FROM KQHOCTAP KQ
                    INNER JOIN PHIEUDK D
                        ON KQ.MaDK = D.MaDK
                    WHERE D.MaHV = @MaHV
                      AND KQ.Diem IS NOT NULL
                ) AS TongKetQua

        `);

        res.json(result.recordset[0]);

    } catch (err) {

        xuLyLoi(res, err);
    }
});


// ==========================================
// 3. THÔNG TIN CÁ NHÂN
// GET /api/hv/thongtincanhan
// ==========================================

app.get(
    '/api/hv/thongtincanhan',
    async (req, res) => {

        try {

            const request = requestHV(req);

            const result = await request.query(`

                SELECT
                    H.MaHV,
                    H.HoTen,
                    H.NgaySinh,
                    H.GioiTinh,
                    H.SoDienThoai,
                    H.Email,
                    H.DiaChi,
                    T.TenDN

                FROM HOCVIEN H

                LEFT JOIN TAIKHOAN T
                    ON H.MaTK = T.MaTK

                WHERE H.MaHV = @MaHV

            `);

            if (result.recordset.length === 0) {

                baoLoi(
                    'Không tìm thấy hồ sơ học viên!',
                    404
                );
            }

            res.json(result.recordset[0]);

        } catch (err) {

            xuLyLoi(res, err);
        }
    }
);

// ==========================================
// 3.1. CẬP NHẬT THÔNG TIN CÁ NHÂN
// PUT /api/hv/thongtincanhan
// ==========================================

app.put(
    '/api/hv/thongtincanhan',
    async (req, res) => {

        try {

            const request = requestHV(req);

            const body = req.body || {};

            const truongChoPhep = [
                'SoDienThoai',
                'Email',
                'DiaChi'
            ];

            if (
                Object.keys(body).some(
                    key => !truongChoPhep.includes(key)
                )
            ) {
                baoLoi(
                    'Không được phép thay đổi thông tin này!',
                    403
                );
            }

            if (
                truongChoPhep.some(
                    key => typeof body[key] !== 'string'
                )
            ) {
                baoLoi(
                    'Dữ liệu cập nhật không hợp lệ!',
                    400
                );
            }

            const SoDienThoai =
                body.SoDienThoai.trim();

            const Email =
                body.Email.trim();

            const DiaChi =
                body.DiaChi.trim();

            // Kiểm tra số điện thoại
            if (
                !/^0[0-9]{9}$/.test(SoDienThoai)
            ) {
                baoLoi(
                    'Số điện thoại phải gồm 10 chữ số và bắt đầu bằng số 0!',
                    400
                );
            }

            // Kiểm tra email
            if (
                Email.length > 100 ||
                (
                    Email &&
                    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(Email)
                )
            ) {
                baoLoi(
                    'Email không hợp lệ!',
                    400
                );
            }

            // Kiểm tra địa chỉ
            if (DiaChi.length > 200) {
                baoLoi(
                    'Địa chỉ không được vượt quá 200 ký tự!',
                    400
                );
            }

            request.input(
                'SoDienThoai',
                sql.VarChar(15),
                SoDienThoai
            );

            request.input(
                'Email',
                sql.VarChar(100),
                Email || null
            );

            request.input(
                'DiaChi',
                sql.NVarChar(200),
                DiaChi || null
            );

            const result = await request.query(`

                UPDATE HOCVIEN

                SET
                    SoDienThoai = @SoDienThoai,
                    Email = @Email,
                    DiaChi = @DiaChi

                WHERE MaHV = @MaHV
                  AND LOWER(ISNULL(Email,'')) COLLATE Latin1_General_100_BIN2=LOWER(ISNULL(@Email,''))

            `);

            if (result.rowsAffected[0] === 0) {

                baoLoi(
                    'Không tìm thấy hồ sơ hoặc email khôi phục đã thay đổi. Hãy giữ nguyên email.',
                    409
                );
            }

            res.json({
                message:
                    'Cập nhật thông tin cá nhân thành công!'
            });

        } catch (err) {

            xuLyLoi(res, err);

        }
    }
);
// ==========================================
// 4. DANH SÁCH KHÓA HỌC
// GET /api/hv/khoahoc
// ==========================================

app.get('/api/hv/khoahoc', async (req, res) => {

    try {

        const request = requestHV(req);

        const result = await request.query(`

            SELECT

                K.MaKH,
                K.TenKH,
                K.TrinhDo,
                K.NoiDungKH,
                K.ThoiLuong,
                K.HocPhi,

                (
                    SELECT COUNT(*)
                    FROM LOPHOC L
                    WHERE L.MaKH = K.MaKH
                      AND L.TrangThai = N'Đang mở'
                ) AS SoLopDangMo

            FROM KHOAHOC K

            ORDER BY K.MaKH

        `);

        res.json(result.recordset);

    } catch (err) {

        xuLyLoi(res, err);
    }
});


// ==========================================
// 5. CHI TIẾT KHÓA HỌC
// GET /api/hv/khoahoc/:maKH
// ==========================================

app.get(
    '/api/hv/khoahoc/:maKH',
    async (req, res) => {

        try {

            const MaKH = req.params.maKH;

            kiemTraMa(MaKH);

            const request = requestHV(req);

            request.input(
                'MaKH',
                sql.VarChar(10),
                MaKH
            );

            const result = await request.query(`

                SELECT
                    MaKH,
                    TenKH,
                    TrinhDo,
                    NoiDungKH,
                    ThoiLuong,
                    HocPhi

                FROM KHOAHOC

                WHERE MaKH = @MaKH;

                SELECT
                    L.MaLop,
                    L.TenLop,
                    L.NgayBatDau,
                    L.NgayKetThuc,
                    L.CaHoc,
                    L.PhongHoc,
                    L.SiSoToiDa,
                    L.TrangThai,

                    G.HoTen AS TenGiangVien,

                    (
                        SELECT COUNT(*)
                        FROM PHIEUDK D
                        WHERE D.MaLop = L.MaLop
                    ) AS SiSoHienTai

                FROM LOPHOC L

                LEFT JOIN GIANGVIEN G
                    ON L.MaGV = G.MaGV

                WHERE L.MaKH = @MaKH
                  AND L.TrangThai = N'Đang mở'

                ORDER BY L.NgayBatDau

            `);

            if (result.recordsets[0].length === 0) {

                baoLoi(
                    'Không tìm thấy khóa học!',
                    404
                );
            }

            res.json({

                khoaHoc: result.recordsets[0][0],

                danhSachLop: result.recordsets[1]

            });

        } catch (err) {

            xuLyLoi(res, err);
        }
    }
);


// ==========================================
// 6. LỚP HỌC CỦA TÔI
// GET /api/hv/lophoc
// ==========================================

app.get('/api/hv/lophoc', async (req, res) => {

    try {

        const request = requestHV(req);

        const result = await request.query(`

            SELECT

                D.MaDK,
                D.NgayDangKy,

                L.MaLop,
                L.TenLop,
                L.NgayBatDau,
                L.NgayKetThuc,
                L.CaHoc,
                L.PhongHoc,
                L.TrangThai,

                K.MaKH,
                K.TenKH,
                K.TrinhDo,
                K.ThoiLuong,

                G.MaGV,
                G.HoTen AS TenGiangVien

            FROM PHIEUDK D

            INNER JOIN LOPHOC L
                ON D.MaLop = L.MaLop

            INNER JOIN KHOAHOC K
                ON L.MaKH = K.MaKH

            LEFT JOIN GIANGVIEN G
                ON L.MaGV = G.MaGV

            WHERE D.MaHV = @MaHV

            ORDER BY L.NgayBatDau, L.MaLop

        `);

        res.json(result.recordset);

    } catch (err) {

        xuLyLoi(res, err);
    }
});


// ==========================================
// 7. CHI TIẾT LỚP HỌC
// GET /api/hv/lophoc/:maLop
// ==========================================

app.get(
    '/api/hv/lophoc/:maLop',
    async (req, res) => {

        try {

            const MaLop = req.params.maLop;

            kiemTraMa(MaLop);

            const request = requestHV(req);

            request.input(
                'MaLop',
                sql.VarChar(10),
                MaLop
            );

            const result = await request.query(`

                SELECT

                    D.MaDK,
                    D.NgayDangKy,

                    L.MaLop,
                    L.TenLop,
                    L.NgayBatDau,
                    L.NgayKetThuc,
                    L.CaHoc,
                    L.PhongHoc,
                    L.TrangThai,
                    L.SiSoToiDa,

                    K.MaKH,
                    K.TenKH,
                    K.TrinhDo,
                    K.NoiDungKH,
                    K.ThoiLuong,

                    G.MaGV,
                    G.HoTen AS TenGiangVien,
                    G.TrinhDo AS TrinhDoGiangVien,
                    G.BangCap,

                    (
                        SELECT COUNT(*)
                        FROM PHIEUDK DK
                        WHERE DK.MaLop = L.MaLop
                    ) AS SiSoHienTai

                FROM PHIEUDK D

                INNER JOIN LOPHOC L
                    ON D.MaLop = L.MaLop

                INNER JOIN KHOAHOC K
                    ON L.MaKH = K.MaKH

                LEFT JOIN GIANGVIEN G
                    ON L.MaGV = G.MaGV

                WHERE D.MaHV = @MaHV
                  AND L.MaLop = @MaLop

            `);

            if (result.recordset.length === 0) {

                baoLoi(
                    'Bạn không có quyền xem lớp học này!',
                    403
                );
            }

            res.json(result.recordset[0]);

        } catch (err) {

            xuLyLoi(res, err);
        }
    }
);


// ==========================================
// 8. LỊCH HỌC CÁ NHÂN
// GET /api/hv/lichhoc
// ==========================================

app.get('/api/hv/lichhoc', async (req, res) => {

    try {

        const request = requestHV(req);

        const result = await request.query(`

            SELECT

                C.MaCTLH,
                C.NgayHoc,
                C.GioBatDau,
                C.GioKetThuc,

                L.MaLop,
                L.TenLop,
                L.CaHoc,
                L.PhongHoc,
                L.TrangThai,

                G.HoTen AS TenGiangVien

            FROM CTLICHHOC C

            INNER JOIN LICHHOC LH
                ON C.MaLich = LH.MaLich

            INNER JOIN LOPHOC L
                ON LH.MaLop = L.MaLop

            LEFT JOIN GIANGVIEN G
                ON L.MaGV = G.MaGV

            WHERE EXISTS (

                SELECT 1
                FROM PHIEUDK D

                WHERE D.MaLop = L.MaLop
                  AND D.MaHV = @MaHV

            )

            ORDER BY
                C.NgayHoc,
                C.GioBatDau,
                C.MaCTLH

        `);

        res.json(result.recordset);

    } catch (err) {

        xuLyLoi(res, err);
    }
});


// ==========================================
// 9. THEO DÕI ĐIỂM DANH
// GET /api/hv/diemdanh
// ==========================================

app.get('/api/hv/diemdanh', async (req, res) => {

    try {

        const request = requestHV(req);

        const result = await request.query(`

            DECLARE @BayGio DATETIME2 =
                CONVERT(
                    DATETIME2,
                    SYSUTCDATETIME()
                    AT TIME ZONE 'UTC'
                    AT TIME ZONE 'SE Asia Standard Time'
                );

            DECLARE @HomNay DATE =
                CONVERT(DATE, @BayGio);

            DECLARE @GioHienTai TIME =
                CONVERT(TIME, @BayGio);

            SELECT

                P.MaPDD,

                C.MaCTLH,
                C.NgayHoc,
                C.GioBatDau,
                C.GioKetThuc,

                L.MaLop,
                L.TenLop,
                L.PhongHoc,

                CASE

                    WHEN P.TrangThai IS NOT NULL
                        THEN P.TrangThai

                    WHEN C.NgayHoc < @HomNay
                        THEN N'Chưa điểm danh'

                    WHEN C.NgayHoc = @HomNay
                         AND C.GioKetThuc <= @GioHienTai
                        THEN N'Chưa điểm danh'

                    WHEN C.NgayHoc = @HomNay
                         AND C.GioBatDau <= @GioHienTai
                        THEN N'Đang diễn ra'

                    ELSE N'Chưa diễn ra'

                END AS TrangThai

            FROM CTLICHHOC C

            INNER JOIN LICHHOC LH
                ON C.MaLich = LH.MaLich

            INNER JOIN LOPHOC L
                ON LH.MaLop = L.MaLop

            LEFT JOIN PHIEUDD P
                ON C.MaCTLH = P.MaCTLH
               AND P.MaHV = @MaHV

            WHERE EXISTS (

                SELECT 1
                FROM PHIEUDK D

                WHERE D.MaLop = L.MaLop
                  AND D.MaHV = @MaHV

            )

            ORDER BY
                C.NgayHoc,
                C.GioBatDau,
                C.MaCTLH

        `);

        const danhSach = result.recordset;

        const coMat = danhSach.filter(
            p => p.TrangThai === 'Có mặt'
        ).length;

        const vang = danhSach.filter(
            p => p.TrangThai === 'Vắng'
        ).length;

        const chuaDiemDanh = danhSach.filter(
            p => p.TrangThai === 'Chưa điểm danh'
        ).length;

        const chuaDienRa = danhSach.filter(
            p => p.TrangThai === 'Chưa diễn ra'
        ).length;

        const dangDienRa = danhSach.filter(
            p => p.TrangThai === 'Đang diễn ra'
        ).length;

        const daDiemDanh = coMat + vang;

        const tyLeChuyenCan = daDiemDanh > 0

            ? Number(
                (coMat / daDiemDanh * 100)
                    .toFixed(2)
            )

            : null;

        res.json({

            thongKe: {

                TongBuoiHoc: danhSach.length,

                TongCoMat: coMat,

                TongVang: vang,

                TongDaDiemDanh: daDiemDanh,

                TongChuaDiemDanh: chuaDiemDanh,

                TongChuaDienRa: chuaDienRa,

                TongDangDienRa: dangDienRa,

                TyLeChuyenCan: tyLeChuyenCan

            },

            danhSach: danhSach

        });

    } catch (err) {

        xuLyLoi(res, err);
    }
});


// ==========================================
// 10. THEO DÕI HỌC PHÍ
// GET /api/hv/hocphi
// ==========================================

app.get('/api/hv/hocphi', async (req, res) => {

    try {

        const request = requestHV(req);

        const result = await request.query(`

            DECLARE @HomNay DATE =
                CONVERT(
                    DATE,
                    SYSUTCDATETIME()
                    AT TIME ZONE 'UTC'
                    AT TIME ZONE 'SE Asia Standard Time'
                );

            SELECT

                D.MaDK,
                D.NgayDangKy,
                D.HanThanhToan,
                D.TongHocPhi,
                D.TrangThai,

                L.MaLop,
                L.TenLop,

                ISNULL(T.SoTienDaThu, 0)
                    AS SoTienDaThu,

                D.TongHocPhi
                    - ISNULL(T.SoTienDaThu, 0)
                    AS SoTienConLai,

                CASE

                    WHEN ISNULL(T.SoTienDaThu, 0)
                         >= D.TongHocPhi

                        THEN N'Đã thanh toán'

                    WHEN D.HanThanhToan IS NULL

                        THEN N'Chưa xác định hạn'

                    WHEN D.HanThanhToan < @HomNay

                        THEN N'Quá hạn'

                    ELSE N'Còn trong hạn'

                END AS TinhTrangThanhToan

            FROM PHIEUDK D

            INNER JOIN LOPHOC L
                ON D.MaLop = L.MaLop

            OUTER APPLY (

                SELECT SUM(P.SoTien)
                    AS SoTienDaThu

                FROM PHIEUTHUHP P

                WHERE P.MaDK = D.MaDK

            ) T

            WHERE D.MaHV = @MaHV

            ORDER BY D.NgayDangKy DESC, D.MaDK

        `);

        const danhSach = result.recordset;

        const tongHocPhi = danhSach.reduce(

            (tong, p) =>
                tong + Number(p.TongHocPhi || 0),

            0
        );

        const tongDaThu = danhSach.reduce(

            (tong, p) =>
                tong + Number(p.SoTienDaThu || 0),

            0
        );

        res.json({

            thongKe: {

                TongHocPhi: tongHocPhi,

                TongDaThu: tongDaThu,

                TongChuaThu: tongHocPhi - tongDaThu,

                SoPhieuChuaThanhToan:
                    danhSach.filter(
                        p => Number(p.SoTienConLai) > 0
                    ).length,

                SoPhieuQuaHan:
                    danhSach.filter(
                        p => p.TinhTrangThanhToan === 'Quá hạn'
                    ).length

            },

            danhSach: danhSach

        });

    } catch (err) {

        xuLyLoi(res, err);
    }
});


// ==========================================
// 11. LỊCH SỬ THANH TOÁN
// GET /api/hv/phieuthu
// ==========================================

app.get('/api/hv/phieuthu', async (req, res) => {

    try {

        const request = requestHV(req);

        const result = await request.query(`

            SELECT

                P.MaPhieuThu,
                P.MaDK,
                P.NgayThanhToan,
                P.SoTien,
                P.PhuongThuc,

                L.MaLop,
                L.TenLop,

                N.HoTen AS TenNhanVien

            FROM PHIEUTHUHP P

            INNER JOIN PHIEUDK D
                ON P.MaDK = D.MaDK

            INNER JOIN LOPHOC L
                ON D.MaLop = L.MaLop

            LEFT JOIN NHANVIEN N
                ON P.MaNV = N.MaNV

            WHERE D.MaHV = @MaHV

            ORDER BY
                P.NgayThanhToan DESC,
                P.MaPhieuThu DESC

        `);

        res.json(result.recordset);

    } catch (err) {

        xuLyLoi(res, err);
    }
});


// ==========================================
// 12. KẾT QUẢ HỌC TẬP
// GET /api/hv/ketquahoctap
// ==========================================

app.get(
    '/api/hv/ketquahoctap',
    async (req, res) => {

        try {

            const request = requestHV(req);

            const result = await request.query(`

                SELECT

                    D.MaDK,

                    L.MaLop,
                    L.TenLop,
                    L.NgayBatDau,
                    L.NgayKetThuc,
                    L.TrangThai AS TrangThaiLop,

                    KQ.MaKQ,
                    KQ.Diem,
                    KQ.NhanXet,

                    G.HoTen AS TenGiangVien,

                    CASE

                        WHEN KQ.Diem IS NULL
                            THEN N'Chưa có kết quả'

                        WHEN KQ.Diem >= 5
                            THEN N'Đạt'

                        ELSE N'Chưa đạt'

                    END AS KetQua

                FROM PHIEUDK D

                INNER JOIN LOPHOC L
                    ON D.MaLop = L.MaLop

                LEFT JOIN KQHOCTAP KQ
                    ON D.MaDK = KQ.MaDK

                LEFT JOIN GIANGVIEN G
                    ON G.MaGV = COALESCE(
                        KQ.MaGV,
                        L.MaGV
                    )

                WHERE D.MaHV = @MaHV

                ORDER BY L.NgayBatDau, L.MaLop

            `);

            const danhSach = result.recordset;

            const daCoDiem = danhSach.filter(
                kq => kq.Diem != null
            );

            const tongDiem = daCoDiem.reduce(

                (tong, kq) =>
                    tong + Number(kq.Diem),

                0
            );

            res.json({

                thongKe: {

                    TongLopHoc: danhSach.length,

                    TongDaCoKetQua: daCoDiem.length,

                    TongChuaCoKetQua:
                        danhSach.length - daCoDiem.length,

                    TongDat: daCoDiem.filter(
                        kq => Number(kq.Diem) >= 5
                    ).length,

                    TongChuaDat: daCoDiem.filter(
                        kq => Number(kq.Diem) < 5
                    ).length,

                    DiemTrungBinh: daCoDiem.length > 0

                        ? Number(
                            (tongDiem / daCoDiem.length)
                                .toFixed(2)
                        )

                        : null

                },

                danhSach: danhSach

            });

        } catch (err) {

            xuLyLoi(res, err);
        }
    }
);

// ==========================================
// 19. BÁO CÁO TÀI CHÍNH
// ==========================================

app.get('/api/baocao/taichinh', async (req, res) => {

    try {

        const tuNgay = req.query.tuNgay || null;
        const denNgay = req.query.denNgay || null;

        // Kiểm tra khoảng thời gian

        if (tuNgay && !ngayHopLe(tuNgay)) {
            baoLoi('Từ ngày không hợp lệ!');
        }

        if (denNgay && !ngayHopLe(denNgay)) {
            baoLoi('Đến ngày không hợp lệ!');
        }

        if (tuNgay && denNgay && tuNgay > denNgay) {
            baoLoi('Từ ngày không được lớn hơn đến ngày!');
        }

        const request = new sql.Request();

        request.input('TuNgay', sql.Date, tuNgay);
        request.input('DenNgay', sql.Date, denNgay);

        const result = await request.query(`

            -- 1. Tổng quan tài chính toàn hệ thống

            SELECT

                ISNULL(SUM(D.TongHocPhi), 0)
                    AS TongHocPhi,

                ISNULL(SUM(ISNULL(T.DaThu, 0)), 0)
                    AS TongDaThu,

                ISNULL(SUM(
                    CASE
                        WHEN D.TongHocPhi > ISNULL(T.DaThu, 0)
                        THEN D.TongHocPhi - ISNULL(T.DaThu, 0)
                        ELSE 0
                    END
                ), 0) AS TongCongNo,

                (
                    SELECT COUNT(*)
                    FROM PHIEUTHUHP
                ) AS TongPhieuThu

            FROM PHIEUDK D

            LEFT JOIN (
                SELECT MaDK, SUM(SoTien) AS DaThu
                FROM PHIEUTHUHP
                GROUP BY MaDK
            ) T ON D.MaDK = T.MaDK;


            -- 2. Doanh thu trong khoảng thời gian

            SELECT

                ISNULL(SUM(SoTien), 0)
                    AS DoanhThu,

                COUNT(*) AS SoPhieuThu

            FROM PHIEUTHUHP

            WHERE
                (@TuNgay IS NULL
                    OR NgayThanhToan >= @TuNgay)

                AND

                (@DenNgay IS NULL
                    OR NgayThanhToan <= @DenNgay);


            -- 3. Doanh thu theo tháng

            SELECT

                YEAR(NgayThanhToan) AS Nam,

                MONTH(NgayThanhToan) AS Thang,

                SUM(SoTien) AS DoanhThu,

                COUNT(*) AS SoPhieuThu

            FROM PHIEUTHUHP

            WHERE
                NgayThanhToan IS NOT NULL

                AND (@TuNgay IS NULL
                    OR NgayThanhToan >= @TuNgay)

                AND (@DenNgay IS NULL
                    OR NgayThanhToan <= @DenNgay)

            GROUP BY
                YEAR(NgayThanhToan),
                MONTH(NgayThanhToan)

            ORDER BY Nam, Thang;


            -- 4. Doanh thu theo khóa học

            SELECT

                K.MaKH,

                K.TenKH,

                ISNULL(SUM(T.SoTien), 0)
                    AS DoanhThu,

                COUNT(T.MaPhieuThu)
                    AS SoPhieuThu

            FROM KHOAHOC K

            LEFT JOIN LOPHOC L
                ON K.MaKH = L.MaKH

            LEFT JOIN PHIEUDK D
                ON L.MaLop = D.MaLop

            LEFT JOIN PHIEUTHUHP T
                ON D.MaDK = T.MaDK

                AND (@TuNgay IS NULL
                    OR T.NgayThanhToan >= @TuNgay)

                AND (@DenNgay IS NULL
                    OR T.NgayThanhToan <= @DenNgay)

            GROUP BY K.MaKH, K.TenKH

            ORDER BY DoanhThu DESC, K.MaKH;


            -- 5. Doanh thu theo phương thức thanh toán

            SELECT

                ISNULL(PhuongThuc, N'Chưa xác định')
                    AS PhuongThuc,

                SUM(SoTien) AS DoanhThu,

                COUNT(*) AS SoPhieuThu

            FROM PHIEUTHUHP

            WHERE
                (@TuNgay IS NULL
                    OR NgayThanhToan >= @TuNgay)

                AND (@DenNgay IS NULL
                    OR NgayThanhToan <= @DenNgay)

            GROUP BY PhuongThuc

            ORDER BY DoanhThu DESC;


            -- 6. Danh sách công nợ học phí

            SELECT

                D.MaDK,

                H.MaHV,

                H.HoTen AS TenHocVien,

                L.MaLop,

                L.TenLop,

                D.NgayDangKy,

                D.HanThanhToan,

                D.TongHocPhi,

                ISNULL(T.DaThu, 0) AS DaThu,

                D.TongHocPhi - ISNULL(T.DaThu, 0)
                    AS ConNo,

                CASE

                    WHEN D.HanThanhToan IS NULL
                        THEN N'Chưa xác định hạn'

                    WHEN D.HanThanhToan < CONVERT(
                        DATE,
                        SYSUTCDATETIME()
                        AT TIME ZONE 'UTC'
                        AT TIME ZONE 'SE Asia Standard Time'
                    )
                        THEN N'Quá hạn'

                    ELSE N'Còn trong hạn'

                END AS TinhTrang

            FROM PHIEUDK D

            INNER JOIN HOCVIEN H
                ON D.MaHV = H.MaHV

            INNER JOIN LOPHOC L
                ON D.MaLop = L.MaLop

            LEFT JOIN (
                SELECT MaDK, SUM(SoTien) AS DaThu
                FROM PHIEUTHUHP
                GROUP BY MaDK
            ) T ON D.MaDK = T.MaDK

            WHERE
                D.TongHocPhi > ISNULL(T.DaThu, 0)

            ORDER BY D.HanThanhToan, D.MaDK;
            -- 7. Chi tiết doanh thu trong kỳ

            SELECT

                T.MaPhieuThu,

                T.MaDK,

                H.MaHV,

                H.HoTen AS TenHocVien,

                L.MaLop,

                L.TenLop,

                K.TenKH,

                T.NgayThanhToan,

                T.SoTien,

                T.PhuongThuc,

                N.HoTen AS TenNhanVien

            FROM PHIEUTHUHP T

            LEFT JOIN PHIEUDK D
                ON T.MaDK = D.MaDK

            LEFT JOIN HOCVIEN H
                ON D.MaHV = H.MaHV

            LEFT JOIN LOPHOC L
                ON D.MaLop = L.MaLop

            LEFT JOIN KHOAHOC K
                ON L.MaKH = K.MaKH

            LEFT JOIN NHANVIEN N
                ON T.MaNV = N.MaNV

            WHERE

                (@TuNgay IS NULL
                    OR T.NgayThanhToan >= @TuNgay)

                AND

                (@DenNgay IS NULL
                    OR T.NgayThanhToan <= @DenNgay)

            ORDER BY
                T.NgayThanhToan DESC,
                T.MaPhieuThu DESC;
        
        `);

        const tongQuan = result.recordsets[0][0];

        const tyLeThu = tongQuan.TongHocPhi > 0
            ? Number((
                tongQuan.TongDaThu /
                tongQuan.TongHocPhi * 100
            ).toFixed(2))
            : 0;

        res.json({

            tongQuan: {
                ...tongQuan,
                TyLeThu: tyLeThu
            },

            baoCaoTheoKy: result.recordsets[1][0],

            doanhThuTheoThang: result.recordsets[2],

            doanhThuTheoKhoaHoc: result.recordsets[3],

            doanhThuTheoPhuongThuc: result.recordsets[4],

            danhSachCongNo: result.recordsets[5],
            chiTietDoanhThu: result.recordsets[6],

            boLoc: {
                tuNgay: tuNgay,
                denNgay: denNgay
            }

        });

    } catch (err) {

        xuLyLoi(res, err);

    }

});
// ==========================================
// API HOẠT ĐỘNG GẦN ĐÂY - QUẢN LÝ
// ==========================================

app.get('/api/hoatdong-ganday', async (req, res) => {

    try {

        const result = await sql.query(`

            SELECT TOP 10
                HoatDong,
                DoiTuong,
                ThoiGian,
                TrangThai

            FROM (

                -- Hoạt động đăng ký lớp học

                SELECT
                    N'Đăng ký lớp học' AS HoatDong,

                    CONCAT(
                        H.HoTen,
                        N' - ',
                        L.TenLop
                    ) AS DoiTuong,

                    D.NgayDangKy AS ThoiGian,

                    N'Đã đăng ký' AS TrangThai,

                    D.MaDK AS MaHoatDong,

                    1 AS ThuTu

                FROM PHIEUDK D

                INNER JOIN HOCVIEN H
                    ON D.MaHV = H.MaHV

                INNER JOIN LOPHOC L
                    ON D.MaLop = L.MaLop

                WHERE D.NgayDangKy IS NOT NULL

                UNION ALL

                -- Hoạt động thanh toán học phí

                SELECT
                    N'Thanh toán học phí' AS HoatDong,

                    CONCAT(
                        H.HoTen,
                        N' - ',
                        L.TenLop
                    ) AS DoiTuong,

                    T.NgayThanhToan AS ThoiGian,

                    N'Đã thanh toán' AS TrangThai,

                    T.MaPhieuThu AS MaHoatDong,

                    2 AS ThuTu

                FROM PHIEUTHUHP T

                INNER JOIN PHIEUDK D
                    ON T.MaDK = D.MaDK

                INNER JOIN HOCVIEN H
                    ON D.MaHV = H.MaHV

                INNER JOIN LOPHOC L
                    ON D.MaLop = L.MaLop

                WHERE T.NgayThanhToan IS NOT NULL

            ) AS DanhSachHoatDong

            ORDER BY
                ThoiGian DESC,
                ThuTu DESC,
                MaHoatDong DESC;

        `);

        res.json(result.recordset);

    } catch (err) {

        xuLyLoi(res, err);

    }

});

// ==========================================
// 20. XỬ LÝ API KHÔNG TỒN TẠI
// ==========================================

app.use('/api', (req, res) => {

    res.status(404).json({
        message: 'Đường dẫn API không tồn tại!'
    });
});

// ==========================================
// 21. TRANG KIỂM TRA MÁY CHỦ
// ==========================================

app.get('/', (req, res) => {

    res.send(
        'Website quản lý trung tâm Anh ngữ ANI đang hoạt động!'
    );
});

// Xử lý lỗi JSON và lỗi Express

app.use((err, req, res, next) => {

    if (err.type === 'entity.parse.failed') {
        return res.status(400).json({
            message: 'Dữ liệu JSON không hợp lệ!'
        });
    }

    xuLyLoi(res, err);
});

// ==========================================
// 22. KHỞI ĐỘNG MÁY CHỦ
// ==========================================

async function khoiDongServer() {

    try {

        await connectDB();

        await sql.query('SELECT 1 AS KetNoi');

        app.listen(PORT, () => {

            console.log(
                `Server đang chạy tại http://localhost:${PORT}`
            );
        });

    } catch (err) {

        console.error(
            'Không thể khởi động máy chủ:',
            err.message
        );
    }
}

khoiDongServer();
