
// ==========================================
// TRA CỨU KHÓA HỌC - NHÂN VIÊN TƯ VẤN
// ==========================================

let danhSachKhoaHoc = [];

let modalKhoaHoc;

let dangTaiChiTiet = false;


// ==========================================
// 1. KHỞI TẠO
// ==========================================

document.addEventListener('DOMContentLoaded', function () {

    modalKhoaHoc = new bootstrap.Modal(

        document.getElementById('modalKhoaHoc')

    );

    document.getElementById('btnTimKiem')
        .addEventListener('click', timKiemKhoaHoc);

    document.getElementById('btnLamMoi')
        .addEventListener('click', lamMoiDanhSach);

    document.getElementById('locTrinhDo')
        .addEventListener('change', timKiemKhoaHoc);

    document.getElementById('tuKhoa')
        .addEventListener('keydown', function (event) {

            if (event.key === 'Enter') {

                event.preventDefault();

                timKiemKhoaHoc();

            }

        });

    taiDanhSachKhoaHoc();

});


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

        throw new Error('Phiên đăng nhập đã hết hạn!');

    }

    if (response.status === 403) {

        throw new Error(
            'Bạn không có quyền truy cập dữ liệu khóa học!'
        );

    }

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {

        throw new Error(

            data.message ||

            'Không thể tải dữ liệu khóa học!'

        );

    }

    return data;

}


// ==========================================
// 3. TẢI DANH SÁCH KHÓA HỌC
// ==========================================

async function taiDanhSachKhoaHoc() {

    const btnLamMoi = document.getElementById('btnLamMoi');

    btnLamMoi.disabled = true;

    anThongBao();

    try {

        const data = await goiAPI('/api/khoahoc');

        if (!Array.isArray(data)) {

            throw new Error(
                'Dữ liệu khóa học không đúng định dạng!'
            );

        }

        danhSachKhoaHoc = data;

        hienThiThongKe();

        timKiemKhoaHoc();

    } catch (error) {

        console.error('Lỗi tải khóa học:', error);

        danhSachKhoaHoc = [];

        ['tongKhoaHoc', 'tongCoBan',
            'tongTrungCap', 'tongNangCao']
            .forEach(id => {

                document.getElementById(id)
                    .textContent = '--';

            });

        hienThiThongBao(error.message, 'danger');

        document.getElementById('bangKhoaHoc')
            .innerHTML = `
                <tr>
                    <td colspan="7"
                        class="text-center text-danger">

                        Không thể tải danh sách khóa học.

                    </td>
                </tr>
            `;

        document.getElementById('soLuongHienThi')
            .textContent = 'Không thể tải dữ liệu.';

    } finally {

        btnLamMoi.disabled = false;

    }

}


// ==========================================
// 4. HIỂN THỊ THỐNG KÊ
// ==========================================

function hienThiThongKe() {

    const tongKhoaHoc = danhSachKhoaHoc.length;

    const tongCoBan = danhSachKhoaHoc.filter(

        khoaHoc => khoaHoc.TrinhDo === 'Cơ bản'

    ).length;

    const tongTrungCap = danhSachKhoaHoc.filter(

        khoaHoc => khoaHoc.TrinhDo === 'Trung cấp'

    ).length;

    const tongNangCao = danhSachKhoaHoc.filter(

        khoaHoc => khoaHoc.TrinhDo === 'Nâng cao'

    ).length;

    document.getElementById('tongKhoaHoc')
        .textContent = tongKhoaHoc;

    document.getElementById('tongCoBan')
        .textContent = tongCoBan;

    document.getElementById('tongTrungCap')
        .textContent = tongTrungCap;

    document.getElementById('tongNangCao')
        .textContent = tongNangCao;

}


// ==========================================
// 5. HIỂN THỊ DANH SÁCH KHÓA HỌC
// ==========================================

