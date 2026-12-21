
// ==========================================
// 1. KHAI BÁO BIẾN
// ==========================================

let danhSachKetQua = [];

let dangTai = false;

let daTaiThanhCong = false;

let modalChiTiet;

let ketQuaDangXem = null;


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


function dinhDangNgay(ngay) {

    if (!ngay) {

        return '--';
    }

    const p = String(ngay)
        .substring(0, 10)
        .split('-');

    if (p.length !== 3) {

        return '--';
    }

    return p[2] + '/' + p[1] + '/' + p[0];
}


function dinhDangDiem(diem) {

    if (
        diem == null ||
        diem === '' ||
        !Number.isFinite(Number(diem))
    ) {

        return '--';
    }

    return Number(diem).toLocaleString(

        'vi-VN',

        {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        }
    );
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
        document.getElementById('danhSachKetQua');

    tbody.textContent = '';

    const dong = tbody.insertRow();

    const o = dong.insertCell();

    o.colSpan = 9;

    o.className =
        'text-center text-muted py-3';

    o.textContent = noiDung;
}


// ==========================================
// 5. HIỂN THỊ THỐNG KÊ
// ==========================================

function hienThiThongKe(thongKe) {

    ganText(

        'tongLopHoc',

        thongKe.TongLopHoc
    );

    ganText(

        'tongDaCoKetQua',

        thongKe.TongDaCoKetQua
    );

    ganText(

        'tongChuaCoKetQua',

        thongKe.TongChuaCoKetQua
    );

    ganText(

        'diemTrungBinh',

        thongKe.DiemTrungBinh == null

            ? '--'

            : dinhDangDiem(
                thongKe.DiemTrungBinh
            ) + ' / 10'
    );

    ganText(

        'tongDat',

        thongKe.TongDat
    );

    ganText(

        'tongChuaDat',

        thongKe.TongChuaDat
    );

    ganText(

        'tongChoKetQua',

        thongKe.TongChuaCoKetQua
    );
}


// ==========================================
// 6. HIỂN THỊ BIỂU ĐỒ KẾT QUẢ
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

            ? giaTri.toLocaleString(

                'vi-VN',

                {
                    maximumFractionDigits: 1
                }

            ) + '%'

            : '';
}


function hienThiBieuDo(thongKe) {

    const tong =
        Number(thongKe.TongLopHoc || 0);

    const dat =
        Number(thongKe.TongDat || 0);

    const chuaDat =
        Number(thongKe.TongChuaDat || 0);

    const choKetQua =
        Number(thongKe.TongChuaCoKetQua || 0);

    const daCoKetQua =
        Number(thongKe.TongDaCoKetQua || 0);

    const tyLeDat = tong > 0

        ? dat / tong * 100

        : 0;

    const tyLeChuaDat = tong > 0

        ? chuaDat / tong * 100

        : 0;

    const tyLeChoKetQua = tong > 0

        ? choKetQua / tong * 100

        : 0;

    capNhatProgress(

        'progressDat',

        tyLeDat
    );

    capNhatProgress(

        'progressChuaDat',

        tyLeChuaDat
    );

    capNhatProgress(

        'progressChoKetQua',

        tyLeChoKetQua
    );

    if (tong === 0) {

        ganText(

            'moTaThongKe',

            'Bạn chưa đăng ký lớp học nào.'
        );

        return;
    }

    if (daCoKetQua === 0) {

        ganText(

            'moTaThongKe',

            'Các lớp của bạn chưa có kết quả học tập.'
        );

        return;
    }

    ganText(

        'moTaThongKe',

        'Đã có kết quả ' +

        daCoKetQua +

        '/' +

        tong +

        ' lớp học. Trong đó có ' +

        dat +

        ' lớp đạt và ' +

        chuaDat +

        ' lớp chưa đạt.'
    );
}


// ==========================================
// 7. TẠO BADGE KẾT QUẢ
// ==========================================

function layMauKetQua(ketQua) {

    if (ketQua === 'Đạt') {

        return 'bg-success';
    }

    if (ketQua === 'Chưa đạt') {

        return 'bg-danger';
    }

    return 'bg-secondary';
}


function taoBadgeKetQua(ketQua) {

    const badge =
        document.createElement('span');

    badge.className =

        'badge ' + layMauKetQua(ketQua);

    badge.textContent =

        ketQua || 'Chưa có kết quả';

    return badge;
}


// ==========================================
// 8. SẮP XẾP KẾT QUẢ
// ==========================================

