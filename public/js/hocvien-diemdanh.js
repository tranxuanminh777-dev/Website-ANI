
// ==========================================
// 1. KHAI BÁO BIẾN
// ==========================================

let danhSachDiemDanh = [];

let danhSachLopHoc = [];

let dangTai = false;

let daTaiThanhCong = false;


// ==========================================
// 2. HÀM GỌI API
// ==========================================

async function goiAPI(url) {

    const response = await fetch(url, {
        cache: 'no-store'
    });

    if (response.status === 401) {

        window.location.replace('/login.html');

        throw new Error(
            'Phiên đăng nhập đã hết hạn!'
        );
    }

    const data = await response.json();

    if (!response.ok) {

        throw new Error(
            data.message ||
            'Không thể tải dữ liệu!'
        );
    }

    return data;
}


// ==========================================
// 3. CÁC HÀM HỖ TRỢ
// ==========================================

function chuanHoaChuoi(chuoi) {

    return String(chuoi ?? '')

        .toLowerCase()

        .normalize('NFD')

        .replace(/[\u0300-\u036f]/g, '')

        .replace(/đ/g, 'd')

        .trim();
}


function layNgayISO(ngay) {

    return ngay

        ? String(ngay).substring(0, 10)

        : '';
}


function dinhDangNgay(ngay) {

    const p = layNgayISO(ngay).split('-');

    if (p.length !== 3) {

        return '--';
    }

    return p[2] + '/' + p[1] + '/' + p[0];
}


function dinhDangGio(gio) {

    if (!gio) {

        return '--';
    }

    const ketQua = String(gio).match(
        /(?:^|T)(\d{2}:\d{2})/
    );

    return ketQua ? ketQua[1] : '--';
}


function layThu(ngay) {

    const ngayISO = layNgayISO(ngay);

    if (!ngayISO) {

        return '--';
    }

    const date = new Date(
        ngayISO + 'T00:00:00Z'
    );

    if (isNaN(date.getTime())) {

        return '--';
    }

    const danhSachThu = [

        'Chủ nhật',
        'Thứ 2',
        'Thứ 3',
        'Thứ 4',
        'Thứ 5',
        'Thứ 6',
        'Thứ 7'

    ];

    return danhSachThu[date.getUTCDay()];
}


function dinhDangPhanTram(tyLe) {

    if (tyLe == null) {

        return '--';
    }

    return new Intl.NumberFormat(
        'vi-VN',
        {
            maximumFractionDigits: 2
        }
    ).format(Number(tyLe)) + '%';
}


function ganGiaTri(id, giaTri) {

    document.getElementById(id).textContent =
        giaTri ?? '--';
}


function themO(dong, noiDung) {

    const o = dong.insertCell();

    o.textContent = noiDung ?? '--';

    return o;
}


// ==========================================
// 4. HIỂN THỊ THÔNG BÁO
// ==========================================

function hienThiLoi(noiDung) {

    const thongBao =
        document.getElementById('thongBao');

    thongBao.textContent = noiDung;

    thongBao.classList.remove('d-none');
}


function anThongBao() {

    document.getElementById('thongBao')
        .classList.add('d-none');
}


function hienThiDongThongBao(
    id,
    soCot,
    noiDung
) {

    const tbody =
        document.getElementById(id);

    tbody.textContent = '';

    const dong = tbody.insertRow();

    const o = dong.insertCell();

    o.colSpan = soCot;

    o.className =
        'text-center text-muted py-3';

    o.textContent = noiDung;
}


// ==========================================
// 5. HIỂN THỊ THỐNG KÊ TỔNG QUAN
// ==========================================

function hienThiThongKe(thongKe) {

    ganGiaTri(

        'tongBuoiHoc',

        thongKe.TongBuoiHoc
    );

    ganGiaTri(

        'tongCoMat',

        thongKe.TongCoMat
    );

    ganGiaTri(

        'tongVang',

        thongKe.TongVang
    );

    ganGiaTri(

        'tyLeChuyenCan',

        dinhDangPhanTram(
            thongKe.TyLeChuyenCan
        )
    );
}


// ==========================================
// 6. TÍNH THỐNG KÊ THEO TỪNG LỚP
// ==========================================

