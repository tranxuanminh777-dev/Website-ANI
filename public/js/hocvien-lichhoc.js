
// ==========================================
// 1. KHAI BÁO BIẾN
// ==========================================

let danhSachLichHoc = [];

let danhSachLopHoc = [];

let dangTai = false;

let daTaiThanhCong = false;

let modalChiTiet;

let buoiDangXem = null;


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


function layThoiGianVietNam() {

    const parts = new Intl.DateTimeFormat(
        'en-CA',
        {
            timeZone: 'Asia/Ho_Chi_Minh',
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
            hourCycle: 'h23'
        }
    ).formatToParts(new Date());

    const layPhan = type =>

        parts.find(p => p.type === type).value;

    return {

        ngay:

            layPhan('year') + '-' +

            layPhan('month') + '-' +

            layPhan('day'),

        gio:

            layPhan('hour') + ':' +

            layPhan('minute')

    };
}


function ganGiaTri(id, giaTri) {

    document.getElementById(id).value =

        giaTri == null ||
        String(giaTri).trim() === ''

            ? 'Chưa cập nhật'

            : giaTri;
}


function themO(dong, noiDung) {

    const o = dong.insertCell();

    o.textContent = noiDung ?? '--';

    return o;
}


// ==========================================
// 4. XÁC ĐỊNH TRẠNG THÁI BUỔI HỌC
// ==========================================

function layTrangThaiBuoiHoc(
    lich,
    hienTai = layThoiGianVietNam()
) {

    const ngay = layNgayISO(lich.NgayHoc);

    const gioBatDau =
        dinhDangGio(lich.GioBatDau);

    const gioKetThuc =
        dinhDangGio(lich.GioKetThuc);

    if (
        !ngay ||
        gioBatDau === '--' ||
        gioKetThuc === '--'
    ) {

        return 'Chưa xác định';
    }

    if (ngay < hienTai.ngay) {

        return 'Đã kết thúc';
    }

    if (ngay > hienTai.ngay) {

        return 'Sắp diễn ra';
    }

    if (gioKetThuc <= hienTai.gio) {

        return 'Đã kết thúc';
    }

    if (gioBatDau <= hienTai.gio) {

        return 'Đang diễn ra';
    }

    return 'Hôm nay';
}


function taoBadgeTrangThai(trangThai) {

    const badge =
        document.createElement('span');

    badge.textContent = trangThai;

    switch (trangThai) {

        case 'Sắp diễn ra':

            badge.className = 'badge bg-primary';

            break;

        case 'Hôm nay':

            badge.className =
                'badge bg-warning text-dark';

            break;

        case 'Đang diễn ra':

            badge.className = 'badge bg-success';

            break;

        case 'Đã kết thúc':

            badge.className = 'badge bg-secondary';

            break;

        default:

            badge.className = 'badge bg-dark';
    }

    return badge;
}


// ==========================================
// 5. HIỂN THỊ THÔNG BÁO
// ==========================================

function hienThiLoi(id, noiDung) {

    const thongBao =
        document.getElementById(id);

    thongBao.textContent = noiDung;

    thongBao.classList.remove('d-none');
}


function anThongBao(id) {

    document.getElementById(id)
        .classList.add('d-none');
}


function hienThiDongThongBao(noiDung) {

    const tbody =
        document.getElementById('danhSachLichHoc');

    tbody.textContent = '';

    const dong = tbody.insertRow();

    const o = dong.insertCell();

    o.colSpan = 12;

    o.className =
        'text-center text-muted py-3';

    o.textContent = noiDung;
}


// ==========================================
// 6. HIỂN THỊ THỐNG KÊ
// ==========================================