function sapXepKetQua(danhSach) {

    return [...danhSach].sort((a, b) => {

        const aCoDiem = a.Diem != null;

        const bCoDiem = b.Diem != null;

        if (aCoDiem !== bCoDiem) {

            return aCoDiem ? -1 : 1;
        }

        const ngayA = String(
            a.NgayKetThuc ?? ''
        ).substring(0, 10);

        const ngayB = String(
            b.NgayKetThuc ?? ''
        ).substring(0, 10);

        return ngayB.localeCompare(ngayA)

            ||

            String(a.MaLop)
                .localeCompare(String(b.MaLop));
    });
}


// ==========================================
// 9. HIỂN THỊ DANH SÁCH KẾT QUẢ
// ==========================================

function hienThiDanhSach(danhSach) {

    const tbody =
        document.getElementById('danhSachKetQua');

    tbody.textContent = '';

    ganText(

        'soKetQua',

        'Hiển thị ' +

        danhSach.length +

        '/' +

        danhSachKetQua.length +

        ' lớp học'
    );

    if (danhSach.length === 0) {

        hienThiDongThongBao(

            danhSachKetQua.length === 0

                ? 'Bạn chưa đăng ký lớp học nào.'

                : 'Không tìm thấy kết quả phù hợp!'
        );

        return;
    }

    danhSach.forEach((kq, index) => {

        const dong = tbody.insertRow();

        themO(dong, index + 1);

        themO(dong, kq.MaLop);

        themO(dong, kq.TenLop);

        themO(dong, kq.TenGiangVien);

        themO(

            dong,

            dinhDangNgay(kq.NgayKetThuc)
        );

        const oDiem = themO(

            dong,

            dinhDangDiem(kq.Diem)
        );

        if (kq.KetQua === 'Đạt') {

            oDiem.className =
                'text-success fw-bold';

        } else if (kq.KetQua === 'Chưa đạt') {

            oDiem.className =
                'text-danger fw-bold';

        } else {

            oDiem.className =
                'text-muted';
        }

        const nhanXet = String(
            kq.NhanXet ?? ''
        ).trim();

        const oNhanXet = themO(

            dong,

            nhanXet.length > 70

                ? nhanXet.substring(0, 70) + '...'

                : nhanXet || '--'
        );

        oNhanXet.style.minWidth = '180px';

        oNhanXet.title = nhanXet;

        const oKetQua = dong.insertCell();

        oKetQua.appendChild(

            taoBadgeKetQua(kq.KetQua)
        );

        const oThaoTac = dong.insertCell();

        const button =
            document.createElement('button');

        button.type = 'button';

        button.className =
            'btn btn-primary btn-sm';

        button.textContent = 'Chi tiết';

        button.addEventListener(

            'click',

            () => xemChiTiet(kq)
        );

        oThaoTac.appendChild(button);
        // Nút in kết quả học tập trực tiếp
        if (coKetQuaDeIn(kq)) {

            const btnIn = document.createElement('button');

            btnIn.type = 'button';

            btnIn.className = 'btn btn-success btn-sm ms-1';

            btnIn.textContent = 'In';

            btnIn.title = 'In kết quả học tập';

            btnIn.setAttribute(
                'aria-label',
                'In kết quả học tập'
            );

            btnIn.addEventListener('click', function () {

                ketQuaDangXem = kq;

                inKetQuaHocTap();

            });

            oThaoTac.appendChild(btnIn);

        }
    });
}


// ==========================================
// 10. TÌM KIẾM VÀ LỌC KẾT QUẢ
// ==========================================

function locDanhSach() {

    if (dangTai || !daTaiThanhCong) {

        return;
    }

    const tuKhoa = chuanHoaChuoi(

        document.getElementById('tuKhoa').value
    );

    const ketQua =

        document.getElementById('locKetQua').value;

    const danhSachLoc = danhSachKetQua.filter(kq => {

        const dungTuKhoa = [

            kq.MaLop,

            kq.TenLop,

            kq.TenGiangVien

        ].some(giaTri =>

            chuanHoaChuoi(giaTri)
                .includes(tuKhoa)
        );

        const dungKetQua =

            ketQua === '' ||

            kq.KetQua === ketQua;

        return dungTuKhoa && dungKetQua;
    });

    hienThiDanhSach(

        sapXepKetQua(danhSachLoc)
    );
}


// ==========================================
// 11. XEM CHI TIẾT KẾT QUẢ
// ==========================================

