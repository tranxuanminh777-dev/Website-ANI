
const $ = id => document.getElementById(id);

let danhSachDiemDanh = [];
let danhSachLopHoc = [];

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

function thongBao(noiDung, loai = 'success') {

    const element = $('thongBao');

    element.className = 'alert alert-' + loai;

    element.textContent = noiDung;
}

function anThongBao() {

    $('thongBao').className = 'alert d-none';
}


// ==================== DINH DANG NGAY ====================

function dinhDangNgay(ngay) {

    if (!ngay) return '';

    const [nam, thang, day] =
        String(ngay).substring(0, 10).split('-');

    return day + '/' + thang + '/' + nam;
}


// ==================== DINH DANG GIO ====================

function dinhDangGio(gio) {

    if (!gio) return '';

    const chuoi = String(gio);

    // Truong hop SQL Server tra ve dang ISO
    if (chuoi.includes('T')) {

        return chuoi.split('T')[1].substring(0, 5);
    }

    // Truong hop tra ve HH:mm:ss
    return chuoi.substring(0, 5);
}


// ==================== CHUAN HOA CHUOI ====================

function chuanHoaChuoi(chuoi) {

    return String(chuoi || '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/đ/g, 'd')
        .replace(/Đ/g, 'D')
        .toLowerCase()
        .trim();
}


// ==================== TAO O DU LIEU ====================

function themO(dong, noiDung) {

    const o = dong.insertCell();

    o.textContent = noiDung ?? '';

    return o;
}


// ==================== TAO NUT ====================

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

    const tong = danhSachDiemDanh.length;

    const coMat = danhSachDiemDanh.filter(
        dd => dd.TrangThai === 'Có mặt'
    ).length;

    const vang = danhSachDiemDanh.filter(
        dd => dd.TrangThai === 'Vắng'
    ).length;

    let tyLe = 0;

    if (tong > 0) {

        tyLe = coMat / tong * 100;
    }

    $('tongDiemDanh').textContent = tong;

    $('tongCoMat').textContent = coMat;

    $('tongVang').textContent = vang;

    $('tyLeCoMat').textContent = tong > 0
        ? tyLe.toLocaleString('vi-VN', {
            maximumFractionDigits: 1
        }) + '%'
        : '--';
}


// ==================== LOAD DANH SACH LOP ====================

function hienThiDanhSachLop() {

    const select = $('locLopHoc');

    const lopDangChon = select.value;

    select.textContent = '';

    const optionTatCa = document.createElement('option');

    optionTatCa.value = '';

    optionTatCa.textContent = 'Tất cả lớp học';

    select.appendChild(optionTatCa);

    danhSachLopHoc.forEach(lop => {

        const option = document.createElement('option');

        option.value = lop.MaLop;

        option.textContent =
            lop.MaLop + ' - ' + lop.TenLop;

        select.appendChild(option);
    });

    if (danhSachLopHoc.some(
        lop => lop.MaLop === lopDangChon
    )) {

        select.value = lopDangChon;
    }
}


// ==================== HIEN THI DIEM DANH ====================

function hienThiDiemDanh(danhSach) {

    const tbody = $('danhSachDiemDanh');

    tbody.textContent = '';

    $('soKetQua').textContent = danhSach.length;

    if (danhSach.length === 0) {

        const o = tbody.insertRow().insertCell();

        o.colSpan = 10;

        o.className = 'text-center text-muted';

        o.textContent =
            'Không tìm thấy phiếu điểm danh!';

        return;
    }

    danhSach.forEach(dd => {

        const dong = tbody.insertRow();

        themO(dong, dd.MaPDD);

        themO(dong, dd.MaHV);

        themO(dong, dd.TenHocVien);

        themO(dong, dd.MaLop);

        themO(dong, dd.TenLop);

        themO(dong, dinhDangNgay(dd.NgayHoc));

        themO(dong, dinhDangGio(dd.GioBatDau));

        themO(dong, dinhDangGio(dd.GioKetThuc));


        // TRANG THAI DIEM DANH

        const oTrangThai = dong.insertCell();

        const badge = document.createElement('span');

        if (dd.TrangThai === 'Có mặt') {

            badge.className = 'badge bg-success';

        } else if (dd.TrangThai === 'Vắng') {

            badge.className = 'badge bg-danger';

        } else if (dd.TrangThai === 'Đi muộn') {

            badge.className = 'badge bg-warning text-dark';

        } else {

            badge.className = 'badge bg-secondary';
        }

        badge.textContent = dd.TrangThai || '';

        oTrangThai.appendChild(badge);


        // NHAN VIEN QUAN LY CHI DUOC XEM

        const oThaoTac = dong.insertCell();

        const btnXem = taoNut(

            'Xem',

            'btn-info',

            function() {

                xemDiemDanh(dd);
            }
        );

        oThaoTac.appendChild(btnXem);
    });
}


