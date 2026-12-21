
// ==================================================
// ANI ENGLISH CENTER
// THÔNG TIN CÁ NHÂN HỌC VIÊN
// ==================================================

(function () {

    'use strict';

    // ==========================================
    // 1. KHAI BÁO
    // ==========================================

    const $ = id => document.getElementById(id);

    const API = '/api/hv/thongtincanhan';

    const danhSachTruong = [
        'soDienThoai',
        'email',
        'diaChi'
    ];

    let duLieuGoc = null;

    let dangTaiDuLieu = false;

    let dangChinhSua = false;

    let dangLuu = false;


    // ==========================================
    // 2. HÀM GỌI API
    // ==========================================

    async function goiAPI(url, options = {}) {

        const response = await fetch(url, {

            cache: 'no-store',

            credentials: 'same-origin',

            ...options

        });

        if (response.status === 401) {

            window.location.replace('/login.html');

            throw new Error(
                'Phiên đăng nhập đã hết hạn!'
            );

        }

        const data = await response.json();

        if (!response.ok) {

            throw new Error(
                data.message ||
                'Không thể thực hiện yêu cầu!'
            );

        }

        return data;

    }


    // ==========================================
    // 3. ĐỊNH DẠNG NGÀY THÁNG
    // ==========================================

    function dinhDangNgay(ngay) {

        if (!ngay) {

            return 'Chưa cập nhật';

        }

        const text = String(ngay).slice(0, 10);

        if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) {

            return 'Chưa cập nhật';

        }

        const [nam, thang, ngaySinh] =
            text.split('-');

        return `${ngaySinh}/${thang}/${nam}`;

    }


    // ==========================================
    // 4. TẠO CHỮ CÁI AVATAR
    // ==========================================

    function taoAvatar(hoTen) {

        const danhSachTu = String(hoTen || '')

            .trim()

            .split(/\s+/)

            .filter(Boolean);

        if (danhSachTu.length === 0) {

            return 'HV';

        }

        if (danhSachTu.length === 1) {

            return danhSachTu[0]
                .slice(0, 2)
                .toUpperCase();

        }

        const tenDem =
            danhSachTu[danhSachTu.length - 2];

        const ten =
            danhSachTu[danhSachTu.length - 1];

        return (
            tenDem.charAt(0) +
            ten.charAt(0)
        ).toUpperCase();

    }


    // ==========================================
    // 5. HIỂN THỊ THÔNG BÁO
    // ==========================================

    function hienThongBao(noiDung, loai = 'danger') {

        const thongBao = $('thongBao');

        thongBao.className =
            `alert alert-${loai} mt-3`;

        thongBao.textContent = noiDung;

    }

    function anThongBao() {

        $('thongBao').classList.add('d-none');

        $('thongBao').textContent = '';

    }


    // ==========================================
    // 6. HIỂN THỊ THÔNG TIN
    // ==========================================

    function ganGiaTri(id, giaTri) {

        $(id).value =

            giaTri == null ||
            String(giaTri).trim() === ''

                ? 'Chưa cập nhật'

                : giaTri;

    }

    function hienThiThongTin(data) {

        $('tenHocVien').textContent =
            data.HoTen || 'Học viên';

        $('maHocVien').textContent =
            data.MaHV || '--';

        $('avatarHocVien').textContent =
            taoAvatar(data.HoTen);

        ganGiaTri('maHV', data.MaHV);

        ganGiaTri('hoTen', data.HoTen);

        ganGiaTri(
            'ngaySinh',
            dinhDangNgay(data.NgaySinh)
        );

        ganGiaTri('gioiTinh', data.GioiTinh);

        // Không đưa chữ "Chưa cập nhật"
        // vào dữ liệu thực tế của ô chỉnh sửa.

        $('soDienThoai').value =
            data.SoDienThoai ?? '';

        $('email').value =
            data.Email ?? '';

        $('diaChi').value =
            data.DiaChi ?? '';

    }


    // ==========================================
    // 7. CẬP NHẬT TRẠNG THÁI GIAO DIỆN
    // ==========================================

    function capNhatTrangThai() {

        const coDuLieu = Boolean(duLieuGoc);

        $('btnChinhSua').disabled =

            !coDuLieu ||
            dangTaiDuLieu ||
            dangLuu;

        $('btnChinhSua').classList.toggle(
            'd-none',
            dangChinhSua
        );

        $('btnLamMoi').disabled =

            dangTaiDuLieu ||
            dangChinhSua ||
            dangLuu;

        $('btnHuy').disabled = dangLuu;

        $('btnLuu').disabled = dangLuu;

        $('khungThaoTac').classList.toggle(
            'd-none',
            !dangChinhSua
        );

        $('thongBaoChinhSua').classList.toggle(
            'd-none',
            !dangChinhSua
        );

        $('hoSoHocVien').classList.toggle(
            'ani-profile-editing',
            dangChinhSua
        );

        danhSachTruong.forEach(id => {

            $(id).readOnly =
                !dangChinhSua || dangLuu;

        });

    }


    // ==========================================
    // 8. TẢI THÔNG TIN CÁ NHÂN
    // ==========================================

    async function taiThongTinCaNhan() {

        if (
            dangTaiDuLieu ||
            dangChinhSua ||
            dangLuu
        ) {

            return;

        }

        dangTaiDuLieu = true;

        anThongBao();

        $('dangTai').classList.remove('d-none');

        $('hoSoHocVien').classList.add('d-none');

        duLieuGoc = null;

        capNhatTrangThai();

        try {

            const data = await goiAPI(API);

            if (
                !data ||
                typeof data !== 'object' ||
                !data.MaHV
            ) {

                throw new Error(
                    'Dữ liệu học viên không hợp lệ!'
                );

            }

            duLieuGoc = data;

            hienThiThongTin(data);

            $('hoSoHocVien')
                .classList.remove('d-none');

        } catch (error) {

            hienThongBao(error.message);

            console.error(error);

        } finally {

            dangTaiDuLieu = false;

            $('dangTai').classList.add('d-none');

            capNhatTrangThai();

        }

    }


    // ==========================================
    // 9. BẬT CHẾ ĐỘ CHỈNH SỬA
    // ==========================================

    function batDauChinhSua() {

        if (
            !duLieuGoc ||
            dangTaiDuLieu ||
            dangLuu
        ) {

            return;

        }

        anThongBao();

        xoaLoiNhapLieu();

        dangChinhSua = true;

        capNhatTrangThai();

        $('soDienThoai').focus();

    }


    // ==========================================
    // 10. HỦY THAY ĐỔI
    // ==========================================

    function huyChinhSua() {

        if (dangLuu || !duLieuGoc) {

            return;

        }

        hienThiThongTin(duLieuGoc);

        dangChinhSua = false;

        xoaLoiNhapLieu();

        anThongBao();

        capNhatTrangThai();

    }


    // ==========================================
    // 11. KIỂM TRA DỮ LIỆU
    // ==========================================

    function xoaLoiNhapLieu() {

        danhSachTruong.forEach(id => {

            $(id).classList.remove('is-invalid');

            $(id).removeAttribute('aria-invalid');

        });

    }

    function danhDauLoi(id) {

        $(id).classList.add('is-invalid');

        $(id).setAttribute('aria-invalid', 'true');

    }

    function kiemTraDuLieu() {

        xoaLoiNhapLieu();

        const data = {

            SoDienThoai:
                $('soDienThoai').value.trim(),

            Email:
                $('email').value.trim(),

            DiaChi:
                $('diaChi').value.trim()

        };

        let hopLe = true;

        let truongLoiDauTien = null;

        function baoLoi(id) {

            danhDauLoi(id);

            hopLe = false;

            if (!truongLoiDauTien) {

                truongLoiDauTien = id;

            }

        }

        // Kiểm tra số điện thoại

        if (!/^0[0-9]{9}$/.test(data.SoDienThoai)) {

            baoLoi('soDienThoai');

        }

        // Email được phép để trống

        if (
            data.Email.length > 100 ||
            (
                data.Email &&
                !/^[^\s@]+@[^\s@]+\.[^\s@]+$/
                    .test(data.Email)
            )
        ) {

            baoLoi('email');

        }

        // Kiểm tra địa chỉ

        if (data.DiaChi.length > 200) {

            baoLoi('diaChi');

        }

        if (!hopLe) {

            hienThongBao(
                'Vui lòng kiểm tra lại thông tin liên hệ!'
            );

            $(truongLoiDauTien).focus();

            return null;

        }

        return data;

    }


    // ==========================================
    // 12. KIỂM TRA THÔNG TIN CÓ THAY ĐỔI
    // ==========================================

    function coThayDoi() {

        if (!duLieuGoc || !dangChinhSua) {

            return false;

        }

        return (

            $('soDienThoai').value.trim() !==
                String(duLieuGoc.SoDienThoai ?? '').trim()

            ||

            $('email').value.trim() !==
                String(duLieuGoc.Email ?? '').trim()

            ||

            $('diaChi').value.trim() !==
                String(duLieuGoc.DiaChi ?? '').trim()

        );

    }


    // ==========================================
    // 13. LƯU THÔNG TIN VÀO SQL SERVER
    // ==========================================

    async function luuThongTinCaNhan(event) {

        event.preventDefault();

        if (!dangChinhSua || dangLuu) {

            return;

        }

        anThongBao();

        const data = kiemTraDuLieu();

        if (!data) {

            return;

        }

        if (!coThayDoi()) {

            dangChinhSua = false;

            hienThiThongTin(duLieuGoc);

            capNhatTrangThai();

            hienThongBao(
                'Thông tin cá nhân không có thay đổi.',
                'info'
            );

            return;

        }

        dangLuu = true;

        capNhatTrangThai();

        const noiDungNutCu =
            $('btnLuu').innerHTML;

        $('btnLuu').innerHTML = `

            <span class="spinner-border spinner-border-sm me-2"></span>

            Đang lưu...

        `;

        let daLuuThanhCong = false;

        try {

            // Chỉ gửi ba trường được phép chỉnh sửa.

            const result = await goiAPI(API, {

                method: 'PUT',

                headers: {

                    'Content-Type': 'application/json'

                },

                body: JSON.stringify(data)

            });

            daLuuThanhCong = true;

            duLieuGoc = {

                ...duLieuGoc,

                ...data

            };

            dangChinhSua = false;

            hienThiThongTin(duLieuGoc);

            // Tải lại dữ liệu thực tế từ SQL Server.

            const dataMoi = await goiAPI(API);

            if (!dataMoi || !dataMoi.MaHV) {

                throw new Error(
                    'Dữ liệu tải lại không hợp lệ!'
                );

            }

            duLieuGoc = dataMoi;

            hienThiThongTin(dataMoi);

            xoaLoiNhapLieu();

            hienThongBao(

                result.message ||
                'Cập nhật thông tin cá nhân thành công!',

                'success'

            );

        } catch (error) {

            if (daLuuThanhCong) {

                hienThongBao(

                    'Thông tin đã được lưu nhưng chưa tải lại được dữ liệu. Vui lòng nhấn Làm mới.',

                    'warning'

                );

            } else {

                hienThongBao(error.message);

            }

            console.error(error);

        } finally {

            dangLuu = false;

            $('btnLuu').innerHTML = noiDungNutCu;

            capNhatTrangThai();

        }

    }


    // ==========================================
    // 14. CẢNH BÁO KHI RỜI TRANG
    // ==========================================

    window.addEventListener(
        'beforeunload',
        function (event) {

            if (coThayDoi() || dangLuu) {

                event.preventDefault();

                event.returnValue = '';

            }

        }
    );


    // ==========================================
    // 15. KHỞI TẠO TRANG
    // ==========================================

    function khoiTao() {

        $('btnLamMoi').addEventListener(

            'click',

            taiThongTinCaNhan

        );

        $('btnChinhSua').addEventListener(

            'click',

            batDauChinhSua

        );

        $('btnHuy').addEventListener(

            'click',

            huyChinhSua

        );

        $('formThongTinCaNhan').addEventListener(

            'submit',

            luuThongTinCaNhan

        );

        // Sử dụng kiểm tra dữ liệu tùy chỉnh.

        $('formThongTinCaNhan').noValidate = true;

        danhSachTruong.forEach(id => {

            $(id).addEventListener(
                'input',
                function () {

                    this.classList.remove('is-invalid');

                    this.removeAttribute('aria-invalid');

                }
            );

        });

        capNhatTrangThai();

        taiThongTinCaNhan();

    }

    if (document.readyState === 'loading') {

        document.addEventListener(

            'DOMContentLoaded',

            khoiTao

        );

    } else {

        khoiTao();

    }

    window.addEventListener(
        'pageshow',
        function (event) {

            if (event.persisted) {

                taiThongTinCaNhan();

            }

        }
    );

})();