function xemChiTiet(kq) {
ketQuaDangXem = kq;

document.getElementById('btnInKetQua').disabled =
    !coKetQuaDeIn(kq);

    ganText(

        'tieuDeChiTiet',

        'Chi tiết kết quả - ' + kq.MaLop
    );

    ganGiaTri(

        'ctHocVien',

        document.getElementById('userName')
            .textContent.trim()
    );

    ganGiaTri(

        'ctMaLop',

        kq.MaLop
    );

    ganGiaTri(

        'ctTenLop',

        kq.TenLop
    );

    ganGiaTri(

        'ctGiangVien',

        kq.TenGiangVien
    );

    ganGiaTri(

        'ctNgayBatDau',

        dinhDangNgay(kq.NgayBatDau)
    );

    ganGiaTri(

        'ctNgayKetThuc',

        dinhDangNgay(kq.NgayKetThuc)
    );

    ganGiaTri(

        'ctTrangThaiLop',

        kq.TrangThaiLop
    );

    const diem =
        document.getElementById('ctDiem');

    diem.textContent = dinhDangDiem(kq.Diem);

    diem.className = 'display-4 fw-bold mb-2';

    const ketQua =
        document.getElementById('ctKetQua');

    ketQua.className =

        'badge fs-6 ' +

        layMauKetQua(kq.KetQua);

    ketQua.textContent =

        kq.KetQua || 'Chưa có kết quả';

    const thongBao =
        document.getElementById('ctThongBao');

    thongBao.className = 'alert mt-4 mb-0';

    if (kq.KetQua === 'Đạt') {

        diem.classList.add('text-success');

        thongBao.classList.add('alert-success');

        thongBao.textContent =

            'Bạn đã đạt yêu cầu đánh giá ' +

            'kết quả học tập của lớp này.';

    } else if (kq.KetQua === 'Chưa đạt') {

        diem.classList.add('text-danger');

        thongBao.classList.add('alert-warning');

        thongBao.textContent =

            'Bạn có thể trao đổi với giảng viên ' +

            'để được hướng dẫn củng cố kiến thức ' +

            'và cải thiện kết quả học tập.';

    } else {

        diem.classList.add('text-secondary');

        thongBao.classList.add('alert-info');

        thongBao.textContent =

            'Giảng viên chưa cập nhật kết quả ' +

            'học tập của lớp này.';
    }

    document.getElementById('ctNhanXet').value =

        kq.Diem == null

            ? 'Chưa có kết quả học tập.'

            : String(kq.NhanXet ?? '').trim()

                || 'Giảng viên chưa có nhận xét.';

    modalChiTiet.show();
}


// ==========================================
// 12. TẢI DỮ LIỆU KẾT QUẢ HỌC TẬP
// ==========================================

async function taiKetQua() {

    if (dangTai) {

        return;
    }

    dangTai = true;

    daTaiThanhCong = false;

    const btnLamMoi =
        document.getElementById('btnLamMoi');

    const tuKhoa =
        document.getElementById('tuKhoa');

    const locKetQua =
        document.getElementById('locKetQua');

    btnLamMoi.disabled = true;

    tuKhoa.disabled = true;

    locKetQua.disabled = true;

    anThongBao();

    ganText(

        'soKetQua',

        'Đang tải dữ liệu...'
    );

    hienThiDongThongBao(

        'Đang tải kết quả học tập...'
    );

    try {

        const data = await goiAPI(

            '/api/hv/ketquahoctap'
        );

        if (
            !data ||
            !data.thongKe ||
            !Array.isArray(data.danhSach)
        ) {

            throw new Error(

                'Dữ liệu kết quả học tập không hợp lệ!'
            );
        }

        danhSachKetQua = data.danhSach;

        hienThiThongKe(data.thongKe);

        hienThiBieuDo(data.thongKe);

        daTaiThanhCong = true;

    } catch (error) {

        danhSachKetQua = [];

        [

            'tongLopHoc',

            'tongDaCoKetQua',

            'tongChuaCoKetQua',

            'diemTrungBinh',

            'tongDat',

            'tongChuaDat',

            'tongChoKetQua'

        ].forEach(id => {

            ganText(id, '--');
        });

        capNhatProgress('progressDat', 0);

        capNhatProgress('progressChuaDat', 0);

        capNhatProgress('progressChoKetQua', 0);

        ganText(

            'moTaThongKe',

            'Không thể tải thống kê kết quả học tập.'
        );

        ganText(

            'soKetQua',

            'Không thể tải dữ liệu'
        );

        hienThiLoi(error.message);

        hienThiDongThongBao(

            'Không thể tải kết quả học tập!'
        );

        console.error(error);

    } finally {

        dangTai = false;

        btnLamMoi.disabled = false;

        tuKhoa.disabled = !daTaiThanhCong;

        locKetQua.disabled = !daTaiThanhCong;
    }

    if (daTaiThanhCong) {

        locDanhSach();
    }
}


