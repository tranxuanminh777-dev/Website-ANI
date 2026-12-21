
const $ = id => document.getElementById(id);

let danhSachDangKy = [];

const modalChiTiet = new bootstrap.Modal(
    $('modalChiTiet')
);


// ==================== GOI API ====================

async function goiAPI(url) {

    const response = await fetch(url, {
        method: 'GET',
        cache: 'no-store'
    });

    if (response.status === 401) {

        window.location.replace('/login.html');

        throw new Error('Phiên đăng nhập đã hết hạn!');
    }

    const contentType =
        response.headers.get('content-type') || '';

    if (!contentType.includes('application/json')) {

        throw new Error(
            'Máy chủ không trả về dữ liệu JSON!'
        );
    }

    const data = await response.json();

    if (!response.ok) {

        throw new Error(
            data.message || 'Có lỗi xảy ra!'
        );
    }

    return data;
}


// ==================== THONG BAO ====================

function thongBao(id, noiDung, loai = 'success') {

    const element = $(id);

    element.className = 'alert alert-' + loai;

    element.textContent = noiDung;
}

function anThongBao(id) {

    $(id).className = 'alert d-none';
}


// ==================== DINH DANG ====================

function dinhDangNgay(ngay) {

    if (!ngay) return '';

    const [nam, thang, day] =
        ngay.substring(0, 10).split('-');

    return day + '/' + thang + '/' + nam;
}

function dinhDangTien(tien) {

    if (tien === null || tien === undefined) {

        return '';
    }

    return Number(tien).toLocaleString('vi-VN', {

        maximumFractionDigits: 2

    }) + ' đ';
}