function hienThiDanhSach(danhSach) {

    const tbody = document.getElementById('bangKhoaHoc');

    tbody.innerHTML = '';

    document.getElementById('soLuongHienThi')
        .textContent =
            `Hiển thị ${danhSach.length}/${danhSachKhoaHoc.length} khóa học`;

    if (danhSach.length === 0) {

        tbody.innerHTML = `
            <tr>
                <td colspan="7"
                    class="text-center text-muted">

                    Không tìm thấy khóa học.

                </td>
            </tr>
        `;

        return;

    }

    danhSach.forEach((khoaHoc, index) => {

        const tr = document.createElement('tr');

        // Số thứ tự

        themO(tr, index + 1);

        // Mã khóa học

        themO(tr, khoaHoc.MaKH);

        // Tên khóa học

        themO(tr, khoaHoc.TenKH);

        // Trình độ

        themO(tr, khoaHoc.TrinhDo);

        // Thời lượng

        themO(tr, khoaHoc.ThoiLuong);

        // Học phí

        themO(tr, dinhDangTien(khoaHoc.HocPhi));

        // Cột thao tác

        const tdThaoTac = document.createElement('td');

        tdThaoTac.className = 'cot-thao-tac';

        // Nút xem chi tiết

        const btnXem = document.createElement('button');

        btnXem.type = 'button';

        btnXem.className = 'btn btn-info btn-sm';

        btnXem.textContent = 'Xem';

        btnXem.addEventListener('click', function () {

            xemChiTietKhoaHoc(khoaHoc.MaKH);

        });

        tdThaoTac.appendChild(btnXem);

        tr.appendChild(tdThaoTac);

        tbody.appendChild(tr);

    });

}


// ==========================================
// 6. TẠO Ô DỮ LIỆU
// ==========================================

function themO(tr, giaTri) {

    const td = document.createElement('td');

    td.textContent = giaTri ?? '—';

    tr.appendChild(td);

}


// ==========================================
// 7. CHUẨN HÓA CHUỖI TÌM KIẾM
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
// 8. TÌM KIẾM VÀ LỌC KHÓA HỌC
// ==========================================

function timKiemKhoaHoc() {

    const tuKhoa = chuanHoaChuoi(

        document.getElementById('tuKhoa').value

    );

    const trinhDo = document.getElementById(
        'locTrinhDo'
    ).value;

    const ketQua = danhSachKhoaHoc.filter(khoaHoc => {

        // Tìm kiếm theo mã, tên và nội dung khóa học

        const dungTuKhoa = [

            khoaHoc.MaKH,

            khoaHoc.TenKH,

            khoaHoc.NoiDungKH

        ].some(giaTri =>

            chuanHoaChuoi(giaTri).includes(tuKhoa)

        );

        // Lọc theo trình độ

        const dungTrinhDo =

            trinhDo === '' ||

            khoaHoc.TrinhDo === trinhDo;

        return dungTuKhoa && dungTrinhDo;

    });

    hienThiDanhSach(ketQua);

}


// ==========================================
// 9. LÀM MỚI DANH SÁCH
// ==========================================

async function lamMoiDanhSach() {

    document.getElementById('tuKhoa').value = '';

    document.getElementById('locTrinhDo').value = '';

    anThongBao();

    await taiDanhSachKhoaHoc();

}


// ==========================================
// 10. XEM CHI TIẾT KHÓA HỌC
// ==========================================

async function xemChiTietKhoaHoc(maKH) {

    if (dangTaiChiTiet) return;

    dangTaiChiTiet = true;

    anThongBao();

    try {

        const khoaHoc = await goiAPI(

            '/api/khoahoc/' + encodeURIComponent(maKH)

        );

        document.getElementById('maKH').value =

            khoaHoc.MaKH ?? '';

        document.getElementById('tenKH').value =

            khoaHoc.TenKH ?? '';

        document.getElementById('trinhDo').value =

            khoaHoc.TrinhDo ?? '';

        document.getElementById('thoiLuong').value =

            khoaHoc.ThoiLuong ?? '';

        document.getElementById('hocPhi').value =

            dinhDangTien(khoaHoc.HocPhi);

        document.getElementById('noiDungKH').value =

            khoaHoc.NoiDungKH ?? '';

        modalKhoaHoc.show();

    } catch (error) {

        hienThiThongBao(error.message, 'danger');

    } finally {

        dangTaiChiTiet = false;

    }

}


// ==========================================
// 11. ĐỊNH DẠNG HỌC PHÍ
// ==========================================

function dinhDangTien(giaTri) {

    if (giaTri === null ||
        giaTri === undefined ||
        giaTri === '') {

        return '—';

    }

    const soTien = Number(giaTri);

    if (!Number.isFinite(soTien)) {

        return '—';

    }

    return soTien.toLocaleString('vi-VN') + ' đ';

}


// ==========================================
// 12. HIỂN THỊ THÔNG BÁO
// ==========================================

function hienThiThongBao(noiDung, loai) {

    const thongBao = document.getElementById('thongBao');

    thongBao.className = 'alert alert-' + loai;

    thongBao.textContent = noiDung;

}

function anThongBao() {

    document.getElementById('thongBao')
        .classList.add('d-none');

}


// ==========================================
// 13. CẬP NHẬT KHI QUAY LẠI TRANG
// ==========================================

window.addEventListener('pageshow', function (event) {

    if (event.persisted) {

        taiDanhSachKhoaHoc();

    }

});
