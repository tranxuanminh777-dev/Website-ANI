
// ==========================================
// TRA CỨU HỌC VIÊN - NHÂN VIÊN THU NGÂN
// ==========================================

let danhSachHocVien = [];
let modalChiTiet;
let dangTaiDuLieu = false;
let dangTaiChiTiet = false;


// ==========================================
// 1. KHỞI TẠO TRANG
// ==========================================

document.addEventListener('DOMContentLoaded', function () {

    modalChiTiet = new bootstrap.Modal(
        document.getElementById('modalChiTiet')
    );

    // Nút tìm kiếm

    document.getElementById('btnTimKiem')
        .addEventListener('click', timKiemHocVien);

    // Tìm kiếm ngay khi nhập từ khóa

    document.getElementById('tuKhoa')
        .addEventListener('input', timKiemHocVien);

    // Tìm kiếm khi nhấn Enter

    document.getElementById('tuKhoa')
        .addEventListener('keydown', function (event) {

            if (event.key === 'Enter') {

                event.preventDefault();

                timKiemHocVien();

            }

        });

    // Nút làm mới

    document.getElementById('btnLamMoi')
        .addEventListener('click', lamMoiDanhSach);

    // Tải dữ liệu từ SQL Server

    taiDanhSachHocVien();

});


// ==========================================
// 2. GỌI API
// ==========================================

async function goiAPI(url) {

    const response = await fetch(url, {

        method: 'GET',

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
            'Bạn không có quyền truy cập dữ liệu này!'
        );

    }

    const data = await response.json()
        .catch(() => ({}));

    if (!response.ok) {

        throw new Error(
            data.message || 'Không thể tải dữ liệu!'
        );

    }

    return data;

}


// ==========================================
// 3. TẢI DANH SÁCH HỌC VIÊN
// ==========================================

async function taiDanhSachHocVien() {

    if (dangTaiDuLieu) return;

    dangTaiDuLieu = true;

    anThongBao();

    const btnLamMoi =
        document.getElementById('btnLamMoi');

    btnLamMoi.disabled = true;

    document.getElementById('bangHocVien')
        .innerHTML = `

            <tr>
                <td colspan="9"
                    class="text-center text-muted">

                    Đang tải dữ liệu...

                </td>
            </tr>

        `;

    try {

        const data = await goiAPI('/api/hocvien');

        if (!Array.isArray(data)) {

            throw new Error(
                'Dữ liệu học viên không hợp lệ!'
            );

        }

        danhSachHocVien = data;

        // Sắp xếp theo mã học viên

        danhSachHocVien.sort((a, b) =>

            String(a.MaHV).localeCompare(
                String(b.MaHV),
                'vi',
                { numeric: true }
            )

        );

        // Hiển thị tổng số học viên

        document.getElementById('tongHocVien')
            .textContent = danhSachHocVien.length;

        // Hiển thị danh sách

        timKiemHocVien();

    } catch (error) {

        console.error('Lỗi tải học viên:', error);

        danhSachHocVien = [];

        document.getElementById('tongHocVien')
            .textContent = '--';

        document.getElementById('soLuongHienThi')
            .textContent = '0';

        hienThiThongBao(error.message);

        document.getElementById('bangHocVien')
            .innerHTML = `

                <tr>
                    <td colspan="9"
                        class="text-center text-danger">

                        Không thể tải danh sách học viên.

                    </td>
                </tr>

            `;

    } finally {

        dangTaiDuLieu = false;

        btnLamMoi.disabled = false;

    }

}


// ==========================================
// 4. HIỂN THỊ DANH SÁCH HỌC VIÊN
// ==========================================

function hienThiDanhSach(danhSach) {

    const tbody =
        document.getElementById('bangHocVien');

    tbody.innerHTML = '';

    document.getElementById('soLuongHienThi')
        .textContent = danhSach.length;

    // Không có dữ liệu

    if (danhSach.length === 0) {

        tbody.innerHTML = `

            <tr>
                <td colspan="9"
                    class="text-center text-muted">

                    Không tìm thấy học viên phù hợp.

                </td>
            </tr>

        `;

        return;

    }

    // Hiển thị từng học viên

    danhSach.forEach((hocVien, index) => {

        const tr = document.createElement('tr');

        // STT

        themO(tr, index + 1);

        // Mã học viên

        themO(tr, hocVien.MaHV);

        // Họ và tên

        themO(tr, hocVien.HoTen);

        // Ngày sinh

        themO(
            tr,
            dinhDangNgay(hocVien.NgaySinh)
        );

        // Giới tính

        themO(tr, hocVien.GioiTinh);

        // Số điện thoại

        themO(tr, hocVien.SoDienThoai);

        // Email

        themO(tr, hocVien.Email);

        // Địa chỉ

        themO(tr, hocVien.DiaChi);

        // Cột thao tác

        const tdThaoTac =
            document.createElement('td');

        tdThaoTac.className = 'cot-thao-tac';

        // Nút xem chi tiết

        const btnXem =
            document.createElement('button');

        btnXem.type = 'button';

        btnXem.className = 'btn btn-info btn-sm';

        btnXem.textContent = 'Xem';

        btnXem.addEventListener('click', function () {

            xemChiTietHocVien(hocVien.MaHV);

        });

        tdThaoTac.appendChild(btnXem);

        tr.appendChild(tdThaoTac);

        tbody.appendChild(tr);

    });

}


