
// ==========================================
// 1. KHAI BÁO BIẾN
// ==========================================

let danhSachLopHoc = [];

let dangTai = false;

let modalChiTiet;

let maYeuCauChiTiet = 0;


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
        document.getElementById('danhSachLopHoc');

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

function hienThiThongKe() {

    document.getElementById('tongLopHoc')
        .textContent = danhSachLopHoc.length;

    document.getElementById('tongDangMo')
        .textContent = danhSachLopHoc.filter(

            lop => lop.TrangThai === 'Đang mở'

        ).length;

    document.getElementById('tongDangHoc')
        .textContent = danhSachLopHoc.filter(

            lop => lop.TrangThai === 'Đang học'

        ).length;

    document.getElementById('tongDaKetThuc')
        .textContent = danhSachLopHoc.filter(

            lop => lop.TrangThai === 'Đã kết thúc'

        ).length;
}


// ==========================================
// 6. TẠO BADGE TRẠNG THÁI
// ==========================================

function taoTrangThai(trangThai) {

    const badge =
        document.createElement('span');

    badge.textContent =
        trangThai || 'Chưa xác định';

    switch (trangThai) {

        case 'Đang mở':

            badge.className = 'badge bg-primary';

            break;

        case 'Đang học':

            badge.className = 'badge bg-success';

            break;

        case 'Đã kết thúc':

            badge.className = 'badge bg-secondary';

            break;

        default:

            badge.className =
                'badge bg-warning text-dark';
    }

    return badge;
}


// ==========================================
// 7. HIỂN THỊ DANH SÁCH LỚP
// ==========================================

function hienThiDanhSach(danhSach) {

    const tbody =
        document.getElementById('danhSachLopHoc');

    tbody.textContent = '';

    document.getElementById('soKetQua')
        .textContent =

        'Hiển thị ' +

        danhSach.length +

        '/' +

        danhSachLopHoc.length +

        ' lớp học';

    if (danhSach.length === 0) {

        hienThiDongThongBao(

            danhSachLopHoc.length === 0

                ? 'Bạn chưa đăng ký lớp học nào.'

                : 'Không tìm thấy lớp học phù hợp!'
        );

        return;
    }

    danhSach.forEach((lop, index) => {

        const dong = tbody.insertRow();

        themO(dong, index + 1);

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

        const oTrangThai = dong.insertCell();

        oTrangThai.appendChild(
            taoTrangThai(lop.TrangThai)
        );

        // Nút chi tiết

        const oThaoTac = dong.insertCell();

        const button =
            document.createElement('button');

        button.type = 'button';

        button.className =
            'btn btn-primary btn-sm';

        button.textContent = 'Chi tiết';

        button.addEventListener(

            'click',

            () => xemChiTiet(lop.MaLop)
        );

        oThaoTac.appendChild(button);
    });
}


// ==========================================
// 8. TÌM KIẾM VÀ LỌC DANH SÁCH
// ==========================================

function locDanhSach() {

    if (dangTai) {

        return;
    }

    const tuKhoa = chuanHoaChuoi(

        document.getElementById('tuKhoa').value
    );

    const trangThai =

        document.getElementById('locTrangThai').value;

    const ketQua = danhSachLopHoc.filter(lop => {

        const dungTuKhoa =

            chuanHoaChuoi(lop.MaLop)
                .includes(tuKhoa)

            ||

            chuanHoaChuoi(lop.TenLop)
                .includes(tuKhoa);

        const dungTrangThai =

            trangThai === ''

            ||

            lop.TrangThai === trangThai;

        return dungTuKhoa && dungTrangThai;
    });

    hienThiDanhSach(ketQua);
}


// ==========================================
// 9. TẢI DANH SÁCH LỚP HỌC
// ==========================================

async function taiDanhSachLopHoc() {

    if (dangTai) {

        return;
    }

    dangTai = true;

    const btnLamMoi =
        document.getElementById('btnLamMoi');

    const tuKhoa =
        document.getElementById('tuKhoa');

    const locTrangThai =
        document.getElementById('locTrangThai');

    btnLamMoi.disabled = true;

    tuKhoa.disabled = true;

    locTrangThai.disabled = true;

    anThongBao('thongBao');

    document.getElementById('soKetQua')
        .textContent = 'Đang tải dữ liệu...';

    hienThiDongThongBao(
        'Đang tải danh sách lớp học...'
    );

    let thanhCong = false;

    try {

        const data = await goiAPI(
            '/api/hv/lophoc'
        );

        if (!Array.isArray(data)) {

            throw new Error(
                'Dữ liệu lớp học không hợp lệ!'
            );
        }

        danhSachLopHoc = data;

        hienThiThongKe();

        thanhCong = true;

    } catch (error) {

        danhSachLopHoc = [];

        [
            'tongLopHoc',
            'tongDangMo',
            'tongDangHoc',
            'tongDaKetThuc'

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
            'Không thể tải danh sách lớp học!'
        );

        console.error(error);

    } finally {

        dangTai = false;

        btnLamMoi.disabled = false;

        tuKhoa.disabled = !thanhCong;

        locTrangThai.disabled = !thanhCong;
    }

    if (thanhCong) {

        locDanhSach();
    }
}