function chuanHoaChuoi(chuoi) {

    return String(chuoi || '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/đ/g, 'd')
        .replace(/Đ/g, 'D')
        .toLowerCase()
        .trim();
}


// ==================== TAO THANH PHAN BANG ====================

function themO(dong, noiDung) {

    const o = dong.insertCell();

    o.textContent = noiDung ?? '';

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


// ==================== THONG KE ====================

function capNhatThongKe() {

    $('tongDangKy').textContent =
        danhSachDangKy.length;

    $('daThanhToan').textContent =
        danhSachDangKy.filter(
            dk => dk.TrangThai === 'Đã thanh toán'
        ).length;

    $('chuaThanhToan').textContent =
        danhSachDangKy.filter(
            dk => dk.TrangThai === 'Chưa thanh toán'
        ).length;
}


// ==================== HIEN THI DANH SACH ====================

function hienThiDangKy(danhSach) {

    const tbody = $('danhSachDangKy');

    tbody.textContent = '';

    $('soKetQua').textContent = danhSach.length;

    if (danhSach.length === 0) {

        const o = tbody.insertRow().insertCell();

        o.colSpan = 10;

        o.className = 'text-center text-muted';

        o.textContent = 'Không tìm thấy phiếu đăng ký!';

        return;
    }

    danhSach.forEach(dk => {

        const dong = tbody.insertRow();

        themO(dong, dk.MaDK);

        themO(dong, dk.MaHV);

        themO(dong, dk.TenHocVien);

        themO(dong, dk.TenLop);

        themO(dong, dinhDangNgay(dk.NgayDangKy));

        themO(dong, dinhDangTien(dk.TongHocPhi));

        themO(dong, dinhDangNgay(dk.HanThanhToan));


        // Trang thai thanh toan

        const oTrangThai = dong.insertCell();

        const badge = document.createElement('span');

        if (dk.TrangThai === 'Đã thanh toán') {

            badge.className = 'badge bg-success';

        } else if (dk.TrangThai === 'Chưa thanh toán') {

            badge.className = 'badge bg-warning text-dark';

        } else {

            badge.className = 'badge bg-secondary';
        }

        badge.textContent = dk.TrangThai || '';

        oTrangThai.appendChild(badge);


        // Nhan vien lap phieu

        themO(dong, dk.TenNhanVien);


        // Nhan vien quan ly chi duoc xem

        const oThaoTac = dong.insertCell();

        const nhomNut = document.createElement('div');

        nhomNut.className = 'action-buttons';

        nhomNut.appendChild(

            taoNut(
                'Xem',
                'btn-info',
                () => xemDangKy(dk)
            )
        );

        oThaoTac.appendChild(nhomNut);
    });
}


// ==================== LOAD DU LIEU ====================

async function loadDangKy() {

    anThongBao('thongBao');

    try {

        danhSachDangKy = await goiAPI(
            '/api/danhsach-dangky'
        );

        capNhatThongKe();

        timKiemDangKy();

    } catch (error) {

        danhSachDangKy = [];

        $('tongDangKy').textContent = '--';

        $('daThanhToan').textContent = '--';

        $('chuaThanhToan').textContent = '--';

        $('soKetQua').textContent = '--';

        const tbody = $('danhSachDangKy');

        tbody.textContent = '';

        const o = tbody.insertRow().insertCell();

        o.colSpan = 10;

        o.className = 'text-center text-danger';

        o.textContent = 'Không thể tải dữ liệu đăng ký!';

        thongBao(
            'thongBao',
            error.message,
            'danger'
        );

        console.error(error);
    }
}


// ==================== TIM KIEM VA LOC ====================

function timKiemDangKy() {

    const tuKhoa = chuanHoaChuoi(
        $('timKiemDangKy').value
    );

    const trangThai = $('locTrangThai').value;

    const ketQua = danhSachDangKy.filter(dk => {

        const noiDung = chuanHoaChuoi([

            dk.MaDK,

            dk.MaHV,

            dk.TenHocVien,

            dk.MaLop,

            dk.TenLop,

            dk.TenKH,

            dk.TenNhanVien

        ].join(' '));

        const dungTuKhoa =
            noiDung.includes(tuKhoa);

        const dungTrangThai =
            trangThai === '' ||
            dk.TrangThai === trangThai;

        return dungTuKhoa && dungTrangThai;
    });

    hienThiDangKy(ketQua);
}


// ==================== XEM CHI TIET ====================

function xemDangKy(dk) {

    const tbody = $('chiTietDangKy');

    tbody.textContent = '';

    const thongTin = [

        ['Mã đăng ký', dk.MaDK],

        ['Mã học viên', dk.MaHV],

        ['Họ tên học viên', dk.TenHocVien],

        ['Mã lớp', dk.MaLop],

        ['Tên lớp', dk.TenLop],

        ['Khóa học', dk.TenKH],

        ['Ngày đăng ký', dinhDangNgay(dk.NgayDangKy)],

        ['Tổng học phí', dinhDangTien(dk.TongHocPhi)],

        ['Hạn thanh toán', dinhDangNgay(dk.HanThanhToan)],

        ['Trạng thái', dk.TrangThai],

        ['Mã nhân viên', dk.MaNV],

        ['Nhân viên lập phiếu', dk.TenNhanVien]
    ];

    thongTin.forEach(item => {

        const dong = tbody.insertRow();

        const tieuDe = document.createElement('th');

        tieuDe.textContent = item[0];

        dong.appendChild(tieuDe);

        themO(dong, item[1]);
    });

    modalChiTiet.show();
}


// ==================== SU KIEN TIM KIEM ====================

$('btnTimKiem').addEventListener(
    'click',
    timKiemDangKy
);


// ==================== LOC TRANG THAI ====================

$('locTrangThai').addEventListener(
    'change',
    timKiemDangKy
);


// ==================== TIM KIEM BANG ENTER ====================

$('timKiemDangKy').addEventListener(
    'keydown',
    function(event) {

        if (event.key === 'Enter') {

            event.preventDefault();

            timKiemDangKy();
        }
    }
);


// ==================== LAM MOI ====================

$('btnLamMoi').addEventListener(
    'click',
    function() {

        $('timKiemDangKy').value = '';

        $('locTrangThai').value = '';

        anThongBao('thongBao');

        loadDangKy();
    }
);


// ==================== TU DONG TAI DU LIEU ====================

document.addEventListener(
    'DOMContentLoaded',
    loadDangKy
);

window.addEventListener('pageshow', function(event) {

    if (event.persisted) {

        loadDangKy();
    }
});
