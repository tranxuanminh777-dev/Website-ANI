
const $ = id => document.getElementById(id);

let danhSachHocPhi = [];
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


// ==================== DINH DANG TIEN ====================

function dinhDangTien(tien) {

    return Number(tien || 0).toLocaleString('vi-VN', {

        maximumFractionDigits: 2

    }) + ' đ';
}


// ==================== NGAY HIEN TAI ====================

function ngayHienTai() {

    const ngay = new Date();

    const nam = ngay.getFullYear();

    const thang = String(
        ngay.getMonth() + 1
    ).padStart(2, '0');

    const day = String(
        ngay.getDate()
    ).padStart(2, '0');

    return nam + '-' + thang + '-' + day;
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


// ==================== TINH TIEN CHUA THU ====================

function tinhTienChuaThu(hp) {

    const tongHocPhi = Number(
        hp.TongHocPhi || 0
    );

    const daThu = Number(
        hp.SoTienDaThu || 0
    );

    return Math.max(0, tongHocPhi - daThu);
}


// ==================== XAC DINH TRANG THAI ====================

function layTrangThai(hp) {

    if (hp.TrangThai === 'Đã thanh toán') {

        return 'Đã thanh toán';
    }

    if (hp.TrangThai === 'Chưa thanh toán') {

        const hanThanhToan = hp.HanThanhToan
            ? String(hp.HanThanhToan).substring(0, 10)
            : '';

        if (
            hanThanhToan &&
            hanThanhToan < ngayHienTai()
        ) {

            return 'Quá hạn thanh toán';
        }

        return 'Chưa thanh toán';
    }

    return hp.TrangThai || 'Chưa xác định';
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


// ==================== THONG KE HOC PHI ====================

function capNhatThongKe(thongKe) {

    $('tongHocPhi').textContent =
        dinhDangTien(thongKe.TongHocPhi);

    $('tongDaThu').textContent =
        dinhDangTien(thongKe.TongDaThu);

    $('tongChuaThu').textContent =
        dinhDangTien(thongKe.TongChuaThu);

    const daThanhToan = danhSachHocPhi.filter(
        hp => hp.TrangThai === 'Đã thanh toán'
    ).length;

    const chuaThanhToan = danhSachHocPhi.filter(
        hp => hp.TrangThai === 'Chưa thanh toán'
    ).length;

    const quaHan = danhSachHocPhi.filter(
        hp => layTrangThai(hp) === 'Quá hạn thanh toán'
    ).length;

    $('soDaThanhToan').textContent =
        daThanhToan;

    $('soChuaThanhToan').textContent =
        chuaThanhToan;

    $('soQuaHan').textContent =
        quaHan;

    capNhatBieuDo(
        daThanhToan,
        chuaThanhToan
    );
}


// ==================== BIEU DO THANH TOAN ====================

function capNhatBieuDo(daThanhToan, chuaThanhToan) {

    const tong = danhSachHocPhi.length;

    const tyLeDaThanhToan = tong > 0
        ? daThanhToan / tong * 100
        : 0;

    const tyLeChuaThanhToan = tong > 0
        ? chuaThanhToan / tong * 100
        : 0;

    const mocChuaThanhToan =
        tyLeDaThanhToan + tyLeChuaThanhToan;

    $('tyLeThanhToan').textContent = tong > 0
        ? tyLeDaThanhToan.toLocaleString('vi-VN', {
            maximumFractionDigits: 1
        }) + '%'
        : '--';

    $('chuThichDaThanhToan').textContent =
        daThanhToan;

    $('chuThichChuaThanhToan').textContent =
        chuaThanhToan;

    $('tongDangKy').textContent = tong;

    if (tong === 0) {

        $('bieuDoThanhToan').style.background =
            '#e9ecef';

        return;
    }

    $('bieuDoThanhToan').style.background =

        'conic-gradient(' +

        '#198754 0% ' +
        tyLeDaThanhToan + '%, ' +

        '#dc3545 ' +
        tyLeDaThanhToan + '% ' +
        mocChuaThanhToan + '%, ' +

        '#e9ecef ' +
        mocChuaThanhToan + '% 100%)';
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


// ==================== HIEN THI DANH SACH HOC PHI ====================

function hienThiHocPhi(danhSach) {

    const tbody = $('danhSachHocPhi');

    tbody.textContent = '';

    $('soKetQua').textContent = danhSach.length;

    if (danhSach.length === 0) {

        const o = tbody.insertRow().insertCell();

        o.colSpan = 12;

        o.className = 'text-center text-muted';

        o.textContent =
            'Không tìm thấy thông tin học phí!';

        return;
    }

    danhSach.forEach(hp => {

        const dong = tbody.insertRow();

        const tienChuaThu = tinhTienChuaThu(hp);

        const trangThai = layTrangThai(hp);

        themO(dong, hp.MaDK);

        themO(dong, hp.MaHV);

        themO(dong, hp.TenHocVien);

        themO(dong, hp.TenLop);

        themO(
            dong,
            dinhDangTien(hp.TongHocPhi),
            'cot-tien'
        );

        themO(
            dong,
            dinhDangTien(hp.SoTienDaThu),
            'cot-tien text-success'
        );

        themO(
            dong,
            dinhDangTien(tienChuaThu),
            tienChuaThu > 0
                ? 'cot-tien text-danger'
                : 'cot-tien'
        );

        themO(
            dong,
            dinhDangNgay(hp.HanThanhToan)
        );

        themO(
            dong,
            hp.NgayThanhToan
                ? dinhDangNgay(hp.NgayThanhToan)
                : '--'
        );

        themO(
            dong,
            hp.PhuongThuc || '--'
        );


        // TRANG THAI THANH TOAN

        const oTrangThai = dong.insertCell();

        const badge = document.createElement('span');

        if (trangThai === 'Đã thanh toán') {

            badge.className = 'badge bg-success';

        } else if (trangThai === 'Chưa thanh toán') {

            badge.className =
                'badge bg-warning text-dark';

        } else if (trangThai === 'Quá hạn thanh toán') {

            badge.className = 'badge bg-danger';

        } else {

            badge.className = 'badge bg-secondary';
        }

        badge.textContent = trangThai;

        oTrangThai.appendChild(badge);


        // NHAN VIEN QUAN LY CHI DUOC XEM

        const oThaoTac = dong.insertCell();

        const btnXem = taoNut(

            'Xem',

            'btn-info',

            function() {

                xemHocPhi(hp);
            }
        );

        oThaoTac.appendChild(btnXem);
    });
}


// ==================== LOAD DU LIEU ====================

async function loadHocPhi() {

    anThongBao();

    try {

        const ketQua = await Promise.all([

            goiAPI('/api/danhsach-hocphi'),

            goiAPI('/api/thongke-hocphi'),

            goiAPI('/api/lophoc')

        ]);

        danhSachHocPhi = ketQua[0];

        const thongKe = Array.isArray(ketQua[1])
            ? ketQua[1][0]
            : ketQua[1];

        danhSachLopHoc = ketQua[2];

        if (
            !Array.isArray(danhSachHocPhi) ||
            !Array.isArray(danhSachLopHoc) ||
            !thongKe ||
            thongKe.TongHocPhi === undefined ||
            thongKe.TongDaThu === undefined ||
            thongKe.TongChuaThu === undefined
        ) {

            throw new Error(
                'Dữ liệu học phí trả về không đúng định dạng!'
            );
        }

        capNhatThongKe(thongKe);

        hienThiDanhSachLop();

        timKiemHocPhi();

    } catch (error) {

        danhSachHocPhi = [];

        danhSachLopHoc = [];

        hienThiDanhSachLop();

        const danhSachId = [

            'tongHocPhi',

            'tongDaThu',

            'tongChuaThu',

            'soDaThanhToan',

            'soChuaThanhToan',

            'soQuaHan',

            'tyLeThanhToan',

            'chuThichDaThanhToan',

            'chuThichChuaThanhToan',

            'tongDangKy',

            'soKetQua'

        ];

        danhSachId.forEach(id => {

            $(id).textContent = '--';
        });

        $('bieuDoThanhToan').style.background =
            '#e9ecef';

        const tbody = $('danhSachHocPhi');

        tbody.textContent = '';

        const o = tbody.insertRow().insertCell();

        o.colSpan = 12;

        o.className = 'text-center text-danger';

        o.textContent =
            'Không thể tải dữ liệu học phí!';

        thongBao(error.message, 'danger');

        console.error(error);
    }
}


// ==================== TIM KIEM VA LOC ====================

function timKiemHocPhi() {

    const tuKhoa = chuanHoaChuoi(
        $('timKiemHocPhi').value
    );

    const maLop = $('locLopHoc').value;

    const trangThai = $('locTrangThai').value;

    const ketQua = danhSachHocPhi.filter(hp => {

        const noiDung = chuanHoaChuoi([

            hp.MaDK,

            hp.MaHV,

            hp.TenHocVien,

            hp.MaLop,

            hp.TenLop,

            hp.MaPhieuThu

        ].join(' '));

        const dungTuKhoa =
            noiDung.includes(tuKhoa);

        const dungLop =
            maLop === '' ||
            hp.MaLop === maLop;

        let dungTrangThai = true;

        if (trangThai !== '') {

            dungTrangThai =
                layTrangThai(hp) === trangThai;
        }

        return dungTuKhoa &&
               dungLop &&
               dungTrangThai;
    });

    hienThiHocPhi(ketQua);
}


// ==================== HIEN THI CHI TIET ====================

function hienThiChiTiet(tbody, thongTin) {

    tbody.textContent = '';

    thongTin.forEach(item => {

        const dong = tbody.insertRow();

        const tieuDe = document.createElement('th');

        tieuDe.textContent = item[0];

        tieuDe.style.width = '40%';

        dong.appendChild(tieuDe);

        themO(dong, item[1]);
    });
}


// ==================== XEM CHI TIET HOC PHI ====================

function xemHocPhi(hp) {

    const thongTinHocPhi = [

        ['Mã đăng ký', hp.MaDK],

        ['Mã học viên', hp.MaHV],

        ['Họ tên học viên', hp.TenHocVien],

        ['Mã lớp', hp.MaLop],

        ['Tên lớp', hp.TenLop],

        ['Tổng học phí',
            dinhDangTien(hp.TongHocPhi)],

        ['Số tiền đã thu',
            dinhDangTien(hp.SoTienDaThu)],

        ['Số tiền chưa thu',
            dinhDangTien(tinhTienChuaThu(hp))],

        ['Hạn thanh toán',
            dinhDangNgay(hp.HanThanhToan)],

        ['Trạng thái',
            layTrangThai(hp)]
    ];

    hienThiChiTiet(

        $('chiTietHocPhi'),

        thongTinHocPhi
    );


    // KIEM TRA PHIEU THU

    if (hp.MaPhieuThu) {

        $('thongBaoPhieuThu').classList.add(
            'd-none'
        );

        $('khuVucPhieuThu').classList.remove(
            'd-none'
        );

        const thongTinPhieuThu = [

            ['Mã phiếu thu', hp.MaPhieuThu],

            ['Mã đăng ký', hp.MaDK],

            ['Ngày thanh toán',
                dinhDangNgay(hp.NgayThanhToan)],

            ['Số tiền thanh toán',
                dinhDangTien(hp.SoTienDaThu)],

            ['Phương thức thanh toán',
                hp.PhuongThuc],

            ['Nhân viên thu ngân',
                hp.TenNhanVien]
        ];

        hienThiChiTiet(

            $('chiTietPhieuThu'),

            thongTinPhieuThu
        );

    } else {

        $('thongBaoPhieuThu').classList.remove(
            'd-none'
        );

        $('khuVucPhieuThu').classList.add(
            'd-none'
        );

        $('chiTietPhieuThu').textContent = '';
    }

    modalChiTiet.show();
}


// ==================== SU KIEN TIM KIEM ====================

$('btnTimKiem').addEventListener(

    'click',

    timKiemHocPhi
);


// ==================== TIM KIEM BANG ENTER ====================

$('timKiemHocPhi').addEventListener(

    'keydown',

    function(event) {

        if (event.key === 'Enter') {

            event.preventDefault();

            timKiemHocPhi();
        }
    }
);


// ==================== LOC LOP HOC ====================

$('locLopHoc').addEventListener(

    'change',

    timKiemHocPhi
);


// ==================== LOC TRANG THAI ====================

$('locTrangThai').addEventListener(

    'change',

    timKiemHocPhi
);


// ==================== LAM MOI ====================

$('btnLamMoi').addEventListener(

    'click',

    function() {

        $('timKiemHocPhi').value = '';

        $('locLopHoc').value = '';

        $('locTrangThai').value = '';

        anThongBao();

        loadHocPhi();
    }
);


// ==================== TU DONG TAI DU LIEU ====================

document.addEventListener(

    'DOMContentLoaded',

    loadHocPhi
);

window.addEventListener('pageshow', function(event) {

    if (event.persisted) {

        loadHocPhi();
    }
});