// ==========================================
// 10. HIỂN THỊ CHI TIẾT LỚP HỌC
// ==========================================

function hienThiChiTiet(lop) {

    // Thông tin lớp học

    ganGiaTri(
        'ctMaLop',
        lop.MaLop
    );

    ganGiaTri(
        'ctTenLop',
        lop.TenLop
    );

    ganGiaTri(
        'ctNgayBatDau',
        dinhDangNgay(lop.NgayBatDau)
    );

    ganGiaTri(
        'ctNgayKetThuc',
        dinhDangNgay(lop.NgayKetThuc)
    );

    ganGiaTri(
        'ctTrangThai',
        lop.TrangThai
    );

    ganGiaTri(
        'ctCaHoc',
        lop.CaHoc
    );

    ganGiaTri(
        'ctPhongHoc',
        lop.PhongHoc
    );

    const siSo =

        lop.SiSoToiDa == null

            ? 'Chưa xác định'

            : Number(lop.SiSoHienTai || 0) +

              '/' +

              lop.SiSoToiDa;

    ganGiaTri(
        'ctSiSo',
        siSo
    );

    // Thông tin khóa học

    ganGiaTri(
        'ctMaKH',
        lop.MaKH
    );

    ganGiaTri(
        'ctTenKH',
        lop.TenKH
    );

    ganGiaTri(
        'ctTrinhDo',
        lop.TrinhDo
    );

    ganGiaTri(

        'ctThoiLuong',

        lop.ThoiLuong == null

            ? 'Chưa cập nhật'

            : lop.ThoiLuong + ' ngày'
    );

    ganGiaTri(
        'ctNoiDungKH',
        lop.NoiDungKH
    );

    // Thông tin giảng viên

    ganGiaTri(
        'ctMaGV',
        lop.MaGV
    );

    ganGiaTri(
        'ctTenGV',
        lop.TenGiangVien
    );

    ganGiaTri(
        'ctTrinhDoGV',
        lop.TrinhDoGiangVien
    );

    ganGiaTri(
        'ctBangCap',
        lop.BangCap
    );

    // Thông tin đăng ký

    ganGiaTri(
        'ctMaDK',
        lop.MaDK
    );

    ganGiaTri(
        'ctNgayDangKy',
        dinhDangNgay(lop.NgayDangKy)
    );
}


// ==========================================
// 11. XEM CHI TIẾT LỚP HỌC
// ==========================================

async function xemChiTiet(maLop) {

    const maYeuCau = ++maYeuCauChiTiet;

    const dangTaiChiTiet =
        document.getElementById('dangTaiChiTiet');

    const noiDungChiTiet =
        document.getElementById('noiDungChiTiet');

    anThongBao('thongBaoChiTiet');

    noiDungChiTiet.classList.add('d-none');

    dangTaiChiTiet.classList.remove('d-none');

    document.getElementById('tieuDeChiTiet')
        .textContent = 'Chi tiết lớp học';

    modalChiTiet.show();

    try {

        const data = await goiAPI(

            '/api/hv/lophoc/' +

            encodeURIComponent(maLop)
        );

        if (maYeuCau !== maYeuCauChiTiet) {

            return;
        }

        if (!data || !data.MaLop) {

            throw new Error(
                'Dữ liệu chi tiết lớp học không hợp lệ!'
            );
        }

        document.getElementById('tieuDeChiTiet')
            .textContent =

            'Chi tiết - ' + data.TenLop;

        hienThiChiTiet(data);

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

        document.getElementById('locTrangThai')
            .addEventListener(

                'change',

                locDanhSach
            );

        document.getElementById('btnLamMoi')
            .addEventListener(

                'click',

                taiDanhSachLopHoc
            );

        taiDanhSachLopHoc();
    }
);


window.addEventListener(

    'pageshow',

    function (event) {

        if (event.persisted) {

            taiDanhSachLopHoc();
        }
    }
);