function tinhThongKeTheoLop() {

    const cacLop = new Map();

    // Khởi tạo tất cả lớp đã đăng ký

    danhSachLopHoc.forEach(lop => {

        cacLop.set(lop.MaLop, {

            MaLop: lop.MaLop,

            TenLop: lop.TenLop,

            TongBuoiHoc: 0,

            CoMat: 0,

            Vang: 0,

            ChuaDiemDanh: 0,

            TyLeChuyenCan: null

        });
    });

    // Tổng hợp dữ liệu điểm danh

    danhSachDiemDanh.forEach(dd => {

        if (!cacLop.has(dd.MaLop)) {

            cacLop.set(dd.MaLop, {

                MaLop: dd.MaLop,

                TenLop: dd.TenLop,

                TongBuoiHoc: 0,

                CoMat: 0,

                Vang: 0,

                ChuaDiemDanh: 0,

                TyLeChuyenCan: null

            });
        }

        const lop = cacLop.get(dd.MaLop);

        lop.TongBuoiHoc++;

        if (dd.TrangThai === 'Có mặt') {

            lop.CoMat++;

        } else if (dd.TrangThai === 'Vắng') {

            lop.Vang++;

        } else if (
            dd.TrangThai === 'Chưa điểm danh'
        ) {

            lop.ChuaDiemDanh++;
        }
    });

    // Tính tỷ lệ chuyên cần

    cacLop.forEach(lop => {

        const tongDaDiemDanh =

            lop.CoMat + lop.Vang;

        lop.TyLeChuyenCan =

            tongDaDiemDanh > 0

                ? lop.CoMat /
                  tongDaDiemDanh * 100

                : null;
    });

    return [...cacLop.values()].sort(

        (a, b) => a.MaLop.localeCompare(b.MaLop)
    );
}


// ==========================================
// 7. TẠO THANH TỶ LỆ CHUYÊN CẦN
// ==========================================

function taoThanhChuyenCan(tyLe) {

    const container =
        document.createElement('div');

    container.style.minWidth = '130px';

    if (tyLe == null) {

        container.textContent =
            'Chưa có điểm danh';

        container.className =
            'text-muted small';

        return container;
    }

    const phanTram =
        Math.min(100, Math.max(0, Number(tyLe)));

    const text =
        document.createElement('div');

    text.className = 'mb-1 fw-semibold';

    text.textContent =
        dinhDangPhanTram(phanTram);

    const progress =
        document.createElement('div');

    progress.className = 'progress';

    progress.style.height = '8px';

    progress.setAttribute(
        'role',
        'progressbar'
    );

    progress.setAttribute(
        'aria-label',
        'Tỷ lệ chuyên cần'
    );

    progress.setAttribute(
        'aria-valuenow',
        phanTram.toFixed(2)
    );

    progress.setAttribute(
        'aria-valuemin',
        '0'
    );

    progress.setAttribute(
        'aria-valuemax',
        '100'
    );

    const progressBar =
        document.createElement('div');

    progressBar.className =
        'progress-bar bg-success';

    progressBar.style.width =
        phanTram + '%';

    progress.appendChild(progressBar);

    container.appendChild(text);

    container.appendChild(progress);

    return container;
}


// ==========================================
// 8. HIỂN THỊ THỐNG KÊ THEO LỚP
// ==========================================

function hienThiThongKeTheoLop() {

    const danhSach = tinhThongKeTheoLop();

    const tbody =
        document.getElementById('thongKeTheoLop');

    tbody.textContent = '';

    if (danhSach.length === 0) {

        hienThiDongThongBao(

            'thongKeTheoLop',

            7,

            'Bạn chưa đăng ký lớp học nào.'
        );

        return;
    }

    danhSach.forEach(lop => {

        const dong = tbody.insertRow();

        themO(dong, lop.MaLop);

        themO(dong, lop.TenLop);

        themO(dong, lop.TongBuoiHoc);

        const oCoMat =
            themO(dong, lop.CoMat);

        oCoMat.className =
            'text-success fw-semibold';

        const oVang =
            themO(dong, lop.Vang);

        oVang.className =
            'text-danger fw-semibold';

        themO(dong, lop.ChuaDiemDanh);

        const oTyLe = dong.insertCell();

        oTyLe.appendChild(

            taoThanhChuyenCan(
                lop.TyLeChuyenCan
            )
        );
    });
}


