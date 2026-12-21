
// ==========================================
// 1. KHAI BÁO BIẾN
// ==========================================

let danhSachPhieuThu = [];

let dangTai = false;

let daTaiThanhCong = false;

let modalChiTiet;
let phieuThuDangXem = null;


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


function dinhDangTien(soTien) {

    if (
        soTien == null ||
        !Number.isFinite(Number(soTien))
    ) {

        return '--';
    }

    return new Intl.NumberFormat(

        'vi-VN',

        {
            style: 'currency',
            currency: 'VND',
            maximumFractionDigits: 0
        }

    ).format(Number(soTien));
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


function dinhDangPhanTram(tyLe) {

    return new Intl.NumberFormat(

        'vi-VN',

        {
            maximumFractionDigits: 2
        }

    ).format(tyLe) + '%';
}


function ganText(id, giaTri) {

    document.getElementById(id)
        .textContent = giaTri ?? '--';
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


function tinhTongTien(danhSach) {

    return danhSach.reduce(

        (tong, pt) =>

            tong + Number(pt.SoTien || 0),

        0
    );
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


function hienThiDongThongBao(noiDung) {

    const tbody =
        document.getElementById('danhSachPhieuThu');

    tbody.textContent = '';

    const dong = tbody.insertRow();

    const o = dong.insertCell();

    o.colSpan = 10;

    o.className =
        'text-center text-muted py-3';

    o.textContent = noiDung;
}


// ==========================================
// 5. TÍNH THỐNG KÊ THANH TOÁN
// ==========================================

function tinhThongKe() {

    const tongDaThanhToan =

        tinhTongTien(danhSachPhieuThu);

    const danhSachTienMat =

        danhSachPhieuThu.filter(pt =>

            pt.PhuongThuc === 'Tiền mặt'
        );

    const danhSachChuyenKhoan =

        danhSachPhieuThu.filter(pt =>

            pt.PhuongThuc === 'Chuyển khoản'
        );

    const danhSachKhac =

        danhSachPhieuThu.filter(pt =>

            ![
                'Tiền mặt',
                'Chuyển khoản'
            ].includes(pt.PhuongThuc)
        );

    return {

        TongDaThanhToan: tongDaThanhToan,

        TongPhieuThu: danhSachPhieuThu.length,

        TongTienMat:

            tinhTongTien(danhSachTienMat),

        TongChuyenKhoan:

            tinhTongTien(danhSachChuyenKhoan),

        TongKhac:

            tinhTongTien(danhSachKhac),

        SoPhieuTienMat:

            danhSachTienMat.length,

        SoPhieuChuyenKhoan:

            danhSachChuyenKhoan.length,

        SoPhieuKhac:

            danhSachKhac.length

    };
}


// ==========================================
// 6. HIỂN THỊ THỐNG KÊ TỔNG QUAN
// ==========================================

function hienThiThongKe(thongKe) {

    ganText(

        'tongDaThanhToan',

        dinhDangTien(
            thongKe.TongDaThanhToan
        )
    );

    ganText(

        'tongPhieuThu',

        thongKe.TongPhieuThu
    );

    ganText(

        'tongTienMat',

        dinhDangTien(
            thongKe.TongTienMat
        )
    );

    ganText(

        'tongChuyenKhoan',

        dinhDangTien(
            thongKe.TongChuyenKhoan
        )
    );
}


// ==========================================
// 7. HIỂN THỊ TỶ LỆ PHƯƠNG THỨC
// ==========================================

function capNhatProgress(id, tyLe) {

    const progress =
        document.getElementById(id);

    const giaTri = Math.min(

        100,

        Math.max(0, tyLe)
    );

    progress.style.width = giaTri + '%';

    progress.setAttribute(

        'aria-valuenow',

        giaTri.toFixed(2)
    );

    progress.textContent =

        giaTri >= 12

            ? dinhDangPhanTram(giaTri)

            : '';
}


function hienThiTyLe(thongKe) {

    const tong = thongKe.TongDaThanhToan;

    const tyLeTienMat = tong > 0

        ? thongKe.TongTienMat / tong * 100

        : 0;

    const tyLeChuyenKhoan = tong > 0

        ? thongKe.TongChuyenKhoan / tong * 100

        : 0;

    const tyLeKhac = tong > 0

        ? thongKe.TongKhac / tong * 100

        : 0;

    capNhatProgress(

        'progressTienMat',

        tyLeTienMat
    );

    capNhatProgress(

        'progressChuyenKhoan',

        tyLeChuyenKhoan
    );

    capNhatProgress(

        'progressKhac',

        tyLeKhac
    );

    ganText(

        'tyLeTienMat',

        tong > 0

            ? dinhDangPhanTram(tyLeTienMat) +

              ' (' +

              thongKe.SoPhieuTienMat +

              ' phiếu)'

            : '--'
    );

    ganText(

        'tyLeChuyenKhoan',

        tong > 0

            ? dinhDangPhanTram(tyLeChuyenKhoan) +

              ' (' +

              thongKe.SoPhieuChuyenKhoan +

              ' phiếu)'

            : '--'
    );

    ganText(

        'tyLeKhac',

        dinhDangPhanTram(tyLeKhac) +

        ' (' +

        thongKe.SoPhieuKhac +

        ' phiếu)'
    );

    document.getElementById('thongKeKhac')

        .classList.toggle(

            'd-none',

            thongKe.SoPhieuKhac === 0
        );

    ganText(

        'moTaThongKe',

        tong > 0

            ? 'Tỷ lệ được tính dựa trên tổng số tiền ' +

              'đã thanh toán theo từng phương thức.'

            : 'Bạn chưa có số tiền thanh toán được ghi nhận.'
    );
}


// ==========================================
// 8. TẠO BỘ LỌC LỚP HỌC
// ==========================================

function taoBoLocLop() {

    const select =
        document.getElementById('locLop');

    const giaTriCu = select.value;

    const cacLop = new Map();

    danhSachPhieuThu.forEach(pt => {

        if (pt.MaLop) {

            cacLop.set(

                pt.MaLop,

                pt.TenLop
            );
        }
    });

    select.textContent = '';

    const optionTatCa =
        document.createElement('option');

    optionTatCa.value = '';

    optionTatCa.textContent =
        'Tất cả lớp học';

    select.appendChild(optionTatCa);

    const danhSachLop =

        [...cacLop.entries()].sort(

            (a, b) => a[0].localeCompare(b[0])
        );

    danhSachLop.forEach(([maLop, tenLop]) => {

        const option =
            document.createElement('option');

        option.value = maLop;

        option.textContent =

            maLop + ' - ' + (tenLop || '');

        select.appendChild(option);
    });

    if (cacLop.has(giaTriCu)) {

        select.value = giaTriCu;
    }
}


// ==========================================
// 9. TẠO BADGE PHƯƠNG THỨC
// ==========================================

function taoPhuongThuc(phuongThuc) {

    const badge =
        document.createElement('span');

    badge.textContent =

        phuongThuc || 'Chưa xác định';

    if (phuongThuc === 'Tiền mặt') {

        badge.className =
            'badge bg-success';

    } else if (
        phuongThuc === 'Chuyển khoản'
    ) {

        badge.className =
            'badge bg-primary';

    } else {

        badge.className =
            'badge bg-secondary';
    }

    return badge;
}


// ==========================================
// 10. SẮP XẾP PHIẾU THU
// ==========================================

function sapXepPhieuThu(danhSach) {

    return [...danhSach].sort((a, b) => {

        return layNgayISO(b.NgayThanhToan)

            .localeCompare(
                layNgayISO(a.NgayThanhToan)
            )

            ||

            String(b.MaPhieuThu)

                .localeCompare(
                    String(a.MaPhieuThu),
                    undefined,
                    { numeric: true }
                );
    });
}


// ==========================================
// 11. HIỂN THỊ DANH SÁCH PHIẾU THU
// ==========================================

function hienThiDanhSach(danhSach) {

    const tbody =
        document.getElementById('danhSachPhieuThu');

    tbody.textContent = '';

    ganText(

        'soKetQua',

        'Hiển thị ' +

        danhSach.length +

        '/' +

        danhSachPhieuThu.length +

        ' phiếu thu'
    );

    ganText(

        'tongTienTheoLoc',

        dinhDangTien(
            tinhTongTien(danhSach)
        )
    );

    if (danhSach.length === 0) {

        hienThiDongThongBao(

            danhSachPhieuThu.length === 0

                ? 'Bạn chưa có lịch sử thanh toán.'

                : 'Không tìm thấy phiếu thu phù hợp!'
        );

        return;
    }

    danhSach.forEach((pt, index) => {

        const dong = tbody.insertRow();

        themO(dong, index + 1);

        themO(dong, pt.MaPhieuThu);

        themO(dong, pt.MaDK);

        themO(dong, pt.MaLop);

        themO(dong, pt.TenLop);

        themO(

            dong,

            dinhDangNgay(pt.NgayThanhToan)
        );

        const oSoTien = themO(

            dong,

            dinhDangTien(pt.SoTien)
        );

        oSoTien.className =
            'text-success fw-semibold';

        const oPhuongThuc = dong.insertCell();

        oPhuongThuc.appendChild(

            taoPhuongThuc(pt.PhuongThuc)
        );

        themO(dong, pt.TenNhanVien);

        const oThaoTac = dong.insertCell();

        const button =
            document.createElement('button');

        button.type = 'button';

        button.className =
            'btn btn-primary btn-sm';

        button.textContent = 'Chi tiết';

        button.addEventListener(

            'click',

            () => xemChiTiet(pt)
        );

        oThaoTac.appendChild(button);
        // Nút in phiếu thu trực tiếp
        const btnIn = document.createElement('button');

        btnIn.type = 'button';

        btnIn.className = 'btn btn-success btn-sm ms-1';

        btnIn.textContent = 'In phiếu thu';

        btnIn.title = 'In phiếu thu';

        btnIn.setAttribute('aria-label', 'In phiếu thu');

        btnIn.addEventListener('click', function () {

            phieuThuDangXem = pt;

            inPhieuThu();

        });

        oThaoTac.appendChild(btnIn);
    });
}


// ==========================================
// 12. TÌM KIẾM VÀ LỌC PHIẾU THU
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

    const phuongThuc =

        document.getElementById(
            'locPhuongThuc'
        ).value;

    const ketQua = danhSachPhieuThu.filter(pt => {

        const dungTuKhoa = [

            pt.MaPhieuThu,

            pt.MaDK,

            pt.MaLop,

            pt.TenLop

        ].some(giaTri =>

            chuanHoaChuoi(giaTri)
                .includes(tuKhoa)
        );

        const dungLop =

            maLop === '' ||

            pt.MaLop === maLop;

        let dungPhuongThuc = true;

        if (phuongThuc === 'Khac') {

            dungPhuongThuc =

                ![
                    'Tiền mặt',
                    'Chuyển khoản'
                ].includes(pt.PhuongThuc);

        } else if (phuongThuc !== '') {

            dungPhuongThuc =

                pt.PhuongThuc === phuongThuc;
        }

        return (

            dungTuKhoa &&

            dungLop &&

            dungPhuongThuc
        );
    });

    hienThiDanhSach(

        sapXepPhieuThu(ketQua)
    );
}


// ==========================================
// 13. XEM CHI TIẾT PHIẾU THU
// ==========================================

function xemChiTiet(pt) {
    phieuThuDangXem = pt;
    ganText(

        'tieuDeChiTiet',

        'Chi tiết phiếu thu - ' +

        pt.MaPhieuThu
    );

    ganGiaTri(

        'ctMaPhieuThu',

        pt.MaPhieuThu
    );

    ganGiaTri(

        'ctMaDK',

        pt.MaDK
    );

    ganGiaTri(

        'ctHocVien',

        document.getElementById('userName')
            .textContent.trim()
    );

    ganGiaTri(

        'ctMaLop',

        pt.MaLop
    );

    ganGiaTri(

        'ctTenLop',

        pt.TenLop
    );

    ganGiaTri(

        'ctNgayThanhToan',

        dinhDangNgay(pt.NgayThanhToan)
    );

    ganGiaTri(

        'ctPhuongThuc',

        pt.PhuongThuc
    );

    ganGiaTri(

        'ctNhanVien',

        pt.TenNhanVien
    );

    ganText(

        'ctSoTien',

        dinhDangTien(pt.SoTien)
    );

    modalChiTiet.show();
}


// ==========================================
// 14. TẢI DỮ LIỆU PHIẾU THU
// ==========================================

async function taiPhieuThu() {

    if (dangTai) {

        return;
    }

    dangTai = true;

    daTaiThanhCong = false;

    const btnLamMoi =
        document.getElementById('btnLamMoi');

    const cacBoLoc = [

        'tuKhoa',

        'locLop',

        'locPhuongThuc'

    ];

    btnLamMoi.disabled = true;

    cacBoLoc.forEach(id => {

        document.getElementById(id)
            .disabled = true;
    });

    anThongBao();

    ganText(

        'soKetQua',

        'Đang tải dữ liệu...'
    );

    ganText(

        'tongTienTheoLoc',

        '--'
    );

    hienThiDongThongBao(
        'Đang tải lịch sử thanh toán...'
    );

    try {

        const data = await goiAPI(

            '/api/hv/phieuthu'
        );

        if (!Array.isArray(data)) {

            throw new Error(

                'Dữ liệu phiếu thu không hợp lệ!'
            );
        }

        danhSachPhieuThu = data;

        const thongKe = tinhThongKe();

        hienThiThongKe(thongKe);

        hienThiTyLe(thongKe);

        taoBoLocLop();

        daTaiThanhCong = true;

    } catch (error) {

        danhSachPhieuThu = [];

        [

            'tongDaThanhToan',

            'tongPhieuThu',

            'tongTienMat',

            'tongChuyenKhoan',

            'tyLeTienMat',

            'tyLeChuyenKhoan',

            'tyLeKhac',

            'tongTienTheoLoc'

        ].forEach(id => {

            ganText(id, '--');
        });

        capNhatProgress('progressTienMat', 0);

        capNhatProgress('progressChuyenKhoan', 0);

        capNhatProgress('progressKhac', 0);

        document.getElementById('thongKeKhac')
            .classList.add('d-none');

        ganText(

            'moTaThongKe',

            'Không thể tải thống kê thanh toán.'
        );

        ganText(

            'soKetQua',

            'Không thể tải dữ liệu'
        );

        hienThiLoi(error.message);

        hienThiDongThongBao(

            'Không thể tải lịch sử thanh toán!'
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

        modalChiTiet = new bootstrap.Modal(

            document.getElementById(
                'modalChiTiet'
            )
        );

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

        document.getElementById('locPhuongThuc')
            .addEventListener(

                'change',

                locDanhSach
            );

        document.getElementById('btnLamMoi')
            .addEventListener(

                'click',

                taiPhieuThu
            );

        taiPhieuThu();
    }
);


window.addEventListener(

    'pageshow',

    function (event) {

        if (event.persisted) {

            taiPhieuThu();
        }
    }
);

// ==========================================
// 16. CHUYỂN SỐ TIỀN THÀNH CHỮ
// ==========================================

function docSoTienBangChu(soTien) {

    const chuSo = [
        'không', 'một', 'hai', 'ba', 'bốn',
        'năm', 'sáu', 'bảy', 'tám', 'chín'
    ];

    const donVi = [
        '', 'nghìn', 'triệu', 'tỷ',
        'nghìn tỷ', 'triệu tỷ'
    ];

    let so = Math.round(Number(soTien));

    if (!Number.isSafeInteger(so) || so < 0) {
        return 'Không xác định';
    }

    if (so === 0) {
        return 'Không đồng.';
    }

    function docBaSo(n, docDayDu) {

        const tram = Math.floor(n / 100);

        const chuc = Math.floor(n / 10) % 10;

        const dv = n % 10;

        const ketQua = [];

        if (tram > 0 || docDayDu) {

            ketQua.push(chuSo[tram] + ' trăm');
        }

        if (chuc > 1) {

            ketQua.push(chuSo[chuc] + ' mươi');

            if (dv === 1) {

                ketQua.push('mốt');

            } else if (dv === 5) {

                ketQua.push('lăm');

            } else if (dv > 0) {

                ketQua.push(chuSo[dv]);
            }

        } else if (chuc === 1) {

            ketQua.push('mười');

            if (dv === 5) {

                ketQua.push('lăm');

            } else if (dv > 0) {

                ketQua.push(chuSo[dv]);
            }

        } else if (dv > 0) {

            if (tram > 0 || docDayDu) {

                ketQua.push('lẻ');
            }

            ketQua.push(chuSo[dv]);
        }

        return ketQua.join(' ');
    }

    const cacNhom = [];

    while (so > 0) {

        cacNhom.push(so % 1000);

        so = Math.floor(so / 1000);
    }

    const ketQua = [];

    for (let i = cacNhom.length - 1; i >= 0; i--) {

        if (cacNhom[i] === 0) {
            continue;
        }

        ketQua.push(

            docBaSo(
                cacNhom[i],
                i < cacNhom.length - 1
            )

            + (donVi[i] ? ' ' + donVi[i] : '')
        );
    }

    const chu = ketQua.join(' ').trim();

    return chu.charAt(0).toUpperCase()

        + chu.slice(1)

        + ' đồng chẵn.';
}


// ==========================================
// 17. XỬ LÝ DỮ LIỆU AN TOÀN KHI IN
// ==========================================

function escapeHTML(giaTri) {

    return String(giaTri ?? 'Chưa cập nhật')

        .replace(/&/g, '&amp;')

        .replace(/</g, '&lt;')

        .replace(/>/g, '&gt;')

        .replace(/"/g, '&quot;')

        .replace(/'/g, '&#39;');
}


// ==========================================
// 18. IN PHIẾU THU HỌC PHÍ
// ==========================================

function inPhieuThu() {

    if (!phieuThuDangXem) {

        alert('Vui lòng chọn phiếu thu cần in!');

        return;
    }

    const pt = phieuThuDangXem;

    const tenHocVien =

        document.getElementById('userName')
            .textContent.trim()

        || 'Chưa cập nhật';

    const logoURL = new URL(

        'images/logo.webp',

        window.location.href

    ).href;

    const ngayIn = new Date().toLocaleString(

        'vi-VN',

        {
            timeZone: 'Asia/Ho_Chi_Minh'
        }
    );

    const cuaSoIn = window.open(

        '',

        '_blank',

        'width=900,height=1000'
    );

    if (!cuaSoIn) {

        alert(

            'Trình duyệt đang chặn cửa sổ in. ' +

            'Vui lòng cho phép cửa sổ bật lên!'
        );

        return;
    }

    cuaSoIn.document.open();

    cuaSoIn.document.write(`

<!DOCTYPE html>
<html lang="vi">

<head>

    <meta charset="UTF-8">

    <title>Phiếu thu ${escapeHTML(pt.MaPhieuThu)} - ANI</title>

    <style>

        @page {
            size: A4 portrait;
            margin: 15mm;
        }

        * {
            box-sizing: border-box;
        }

        body {
            font-family: Arial, sans-serif;
            background: #edf0f5;
            color: #243247;
            margin: 0;
            padding: 25px;
            font-size: 14px;
            line-height: 1.6;
        }

        .receipt {
            max-width: 760px;
            margin: auto;
            background: white;
            padding: 32px;
            border: 1px solid #dce1e8;
            border-radius: 8px;
            box-shadow: 0 5px 25px #00000012;
        }

        .header {
            display: flex;
            align-items: center;
            gap: 20px;
            padding-bottom: 20px;
            border-bottom: 3px solid #c6a052;
        }

        .logo {
            width: 90px;
            max-height: 100px;
            object-fit: contain;
        }

        .brand-name {
            font-size: 23px;
            font-weight: bold;
            color: #142b49;
            margin: 0;
        }

        .brand-subtitle {
            color: #64748b;
            font-size: 12px;
            margin: 2px 0;
            letter-spacing: 0.5px;
        }

        .receipt-title {
            text-align: center;
            margin: 24px 0 18px;
        }

        .receipt-title h1 {
            font-size: 28px;
            color: #142b49;
            letter-spacing: 1px;
            margin: 0;
        }

        .receipt-title p {
            color: #64748b;
            font-size: 12px;
            letter-spacing: 2px;
            margin: 5px 0 12px;
        }

        .status {
            display: inline-block;
            background: #e8f5ec;
            color: #198754;
            border: 1px solid #198754;
            border-radius: 5px;
            padding: 5px 15px;
            font-size: 11px;
            font-weight: bold;
        }

        .receipt-meta {
            display: flex;
            justify-content: space-between;
            background: #f3f5f8;
            border-radius: 5px;
            padding: 12px 16px;
            margin-bottom: 20px;
            gap: 15px;
        }

        .section-title {
            color: #142b49;
            font-size: 13px;
            font-weight: bold;
            border-bottom: 1px solid #dce1e8;
            padding-bottom: 8px;
            margin-top: 22px;
            margin-bottom: 12px;
            letter-spacing: 0.5px;
        }

        .info-grid {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 14px 20px;
        }

        .info-full {
            grid-column: 1 / -1;
        }

        .info-label {
            color: #64748b;
            font-size: 12px;
            margin-bottom: 3px;
        }

        .info-value {
            font-weight: 600;
            color: #243247;
            overflow-wrap: anywhere;
        }

        .amount-box {
            background: #142b49;
            color: white;
            padding: 22px;
            border-radius: 7px;
            text-align: center;
            margin-top: 24px;
            border: 1px solid #142b49;
        }

        .amount-label {
            color: #e5d0a4;
            font-size: 12px;
            letter-spacing: 1px;
        }

        .amount {
            font-size: 32px;
            font-weight: bold;
            margin: 5px 0;
        }

        .amount-words {
            font-style: italic;
            font-size: 13px;
        }

        .signatures {
            display: grid;
            grid-template-columns: 1fr 1fr;
            text-align: center;
            gap: 25px;
            margin: 30px 0 24px;
        }

        .signature-title {
            font-weight: bold;
            font-size: 14px;
        }

        .signature-note {
            color: #64748b;
            font-style: italic;
            font-size: 11px;
        }

        .signature-space {
            height: 65px;
        }

        .signature-name {
            font-weight: bold;
        }

        .footer {
            border-top: 2px solid #c6a052;
            padding-top: 12px;
            text-align: center;
        }

        .thank-you {
            font-style: italic;
            color: #142b49;
            font-size: 14px;
        }

        .footer-note {
            font-size: 11px;
            color: #64748b;
            margin: 5px 0;
        }

        .print-actions {
            display: flex;
            justify-content: center;
            gap: 12px;
            margin: 20px auto;
        }

        .print-button {
            border: none;
            border-radius: 5px;
            padding: 12px 24px;
            background: #198754;
            color: white;
            font-size: 14px;
            cursor: pointer;
        }

        .close-button {
            background: #64748b;
        }

        @media print {

            html, body {
                background: white;
                padding: 0;
                margin: 0;

                -webkit-print-color-adjust: exact;
                print-color-adjust: exact;
            }

            .receipt {
                max-width: none;
                padding: 0;
                border: none;
                border-radius: 0;
                box-shadow: none;
            }

            .print-actions {
                display: none !important;
            }

            .header,
            .amount-box,
            .signatures,
            .footer,
            .info-grid {
                break-inside: avoid;
            }

        }

    </style>

</head>

<body>

<div class="receipt">

    <!-- THÔNG TIN TRUNG TÂM -->

    <div class="header">

        <img class="logo"
             src="${escapeHTML(logoURL)}"
             alt="Logo ANI">

        <div>

            <h2 class="brand-name">
                ANI ENGLISH CENTER
            </h2>

            <p class="brand-subtitle">
                TRUNG TÂM ANH NGỮ ANI
            </p>

            <p class="brand-subtitle">
                HỆ THỐNG QUẢN LÝ HỌC PHÍ
            </p>

        </div>

    </div>

    <!-- TIÊU ĐỀ PHIẾU THU -->

    <div class="receipt-title">

        <h1>PHIẾU THU HỌC PHÍ</h1>

        <p>TUITION PAYMENT RECEIPT</p>

        <span class="status">
            ĐÃ GHI NHẬN THANH TOÁN
        </span>

    </div>

    <div class="receipt-meta">

        <div>
            Mã phiếu thu:
            <strong>
                ${escapeHTML(pt.MaPhieuThu)}
            </strong>
        </div>

        <div>
            Mã đăng ký:
            <strong>
                ${escapeHTML(pt.MaDK)}
            </strong>
        </div>

    </div>

    <!-- THÔNG TIN HỌC VIÊN -->

    <div class="section-title">

        01. THÔNG TIN HỌC VIÊN

    </div>

    <div class="info-grid">

        <div>

            <div class="info-label">
                Họ và tên học viên
            </div>

            <div class="info-value">
                ${escapeHTML(tenHocVien)}
            </div>

        </div>

        <div>

            <div class="info-label">
                Mã lớp học
            </div>

            <div class="info-value">
                ${escapeHTML(pt.MaLop)}
            </div>

        </div>

        <div class="info-full">

            <div class="info-label">
                Tên lớp học
            </div>

            <div class="info-value">
                ${escapeHTML(pt.TenLop)}
            </div>

        </div>

    </div>

    <!-- THÔNG TIN THANH TOÁN -->

    <div class="section-title">

        02. THÔNG TIN THANH TOÁN

    </div>

    <div class="info-grid">

        <div>

            <div class="info-label">
                Ngày thanh toán
            </div>

            <div class="info-value">
                ${escapeHTML(
                    dinhDangNgay(pt.NgayThanhToan)
                )}
            </div>

        </div>

        <div>

            <div class="info-label">
                Phương thức thanh toán
            </div>

            <div class="info-value">
                ${escapeHTML(pt.PhuongThuc)}
            </div>

        </div>

        <div class="info-full">

            <div class="info-label">
                Nội dung thu
            </div>

            <div class="info-value">
                Thanh toán học phí lớp
                ${escapeHTML(pt.TenLop)}
            </div>

        </div>

    </div>

    <!-- SỐ TIỀN -->

    <div class="amount-box">

        <div class="amount-label">

            TỔNG SỐ TIỀN ĐÃ THANH TOÁN

        </div>

        <div class="amount">

            ${escapeHTML(

                Number(pt.SoTien).toLocaleString('vi-VN')

            )} VNĐ

        </div>

        <div class="amount-words">

            ${escapeHTML(
                docSoTienBangChu(pt.SoTien)
            )}

        </div>

    </div>

    <!-- CHỮ KÝ -->

    <div class="signatures">

        <div>

            <div class="signature-title">
                Người nộp tiền
            </div>

            <div class="signature-note">
                (Ký, ghi rõ họ tên)
            </div>

            <div class="signature-space"></div>

            <div class="signature-name">
                ${escapeHTML(tenHocVien)}
            </div>

        </div>

        <div>

            <div class="signature-title">
                Nhân viên thu ngân
            </div>

            <div class="signature-note">
                (Ký, ghi rõ họ tên)
            </div>

            <div class="signature-space"></div>

            <div class="signature-name">
                ${escapeHTML(pt.TenNhanVien)}
            </div>

        </div>

    </div>

    <!-- CHÂN PHIẾU THU -->

    <div class="footer">

        <div class="thank-you">

            Thank you for choosing ANI English Center!

        </div>

        <p class="footer-note">

            Phiếu thu nội bộ được xuất từ hệ thống
            quản lý trung tâm ANI.

        </p>

        <p class="footer-note">

            Thời điểm xuất phiếu:
            ${escapeHTML(ngayIn)}

        </p>

    </div>

</div>

<!-- CÁC NÚT KHÔNG HIỂN THỊ KHI IN -->

<div class="print-actions">

    <button class="print-button"
            onclick="window.print()">

        In / Lưu PDF

    </button>

    <button class="print-button close-button"
            onclick="window.close()">

        Đóng

    </button>

</div>

</body>
</html>

    `);

    cuaSoIn.document.close();

    cuaSoIn.focus();
}


// ==========================================
// 19. GẮN SỰ KIỆN NÚT IN
// ==========================================

document.addEventListener(

    'DOMContentLoaded',

    function () {

        document.getElementById('btnInPhieuThu')

            .addEventListener(

                'click',

                inPhieuThu
            );
    }
);