// ==========================================
// 5. TÌM KIẾM HỌC VIÊN
// ==========================================

function timKiemHocVien() {

    const tuKhoa = chuanHoaChuoi(

        document.getElementById('tuKhoa').value

    );

    // Không nhập từ khóa

    if (!tuKhoa) {

        hienThiDanhSach(danhSachHocVien);

        return;

    }

    // Tìm theo mã, họ tên hoặc số điện thoại

    const ketQua = danhSachHocVien.filter(hocVien => {

        const maHV =
            chuanHoaChuoi(hocVien.MaHV);

        const hoTen =
            chuanHoaChuoi(hocVien.HoTen);

        const soDienThoai =
            chuanHoaChuoi(hocVien.SoDienThoai);

        return (

            maHV.includes(tuKhoa) ||

            hoTen.includes(tuKhoa) ||

            soDienThoai.includes(tuKhoa)

        );

    });

    hienThiDanhSach(ketQua);

}


// ==========================================
// 6. XEM CHI TIẾT HỌC VIÊN
// ==========================================

async function xemChiTietHocVien(maHV) {

    if (dangTaiChiTiet) return;

    dangTaiChiTiet = true;

    const thongBaoChiTiet =
        document.getElementById('thongBaoChiTiet');

    thongBaoChiTiet.classList.add('d-none');

    // Xóa dữ liệu cũ trong modal

    const danhSachId = [

        'chiTietMaHV',
        'chiTietHoTen',
        'chiTietNgaySinh',
        'chiTietGioiTinh',
        'chiTietSoDienThoai',
        'chiTietEmail',
        'chiTietDiaChi'

    ];

    danhSachId.forEach(id => {

        document.getElementById(id).value = '';

    });

    modalChiTiet.show();

    try {

        // Lấy dữ liệu mới nhất từ SQL Server

        const hocVien = await goiAPI(

            '/api/hocvien/' + encodeURIComponent(maHV)

        );

        document.getElementById('chiTietMaHV')
            .value = hocVien.MaHV ?? '';

        document.getElementById('chiTietHoTen')
            .value = hocVien.HoTen ?? '';

        document.getElementById('chiTietNgaySinh')
            .value = dinhDangNgay(hocVien.NgaySinh);

        document.getElementById('chiTietGioiTinh')
            .value = hocVien.GioiTinh ?? '';

        document.getElementById('chiTietSoDienThoai')
            .value = hocVien.SoDienThoai ?? '';

        document.getElementById('chiTietEmail')
            .value = hocVien.Email ?? '';

        document.getElementById('chiTietDiaChi')
            .value = hocVien.DiaChi ?? '';

    } catch (error) {

        console.error('Lỗi xem chi tiết:', error);

        thongBaoChiTiet.textContent = error.message;

        thongBaoChiTiet.classList.remove('d-none');

    } finally {

        dangTaiChiTiet = false;

    }

}


// ==========================================
// 7. LÀM MỚI DANH SÁCH
// ==========================================

async function lamMoiDanhSach() {

    document.getElementById('tuKhoa').value = '';

    await taiDanhSachHocVien();

}


// ==========================================
// 8. CHUẨN HÓA CHUỖI TÌM KIẾM
// ==========================================

function chuanHoaChuoi(giaTri) {

    return String(giaTri ?? '')

        .normalize('NFD')

        .replace(/[\u0300-\u036f]/g, '')

        .replace(/đ/g, 'd')

        .replace(/Đ/g, 'D')

        .toLowerCase()

        .trim();

}


// ==========================================
// 9. ĐỊNH DẠNG NGÀY THÁNG
// ==========================================

function dinhDangNgay(giaTri) {

    if (!giaTri) return '—';

    const ngayISO = String(giaTri).slice(0, 10);

    const [nam, thang, ngay] = ngayISO.split('-');

    if (!nam || !thang || !ngay) {

        return '—';

    }

    return `${ngay}/${thang}/${nam}`;

}


// ==========================================
// 10. TẠO Ô DỮ LIỆU TRONG BẢNG
// ==========================================

function themO(tr, giaTri) {

    const td = document.createElement('td');

    td.textContent =

        giaTri === null ||

        giaTri === undefined ||

        giaTri === ''

        ? '—'

        : giaTri;

    tr.appendChild(td);

}


// ==========================================
// 11. HIỂN THỊ THÔNG BÁO
// ==========================================

function hienThiThongBao(noiDung) {

    const thongBao =
        document.getElementById('thongBao');

    thongBao.textContent = noiDung;

    thongBao.classList.remove('d-none');

}


function anThongBao() {

    document.getElementById('thongBao')
        .classList.add('d-none');

}


// ==========================================
// 12. CẬP NHẬT KHI QUAY LẠI TRANG
// ==========================================

window.addEventListener('pageshow', function (event) {

    if (event.persisted) {

        taiDanhSachHocVien();

    }

});