function hienThiThongKe() {

    const hienTai = layThoiGianVietNam();

    const tongDaKetThuc =
        danhSachLichHoc.filter(lich =>

            layTrangThaiBuoiHoc(
                lich,
                hienTai
            ) === 'Đã kết thúc'

        ).length;

    const tongHomNay =
        danhSachLichHoc.filter(lich =>

            layNgayISO(lich.NgayHoc) ===
            hienTai.ngay

        ).length;

    const tongSapToi =
        danhSachLichHoc.filter(lich => {

            const trangThai =
                layTrangThaiBuoiHoc(
                    lich,
                    hienTai
                );

            return (

                trangThai === 'Sắp diễn ra' ||

                trangThai === 'Hôm nay'
            );

        }).length;

    document.getElementById('tongBuoiHoc')
        .textContent = danhSachLichHoc.length;

    document.getElementById('tongDaKetThuc')
        .textContent = tongDaKetThuc;

    document.getElementById('tongHomNay')
        .textContent = tongHomNay;

    document.getElementById('tongSapToi')
        .textContent = tongSapToi;
}


// ==========================================
// 7. TẠO DANH SÁCH LỚP ĐỂ LỌC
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

    const cacLop = new Map();

    danhSachLopHoc.forEach(lop => {

        cacLop.set(
            lop.MaLop,
            lop.TenLop
        );
    });

    cacLop.forEach((tenLop, maLop) => {

        const option =
            document.createElement('option');

        option.value = maLop;

        option.textContent =

            maLop + ' - ' + tenLop;

        select.appendChild(option);
    });

    if (cacLop.has(giaTriCu)) {

        select.value = giaTriCu;
    }
}


// ==========================================
// 8. SẮP XẾP LỊCH HỌC
// ==========================================

