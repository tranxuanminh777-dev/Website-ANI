
// ==========================================
// 1. KHAI BÁO BIẾN
// ==========================================

const formKhoaHoc = document.getElementById('formKhoaHoc');

const danhSachKhoaHoc = document.getElementById('danhSachKhoaHoc');

const modalKhoaHoc = new bootstrap.Modal(
    document.getElementById('modalKhoaHoc')
);

let cheDo = 'them';

let maKHDangSua = '';

// ==========================================
// 2. HÀM GỌI API
// ==========================================

async function goiAPI(url, options = {}) {

    const response = await fetch(url, {
        cache: 'no-store',
        ...options
    });

    if (response.status === 401) {

        window.location.replace('/login.html');

        throw new Error('Bạn chưa đăng nhập!');
    }

    const contentType = response.headers.get('content-type') || '';

    if (!contentType.includes('application/json')) {

        throw new Error(
            'API không trả về JSON. Vui lòng kiểm tra Server!'
        );
    }

    const data = await response.json();

    if (!response.ok) {

        throw new Error(
            data.message || 'Không thể thực hiện yêu cầu!'
        );
    }

    return data;
}

// ==========================================
// 3. HIỂN THỊ THÔNG BÁO
// ==========================================

function hienThiThongBao(noiDung, loai = 'success') {

    const thongBao = document.getElementById('thongBao');

    thongBao.className = 'alert alert-' + loai;

    thongBao.textContent = noiDung;
}

function anThongBao() {

    document.getElementById('thongBao')
        .className = 'alert d-none';
}

function hienThiLoiForm(noiDung) {

    const thongBaoForm = document.getElementById('thongBaoForm');

    thongBaoForm.className = 'alert alert-danger';

    thongBaoForm.textContent = noiDung;
}

function anLoiForm() {

    document.getElementById('thongBaoForm')
        .className = 'alert alert-danger d-none';
}

// ==========================================
// 4. ĐỊNH DẠNG HỌC PHÍ
// ==========================================

function dinhDangTien(soTien) {

    if (soTien === null || soTien === undefined) {

        return '';
    }

    return Number(soTien).toLocaleString('vi-VN', {
        style: 'currency',
        currency: 'VND',
        maximumFractionDigits: 2
    });
}

// ==========================================
// 5. TẠO Ô DỮ LIỆU VÀ NÚT THAO TÁC
// ==========================================

function themO(dong, noiDung, className = '') {

    const o = dong.insertCell();

    o.textContent = noiDung ?? '';

    if (className) {

        o.className = className;
    }

    return o;
}

function taoNut(noiDung, className, hamXuLy) {

    const nut = document.createElement('button');

    nut.type = 'button';

    nut.className = 'btn btn-sm ' + className;

    nut.textContent = noiDung;

    nut.addEventListener('click', hamXuLy);

    return nut;
}

// ==========================================
// 6. HIỂN THỊ DANH SÁCH KHÓA HỌC
// ==========================================

function hienThiKhoaHoc(danhSach) {

    danhSachKhoaHoc.innerHTML = '';

    document.getElementById('tongKhoaHoc')
        .textContent = danhSach.length;

    if (danhSach.length === 0) {

        const dong = danhSachKhoaHoc.insertRow();

        const o = dong.insertCell();

        o.colSpan = 7;

        o.className = 'text-center text-secondary';

        o.textContent = 'Không tìm thấy khóa học!';

        return;
    }

    danhSach.forEach(kh => {

        const dong = danhSachKhoaHoc.insertRow();

        themO(dong, kh.MaKH);

        themO(dong, kh.TenKH, 'course-name');

        themO(dong, kh.TrinhDo);

        themO(dong, kh.NoiDungKH, 'course-description');

        themO(dong, kh.ThoiLuong);

        themO(
            dong,
            dinhDangTien(kh.HocPhi),
            'course-fee'
        );

        const oThaoTac = dong.insertCell();

        const nhomNut = document.createElement('div');

        nhomNut.className = 'action-buttons';

        // Nút xem
        nhomNut.appendChild(
            taoNut('Xem', 'btn-info', function () {

                xemKhoaHoc(kh.MaKH);
            })
        );

        // Nút sửa
        nhomNut.appendChild(
            taoNut('Sửa', 'btn-warning', function () {

                suaKhoaHoc(kh.MaKH);
            })
        );

        // Nút xóa
        nhomNut.appendChild(
            taoNut('Xóa', 'btn-danger', function () {

                xoaKhoaHoc(kh.MaKH);
            })
        );

        oThaoTac.appendChild(nhomNut);

    });
}

