
// Lấy các thành phần giao diện
const formGiangVien = document.getElementById('formGiangVien');
const danhSachGiangVien = document.getElementById('danhSachGiangVien');

const modalGiangVien = new bootstrap.Modal(
    document.getElementById('modalGiangVien')
);

let cheDo = 'them';
let maGVDangSua = '';


// ==========================================
// HÀM GỌI API
// ==========================================

async function goiAPI(url, options = {}) {

    const response = await fetch(url, {
        cache: 'no-store',
        ...options
    });

    if (response.status === 401) {

        window.location.replace('/login.html');

        throw new Error('Phiên đăng nhập đã hết hạn!');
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
// HIỂN THỊ THÔNG BÁO
// ==========================================

function hienThiThongBao(noiDung, loai = 'success') {

    const thongBao = document.getElementById('thongBao');

    thongBao.className = 'alert alert-' + loai;

    thongBao.textContent = noiDung;
}

function anThongBao() {

    document.getElementById('thongBao')
            .classList.add('d-none');
}

function hienThiLoiForm(noiDung) {

    const thongBao = document.getElementById('thongBaoForm');

    thongBao.textContent = noiDung;

    thongBao.classList.remove('d-none');
}

function anLoiForm() {

    document.getElementById('thongBaoForm')
            .classList.add('d-none');
}


// ==========================================
// ĐỊNH DẠNG NGÀY SINH
// ==========================================

function dinhDangNgay(ngay) {

    if (!ngay) {
        return '';
    }

    const phanNgay = ngay.substring(0, 10).split('-');

    return phanNgay[2] + '/' +
           phanNgay[1] + '/' +
           phanNgay[0];
}


// ==========================================
// TẠO Ô DỮ LIỆU
// ==========================================

function themO(dong, noiDung) {

    const o = dong.insertCell();

    o.textContent = noiDung ?? '';

    return o;
}


// ==========================================
// TẠO NÚT THAO TÁC
// ==========================================

function taoNut(tenNut, className, xuLy) {

    const nut = document.createElement('button');

    nut.type = 'button';

    nut.className = 'btn btn-sm ' + className;

    nut.textContent = tenNut;

    nut.addEventListener('click', xuLy);

    return nut;
}


// ==========================================
// HIỂN THỊ DANH SÁCH GIẢNG VIÊN
// ==========================================

function hienThiGiangVien(ds) {

    danhSachGiangVien.textContent = '';

    document.getElementById('tongGiangVien').textContent =
        ds.length;

    if (ds.length === 0) {

        const dong = danhSachGiangVien.insertRow();

        const o = dong.insertCell();

        o.colSpan = 10;

        o.className = 'text-center text-muted';

        o.textContent = 'Không tìm thấy giảng viên!';

        return;
    }

    ds.forEach(gv => {

        const dong = danhSachGiangVien.insertRow();

        themO(dong, gv.MaGV);
        themO(dong, gv.HoTen);
        themO(dong, dinhDangNgay(gv.NgaySinh));
        themO(dong, gv.GioiTinh);
        themO(dong, gv.SoDienThoai);
        themO(dong, gv.Email);
        themO(dong, gv.DiaChi);
        themO(dong, gv.TrinhDo);
        themO(dong, gv.BangCap);

        const oThaoTac = dong.insertCell();

        const nhomNut = document.createElement('div');

        nhomNut.className = 'd-flex gap-1';

        // Nút xem
        const btnXem = taoNut(
            'Xem',
            'btn-info',
            function() {
                xemGiangVien(gv.MaGV);
            }
        );

        // Nút sửa
        const btnSua = taoNut(
            'Sửa',
            'btn-warning',
            function() {
                suaGiangVien(gv.MaGV);
            }
        );

        // Nút xóa
        const btnXoa = taoNut(
            'Xóa',
            'btn-danger',
            function() {
                xoaGiangVien(gv.MaGV, gv.HoTen);
            }
        );

        nhomNut.appendChild(btnXem);
        nhomNut.appendChild(btnSua);
        nhomNut.appendChild(btnXoa);

        oThaoTac.appendChild(nhomNut);
    });
}


// ==========================================
// LẤY DANH SÁCH GIẢNG VIÊN
// ==========================================

async function loadGiangVien() {

    try {

        const data = await goiAPI('/api/giangvien');

        hienThiGiangVien(data);

        return true;

    } catch (error) {

        danhSachGiangVien.textContent = '';

        const dong = danhSachGiangVien.insertRow();
        const o = dong.insertCell();

        o.colSpan = 10;
        o.className = 'text-center text-danger';
        o.textContent = 'Không thể tải dữ liệu giảng viên!';

        document.getElementById('tongGiangVien').textContent = '--';

        hienThiThongBao(error.message, 'danger');

        console.error(error);

        return false;
    }
}


// ==========================================
// TÌM KIẾM GIẢNG VIÊN
// ==========================================

async function timKiemGiangVien() {

    anThongBao();

    const keyword = document.getElementById('timKiemGiangVien')
                            .value.trim();

    if (keyword === '') {

        await loadGiangVien();

        return;
    }

    try {

        const data = await goiAPI(
            '/api/timkiem-giangvien?keyword=' +
            encodeURIComponent(keyword)
        );

        hienThiGiangVien(data);

    } catch (error) {

        hienThiThongBao(error.message, 'danger');
    }
}

// Nút tìm kiếm
document.getElementById('btnTimKiem')
        .addEventListener('click', timKiemGiangVien);

// Tìm kiếm bằng phím Enter
document.getElementById('timKiemGiangVien')
        .addEventListener('keydown', function(event) {

    if (event.key === 'Enter') {

        event.preventDefault();

        timKiemGiangVien();
    }
});

// Nút làm mới
document.getElementById('btnLamMoi')
        .addEventListener('click', function() {

    document.getElementById('timKiemGiangVien').value = '';

    anThongBao();

    loadGiangVien();
});


// ==========================================
// THIẾT LẬP TRẠNG THÁI FORM
// ==========================================

function thietLapForm(chiXem) {

    const danhSachID = [
        'maGV',
        'hoTen',
        'ngaySinh',
        'soDienThoai',
        'email',
        'diaChi',
        'trinhDo',
        'bangCap'
    ];

    danhSachID.forEach(id => {

        document.getElementById(id).readOnly = chiXem;
    });

    document.getElementById('gioiTinh').disabled = chiXem;

    document.getElementById('maTK').readOnly = true;

    document.getElementById('btnLuuGiangVien')
            .classList.toggle('d-none', chiXem);
}


// ==========================================
// ĐIỀN THÔNG TIN GIẢNG VIÊN
// ==========================================

function dienThongTin(gv) {

    document.getElementById('maGV').value =
        gv.MaGV || '';

    document.getElementById('hoTen').value =
        gv.HoTen || '';

    document.getElementById('ngaySinh').value =
        gv.NgaySinh ? gv.NgaySinh.substring(0, 10) : '';

    document.getElementById('gioiTinh').value =
        gv.GioiTinh || '';

    document.getElementById('soDienThoai').value =
        gv.SoDienThoai || '';

    document.getElementById('email').value =
        gv.Email || '';

    document.getElementById('diaChi').value =
        gv.DiaChi || '';

    document.getElementById('trinhDo').value =
        gv.TrinhDo || '';

    document.getElementById('bangCap').value =
        gv.BangCap || '';

    document.getElementById('maTK').value =
        gv.MaTK || '';
}


// ==========================================
// MỞ FORM THÊM GIẢNG VIÊN
// ==========================================

document.getElementById('btnThemGiangVien')
        .addEventListener('click', function() {

    cheDo = 'them';

    maGVDangSua = '';

    formGiangVien.reset();

    anLoiForm();

    thietLapForm(false);

    document.getElementById('tieuDeModal').textContent =
        'Thêm giảng viên mới';

    document.getElementById('btnLuuGiangVien').textContent =
        'Lưu giảng viên';

    document.getElementById('ghiChuTaiKhoan').textContent =
        'Tài khoản đăng nhập sẽ được thiết lập sau.';

    modalGiangVien.show();
});


// ==========================================
// XEM CHI TIẾT GIẢNG VIÊN
// ==========================================

async function xemGiangVien(maGV) {

    try {

        const gv = await goiAPI(
            '/api/giangvien/' + encodeURIComponent(maGV)
        );

        cheDo = 'xem';

        formGiangVien.reset();

        anLoiForm();

        dienThongTin(gv);

        thietLapForm(true);

        document.getElementById('tieuDeModal').textContent =
            'Chi tiết giảng viên';

        document.getElementById('ghiChuTaiKhoan').textContent =
            'Tài khoản liên kết của giảng viên.';

        modalGiangVien.show();

    } catch (error) {

        hienThiThongBao(error.message, 'danger');
    }
}


// ==========================================
// MỞ FORM SỬA GIẢNG VIÊN
// ==========================================

async function suaGiangVien(maGV) {

    try {

        const gv = await goiAPI(
            '/api/giangvien/' + encodeURIComponent(maGV)
        );

        cheDo = 'sua';

        maGVDangSua = maGV;

        formGiangVien.reset();

        anLoiForm();

        thietLapForm(false);

        dienThongTin(gv);

        // Không cho phép sửa khóa chính
        document.getElementById('maGV').readOnly = true;

        document.getElementById('tieuDeModal').textContent =
            'Cập nhật thông tin giảng viên';

        document.getElementById('btnLuuGiangVien').textContent =
            'Lưu thay đổi';

        document.getElementById('ghiChuTaiKhoan').textContent =
            'Không thay đổi tài khoản tại chức năng này.';

        modalGiangVien.show();

    } catch (error) {

        hienThiThongBao(error.message, 'danger');
    }
}


// ==========================================
// THÊM VÀ CẬP NHẬT GIẢNG VIÊN
// ==========================================

formGiangVien.addEventListener('submit', async function(event) {

    event.preventDefault();

    if (cheDo === 'xem') {
        return;
    }

    anLoiForm();

    const giangVien = {

        MaGV: document.getElementById('maGV')
                      .value.trim().toUpperCase(),

        HoTen: document.getElementById('hoTen')
                       .value.trim(),

        NgaySinh: document.getElementById('ngaySinh').value,

        GioiTinh: document.getElementById('gioiTinh').value,

        SoDienThoai: document.getElementById('soDienThoai')
                            .value.trim(),

        Email: document.getElementById('email')
                       .value.trim() || null,

        DiaChi: document.getElementById('diaChi')
                        .value.trim(),

        TrinhDo: document.getElementById('trinhDo')
                         .value.trim(),

        BangCap: document.getElementById('bangCap')
                         .value.trim()
    };

    // Kiểm tra dữ liệu
    if (!giangVien.MaGV ||
        !giangVien.HoTen ||
        !giangVien.NgaySinh ||
        !giangVien.GioiTinh ||
        !giangVien.SoDienThoai ||
        !giangVien.DiaChi ||
        !giangVien.TrinhDo ||
        !giangVien.BangCap) {

        hienThiLoiForm('Vui lòng nhập đầy đủ thông tin!');

        return;
    }

    // Kiểm tra mã giảng viên
    if (!/^[A-Z0-9]{1,10}$/.test(giangVien.MaGV)) {

        hienThiLoiForm('Mã giảng viên không hợp lệ!');

        return;
    }

    // Kiểm tra ngày sinh
    const ngaySinh = new Date(giangVien.NgaySinh);

    if (isNaN(ngaySinh.getTime()) || ngaySinh > new Date()) {

        hienThiLoiForm('Ngày sinh không hợp lệ!');

        return;
    }

    // Kiểm tra số điện thoại
    if (!/^[0-9]{9,15}$/.test(giangVien.SoDienThoai)) {

        hienThiLoiForm('Số điện thoại không hợp lệ!');

        return;
    }

    const btnLuu = document.getElementById('btnLuuGiangVien');

    btnLuu.disabled = true;

    try {

        let url = '/api/giangvien';

        let method = 'POST';

        // Cập nhật giảng viên
        if (cheDo === 'sua') {

            url = '/api/giangvien/' +
                  encodeURIComponent(maGVDangSua);

            method = 'PUT';
        }

        const data = await goiAPI(url, {

            method: method,

            headers: {
                'Content-Type': 'application/json'
            },

            body: JSON.stringify(giangVien)
        });

        modalGiangVien.hide();

        formGiangVien.reset();

        document.getElementById('timKiemGiangVien').value = '';

        const daTai = await loadGiangVien();

        if (daTai) {

            hienThiThongBao(data.message);

        } else {

            hienThiThongBao(
                data.message + ' Tuy nhiên, chưa tải lại được danh sách.',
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
// XÓA GIẢNG VIÊN
// ==========================================

async function xoaGiangVien(maGV, hoTen) {

    const xacNhan = confirm(
        'Bạn có chắc chắn muốn xóa giảng viên:\n\n' +
        maGV + ' - ' + hoTen + '?\n\n' +
        'Thao tác này sẽ xóa dữ liệu trong SQL Server.'
    );

    if (!xacNhan) {

        return;
    }

    try {

        const data = await goiAPI(
            '/api/giangvien/' + encodeURIComponent(maGV),
            {
                method: 'DELETE'
            }
        );

        document.getElementById('timKiemGiangVien').value = '';

        const daTai = await loadGiangVien();

        if (daTai) {

            hienThiThongBao(data.message);

        } else {

            hienThiThongBao(
                data.message + ' Tuy nhiên, chưa tải lại được danh sách.',
                'warning'
            );
        }

    } catch (error) {

        hienThiThongBao(error.message, 'danger');
    }
}


// ==========================================
// TỰ ĐỘNG TẢI DỮ LIỆU KHI MỞ TRANG
// ==========================================

document.addEventListener('DOMContentLoaded', function() {

    loadGiangVien();
});

window.addEventListener('pageshow', function(event) {

    if (event.persisted) {

        loadGiangVien();
    }
});