// ==========================================
// 9. TẠO BỘ LỌC LỚP HỌC
// ==========================================

function taoBoLocLopHoc() {

    const select =
        document.getElementById('locLop');

    const giaTriCu = select.value;

    select.textContent = '';

    const optionTatCa =
        document.createElement('option');

    optionTatCa.value = '';

    optionTatCa.textContent =
        'Tất cả lớp học';

    select.appendChild(optionTatCa);

    const danhSach = tinhThongKeTheoLop();

    danhSach.forEach(lop => {

        const option =
            document.createElement('option');

        option.value = lop.MaLop;

        option.textContent =

            lop.MaLop + ' - ' + lop.TenLop;

        select.appendChild(option);
    });

    if (
        danhSach.some(
            lop => lop.MaLop === giaTriCu
        )
    ) {

        select.value = giaTriCu;
    }
}


// ==========================================
// 10. TẠO TRẠNG THÁI ĐIỂM DANH
// ==========================================

function taoTrangThai(trangThai) {

    const badge =
        document.createElement('span');

    badge.textContent =

        trangThai || 'Chưa xác định';

    switch (trangThai) {

        case 'Có mặt':

            badge.className =
                'badge bg-success';

            break;

        case 'Vắng':

            badge.className =
                'badge bg-danger';

            break;

        case 'Chưa điểm danh':

            badge.className =
                'badge bg-warning text-dark';

            break;

        case 'Đang diễn ra':

            badge.className =
                'badge bg-info text-dark';

            break;

        case 'Chưa diễn ra':

            badge.className =
                'badge bg-secondary';

            break;

        default:

            badge.className =
                'badge bg-dark';
    }

    return badge;
}


// ==========================================
// 11. SẮP XẾP LỊCH SỬ ĐIỂM DANH
// ==========================================

function sapXepDiemDanh(danhSach) {

    return [...danhSach].sort((a, b) => {

        const chuaDienRaA =

            a.TrangThai === 'Chưa diễn ra';

        const chuaDienRaB =

            b.TrangThai === 'Chưa diễn ra';

        // Đưa các buổi chưa diễn ra xuống cuối

        if (chuaDienRaA !== chuaDienRaB) {

            return chuaDienRaA ? 1 : -1;
        }

        const ngayA = layNgayISO(a.NgayHoc);

        const ngayB = layNgayISO(b.NgayHoc);

        const soSanh =

            ngayA.localeCompare(ngayB) ||

            dinhDangGio(a.GioBatDau)
                .localeCompare(
                    dinhDangGio(b.GioBatDau)
                ) ||

            String(a.MaCTLH)
                .localeCompare(String(b.MaCTLH));

        return chuaDienRaA

            ? soSanh

            : -soSanh;
    });
}


// ==========================================
// 12. HIỂN THỊ LỊCH SỬ ĐIỂM DANH
// ==========================================

function hienThiDanhSach(danhSach) {

    const tbody =
        document.getElementById('danhSachDiemDanh');

    tbody.textContent = '';

    ganGiaTri(

        'soKetQua',

        'Hiển thị ' +

        danhSach.length +

        '/' +

        danhSachDiemDanh.length +

        ' buổi học'
    );

    if (danhSach.length === 0) {

        hienThiDongThongBao(

            'danhSachDiemDanh',

            9,

            danhSachDiemDanh.length === 0

                ? 'Bạn chưa có dữ liệu điểm danh.'

                : 'Không tìm thấy buổi học phù hợp!'
        );

        return;
    }

    danhSach.forEach((dd, index) => {

        const dong = tbody.insertRow();

        themO(dong, index + 1);

        themO(dong, dd.MaLop);

        themO(dong, dd.TenLop);

        themO(

            dong,

            dinhDangNgay(dd.NgayHoc)
        );

        themO(

            dong,

            layThu(dd.NgayHoc)
        );

        themO(

            dong,

            dinhDangGio(dd.GioBatDau)
        );

        themO(

            dong,

            dinhDangGio(dd.GioKetThuc)
        );

        themO(dong, dd.PhongHoc);

        const oTrangThai = dong.insertCell();

        oTrangThai.appendChild(

            taoTrangThai(dd.TrangThai)
        );
    });
}


// ==========================================
// 13. TÌM KIẾM VÀ LỌC ĐIỂM DANH
// ==========================================

