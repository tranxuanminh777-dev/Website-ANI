
// Lấy các thành phần giao diện

const danhSachHocVien = document.getElementById('danhSachHocVien');

const modalHocVien = new bootstrap.Modal(
    document.getElementById('modalHocVien')
);


// ==========================================
// HÀM GỌI API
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

    const contentType = response.headers.get('content-type') || '';

    if (!contentType.includes('application/json')) {

        throw new Error('Máy chủ không trả về dữ liệu JSON!');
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
// TẠO Ô DỮ LIỆU TRONG BẢNG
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
// HIỂN THỊ DANH SÁCH HỌC VIÊN
// ==========================================

function hienThiHocVien(ds) {

    danhSachHocVien.textContent = '';

    document.getElementById('tongHocVien').textContent =
        ds.length;

    if (ds.length === 0) {

        const dong = danhSachHocVien.insertRow();

        const o = dong.insertCell();

        o.colSpan = 8;

        o.className = 'text-center text-muted';

        o.textContent = 'Không tìm thấy học viên!';

        return;
    }

    ds.forEach(hv => {

        const dong = danhSachHocVien.insertRow();

        themO(dong, hv.MaHV);
        themO(dong, hv.HoTen);
        themO(dong, dinhDangNgay(hv.NgaySinh));
        themO(dong, hv.GioiTinh);
        themO(dong, hv.SoDienThoai);
        themO(dong, hv.Email);
        themO(dong, hv.DiaChi);

        const oThaoTac = dong.insertCell();

        // Nhân viên quản lý chỉ được xem chi tiết

        const btnXem = taoNut(
            'Xem',
            'btn-info',
            function() {
                xemHocVien(hv.MaHV);
            }
        );

        oThaoTac.appendChild(btnXem);
    });
}


// ==========================================
// LẤY DANH SÁCH HỌC VIÊN TỪ SQL SERVER
// ==========================================

async function loadHocVien() {

    try {

        const data = await goiAPI('/api/hocvien');

        hienThiHocVien(data);

    } catch (error) {

        hienThiHocVien([]);

        hienThiThongBao(error.message, 'danger');

        console.error(error);
    }
}


// ==========================================
// TÌM KIẾM HỌC VIÊN
// ==========================================

async function timKiemHocVien() {

    anThongBao();

    const keyword = document.getElementById('timKiemHocVien')
                            .value.trim();

    if (keyword === '') {

        await loadHocVien();

        return;
    }

    try {

        const data = await goiAPI(
            '/api/timkiem-hocvien?keyword=' +
            encodeURIComponent(keyword)
        );

        hienThiHocVien(data);

    } catch (error) {

        hienThiThongBao(error.message, 'danger');
    }
}


// ==========================================
// ĐIỀN THÔNG TIN HỌC VIÊN
// ==========================================

function dienThongTin(hv) {

    document.getElementById('maHV').value =
        hv.MaHV || '';

    document.getElementById('hoTen').value =
        hv.HoTen || '';

    document.getElementById('ngaySinh').value =
        dinhDangNgay(hv.NgaySinh);

    document.getElementById('gioiTinh').value =
        hv.GioiTinh || '';

    document.getElementById('soDienThoai').value =
        hv.SoDienThoai || '';

    document.getElementById('email').value =
        hv.Email || '';

    document.getElementById('diaChi').value =
        hv.DiaChi || '';

    document.getElementById('maTK').value =
        hv.MaTK || 'Chưa có tài khoản';
}


// ==========================================
// XEM CHI TIẾT HỌC VIÊN
// ==========================================

async function xemHocVien(maHV) {

    anThongBao();

    try {

        const hv = await goiAPI(
            '/api/hocvien/' + encodeURIComponent(maHV)
        );

        dienThongTin(hv);

        modalHocVien.show();

    } catch (error) {

        hienThiThongBao(error.message, 'danger');
    }
}


// ==========================================
// SỰ KIỆN TÌM KIẾM
// ==========================================

document.getElementById('btnTimKiem')
        .addEventListener('click', timKiemHocVien);


// Tìm kiếm bằng phím Enter

document.getElementById('timKiemHocVien')
        .addEventListener('keydown', function(event) {

    if (event.key === 'Enter') {

        event.preventDefault();

        timKiemHocVien();
    }
});


// ==========================================
// NÚT LÀM MỚI
// ==========================================

document.getElementById('btnLamMoi')
        .addEventListener('click', function() {

    document.getElementById('timKiemHocVien').value = '';

    anThongBao();

    loadHocVien();
});


// ==========================================
// TỰ ĐỘNG TẢI DỮ LIỆU KHI MỞ TRANG
// ==========================================

document.addEventListener('DOMContentLoaded', function() {

    loadHocVien();
});

window.addEventListener('pageshow', function(event) {

    if (event.persisted) {

        loadHocVien();
    }
});