// ==================== LOAD DU LIEU ====================

async function loadDiemDanh() {

    anThongBao();

    try {

        const ketQua = await Promise.all([

            goiAPI('/api/danhsach-diemdanh'),

            goiAPI('/api/lophoc')

        ]);

        danhSachDiemDanh = ketQua[0];

        danhSachLopHoc = ketQua[1];

        capNhatThongKe();

        hienThiDanhSachLop();

        timKiemDiemDanh();

    } catch (error) {

        danhSachDiemDanh = [];

        danhSachLopHoc = [];

        hienThiDanhSachLop();

        $('tongDiemDanh').textContent = '--';

        $('tongCoMat').textContent = '--';

        $('tongVang').textContent = '--';

        $('tyLeCoMat').textContent = '--';

        $('soKetQua').textContent = '--';

        const tbody = $('danhSachDiemDanh');

        tbody.textContent = '';

        const o = tbody.insertRow().insertCell();

        o.colSpan = 10;

        o.className = 'text-center text-danger';

        o.textContent =
            'Không thể tải dữ liệu điểm danh!';

        thongBao(error.message, 'danger');

        console.error(error);
    }
}


// ==================== TIM KIEM VA LOC ====================

function timKiemDiemDanh() {

    const tuKhoa = chuanHoaChuoi(
        $('timKiemDiemDanh').value
    );

    const maLop = $('locLopHoc').value;

    const ngayHoc = $('locNgayHoc').value;

    const trangThai = $('locTrangThai').value;

    const ketQua = danhSachDiemDanh.filter(dd => {

        const noiDung = chuanHoaChuoi([

            dd.MaPDD,

            dd.MaHV,

            dd.TenHocVien,

            dd.MaLop,

            dd.TenLop

        ].join(' '));

        const dungTuKhoa =
            noiDung.includes(tuKhoa);

        const dungLop =
            maLop === '' ||
            dd.MaLop === maLop;

        const ngayDiemDanh = dd.NgayHoc
            ? String(dd.NgayHoc).substring(0, 10)
            : '';

        const dungNgay =
            ngayHoc === '' ||
            ngayDiemDanh === ngayHoc;

        const dungTrangThai =
            trangThai === '' ||
            dd.TrangThai === trangThai;

        return dungTuKhoa &&
               dungLop &&
               dungNgay &&
               dungTrangThai;
    });

    hienThiDiemDanh(ketQua);
}


// ==================== XEM CHI TIET ====================

function xemDiemDanh(dd) {

    const tbody = $('chiTietDiemDanh');

    tbody.textContent = '';

    const thongTin = [

        ['Mã phiếu điểm danh', dd.MaPDD],

        ['Mã học viên', dd.MaHV],

        ['Họ tên học viên', dd.TenHocVien],

        ['Mã lớp', dd.MaLop],

        ['Tên lớp', dd.TenLop],

        ['Mã chi tiết lịch học', dd.MaCTLH],

        ['Ngày học', dinhDangNgay(dd.NgayHoc)],

        ['Giờ bắt đầu', dinhDangGio(dd.GioBatDau)],

        ['Giờ kết thúc', dinhDangGio(dd.GioKetThuc)],

        ['Trạng thái điểm danh', dd.TrangThai]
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
    timKiemDiemDanh
);


// ==================== TIM KIEM BANG ENTER ====================

$('timKiemDiemDanh').addEventListener(
    'keydown',
    function(event) {

        if (event.key === 'Enter') {

            event.preventDefault();

            timKiemDiemDanh();
        }
    }
);


// ==================== LOC LOP HOC ====================

$('locLopHoc').addEventListener(
    'change',
    timKiemDiemDanh
);


// ==================== LOC NGAY HOC ====================

$('locNgayHoc').addEventListener(
    'change',
    timKiemDiemDanh
);


// ==================== LOC TRANG THAI ====================

$('locTrangThai').addEventListener(
    'change',
    timKiemDiemDanh
);


// ==================== LAM MOI ====================

$('btnLamMoi').addEventListener(
    'click',
    function() {

        $('timKiemDiemDanh').value = '';

        $('locLopHoc').value = '';

        $('locNgayHoc').value = '';

        $('locTrangThai').value = '';

        anThongBao();

        loadDiemDanh();
    }
);


// ==================== TU DONG TAI DU LIEU ====================

document.addEventListener(
    'DOMContentLoaded',
    loadDiemDanh
);

window.addEventListener('pageshow', function(event) {

    if (event.persisted) {

        loadDiemDanh();
    }
});
