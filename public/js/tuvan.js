
// ==========================================
// TRANG TỔNG QUAN NHÂN VIÊN TƯ VẤN
// ==========================================


// ==========================================
// 1. LẤY DỮ LIỆU TỪ API
// ==========================================

async function layDuLieu(url) {

    const response = await fetch(url, {
        cache: 'no-store'
    });

    // Kiểm tra phiên đăng nhập
    if (response.status === 401) {

        window.location.replace('/login.html');

        throw new Error('Phiên đăng nhập đã hết hạn!');

    }

    // Kiểm tra quyền truy cập
    if (response.status === 403) {

        throw new Error(
            'Bạn không có quyền xem dữ liệu thống kê!'
        );

    }

    // Kiểm tra kết quả API
    if (!response.ok) {

        throw new Error(
            'Không thể lấy dữ liệu thống kê!'
        );

    }

    const data = await response.json();

    if (!Array.isArray(data)) {

        throw new Error(
            'Dữ liệu trả về không đúng định dạng!'
        );

    }

    return data;

}


// ==========================================
// 2. TẢI DỮ LIỆU THỐNG KÊ
// ==========================================

async function loadThongKe() {

    const thongBao = document.getElementById(
        'thongBaoThongKe'
    );

    thongBao.classList.add('d-none');

    try {

        const [
            danhSachHocVien,
            danhSachLopHoc,
            danhSachDangKy
        ] = await Promise.all([

            layDuLieu('/api/hocvien'),

            layDuLieu('/api/danhsach-lophoc'),

            layDuLieu('/api/danhsach-dangky')

        ]);

        // Tổng số học viên

        const tongHocVien = danhSachHocVien.length;

        // Tổng số lớp đang mở

        const tongLopDangMo = danhSachLopHoc.filter(
            lop => lop.TrangThai === 'Đang mở'
        ).length;

        // Tổng lượt đăng ký

        const tongDangKy = danhSachDangKy.length;

        // Tổng số đăng ký chưa thanh toán

        const tongChuaThanhToan = danhSachDangKy.filter(
            dangKy => dangKy.TrangThai === 'Chưa thanh toán'
        ).length;

        // Hiển thị tổng học viên

        document.getElementById('tongHocVien')
            .textContent = tongHocVien;

        // Hiển thị lớp đang mở

        document.getElementById('tongLopDangMo')
            .textContent = tongLopDangMo;

        // Hiển thị tổng lượt đăng ký

        document.getElementById('tongDangKy')
            .textContent = tongDangKy;

        // Hiển thị đăng ký chưa thanh toán

        document.getElementById('tongChuaThanhToan')
            .textContent = tongChuaThanhToan;

        // Hiển thị hoạt động gần đây

        hienThiHoatDong(danhSachDangKy);

    } catch (error) {

        console.error('Lỗi tải thống kê:', error);

        thongBao.textContent = error.message;

        thongBao.classList.remove('d-none');

        document.getElementById('bangHoatDong')
            .innerHTML = `
                <tr>
                    <td colspan="5"
                        class="text-center text-danger">
                        Không thể tải dữ liệu hoạt động gần đây.
                    </td>
                </tr>
            `;

    }

}


// ==========================================
// 3. HIỂN THỊ HOẠT ĐỘNG GẦN ĐÂY
// ==========================================

function hienThiHoatDong(danhSachDangKy) {

    const tbody = document.getElementById('bangHoatDong');

    tbody.innerHTML = '';

    if (danhSachDangKy.length === 0) {

        tbody.innerHTML = `
            <tr>
                <td colspan="5"
                    class="text-center text-muted">
                    Chưa có hoạt động đăng ký.
                </td>
            </tr>
        `;

        return;

    }

    // Sắp xếp đăng ký mới nhất lên đầu

    const danhSachGanDay = [...danhSachDangKy]

        .sort((a, b) => {

            const ngayA = new Date(a.NgayDangKy).getTime() || 0;

            const ngayB = new Date(b.NgayDangKy).getTime() || 0;

            if (ngayA !== ngayB) {

                return ngayB - ngayA;

            }

            return String(b.MaDK).localeCompare(
                String(a.MaDK),
                undefined,
                { numeric: true }
            );

        })

        .slice(0, 5);

    danhSachGanDay.forEach((dangKy, index) => {

        const tr = document.createElement('tr');

        // Số thứ tự

        themO(tr, index + 1);

        // Nội dung hoạt động

        themO(tr, 'Đăng ký lớp ' + (dangKy.TenLop || dangKy.MaLop));

        // Tên học viên

        themO(
            tr,
            dangKy.TenHocVien || dangKy.MaHV
        );

        // Ngày đăng ký

        themO(
            tr,
            dinhDangNgay(dangKy.NgayDangKy)
        );

        // Trạng thái thanh toán

        const tdTrangThai = document.createElement('td');

        const badge = document.createElement('span');

        const trangThai = layTrangThai(dangKy);

        badge.className = 'badge ' + trangThai.className;

        badge.textContent = trangThai.ten;

        tdTrangThai.appendChild(badge);

        tr.appendChild(tdTrangThai);

        tbody.appendChild(tr);

    });

}


// ==========================================
// 4. TẠO Ô DỮ LIỆU
// ==========================================

function themO(tr, noiDung) {

    const td = document.createElement('td');

    td.textContent = noiDung ?? '—';

    tr.appendChild(td);

}


// ==========================================
// 5. TRẠNG THÁI THANH TOÁN
// ==========================================

function layTrangThai(dangKy) {

    if (dangKy.TrangThai === 'Đã thanh toán') {

        return {
            ten: 'Đã thanh toán',
            className: 'bg-success'
        };

    }

    if (dangKy.TrangThai === 'Chưa thanh toán') {

        const homNay = new Date();

        const nam = homNay.getFullYear();

        const thang = String(
            homNay.getMonth() + 1
        ).padStart(2, '0');

        const ngay = String(
            homNay.getDate()
        ).padStart(2, '0');

        const ngayHienTai = `${nam}-${thang}-${ngay}`;

        const hanThanhToan = dangKy.HanThanhToan
            ? String(dangKy.HanThanhToan).slice(0, 10)
            : '';

        if (
            hanThanhToan &&
            hanThanhToan < ngayHienTai
        ) {

            return {
                ten: 'Quá hạn',
                className: 'bg-danger'
            };

        }

        return {
            ten: 'Chưa thanh toán',
            className: 'bg-warning text-dark'
        };

    }

    return {
        ten: dangKy.TrangThai || 'Chưa xác định',
        className: 'bg-secondary'
    };

}


// ==========================================
// 6. ĐỊNH DẠNG NGÀY
// ==========================================

function dinhDangNgay(giaTri) {

    if (!giaTri) {

        return '—';

    }

    const chuoiNgay = String(giaTri).slice(0, 10);

    const [nam, thang, ngay] = chuoiNgay.split('-');

    if (!nam || !thang || !ngay) {

        return '—';

    }

    return `${ngay}/${thang}/${nam}`;

}


// ==========================================
// 7. TỰ ĐỘNG TẢI DỮ LIỆU KHI MỞ TRANG
// ==========================================

document.addEventListener('DOMContentLoaded', function () {

    loadThongKe();

});


// ==========================================
// 8. CẬP NHẬT KHI QUAY LẠI TRANG
// ==========================================

window.addEventListener('pageshow', function (event) {

    if (event.persisted) {

        loadThongKe();

    }

});
