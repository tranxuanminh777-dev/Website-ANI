
const $ = id => document.getElementById(id);

let danhSachKetQua = [];
let danhSachLopHoc = [];
let danhSachGiangVien = [];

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


// ==================== KIEM TRA DIEM ====================

function diemHopLe(diem) {

    if (
        diem === null ||
        diem === undefined ||
        String(diem).trim() === ''
    ) {

        return false;
    }

    const giaTri = Number(diem);

    return Number.isFinite(giaTri) &&
           giaTri >= 0 &&
           giaTri <= 10;
}


// ==================== DINH DANG DIEM ====================

function dinhDangDiem(diem) {

    if (!diemHopLe(diem)) {

        return '--';
    }

    return Number(diem).toLocaleString('vi-VN', {

        minimumFractionDigits: 1,

        maximumFractionDigits: 2

    });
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

function themO(dong, noiDung, className = '') {

    const o = dong.insertCell();

    o.textContent = noiDung ?? '';

    if (className) {

        o.className = className;
    }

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


// ==================== THONG KE KET QUA ====================

function capNhatThongKe() {

    const tong = danhSachKetQua.length;

    $('tongKetQua').textContent = tong;

    // Chi tinh thong ke voi nhung diem hop le

    const danhSachDiem = danhSachKetQua

        .filter(kq => diemHopLe(kq.Diem))

        .map(kq => Number(kq.Diem));

    if (danhSachDiem.length === 0) {

        $('diemTrungBinh').textContent = '--';

        $('diemCaoNhat').textContent = '--';

        $('diemThapNhat').textContent = '--';

        return;
    }

    let tongDiem = 0;

    let caoNhat = danhSachDiem[0];

    let thapNhat = danhSachDiem[0];

    danhSachDiem.forEach(diem => {

        tongDiem += diem;

        if (diem > caoNhat) {

            caoNhat = diem;
        }

        if (diem < thapNhat) {

            thapNhat = diem;
        }
    });

    const trungBinh =
        tongDiem / danhSachDiem.length;

    $('diemTrungBinh').textContent =
        dinhDangDiem(trungBinh);

    $('diemCaoNhat').textContent =
        dinhDangDiem(caoNhat);

    $('diemThapNhat').textContent =
        dinhDangDiem(thapNhat);
}


// ==================== HIEN THI DANH SACH LOP ====================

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


// ==================== HIEN THI DANH SACH GIANG VIEN ====================

function hienThiDanhSachGiangVien() {

    const select = $('locGiangVien');

    const giangVienDangChon = select.value;

    select.textContent = '';

    const optionTatCa = document.createElement('option');

    optionTatCa.value = '';

    optionTatCa.textContent = 'Tất cả giảng viên';

    select.appendChild(optionTatCa);

    danhSachGiangVien.forEach(gv => {

        const option = document.createElement('option');

        option.value = gv.MaGV;

        option.textContent =
            gv.MaGV + ' - ' + gv.HoTen;

        select.appendChild(option);
    });

    if (danhSachGiangVien.some(
        gv => gv.MaGV === giangVienDangChon
    )) {

        select.value = giangVienDangChon;
    }
}


// ==================== HIEN THI KET QUA HOC TAP ====================

function hienThiKetQua(danhSach) {

    const tbody = $('danhSachKetQua');

    tbody.textContent = '';

    $('soKetQua').textContent = danhSach.length;

    if (danhSach.length === 0) {

        const o = tbody.insertRow().insertCell();

        o.colSpan = 10;

        o.className = 'text-center text-muted';

        o.textContent =
            'Không tìm thấy kết quả học tập!';

        return;
    }

    danhSach.forEach(kq => {

        const dong = tbody.insertRow();

        themO(dong, kq.MaKQ);

        themO(dong, kq.MaDK);

        themO(dong, kq.MaHV);

        themO(dong, kq.TenHocVien);

        themO(dong, kq.MaLop);

        themO(dong, kq.TenLop);

        themO(dong, kq.TenGiangVien);

        themO(

            dong,

            dinhDangDiem(kq.Diem),

            'cot-diem text-primary'
        );

        themO(

            dong,

            kq.NhanXet || 'Chưa có nhận xét',

            'cot-nhan-xet'
        );


        // NHAN VIEN QUAN LY CHI DUOC XEM

        const oThaoTac = dong.insertCell();

        const btnXem = taoNut(

            'Xem',

            'btn-info',

            function() {

                xemKetQua(kq);
            }
        );

        oThaoTac.appendChild(btnXem);
    });
}


// ==================== LOAD DU LIEU ====================

async function loadKetQua() {

    anThongBao();

    try {

        const ketQua = await Promise.all([

            goiAPI('/api/danhsach-ketquahoctap'),

            goiAPI('/api/lophoc'),

            goiAPI('/api/giangvien')

        ]);

        if (
            !Array.isArray(ketQua[0]) ||
            !Array.isArray(ketQua[1]) ||
            !Array.isArray(ketQua[2])
        ) {

            throw new Error(
                'Dữ liệu trả về không đúng định dạng!'
            );
        }

        danhSachKetQua = ketQua[0];

        danhSachLopHoc = ketQua[1];

        danhSachGiangVien = ketQua[2];

        capNhatThongKe();

        hienThiDanhSachLop();

        hienThiDanhSachGiangVien();

        timKiemKetQua();

    } catch (error) {

        danhSachKetQua = [];

        danhSachLopHoc = [];

        danhSachGiangVien = [];

        hienThiDanhSachLop();

        hienThiDanhSachGiangVien();

        $('tongKetQua').textContent = '--';

        $('diemTrungBinh').textContent = '--';

        $('diemCaoNhat').textContent = '--';

        $('diemThapNhat').textContent = '--';

        $('soKetQua').textContent = '--';

        const tbody = $('danhSachKetQua');

        tbody.textContent = '';

        const o = tbody.insertRow().insertCell();

        o.colSpan = 10;

        o.className = 'text-center text-danger';

        o.textContent =
            'Không thể tải dữ liệu kết quả học tập!';

        thongBao(error.message, 'danger');

        console.error(error);
    }
}


// ==================== TIM KIEM VA LOC ====================

function timKiemKetQua() {

    const tuKhoa = chuanHoaChuoi(
        $('timKiemKetQua').value
    );

    const maLop = $('locLopHoc').value;

    const maGV = $('locGiangVien').value;

    const ketQua = danhSachKetQua.filter(kq => {

        const noiDung = chuanHoaChuoi([

            kq.MaKQ,

            kq.MaDK,

            kq.MaHV,

            kq.TenHocVien,

            kq.MaLop,

            kq.TenLop,

            kq.MaGV,

            kq.TenGiangVien,

            kq.NhanXet

        ].join(' '));

        const dungTuKhoa =
            noiDung.includes(tuKhoa);

        const dungLop =
            maLop === '' ||
            kq.MaLop === maLop;

        const dungGiangVien =
            maGV === '' ||
            kq.MaGV === maGV;

        return dungTuKhoa &&
               dungLop &&
               dungGiangVien;
    });

    hienThiKetQua(ketQua);
}


// ==================== XEM CHI TIET KET QUA ====================

function xemKetQua(kq) {

    const tbody = $('chiTietKetQua');

    tbody.textContent = '';

    const thongTin = [

        ['Mã kết quả', kq.MaKQ],

        ['Mã đăng ký', kq.MaDK],

        ['Mã học viên', kq.MaHV],

        ['Họ tên học viên', kq.TenHocVien],

        ['Mã lớp', kq.MaLop],

        ['Tên lớp', kq.TenLop],

        ['Mã giảng viên', kq.MaGV],

        ['Họ tên giảng viên', kq.TenGiangVien],

        ['Điểm', dinhDangDiem(kq.Diem)],

        ['Nhận xét',
            kq.NhanXet || 'Chưa có nhận xét']
    ];

    thongTin.forEach(item => {

        const dong = tbody.insertRow();

        const tieuDe = document.createElement('th');

        tieuDe.textContent = item[0];

        tieuDe.style.width = '35%';

        dong.appendChild(tieuDe);

        themO(dong, item[1]);
    });

    modalChiTiet.show();
}


// ==================== SU KIEN TIM KIEM ====================

$('btnTimKiem').addEventListener(

    'click',

    timKiemKetQua
);


// ==================== TIM KIEM BANG ENTER ====================

$('timKiemKetQua').addEventListener(

    'keydown',

    function(event) {

        if (event.key === 'Enter') {

            event.preventDefault();

            timKiemKetQua();
        }
    }
);


// ==================== LOC LOP HOC ====================

$('locLopHoc').addEventListener(

    'change',

    timKiemKetQua
);


// ==================== LOC GIANG VIEN ====================

$('locGiangVien').addEventListener(

    'change',

    timKiemKetQua
);


// ==================== LAM MOI ====================

$('btnLamMoi').addEventListener(

    'click',

    function() {

        $('timKiemKetQua').value = '';

        $('locLopHoc').value = '';

        $('locGiangVien').value = '';

        anThongBao();

        loadKetQua();
    }
);


// ==================== TU DONG TAI DU LIEU ====================

document.addEventListener(

    'DOMContentLoaded',

    loadKetQua
);

window.addEventListener('pageshow', function(event) {

    if (event.persisted) {

        loadKetQua();
    }
});
