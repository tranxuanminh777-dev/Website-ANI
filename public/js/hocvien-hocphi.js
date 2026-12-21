
// ==========================================
// 1. KHAI BÁO BIẾN
// ==========================================

let danhSachHocPhi = [];

let dangTai = false;

let daTaiThanhCong = false;

let modalChiTiet;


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
        document.getElementById('danhSachHocPhi');

    tbody.textContent = '';

    const dong = tbody.insertRow();

    const o = dong.insertCell();

    o.colSpan = 10;

    o.className =
        'text-center text-muted py-3';

    o.textContent = noiDung;
}


// ==========================================
// 5. HIỂN THỊ THỐNG KÊ
// ==========================================

function hienThiThongKe(thongKe) {

    ganText(

        'tongHocPhi',

        dinhDangTien(thongKe.TongHocPhi)
    );

    ganText(

        'tongDaThu',

        dinhDangTien(thongKe.TongDaThu)
    );

    ganText(

        'tongChuaThu',

        dinhDangTien(thongKe.TongChuaThu)
    );

    ganText(

        'soPhieuQuaHan',

        thongKe.SoPhieuQuaHan
    );
}


// ==========================================
// 6. HIỂN THỊ TIẾN ĐỘ THANH TOÁN
// ==========================================

function hienThiTienDo(thongKe) {

    const tongHocPhi =
        Number(thongKe.TongHocPhi || 0);

    const tongDaThu =
        Number(thongKe.TongDaThu || 0);

    const tyLe = tongHocPhi > 0

        ? Math.min(
            100,
            Math.max(
                0,
                tongDaThu / tongHocPhi * 100
            )
        )

        : 0;

    const progress =
        document.getElementById(
            'progressThanhToan'
        );

    progress.style.width =
        tyLe + '%';

    document.getElementById('thanhTienDo')
        .setAttribute(
            'aria-valuenow',
            tyLe.toFixed(2)
        );

    ganText(

        'tyLeThanhToan',

        tongHocPhi > 0

            ? dinhDangPhanTram(tyLe)

            : '--'
    );

    ganText(

        'moTaTienDo',

        tongHocPhi > 0

            ? 'Đã thanh toán ' +

              dinhDangTien(tongDaThu) +

              ' / ' +

              dinhDangTien(tongHocPhi)

            : 'Bạn chưa có khoản học phí phải đóng.'
    );
}


// ==========================================
// 7. CẢNH BÁO HỌC PHÍ
// ==========================================

function hienThiCanhBao(thongKe) {

    const canhBao =
        document.getElementById('canhBaoHocPhi');

    const soQuaHan =
        Number(thongKe.SoPhieuQuaHan || 0);

    const soChuaThanhToan =
        Number(
            thongKe.SoPhieuChuaThanhToan || 0
        );

    const soTienConLai =
        Number(thongKe.TongChuaThu || 0);

    canhBao.className = 'alert mt-4';

    if (soQuaHan > 0) {

        canhBao.classList.add('alert-danger');

        canhBao.textContent =

            'Bạn có ' +

            soQuaHan +

            ' khoản học phí đã quá hạn. ' +

            'Vui lòng liên hệ nhân viên thu ngân ' +

            'để được hỗ trợ thanh toán.';

    } else if (soChuaThanhToan > 0) {

        canhBao.classList.add('alert-warning');

        canhBao.textContent =

            'Bạn còn ' +

            soChuaThanhToan +

            ' khoản học phí chưa thanh toán, ' +

            'với tổng số tiền ' +

            dinhDangTien(soTienConLai) +

            '. Vui lòng kiểm tra hạn thanh toán.';

    } else if (
        Number(thongKe.TongHocPhi || 0) > 0
    ) {

        canhBao.classList.add('alert-success');

        canhBao.textContent =

            'Bạn đã hoàn thành thanh toán ' +

            'tất cả các khoản học phí.';

    } else {

        canhBao.classList.add('d-none');
    }
}


// ==========================================
// 8. TẠO BADGE TÌNH TRẠNG
// ==========================================

function taoTrangThai(tinhTrang) {

    const badge =
        document.createElement('span');

    badge.textContent =

        tinhTrang || 'Chưa xác định';

    switch (tinhTrang) {

        case 'Đã thanh toán':

            badge.className =
                'badge bg-success';

            break;

        case 'Còn trong hạn':

            badge.className =
                'badge bg-warning text-dark';

            break;

        case 'Quá hạn':

            badge.className =
                'badge bg-danger';

            break;

        case 'Chưa xác định hạn':

            badge.className =
                'badge bg-secondary';

            break;

        default:

            badge.className =
                'badge bg-secondary';
    }

    return badge;
}