// ==========================================
// 7. LẤY DANH SÁCH KHÓA HỌC
// ==========================================

async function loadKhoaHoc() {

    try {

        const data = await goiAPI('/api/khoahoc');

        hienThiKhoaHoc(data);

        return true;

    } catch (error) {

        danhSachKhoaHoc.innerHTML = '';

        document.getElementById('tongKhoaHoc')
            .textContent = '--';

        hienThiThongBao(error.message, 'danger');

        return false;
    }
}

// ==========================================
// 8. TÌM KIẾM KHÓA HỌC
// ==========================================

async function timKiemKhoaHoc() {

    const keyword = document.getElementById('timKiemKhoaHoc')
        .value.trim();

    anThongBao();

    if (keyword === '') {

        await loadKhoaHoc();

        return;
    }

    try {

        const data = await goiAPI(
            '/api/timkiem-khoahoc?keyword=' +
            encodeURIComponent(keyword)
        );

        hienThiKhoaHoc(data);

    } catch (error) {

        hienThiThongBao(error.message, 'danger');
    }
}

document.getElementById('btnTimKiem')
    .addEventListener('click', timKiemKhoaHoc);

document.getElementById('timKiemKhoaHoc')
    .addEventListener('keydown', function (event) {

        if (event.key === 'Enter') {

            event.preventDefault();

            timKiemKhoaHoc();
        }
    });

// ==========================================
// 9. LÀM MỚI DANH SÁCH
// ==========================================

document.getElementById('btnLamMoi')
    .addEventListener('click', function () {

        document.getElementById('timKiemKhoaHoc')
            .value = '';

        anThongBao();

        loadKhoaHoc();
    });

// ==========================================
// 10. THIẾT LẬP TRẠNG THÁI FORM
// ==========================================

function thietLapForm(chiXem) {

    const cacTruong = [
        'maKH',
        'tenKH',
        'noiDungKH',
        'thoiLuong',
        'hocPhi'
    ];

    cacTruong.forEach(id => {

        document.getElementById(id)
            .readOnly = chiXem;
    });

    document.getElementById('trinhDo')
        .disabled = chiXem;

    document.getElementById('btnLuuKhoaHoc')
        .classList.toggle('d-none', chiXem);
}

// ==========================================
// 11. ĐIỀN THÔNG TIN KHÓA HỌC
// ==========================================

function dienThongTin(kh) {

    document.getElementById('maKH')
        .value = kh.MaKH ?? '';

    document.getElementById('tenKH')
        .value = kh.TenKH ?? '';

    document.getElementById('trinhDo')
        .value = kh.TrinhDo ?? '';

    document.getElementById('noiDungKH')
        .value = kh.NoiDungKH ?? '';

    document.getElementById('thoiLuong')
        .value = kh.ThoiLuong ?? '';

    document.getElementById('hocPhi')
        .value = kh.HocPhi ?? '';
}

// ==========================================
// 12. MỞ FORM THÊM KHÓA HỌC
// ==========================================

document.getElementById('btnThemKhoaHoc')
    .addEventListener('click', function () {

        cheDo = 'them';

        maKHDangSua = '';

        formKhoaHoc.reset();

        anLoiForm();

        thietLapForm(false);

        document.getElementById('tieuDeModal')
            .textContent = 'Thêm khóa học';

        document.getElementById('btnLuuKhoaHoc')
            .textContent = 'Thêm khóa học';

        modalKhoaHoc.show();
    });

// ==========================================
// 13. XEM CHI TIẾT KHÓA HỌC
// ==========================================

async function xemKhoaHoc(maKH) {

    try {

        const kh = await goiAPI(
            '/api/khoahoc/' + encodeURIComponent(maKH)
        );

        cheDo = 'xem';

        formKhoaHoc.reset();

        anLoiForm();

        dienThongTin(kh);

        thietLapForm(true);

        document.getElementById('tieuDeModal')
            .textContent = 'Chi tiết khóa học';

        modalKhoaHoc.show();

    } catch (error) {

        hienThiThongBao(error.message, 'danger');
    }
}

// ==========================================
// 14. MỞ FORM SỬA KHÓA HỌC
// ==========================================

async function suaKhoaHoc(maKH) {

    try {

        const kh = await goiAPI(
            '/api/khoahoc/' + encodeURIComponent(maKH)
        );

        cheDo = 'sua';

        maKHDangSua = maKH;

        formKhoaHoc.reset();

        anLoiForm();

        thietLapForm(false);

        dienThongTin(kh);

        // Không cho phép thay đổi khóa chính
        document.getElementById('maKH')
            .readOnly = true;

        document.getElementById('tieuDeModal')
            .textContent = 'Cập nhật khóa học';

        document.getElementById('btnLuuKhoaHoc')
            .textContent = 'Lưu thay đổi';

        modalKhoaHoc.show();

    } catch (error) {

        hienThiThongBao(error.message, 'danger');
    }
}