// ==========================================
// 13. KHỞI TẠO TRANG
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

        document.getElementById('locKetQua')
            .addEventListener(

                'change',

                locDanhSach
            );

        document.getElementById('btnLamMoi')
            .addEventListener(

                'click',

                taiKetQua
            );

        taiKetQua();
    }
);


window.addEventListener(

    'pageshow',

    function (event) {

        if (event.persisted) {

            taiKetQua();
        }
    }
);
// ==========================================
// 14. KIỂM TRA KẾT QUẢ ĐƯỢC PHÉP IN
// ==========================================

function coKetQuaDeIn(kq) {

    return kq &&
        kq.Diem != null &&
        String(kq.Diem).trim() !== '' &&
        Number.isFinite(Number(kq.Diem)) &&
        Number(kq.Diem) >= 0 &&
        Number(kq.Diem) <= 10;

}


// ==========================================
// 15. XỬ LÝ DỮ LIỆU AN TOÀN KHI IN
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
// 16. IN KẾT QUẢ HỌC TẬP
// ==========================================

function inKetQuaHocTap() {

    const kq = ketQuaDangXem;

    if (!coKetQuaDeIn(kq)) {

        alert('Lớp học chưa có kết quả để in!');

        return;

    }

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

    const ketQua = kq.KetQua ||

        (Number(kq.Diem) >= 5
            ? 'Đạt'
            : 'Chưa đạt');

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

    <title>Kết quả học tập - ANI</title>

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
            line-height: 1.5;
        }

        .report {
            max-width: 760px;
            margin: auto;
            background: white;
            padding: 30px;
            border: 1px solid #dce1e8;
            border-radius: 8px;
            box-shadow: 0 5px 25px #00000012;
        }

        .header {
            display: flex;
            align-items: center;
            gap: 20px;
            padding-bottom: 18px;
            border-bottom: 3px solid #c6a052;
        }

        .logo {
            width: 85px;
            max-height: 95px;
            object-fit: contain;
        }

        .brand-name {
            font-size: 23px;
            font-weight: bold;
            color: #142b49;
            margin: 0;
        }

        .subtitle {
            color: #64748b;
            font-size: 12px;
            margin: 3px 0;
        }

        .report-title {
            text-align: center;
            margin: 22px 0;
        }

        .report-title h1 {
            color: #142b49;
            font-size: 27px;
            margin: 0;
        }

        .report-title p {
            font-size: 12px;
            color: #64748b;
            letter-spacing: 2px;
            margin: 5px 0;
        }

        .section-title {
            font-size: 13px;
            font-weight: bold;
            color: #142b49;
            border-bottom: 1px solid #dce1e8;
            padding-bottom: 8px;
            margin: 20px 0 12px;
        }

        .info-grid {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 12px 20px;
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
            overflow-wrap: anywhere;
        }

        .score-box {
            background: #142b49;
            color: white;
            text-align: center;
            padding: 18px;
            border-radius: 7px;
            margin-top: 15px;
        }

        .score-label {
            font-size: 12px;
            color: #e5d0a4;
            letter-spacing: 1px;
        }

        .score {
            font-size: 42px;
            font-weight: bold;
            margin: 5px 0;
        }

        .result {
            font-size: 17px;
            font-weight: bold;
        }

        .comment {
            padding: 14px;
            border: 1px solid #dce1e8;
            background: #f8fafc;
            border-radius: 6px;
            white-space: pre-wrap;
            overflow-wrap: anywhere;
        }

        .signatures {
            display: grid;
            grid-template-columns: 1fr 1fr;
            text-align: center;
            gap: 20px;
            margin: 25px 0;
        }

        .signature-title {
            font-weight: bold;
        }

        .signature-note {
            font-size: 11px;
            font-style: italic;
            color: #64748b;
        }

        .signature-space {
            height: 60px;
        }

        .footer {
            border-top: 2px solid #c6a052;
            padding-top: 10px;
            text-align: center;
            color: #64748b;
            font-size: 11px;
        }

        .footer p {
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
            border-radius: 6px;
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

            .report {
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
            .info-grid,
            .score-box,
            .signatures,
            .footer {
                break-inside: avoid;
            }

        }

    </style>

</head>

<body>

<div class="report">

    <!-- THÔNG TIN TRUNG TÂM -->

    <div class="header">

        <img class="logo"
             src="${escapeHTML(logoURL)}"
             alt="Logo ANI">

        <div>

            <h2 class="brand-name">
                ANI ENGLISH CENTER
            </h2>

            <p class="subtitle">
                TRUNG TÂM ANH NGỮ ANI
            </p>

            <p class="subtitle">
                HỆ THỐNG QUẢN LÝ ĐÀO TẠO
            </p>

        </div>

    </div>

    <!-- TIÊU ĐỀ -->

    <div class="report-title">

        <h1>PHIẾU KẾT QUẢ HỌC TẬP</h1>

        <p>ACADEMIC RESULT REPORT</p>

    </div>

    <!-- THÔNG TIN HỌC VIÊN -->

    <div class="section-title">

        01. THÔNG TIN HỌC VIÊN VÀ LỚP HỌC

    </div>

    <div class="info-grid">

        <div class="info-full">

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
                ${escapeHTML(kq.MaLop)}
            </div>

        </div>

        <div>

            <div class="info-label">
                Tên lớp học
            </div>

            <div class="info-value">
                ${escapeHTML(kq.TenLop)}
            </div>

        </div>

        <div class="info-full">

            <div class="info-label">
                Giảng viên phụ trách
            </div>

            <div class="info-value">
                ${escapeHTML(kq.TenGiangVien)}
            </div>

        </div>

        <div>

            <div class="info-label">
                Ngày bắt đầu
            </div>

            <div class="info-value">
                ${escapeHTML(
                    dinhDangNgay(kq.NgayBatDau)
                )}
            </div>

        </div>

        <div>

            <div class="info-label">
                Ngày kết thúc
            </div>

            <div class="info-value">
                ${escapeHTML(
                    dinhDangNgay(kq.NgayKetThuc)
                )}
            </div>

        </div>

        <div class="info-full">

            <div class="info-label">
                Trạng thái lớp học
            </div>

            <div class="info-value">
                ${escapeHTML(kq.TrangThaiLop)}
            </div>

        </div>

    </div>

    <!-- KẾT QUẢ HỌC TẬP -->

    <div class="section-title">

        02. KẾT QUẢ ĐÁNH GIÁ

    </div>

    <div class="score-box">

        <div class="score-label">
            ĐIỂM TỔNG KẾT
        </div>

        <div class="score">

            ${escapeHTML(
                dinhDangDiem(kq.Diem)
            )} / 10

        </div>

        <div class="result">

            ${escapeHTML(
                ketQua.toUpperCase()
            )}

        </div>

    </div>

    <!-- NHẬN XÉT -->

    <div class="section-title">

        03. NHẬN XÉT CỦA GIẢNG VIÊN

    </div>

    <div class="comment">${escapeHTML(

        String(kq.NhanXet ?? '').trim()

        || 'Giảng viên chưa có nhận xét.'

    )}</div>

    <!-- CHỮ KÝ -->

    <div class="signatures">

        <div>

            <div class="signature-title">
                Giảng viên phụ trách
            </div>

            <div class="signature-note">
                (Ký, ghi rõ họ tên)
            </div>

            <div class="signature-space"></div>

            <strong>
                ${escapeHTML(kq.TenGiangVien)}
            </strong>

        </div>

        <div>

            <div class="signature-title">
                Đại diện trung tâm
            </div>

            <div class="signature-note">
                (Ký, ghi rõ họ tên)
            </div>

            <div class="signature-space"></div>

        </div>

    </div>

    <!-- CHÂN PHIẾU -->

    <div class="footer">

        <p>
            Kết quả học tập được trích xuất từ
            hệ thống quản lý trung tâm ANI.
        </p>

        <p>
            Phiếu thông tin nội bộ,
            không thay thế chứng chỉ chính thức.
        </p>

        <p>
            Thời điểm xuất phiếu:
            ${escapeHTML(ngayIn)}
        </p>

    </div>

</div>

<!-- NÚT IN VÀ ĐÓNG -->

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
// 17. GẮN SỰ KIỆN NÚT IN
// ==========================================

document.addEventListener(

    'DOMContentLoaded',

    function () {

        document.getElementById('btnInKetQua')

            .addEventListener(

                'click',

                inKetQuaHocTap

            );

    }

);