// ==========================================
// 9. SẮP XẾP DANH SÁCH HỌC PHÍ
// ==========================================

function sapXepHocPhi(danhSach) {

    const thuTu = {

        'Quá hạn': 0,

        'Còn trong hạn': 1,

        'Chưa xác định hạn': 2,

        'Đã thanh toán': 3

    };

    return [...danhSach].sort((a, b) => {

        const uuTienA =

            thuTu[a.TinhTrangThanhToan] ?? 4;

        const uuTienB =

            thuTu[b.TinhTrangThanhToan] ?? 4;

        if (uuTienA !== uuTienB) {

            return uuTienA - uuTienB;
        }

        const hanA =

            a.HanThanhToan

                ? String(a.HanThanhToan)
                    .substring(0, 10)

                : '9999-12-31';

        const hanB =

            b.HanThanhToan

                ? String(b.HanThanhToan)
                    .substring(0, 10)

                : '9999-12-31';

        return hanA.localeCompare(hanB) ||

            String(a.MaDK)
                .localeCompare(String(b.MaDK));
    });
}


// ==========================================
// 10. HIỂN THỊ DANH SÁCH HỌC PHÍ
// ==========================================

function hienThiDanhSach(danhSach) {

    const tbody =
        document.getElementById('danhSachHocPhi');

    tbody.textContent = '';

    ganText(

        'soKetQua',

        'Hiển thị ' +

        danhSach.length +

        '/' +

        danhSachHocPhi.length +

        ' khoản học phí'
    );

    if (danhSach.length === 0) {

        hienThiDongThongBao(

            danhSachHocPhi.length === 0

                ? 'Bạn chưa có khoản học phí nào.'

                : 'Không tìm thấy học phí phù hợp!'
        );

        return;
    }

    danhSach.forEach((hp, index) => {

        const dong = tbody.insertRow();

        themO(dong, index + 1);

        themO(dong, hp.MaDK);

        themO(dong, hp.MaLop);

        themO(dong, hp.TenLop);

        themO(

            dong,

            dinhDangTien(hp.TongHocPhi)
        );

        const oDaThu = themO(

            dong,

            dinhDangTien(hp.SoTienDaThu)
        );

        oDaThu.className =
            'text-success fw-semibold';

        const oConLai = themO(

            dong,

            dinhDangTien(hp.SoTienConLai)
        );

        if (Number(hp.SoTienConLai) > 0) {

            oConLai.className =
                'text-danger fw-semibold';
        }

        themO(

            dong,

            dinhDangNgay(hp.HanThanhToan)
        );

        const oTrangThai = dong.insertCell();

        oTrangThai.appendChild(

            taoTrangThai(
                hp.TinhTrangThanhToan
            )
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

            () => xemChiTiet(hp)
        );

        oThaoTac.appendChild(button);
    });
}


// ==========================================
// 11. TÌM KIẾM VÀ LỌC HỌC PHÍ
// ==========================================

function locDanhSach() {

    if (dangTai || !daTaiThanhCong) {

        return;
    }

    const tuKhoa = chuanHoaChuoi(

        document.getElementById('tuKhoa').value
    );

    const trangThai =

        document.getElementById('locTrangThai').value;

    const ketQua = danhSachHocPhi.filter(hp => {

        const dungTuKhoa = [

            hp.MaDK,

            hp.MaLop,

            hp.TenLop

        ].some(giaTri =>

            chuanHoaChuoi(giaTri)
                .includes(tuKhoa)
        );

        let dungTrangThai = true;

        if (trangThai === 'Chưa thanh toán') {

            dungTrangThai =

                Number(hp.SoTienConLai) > 0;

        } else if (trangThai !== '') {

            dungTrangThai =

                hp.TinhTrangThanhToan === trangThai;
        }

        return dungTuKhoa && dungTrangThai;
    });

    hienThiDanhSach(

        sapXepHocPhi(ketQua)
    );
}


// ==========================================
// 12. XEM CHI TIẾT HỌC PHÍ
// ==========================================

