
// ==========================================
// TRANG TỔNG QUAN NHÂN VIÊN THU NGÂN
// ==========================================

let dangTaiTongQuan = false;


// ==========================================
// 1. KHỞI TẠO TRANG
// ==========================================

document.addEventListener(
    'DOMContentLoaded',
    taiDuLieuTongQuan
);


// ==========================================
// 2. GỌI API
// ==========================================

async function goiAPI(url) {

    const response = await fetch(url, {

        method: 'GET',

        cache: 'no-store'

    });

    if (response.status === 401) {

        window.location.replace('/login.html');

        throw new Error(
            'Phiên đăng nhập đã hết hạn!'
        );

    }

    if (response.status === 403) {

        throw new Error(
            'Bạn không có quyền truy cập dữ liệu này!'
        );

    }

    const data = await response.json()
        .catch(() => ({}));

    if (!response.ok) {

        throw new Error(

            data.message ||

            'Không thể tải dữ liệu từ máy chủ!'

        );

    }

    return data;

}


// ==========================================
// 3. TẢI DỮ LIỆU TỔNG QUAN
// ==========================================

async function taiDuLieuTongQuan() {

    if (dangTaiTongQuan) return;

    dangTaiTongQuan = true;

    anThongBao();

    try {

        // Gọi đồng thời hai API

        const [
            thongKe,
            danhSachHocPhi
        ] = await Promise.all([

            goiAPI('/api/thongke-hocphi'),

            goiAPI('/api/danhsach-hocphi')

        ]);

        // Kiểm tra dữ liệu thống kê

        if (
            !thongKe ||
            typeof thongKe !== 'object' ||
            Array.isArray(thongKe)
        ) {

            throw new Error(
                'Dữ liệu thống kê không hợp lệ!'
            );

        }

        // Kiểm tra danh sách học phí

        if (!Array.isArray(danhSachHocPhi)) {

            throw new Error(
                'Danh sách học phí không hợp lệ!'
            );

        }

        // Hiển thị các thẻ thống kê

        hienThiThongKe(thongKe);

        // Hiển thị giao dịch gần đây

        hienThiHoatDong(danhSachHocPhi);

    } catch (error) {

        console.error(
            'Lỗi tải trang tổng quan:',
            error
        );

        xoaThongKe();

        hienThiThongBao(error.message);

        document.getElementById('bangHoatDong')
            .innerHTML = `

                <tr>

                    <td colspan="7"
                        class="text-center text-danger">

                        Không thể tải dữ liệu thanh toán.

                    </td>

                </tr>

            `;

    } finally {

        dangTaiTongQuan = false;

    }

}


// ==========================================
// 4. HIỂN THỊ THỐNG KÊ
// ==========================================

function hienThiThongKe(data) {

    // Tổng học phí phải thu

    document.getElementById('tongHocPhi')
        .textContent = dinhDangTien(
            data.TongHocPhi
        );

    // Tổng học phí đã thu

    document.getElementById('tongDaThu')
        .textContent = dinhDangTien(
            data.TongDaThu
        );

    // Tổng học phí chưa thu

    document.getElementById('tongChuaThu')
        .textContent = dinhDangTien(
            data.TongChuaThu
        );

    // Tổng số phiếu thu

    document.getElementById('tongPhieuThu')
        .textContent = dinhDangSo(
            data.TongPhieuThu
        );

}


// ==========================================
// 5. HIỂN THỊ HOẠT ĐỘNG GẦN ĐÂY
// ==========================================

