
// ==========================================
// 1. KHAI BÁO BIẾN
// ==========================================

let danhSachKhoaHoc = [];

let dangTai = false;

let maYeuCauChiTiet = 0;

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

    if (soTien == null) {

        return '--';
    }

    return new Intl.NumberFormat(
        'vi-VN',
        {
            style: 'currency',
            currency: 'VND'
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


function dinhDangThoiLuong(thoiLuong) {

    return thoiLuong == null

        ? '--'

        : thoiLuong + ' ngày';
}


function ganGiaTri(id, giaTri) {

    document.getElementById(id).value =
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
// 5. HIỂN THỊ THỐNG KÊ
// ==========================================

function hienThiThongKe() {

    document.getElementById('tongKhoaHoc')
        .textContent = danhSachKhoaHoc.length;

    const tongLopDangMo =
        danhSachKhoaHoc.reduce(

            (tong, kh) =>

                tong + Number(
                    kh.SoLopDangMo || 0
                ),

            0
        );

    document.getElementById('tongLopDangMo')
        .textContent = tongLopDangMo;
}


// ==========================================
// 6. TẠO BỘ LỌC TRÌNH ĐỘ
// ==========================================

function taoBoLocTrinhDo() {

    const select =
        document.getElementById('locTrinhDo');

    const giaTriCu = select.value;

    select.textContent = '';

    const optionTatCa =
        document.createElement('option');

    optionTatCa.value = '';

    optionTatCa.textContent =
        'Tất cả trình độ';

    select.appendChild(optionTatCa);

    const danhSachTrinhDo = [

        ...new Set(

            danhSachKhoaHoc

                .map(kh => kh.TrinhDo)

                .filter(Boolean)
        )

    ].sort(
        (a, b) => a.localeCompare(b, 'vi')
    );

    danhSachTrinhDo.forEach(trinhDo => {

        const option =
            document.createElement('option');

        option.value = trinhDo;

        option.textContent = trinhDo;

        select.appendChild(option);
    });

    if (danhSachTrinhDo.includes(giaTriCu)) {

        select.value = giaTriCu;
    }
}


// ==========================================
// 7. HIỂN THỊ DANH SÁCH KHÓA HỌC
// ==========================================

function hienThiDanhSach(danhSach) {

    const tbody =
        document.getElementById('danhSachKhoaHoc');

    tbody.textContent = '';

    document.getElementById('soKetQua')
        .textContent =

        'Hiển thị ' +

        danhSach.length +

        '/' +

        danhSachKhoaHoc.length +

        ' khóa học';

    if (danhSach.length === 0) {

        hienThiDongThongBao(

            'danhSachKhoaHoc',

            8,

            'Không tìm thấy khóa học phù hợp!'
        );

        return;
    }

    danhSach.forEach((kh, index) => {

        const dong = tbody.insertRow();

        themO(dong, index + 1);

        themO(dong, kh.MaKH);

        themO(dong, kh.TenKH);

        themO(dong, kh.TrinhDo);

        themO(
            dong,
            dinhDangThoiLuong(kh.ThoiLuong)
        );

        themO(
            dong,
            dinhDangTien(kh.HocPhi)
        );

        const oSoLop = dong.insertCell();

        const badge =
            document.createElement('span');

        const soLop =
            Number(kh.SoLopDangMo || 0);

        badge.className = soLop > 0

            ? 'badge bg-success'

            : 'badge bg-secondary';

        badge.textContent = soLop;

        oSoLop.appendChild(badge);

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
            () => xemChiTiet(kh.MaKH)
        );

        oThaoTac.appendChild(button);
    });
}


// ==========================================
// 8. TÌM KIẾM VÀ LỌC KHÓA HỌC
// ==========================================

function locDanhSach() {

    if (dangTai) {

        return;
    }

    const tuKhoa = chuanHoaChuoi(

        document.getElementById('tuKhoa').value
    );

    const trinhDo =

        document.getElementById('locTrinhDo').value;

    const ketQua = danhSachKhoaHoc.filter(kh => {

        const dungTuKhoa =

            chuanHoaChuoi(kh.MaKH)
                .includes(tuKhoa)

            ||

            chuanHoaChuoi(kh.TenKH)
                .includes(tuKhoa);

        const dungTrinhDo =

            trinhDo === ''

            ||

            kh.TrinhDo === trinhDo;

        return dungTuKhoa && dungTrinhDo;
    });

    hienThiDanhSach(ketQua);
}


// ==========================================
// 9. TẢI DANH SÁCH KHÓA HỌC
// ==========================================

async function taiDanhSachKhoaHoc() {

    if (dangTai) {

        return;
    }

    dangTai = true;

    const btnLamMoi =
        document.getElementById('btnLamMoi');

    const tuKhoa =
        document.getElementById('tuKhoa');

    const locTrinhDo =
        document.getElementById('locTrinhDo');

    btnLamMoi.disabled = true;

    tuKhoa.disabled = true;

    locTrinhDo.disabled = true;

    anThongBao('thongBao');

    document.getElementById('soKetQua')
        .textContent = 'Đang tải dữ liệu...';

    hienThiDongThongBao(

        'danhSachKhoaHoc',

        8,

        'Đang tải danh sách khóa học...'
    );

    let thanhCong = false;

    try {

        const data = await goiAPI(
            '/api/hv/khoahoc'
        );

        if (!Array.isArray(data)) {

            throw new Error(
                'Dữ liệu khóa học không hợp lệ!'
            );
        }

        danhSachKhoaHoc = data;

        hienThiThongKe();

        taoBoLocTrinhDo();

        thanhCong = true;

    } catch (error) {

        danhSachKhoaHoc = [];

        document.getElementById('tongKhoaHoc')
            .textContent = '--';

        document.getElementById('tongLopDangMo')
            .textContent = '--';

        document.getElementById('soKetQua')
            .textContent = 'Không thể tải dữ liệu';

        hienThiLoi(
            'thongBao',
            error.message
        );

        hienThiDongThongBao(

            'danhSachKhoaHoc',

            8,

            'Không thể tải danh sách khóa học!'
        );

        console.error(error);

    } finally {

        dangTai = false;

        btnLamMoi.disabled = false;

        tuKhoa.disabled = !thanhCong;

        locTrinhDo.disabled = !thanhCong;
    }

    if (thanhCong) {

        locDanhSach();
    }
}


// ==========================================
// 10. HIỂN THỊ LỚP ĐANG MỞ
// ==========================================

function hienThiLopDangMo(danhSach) {

    const tbody =
        document.getElementById('danhSachLopDangMo');

    tbody.textContent = '';

    if (danhSach.length === 0) {

        hienThiDongThongBao(

            'danhSachLopDangMo',

            9,

            'Khóa học này hiện chưa có lớp đang mở.'
        );

        return;
    }

    danhSach.forEach(lop => {

        const dong = tbody.insertRow();

        const siSo =
            Number(lop.SiSoHienTai || 0);

        const siSoToiDa =
            Number(lop.SiSoToiDa || 0);

        const choConLai =
            Math.max(0, siSoToiDa - siSo);

        themO(dong, lop.MaLop);

        themO(dong, lop.TenLop);

        themO(dong, lop.TenGiangVien);

        themO(
            dong,
            dinhDangNgay(lop.NgayBatDau)
        );

        themO(
            dong,
            dinhDangNgay(lop.NgayKetThuc)
        );

        themO(dong, lop.CaHoc);

        themO(dong, lop.PhongHoc);

        themO(
            dong,
            siSo + '/' + siSoToiDa
        );

        const oChoConLai = dong.insertCell();

        const badge =
            document.createElement('span');

        if (lop.SiSoToiDa == null) {

            badge.className = 'badge bg-secondary';

            badge.textContent = 'Chưa xác định';

        } else if (choConLai > 0) {

            badge.className = 'badge bg-success';

            badge.textContent = choConLai + ' chỗ';

        } else {

            badge.className = 'badge bg-danger';

            badge.textContent = 'Đã đầy';
        }

        oChoConLai.appendChild(badge);
    });
}


// ==========================================
// 11. XEM CHI TIẾT KHÓA HỌC
// ==========================================

async function xemChiTiet(maKH) {

    const maYeuCau = ++maYeuCauChiTiet;

    const dangTaiChiTiet =
        document.getElementById('dangTaiChiTiet');

    const noiDungChiTiet =
        document.getElementById('noiDungChiTiet');

    anThongBao('thongBaoChiTiet');

    noiDungChiTiet.classList.add('d-none');

    dangTaiChiTiet.classList.remove('d-none');

    document.getElementById('tieuDeChiTiet')
        .textContent = 'Chi tiết khóa học';

    modalChiTiet.show();

    try {

        const data = await goiAPI(

            '/api/hv/khoahoc/' +

            encodeURIComponent(maKH)
        );

        // Bỏ qua phản hồi của yêu cầu cũ

        if (maYeuCau !== maYeuCauChiTiet) {

            return;
        }

        if (
            !data ||
            !data.khoaHoc ||
            !Array.isArray(data.danhSachLop)
        ) {

            throw new Error(
                'Dữ liệu chi tiết không hợp lệ!'
            );
        }

        const kh = data.khoaHoc;

        document.getElementById('tieuDeChiTiet')
            .textContent = 'Chi tiết - ' + kh.TenKH;

        ganGiaTri(
            'ctMaKH',
            kh.MaKH
        );

        ganGiaTri(
            'ctTenKH',
            kh.TenKH
        );

        ganGiaTri(
            'ctTrinhDo',
            kh.TrinhDo
        );

        ganGiaTri(
            'ctThoiLuong',
            dinhDangThoiLuong(kh.ThoiLuong)
        );

        ganGiaTri(
            'ctHocPhi',
            dinhDangTien(kh.HocPhi)
        );

        ganGiaTri(
            'ctNoiDung',
            kh.NoiDungKH || 'Chưa cập nhật'
        );

        hienThiLopDangMo(
            data.danhSachLop
        );

        noiDungChiTiet.classList.remove('d-none');

    } catch (error) {

        if (maYeuCau === maYeuCauChiTiet) {

            hienThiLoi(
                'thongBaoChiTiet',
                error.message
            );

            console.error(error);
        }

    } finally {

        if (maYeuCau === maYeuCauChiTiet) {

            dangTaiChiTiet.classList.add('d-none');
        }
    }
}


// ==========================================
// 12. KHỞI TẠO TRANG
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

                maYeuCauChiTiet++;
            }
        );

        document.getElementById('tuKhoa')
            .addEventListener(
                'input',
                locDanhSach
            );

        document.getElementById('locTrinhDo')
            .addEventListener(
                'change',
                locDanhSach
            );

        document.getElementById('btnLamMoi')
            .addEventListener(
                'click',
                taiDanhSachKhoaHoc
            );

        taiDanhSachKhoaHoc();
    }
);


window.addEventListener(
    'pageshow',
    function (event) {

        if (event.persisted) {

            taiDanhSachKhoaHoc();
        }
    }
);