function sapXepLichHoc(danhSach) {

    const hienTai = layThoiGianVietNam();

    return [...danhSach].sort((a, b) => {

        const daKetThucA =

            layTrangThaiBuoiHoc(
                a,
                hienTai
            ) === 'Đã kết thúc';

        const daKetThucB =

            layTrangThaiBuoiHoc(
                b,
                hienTai
            ) === 'Đã kết thúc';

        // Ưu tiên các buổi chưa kết thúc

        if (daKetThucA !== daKetThucB) {

            return daKetThucA ? 1 : -1;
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

        // Buổi đã kết thúc: mới nhất trước

        return daKetThucA

            ? -soSanh

            : soSanh;
    });
}


// ==========================================
// 9. HIỂN THỊ DANH SÁCH LỊCH HỌC
// ==========================================

function hienThiDanhSach(danhSach) {

    const tbody =
        document.getElementById('danhSachLichHoc');

    tbody.textContent = '';

    document.getElementById('soKetQua')
        .textContent =

        'Hiển thị ' +

        danhSach.length +

        '/' +

        danhSachLichHoc.length +

        ' buổi học';

    if (danhSach.length === 0) {

        hienThiDongThongBao(

            danhSachLichHoc.length === 0

                ? 'Bạn chưa có lịch học.'

                : 'Không tìm thấy lịch học phù hợp!'
        );

        return;
    }

    const hienTai = layThoiGianVietNam();

    danhSach.forEach((lich, index) => {

        const dong = tbody.insertRow();

        themO(dong, index + 1);

        themO(dong, lich.MaLop);

        themO(dong, lich.TenLop);

        themO(
            dong,
            dinhDangNgay(lich.NgayHoc)
        );

        themO(
            dong,
            layThu(lich.NgayHoc)
        );

        themO(dong, lich.CaHoc);

        themO(
            dong,
            dinhDangGio(lich.GioBatDau)
        );

        themO(
            dong,
            dinhDangGio(lich.GioKetThuc)
        );

        themO(dong, lich.PhongHoc);

        themO(dong, lich.TenGiangVien);

        const trangThai =
            layTrangThaiBuoiHoc(
                lich,
                hienTai
            );

        const oTrangThai = dong.insertCell();

        oTrangThai.appendChild(
            taoBadgeTrangThai(trangThai)
        );

        // Nút xem chi tiết

        const oThaoTac = dong.insertCell();

        const button =
            document.createElement('button');

        button.type = 'button';

        button.className =
            'btn btn-primary btn-sm';

        button.textContent = 'Chi tiết';

        button.addEventListener(

            'click',

            () => xemChiTiet(lich)
        );

        oThaoTac.appendChild(button);
    });
}


// ==========================================
// 10. TÌM KIẾM VÀ LỌC LỊCH HỌC
// ==========================================

function locDanhSach() {

    if (dangTai || !daTaiThanhCong) {

        return;
    }

    anThongBao('thongBaoBoLoc');

    const tuKhoa = chuanHoaChuoi(

        document.getElementById('tuKhoa').value
    );

    const maLop =

        document.getElementById('locLop').value;

    const trangThai =

        document.getElementById('locTrangThai').value;

    const tuNgay =

        document.getElementById('tuNgay').value;

    const denNgay =

        document.getElementById('denNgay').value;

    if (
        tuNgay &&
        denNgay &&
        tuNgay > denNgay
    ) {

        hienThiLoi(

            'thongBaoBoLoc',

            'Từ ngày không được lớn hơn đến ngày!'
        );

        document.getElementById('soKetQua')
            .textContent = 'Khoảng thời gian không hợp lệ';

        hienThiDongThongBao(
            'Vui lòng kiểm tra lại khoảng thời gian.'
        );

        return;
    }

    const hienTai = layThoiGianVietNam();

    const ketQua = danhSachLichHoc.filter(lich => {

        const ngay = layNgayISO(lich.NgayHoc);

        const trangThaiBuoiHoc =

            layTrangThaiBuoiHoc(
                lich,
                hienTai
            );

        const dungTuKhoa = [

            lich.MaLop,

            lich.TenLop,

            lich.TenGiangVien,

            lich.PhongHoc

        ].some(giaTri =>

            chuanHoaChuoi(giaTri)
                .includes(tuKhoa)
        );

        const dungLop =

            maLop === '' ||

            lich.MaLop === maLop;

        let dungTrangThai = true;

        if (trangThai === 'Hôm nay') {

            dungTrangThai =

                ngay === hienTai.ngay;

        } else if (trangThai === 'Sắp diễn ra') {

            dungTrangThai =

                trangThaiBuoiHoc === 'Sắp diễn ra' ||

                trangThaiBuoiHoc === 'Hôm nay';

        } else if (trangThai !== '') {

            dungTrangThai =

                trangThaiBuoiHoc === trangThai;
        }

        const dungTuNgay =

            !tuNgay ||

            ngay >= tuNgay;

        const dungDenNgay =

            !denNgay ||

            ngay <= denNgay;

        return (

            dungTuKhoa &&

            dungLop &&

            dungTrangThai &&

            dungTuNgay &&

            dungDenNgay
        );
    });

    hienThiDanhSach(
        sapXepLichHoc(ketQua)
    );
}


// ==========================================
// 11. XÓA BỘ LỌC
// ==========================================

function xoaBoLoc() {

    [

        'tuKhoa',

        'locLop',

        'locTrangThai',

        'tuNgay',

        'denNgay'

    ].forEach(id => {

        document.getElementById(id).value = '';
    });

    anThongBao('thongBaoBoLoc');

    locDanhSach();
}


// ==========================================
// 12. TẢI DỮ LIỆU LỊCH HỌC
// ==========================================

async function taiLichHoc() {

    if (dangTai) {

        return;
    }

    dangTai = true;

    daTaiThanhCong = false;

    const cacBoLoc = [

        'tuKhoa',

        'locLop',

        'locTrangThai',

        'tuNgay',

        'denNgay',

        'btnXoaBoLoc'

    ];

    cacBoLoc.forEach(id => {

        document.getElementById(id)
            .disabled = true;
    });

    const btnLamMoi =
        document.getElementById('btnLamMoi');

    btnLamMoi.disabled = true;

    anThongBao('thongBao');

    anThongBao('thongBaoBoLoc');

    document.getElementById('soKetQua')
        .textContent = 'Đang tải dữ liệu...';

    hienThiDongThongBao(
        'Đang tải lịch học...'
    );

    try {

        const [lichHoc, lopHoc] =
            await Promise.all([

                goiAPI('/api/hv/lichhoc'),

                goiAPI('/api/hv/lophoc')

            ]);

        if (
            !Array.isArray(lichHoc) ||
            !Array.isArray(lopHoc)
        ) {

            throw new Error(
                'Dữ liệu lịch học không hợp lệ!'
            );
        }

        danhSachLichHoc = lichHoc;

        danhSachLopHoc = lopHoc;

        taoBoLocLopHoc();

        hienThiThongKe();

        daTaiThanhCong = true;

    } catch (error) {

        danhSachLichHoc = [];

        danhSachLopHoc = [];

        [

            'tongBuoiHoc',

            'tongDaKetThuc',

            'tongHomNay',

            'tongSapToi'

        ].forEach(id => {

            document.getElementById(id)
                .textContent = '--';
        });

        document.getElementById('soKetQua')
            .textContent = 'Không thể tải dữ liệu';

        hienThiLoi(

            'thongBao',

            error.message
        );

        hienThiDongThongBao(
            'Không thể tải lịch học!'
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
// 13. XEM CHI TIẾT BUỔI HỌC
// ==========================================

function xemChiTiet(lich) {

    buoiDangXem = lich;

    ganGiaTri(
        'ctMaLop',
        lich.MaLop
    );

    ganGiaTri(
        'ctTenLop',
        lich.TenLop
    );

    ganGiaTri(
        'ctNgayHoc',
        dinhDangNgay(lich.NgayHoc)
    );

    ganGiaTri(
        'ctThu',
        layThu(lich.NgayHoc)
    );

    ganGiaTri(
        'ctCaHoc',
        lich.CaHoc
    );

    ganGiaTri(
        'ctGioBatDau',
        dinhDangGio(lich.GioBatDau)
    );

    ganGiaTri(
        'ctGioKetThuc',
        dinhDangGio(lich.GioKetThuc)
    );

    ganGiaTri(
        'ctPhongHoc',
        lich.PhongHoc
    );

    ganGiaTri(
        'ctTenGV',
        lich.TenGiangVien
    );

    ganGiaTri(
        'ctTrangThai',
        layTrangThaiBuoiHoc(lich)
    );

    ganGiaTri(
        'ctTrangThaiLop',
        lich.TrangThai
    );

    modalChiTiet.show();
}


// ==========================================
// 14. CẬP NHẬT TRẠNG THÁI THEO THỜI GIAN
// ==========================================

function capNhatTrangThai() {

    if (dangTai || !daTaiThanhCong) {

        return;
    }

    hienThiThongKe();

    locDanhSach();

    if (buoiDangXem) {

        ganGiaTri(

            'ctTrangThai',

            layTrangThaiBuoiHoc(buoiDangXem)
        );
    }
}


// ==========================================
// 15. KHỞI TẠO TRANG
// ==========================================

document.addEventListener(

    'DOMContentLoaded',

    function () {

        const modalElement =
            document.getElementById('modalChiTiet');

        modalChiTiet =
            new bootstrap.Modal(modalElement);

        modalElement.addEventListener(

            'hidden.bs.modal',

            function () {

                buoiDangXem = null;
            }
        );

        document.getElementById('tuKhoa')
            .addEventListener(

                'input',

                locDanhSach
            );

        [

            'locLop',

            'locTrangThai',

            'tuNgay',

            'denNgay'

        ].forEach(id => {

            document.getElementById(id)
                .addEventListener(

                    'change',

                    locDanhSach
                );
        });

        document.getElementById('btnLamMoi')
            .addEventListener(

                'click',

                taiLichHoc
            );

        document.getElementById('btnXoaBoLoc')
            .addEventListener(

                'click',

                xoaBoLoc
            );

        taiLichHoc();

        // Cập nhật trạng thái mỗi 30 giây

        setInterval(

            capNhatTrangThai,

            30000
        );
    }
);


window.addEventListener(

    'pageshow',

    function (event) {

        if (event.persisted) {

            taiLichHoc();
        }
    }
);