function hienThiHoatDong(danhSachHocPhi) {

    const tbody = document.getElementById(
        'bangHoatDong'
    );

    tbody.innerHTML = '';

    // Chỉ lấy các đăng ký đã thanh toán
    // và có phiếu thu thực tế

    const danhSachDaThanhToan =
        danhSachHocPhi.filter(item =>

            item.TrangThai === 'Đã thanh toán' &&

            item.MaPhieuThu &&

            item.NgayThanhToan

        );

    // Sắp xếp giao dịch mới nhất lên đầu

    danhSachDaThanhToan.sort((a, b) => {

        const ngayA = String(
            a.NgayThanhToan || ''
        ).slice(0, 10);

        const ngayB = String(
            b.NgayThanhToan || ''
        ).slice(0, 10);

        // Ưu tiên ngày thanh toán mới nhất

        if (ngayA !== ngayB) {

            return ngayB.localeCompare(ngayA);

        }

        // Nếu cùng ngày, ưu tiên mã phiếu thu lớn hơn

        return String(b.MaPhieuThu).localeCompare(

            String(a.MaPhieuThu),

            'vi',

            { numeric: true }

        );

    });

    // Chỉ lấy 5 giao dịch gần nhất

    const danhSachGanDay =
        danhSachDaThanhToan.slice(0, 5);

    // Trường hợp chưa có giao dịch

    if (danhSachGanDay.length === 0) {

        tbody.innerHTML = `

            <tr>

                <td colspan="7"
                    class="text-center text-muted">

                    Chưa có giao dịch thanh toán.

                </td>

            </tr>

        `;

        return;

    }

    // Hiển thị từng giao dịch

    danhSachGanDay.forEach((item, index) => {

        const tr = document.createElement('tr');

        // STT

        themO(tr, index + 1);

        // Mã phiếu thu

        themO(tr, item.MaPhieuThu);

        // Họ tên học viên

        themO(
            tr,
            item.TenHocVien || item.MaHV
        );

        // Ngày thanh toán

        themO(
            tr,
            dinhDangNgay(item.NgayThanhToan)
        );

        // Số tiền đã thu

        themO(
            tr,
            dinhDangTien(item.SoTienDaThu)
        );

        // Phương thức thanh toán

        themO(tr, item.PhuongThuc);

        // Trạng thái thanh toán

        const tdTrangThai =
            document.createElement('td');

        const badge =
            document.createElement('span');

        badge.className = 'badge bg-success';

        badge.textContent = 'Đã thanh toán';

        tdTrangThai.appendChild(badge);

        tr.appendChild(tdTrangThai);

        // Thêm dòng vào bảng

        tbody.appendChild(tr);

    });

}


// ==========================================
// 6. HÀM TẠO Ô TRONG BẢNG
// ==========================================

function themO(tr, giaTri) {

    const td = document.createElement('td');

    td.textContent = giaTri ?? '—';

    tr.appendChild(td);

}


// ==========================================
// 7. ĐỊNH DẠNG TIỀN VIỆT NAM
// ==========================================

function dinhDangTien(giaTri) {

    if (
        giaTri === null ||
        giaTri === undefined ||
        giaTri === ''
    ) {

        return '—';

    }

    const soTien = Number(giaTri);

    if (!Number.isFinite(soTien)) {

        return '—';

    }

    return soTien.toLocaleString('vi-VN') + ' đ';

}


// ==========================================
// 8. ĐỊNH DẠNG SỐ
// ==========================================

function dinhDangSo(giaTri) {

    if (
        giaTri === null ||
        giaTri === undefined ||
        giaTri === ''
    ) {

        return '—';

    }

    const so = Number(giaTri);

    if (!Number.isFinite(so)) {

        return '—';

    }

    return so.toLocaleString('vi-VN');

}


// ==========================================
// 9. ĐỊNH DẠNG NGÀY
// ==========================================

function dinhDangNgay(giaTri) {

    if (!giaTri) return '—';

    const [nam, thang, ngay] =
        String(giaTri).slice(0, 10).split('-');

    if (!nam || !thang || !ngay) {

        return '—';

    }

    return `${ngay}/${thang}/${nam}`;

}


// ==========================================
// 10. XÓA THỐNG KÊ KHI CÓ LỖI
// ==========================================

function xoaThongKe() {

    const danhSachId = [

        'tongHocPhi',

        'tongDaThu',

        'tongChuaThu',

        'tongPhieuThu'

    ];

    danhSachId.forEach(id => {

        document.getElementById(id)
            .textContent = '--';

    });

}


// ==========================================
// 11. HIỂN THỊ THÔNG BÁO
// ==========================================

function hienThiThongBao(noiDung) {

    const thongBao = document.getElementById(
        'thongBaoThongKe'
    );

    thongBao.textContent = noiDung;

    thongBao.classList.remove('d-none');

}

function anThongBao() {

    document.getElementById('thongBaoThongKe')
        .classList.add('d-none');

}


// ==========================================
// 12. CẬP NHẬT KHI QUAY LẠI TRANG
// ==========================================

window.addEventListener('pageshow', function (event) {

    if (event.persisted) {

        taiDuLieuTongQuan();

    }

});