// ==========================================
// 15. THÊM HOẶC CẬP NHẬT KHÓA HỌC
// ==========================================

formKhoaHoc.addEventListener('submit', async function (event) {

    event.preventDefault();

    if (cheDo === 'xem') {

        return;
    }

    anLoiForm();

    const thoiLuong = document.getElementById('thoiLuong')
        .value.trim();

    const hocPhi = document.getElementById('hocPhi')
        .value.trim();

    const data = {

        MaKH: document.getElementById('maKH')
            .value.trim().toUpperCase(),

        TenKH: document.getElementById('tenKH')
            .value.trim(),

        TrinhDo: document.getElementById('trinhDo')
            .value,

        NoiDungKH: document.getElementById('noiDungKH')
            .value.trim(),

        ThoiLuong: Number(thoiLuong),

        HocPhi: Number(hocPhi)
    };

    // Kiểm tra mã khóa học
    if (!/^[A-Z0-9]{1,10}$/.test(data.MaKH)) {

        hienThiLoiForm('Mã khóa học không hợp lệ!');

        return;
    }

    // Kiểm tra dữ liệu bắt buộc
    if (!data.TenKH ||
        !data.TrinhDo ||
        !data.NoiDungKH ||
        thoiLuong === '' ||
        hocPhi === '') {

        hienThiLoiForm('Vui lòng nhập đầy đủ thông tin!');

        return;
    }

    // Kiểm tra trình độ
    if (!['Cơ bản', 'Trung cấp', 'Nâng cao']
        .includes(data.TrinhDo)) {

        hienThiLoiForm('Trình độ không hợp lệ!');

        return;
    }

    // Kiểm tra thời lượng
    if (!Number.isInteger(data.ThoiLuong) ||
        data.ThoiLuong <= 0 ||
        data.ThoiLuong > 2147483647) {

        hienThiLoiForm(
            'Thời lượng phải là số nguyên lớn hơn 0!'
        );

        return;
    }

    // Kiểm tra học phí
    if (!Number.isFinite(data.HocPhi) ||
        data.HocPhi < 0) {

        hienThiLoiForm('Học phí không hợp lệ!');

        return;
    }

    const btnLuu = document.getElementById('btnLuuKhoaHoc');

    btnLuu.disabled = true;

    try {

        let url = '/api/khoahoc';

        let method = 'POST';

        if (cheDo === 'sua') {

            url = '/api/khoahoc/' +
                encodeURIComponent(maKHDangSua);

            method = 'PUT';
        }

        const result = await goiAPI(url, {

            method: method,

            headers: {
                'Content-Type': 'application/json'
            },

            body: JSON.stringify(data)
        });

        modalKhoaHoc.hide();

        formKhoaHoc.reset();

        document.getElementById('timKiemKhoaHoc')
            .value = '';

        const daTai = await loadKhoaHoc();

        if (daTai) {

            hienThiThongBao(result.message);

        } else {

            hienThiThongBao(
                result.message +
                ' Tuy nhiên, chưa tải lại được danh sách.',
                'warning'
            );
        }

    } catch (error) {

        hienThiLoiForm(error.message);

    } finally {

        btnLuu.disabled = false;
    }
});

// ==========================================
// 16. XÓA KHÓA HỌC
// ==========================================

async function xoaKhoaHoc(maKH) {

    const xacNhan = confirm(
        'Bạn có chắc chắn muốn xóa khóa học ' +
        maKH + ' không?'
    );

    if (!xacNhan) {

        return;
    }

    try {

        const result = await goiAPI(
            '/api/khoahoc/' + encodeURIComponent(maKH),
            {
                method: 'DELETE'
            }
        );

        document.getElementById('timKiemKhoaHoc')
            .value = '';

        const daTai = await loadKhoaHoc();

        if (daTai) {

            hienThiThongBao(result.message);

        } else {

            hienThiThongBao(
                result.message +
                ' Tuy nhiên, chưa tải lại được danh sách.',
                'warning'
            );
        }

    } catch (error) {

        hienThiThongBao(error.message, 'danger');
    }
}

// ==========================================
// 17. TẢI DỮ LIỆU KHI MỞ TRANG
// ==========================================

document.addEventListener('DOMContentLoaded', function () {

    loadKhoaHoc();
});

window.addEventListener('pageshow', function (event) {

    if (event.persisted) {

        loadKhoaHoc();
    }
});