function xemChiTiet(hp) {

    ganText(

        'tieuDeChiTiet',

        'Chi tiết học phí - ' + hp.MaDK
    );

    ganGiaTri(

        'ctMaDK',

        hp.MaDK
    );

    ganGiaTri(

        'ctNgayDangKy',

        dinhDangNgay(hp.NgayDangKy)
    );

    ganGiaTri(

        'ctMaLop',

        hp.MaLop
    );

    ganGiaTri(

        'ctTenLop',

        hp.TenLop
    );

    ganGiaTri(

        'ctTongHocPhi',

        dinhDangTien(hp.TongHocPhi)
    );

    ganGiaTri(

        'ctDaThanhToan',

        dinhDangTien(hp.SoTienDaThu)
    );

    ganGiaTri(

        'ctConLai',

        dinhDangTien(hp.SoTienConLai)
    );

    ganGiaTri(

        'ctHanThanhToan',

        dinhDangNgay(hp.HanThanhToan)
    );

    ganGiaTri(

        'ctTrangThai',

        hp.TrangThai
    );

    ganGiaTri(

        'ctTinhTrang',

        hp.TinhTrangThanhToan
    );

    const thongBao =
        document.getElementById('ctThongBao');

    thongBao.className = 'alert mt-4 mb-0';

    switch (hp.TinhTrangThanhToan) {

        case 'Đã thanh toán':

            thongBao.classList.add(
                'alert-success'
            );

            thongBao.textContent =

                'Bạn đã hoàn thành thanh toán ' +

                'học phí của lớp này.';

            break;

        case 'Quá hạn':

            thongBao.classList.add(
                'alert-danger'
            );

            thongBao.textContent =

                'Khoản học phí này đã quá hạn. ' +

                'Vui lòng liên hệ nhân viên thu ngân.';

            break;

        case 'Còn trong hạn':

            thongBao.classList.add(
                'alert-warning'
            );

            thongBao.textContent =

                'Khoản học phí này chưa được ' +

                'thanh toán đầy đủ. ' +

                'Vui lòng thanh toán đúng hạn.';

            break;

        default:

            thongBao.classList.add(
                'alert-secondary'
            );

            thongBao.textContent =

                'Vui lòng liên hệ trung tâm ' +

                'để kiểm tra thông tin học phí.';
    }

    modalChiTiet.show();
}


// ==========================================
// 13. TẢI DỮ LIỆU HỌC PHÍ
// ==========================================

async function taiHocPhi() {

    if (dangTai) {

        return;
    }

    dangTai = true;

    daTaiThanhCong = false;

    const btnLamMoi =
        document.getElementById('btnLamMoi');

    const tuKhoa =
        document.getElementById('tuKhoa');

    const locTrangThai =
        document.getElementById('locTrangThai');

    btnLamMoi.disabled = true;

    tuKhoa.disabled = true;

    locTrangThai.disabled = true;

    anThongBao();

    document.getElementById('canhBaoHocPhi')
        .classList.add('d-none');

    ganText(

        'soKetQua',

        'Đang tải dữ liệu...'
    );

    hienThiDongThongBao(
        'Đang tải danh sách học phí...'
    );

    try {

        const data = await goiAPI(
            '/api/hv/hocphi'
        );

        if (
            !data ||
            !data.thongKe ||
            !Array.isArray(data.danhSach)
        ) {

            throw new Error(
                'Dữ liệu học phí không hợp lệ!'
            );
        }

        danhSachHocPhi = data.danhSach;

        hienThiThongKe(data.thongKe);

        hienThiTienDo(data.thongKe);

        hienThiCanhBao(data.thongKe);

        daTaiThanhCong = true;

    } catch (error) {

        danhSachHocPhi = [];

        [

            'tongHocPhi',

            'tongDaThu',

            'tongChuaThu',

            'soPhieuQuaHan',

            'tyLeThanhToan'

        ].forEach(id => {

            ganText(id, '--');
        });

        document.getElementById(
            'progressThanhToan'
        ).style.width = '0%';

        document.getElementById('thanhTienDo')
            .setAttribute('aria-valuenow', '0');

        ganText(

            'moTaTienDo',

            'Không thể tải tiến độ thanh toán.'
        );

        ganText(

            'soKetQua',

            'Không thể tải dữ liệu'
        );

        hienThiLoi(error.message);

        hienThiDongThongBao(
            'Không thể tải danh sách học phí!'
        );

        console.error(error);

    } finally {

        dangTai = false;

        btnLamMoi.disabled = false;

        tuKhoa.disabled = !daTaiThanhCong;

        locTrangThai.disabled = !daTaiThanhCong;
    }

    if (daTaiThanhCong) {

        locDanhSach();
    }
}


// ==========================================
// 14. KHỞI TẠO TRANG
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

        document.getElementById('locTrangThai')
            .addEventListener(

                'change',

                locDanhSach
            );

        document.getElementById('btnLamMoi')
            .addEventListener(

                'click',

                taiHocPhi
            );

        taiHocPhi();
    }
);


window.addEventListener(

    'pageshow',

    function (event) {

        if (event.persisted) {

            taiHocPhi();
        }
    }
);