function locDanhSach() {

    if (dangTai || !daTaiThanhCong) {

        return;
    }

    const tuKhoa = chuanHoaChuoi(

        document.getElementById('tuKhoa').value
    );

    const maLop =

        document.getElementById('locLop').value;

    const trangThai =

        document.getElementById('locTrangThai').value;

    const ketQua = danhSachDiemDanh.filter(dd => {

        const dungTuKhoa =

            chuanHoaChuoi(dd.MaLop)
                .includes(tuKhoa)

            ||

            chuanHoaChuoi(dd.TenLop)
                .includes(tuKhoa);

        const dungLop =

            maLop === '' ||

            dd.MaLop === maLop;

        const dungTrangThai =

            trangThai === '' ||

            dd.TrangThai === trangThai;

        return (

            dungTuKhoa &&

            dungLop &&

            dungTrangThai
        );
    });

    hienThiDanhSach(

        sapXepDiemDanh(ketQua)
    );
}


// ==========================================
// 14. TẢI DỮ LIỆU ĐIỂM DANH
// ==========================================

async function taiDiemDanh() {

    if (dangTai) {

        return;
    }

    dangTai = true;

    daTaiThanhCong = false;

    const cacBoLoc = [

        'tuKhoa',

        'locLop',

        'locTrangThai'

    ];

    cacBoLoc.forEach(id => {

        document.getElementById(id)
            .disabled = true;
    });

    const btnLamMoi =
        document.getElementById('btnLamMoi');

    btnLamMoi.disabled = true;

    anThongBao();

    ganGiaTri(

        'soKetQua',

        'Đang tải dữ liệu...'
    );

    hienThiDongThongBao(

        'thongKeTheoLop',

        7,

        'Đang tải thống kê...'
    );

    hienThiDongThongBao(

        'danhSachDiemDanh',

        9,

        'Đang tải lịch sử điểm danh...'
    );

    try {

        const [data, lopHoc] =
            await Promise.all([

                goiAPI('/api/hv/diemdanh'),

                goiAPI('/api/hv/lophoc')

            ]);

        if (
            !data ||
            !data.thongKe ||
            !Array.isArray(data.danhSach) ||
            !Array.isArray(lopHoc)
        ) {

            throw new Error(
                'Dữ liệu điểm danh không hợp lệ!'
            );
        }

        danhSachDiemDanh = data.danhSach;

        danhSachLopHoc = lopHoc;

        hienThiThongKe(data.thongKe);

        hienThiThongKeTheoLop();

        taoBoLocLopHoc();

        daTaiThanhCong = true;

    } catch (error) {

        danhSachDiemDanh = [];

        danhSachLopHoc = [];

        [

            'tongBuoiHoc',

            'tongCoMat',

            'tongVang',

            'tyLeChuyenCan'

        ].forEach(id => {

            ganGiaTri(id, '--');
        });

        ganGiaTri(

            'soKetQua',

            'Không thể tải dữ liệu'
        );

        hienThiLoi(error.message);

        hienThiDongThongBao(

            'thongKeTheoLop',

            7,

            'Không thể tải thống kê!'
        );

        hienThiDongThongBao(

            'danhSachDiemDanh',

            9,

            'Không thể tải lịch sử điểm danh!'
        );

        console.error(error);

    } finally {

        dangTai = false;

        btnLamMoi.disabled = false;

        cacBoLoc.forEach(id => {

            document.getElementById(id)
                .disabled = !daTaiThanhCong;
        });
    }

    if (daTaiThanhCong) {

        locDanhSach();
    }
}


// ==========================================
// 15. KHỞI TẠO TRANG
// ==========================================

document.addEventListener(

    'DOMContentLoaded',

    function () {

        document.getElementById('tuKhoa')
            .addEventListener(

                'input',

                locDanhSach
            );

        document.getElementById('locLop')
            .addEventListener(

                'change',

                locDanhSach
            );

        document.getElementById('locTrangThai')
            .addEventListener(

                'change',

                locDanhSach
            );

        document.getElementById('btnLamMoi')
            .addEventListener(

                'click',

                taiDiemDanh
            );

        taiDiemDanh();
    }
);


window.addEventListener(

    'pageshow',

    function (event) {

        if (event.persisted) {

            taiDiemDanh();
        }
    }
);
