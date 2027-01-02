
// ==========================================
// ĐĂNG KÝ HỌC - NHÂN VIÊN TƯ VẤN
// ==========================================

let danhSachDangKy = [];
let danhSachHocVien = [];
let danhSachKhoaHoc = [];
let danhSachLopHoc = [];

let modalDangKy;
let modalChiTiet;
let modalHuy;

let maDangKyCanHuy = null;

let dangXuLy = false;
let dangTaiDuLieu = false;
let duLieuSanSang = false;

let dangTaiLich = false;
let lichHocHopLe = false;
let lanTaiLich = 0;


// ==========================================
// 1. KHỞI TẠO
// ==========================================

document.addEventListener('DOMContentLoaded', async function () {

    modalDangKy = new bootstrap.Modal(
        document.getElementById('modalDangKy')
    );

    modalChiTiet = new bootstrap.Modal(
        document.getElementById('modalChiTiet')
    );

    modalHuy = new bootstrap.Modal(
        document.getElementById('modalHuy')
    );

    document.getElementById('btnThem')
        .addEventListener('click', () => moFormDangKy());

    document.getElementById('btnTimKiem')
        .addEventListener('click', timKiemDangKy);

    document.getElementById('btnLamMoi')
        .addEventListener('click', lamMoiDanhSach);

    document.getElementById('locLopHoc')
        .addEventListener('change', timKiemDangKy);

    document.getElementById('locTrangThai')
        .addEventListener('change', timKiemDangKy);
    document.getElementById('locThoiGian')
        .addEventListener('change', function () {

            capNhatBoLocNgay();

            timKiemDangKy();

        });

    document.getElementById('sapXep')
        .addEventListener('change', timKiemDangKy);

    document.getElementById('tuNgay')
        .addEventListener('change', timKiemDangKy);

    document.getElementById('denNgay')
        .addEventListener('change', timKiemDangKy);
    

    document.getElementById('chonHocVien')
        .addEventListener('change', kiemTraDangKySoBo);

    document.getElementById('chonKhoaHoc')
        .addEventListener('change', hienThiLopTheoKhoaHoc);

    document.getElementById('chonLopHoc')
        .addEventListener('change', hienThiThongTinLopHoc);

    document.getElementById('formDangKy')
        .addEventListener('submit', luuDangKy);

    document.getElementById('btnXacNhanHuy')
        .addEventListener('click', huyDangKy);

    document.getElementById('tuKhoa')
        .addEventListener('keydown', function (event) {

            if (event.key === 'Enter') {

                event.preventDefault();

                timKiemDangKy();

            }

        });

    document.getElementById('ngayDangKy')
        .addEventListener('change', function () {

            const hanThanhToan =
                document.getElementById('hanThanhToan');

            hanThanhToan.min = this.value;

            if (hanThanhToan.value < this.value) {

                hanThanhToan.value = this.value;

            }

        });

    // Không đóng modal khi đang lưu hoặc hủy

    ['modalDangKy', 'modalHuy'].forEach(id => {

        document.getElementById(id)
            .addEventListener('hide.bs.modal', function (event) {

                if (dangXuLy) {

                    event.preventDefault();

                }

            });

    });

    // Cập nhật menu khi đóng biểu mẫu

    document.getElementById('modalDangKy')
        .addEventListener('hidden.bs.modal', function () {

            lanTaiLich++;

            dangTaiLich = false;

            lichHocHopLe = false;

            document.getElementById('menuDangKy')
                .classList.remove('active');

            document.getElementById('menuDanhSach')
                .classList.add('active');

            window.history.replaceState(
                null,
                '',
                '/tuvan-dangky.html'
            );

        });

    // Khởi tạo bộ lọc

    capNhatBoLocNgay();

    // Tải dữ liệu ban đầu

    const thanhCong = await taiDuLieu();
    // Tự động mở biểu mẫu khi chọn Đăng ký học

    const thamSo = new URLSearchParams(
        window.location.search
    );

    if (thanhCong && thamSo.get('them') === '1') {

        await moFormDangKy(false);

    }

});


// ==========================================
// 2. GỌI API
// ==========================================

async function goiAPI(url, options = {}) {

    const response = await fetch(url, {

        cache: 'no-store',

        ...options

    });

    if (response.status === 401) {

        window.location.replace('/login.html');

        throw new Error('Phiên đăng nhập đã hết hạn!');

    }

    if (response.status === 403) {

        throw new Error(
            'Bạn không có quyền thực hiện thao tác này!'
        );

    }

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {

        throw new Error(

            data.message ||

            'Không thể thực hiện yêu cầu!'

        );

    }

    return data;

}


// ==========================================
// 3. TẢI DỮ LIỆU
// ==========================================

async function taiDuLieu() {

    if (dangTaiDuLieu) return false;

    dangTaiDuLieu = true;

    duLieuSanSang = false;

    document.getElementById('btnThem').disabled = true;

    document.getElementById('btnLamMoi').disabled = true;

    try {

        const [
            dangKy,
            hocVien,
            khoaHoc,
            lopHoc
        ] = await Promise.all([

            goiAPI('/api/tuvan/dang-ky'),

            goiAPI('/api/hocvien'),

            goiAPI('/api/khoahoc'),

            goiAPI('/api/danhsach-lophoc')

        ]);

        if (
            !Array.isArray(dangKy) ||
            !Array.isArray(hocVien) ||
            !Array.isArray(khoaHoc) ||
            !Array.isArray(lopHoc)
        ) {

            throw new Error(
                'Dữ liệu trả về không đúng định dạng!'
            );

        }

        danhSachDangKy = dangKy;

        danhSachHocVien = hocVien;

        danhSachKhoaHoc = khoaHoc;

        danhSachLopHoc = lopHoc;

        duLieuSanSang = true;

        hienThiThongKe();

        hienThiBoLocLopHoc();

        timKiemDangKy();

        return true;

    } catch (error) {

        console.error('Lỗi tải dữ liệu:', error);

        danhSachDangKy = [];
        danhSachHocVien = [];
        danhSachKhoaHoc = [];
        danhSachLopHoc = [];

        [
            'tongDangKy',
            'tongDaThanhToan',
            'tongChuaThanhToan',
            'tongQuaHan'
        ].forEach(id => {

            document.getElementById(id)
                .textContent = '--';

        });

        hienThiThongBao(error.message, 'danger');

        document.getElementById('bangDangKy')
            .innerHTML = `
                <tr>
                    <td colspan="12"
                        class="text-center text-danger">

                        Không thể tải danh sách đăng ký.

                    </td>
                </tr>
            `;

        document.getElementById('soLuongHienThi')
            .textContent = 'Không thể tải dữ liệu.';

        return false;

    } finally {

        dangTaiDuLieu = false;

        document.getElementById('btnThem')
            .disabled = !duLieuSanSang;

        document.getElementById('btnLamMoi')
            .disabled = false;

    }

}


// ==========================================
// 4. HIỂN THỊ THỐNG KÊ
// ==========================================

function hienThiThongKe() {

    const tongDangKy = danhSachDangKy.length;

    const tongDaThanhToan = danhSachDangKy.filter(

        dk => dk.TrangThai === 'Đã thanh toán'

    ).length;

    const tongChuaThanhToan = danhSachDangKy.filter(

        dk => dk.TrangThai === 'Chưa thanh toán'

    ).length;

    const tongQuaHan = danhSachDangKy.filter(

        dk => layTrangThai(dk) === 'Quá hạn'

    ).length;

    document.getElementById('tongDangKy')
        .textContent = tongDangKy;

    document.getElementById('tongDaThanhToan')
        .textContent = tongDaThanhToan;

    document.getElementById('tongChuaThanhToan')
        .textContent = tongChuaThanhToan;

    document.getElementById('tongQuaHan')
        .textContent = tongQuaHan;

}


// ==========================================
// 5. XÁC ĐỊNH TRẠNG THÁI
// ==========================================

function layTrangThai(dk) {

    if (dk.TrangThai === 'Đã thanh toán') {

        return 'Đã thanh toán';

    }

    if (dk.TrangThai === 'Chưa thanh toán') {

        const hanThanhToan = dk.HanThanhToan

            ? String(dk.HanThanhToan).slice(0, 10)

            : '';

        if (
            hanThanhToan &&
            hanThanhToan < layNgayHienTai()
        ) {

            return 'Quá hạn';

        }

        return 'Chưa thanh toán';

    }

    return dk.TrangThai || 'Chưa xác định';

}

function layMauTrangThai(trangThai) {

    switch (trangThai) {

        case 'Đã thanh toán':

            return 'bg-success';

        case 'Chưa thanh toán':

            return 'bg-warning text-dark';

        case 'Quá hạn':

            return 'bg-danger';

        default:

            return 'bg-secondary';

    }

}


// ==========================================
// 6. HIỂN THỊ BỘ LỌC LỚP HỌC
// ==========================================

function hienThiBoLocLopHoc() {

    const select = document.getElementById('locLopHoc');

    const giaTriCu = select.value;

    select.innerHTML = `
        <option value="">Tất cả lớp học</option>
    `;

    danhSachLopHoc.forEach(lop => {

        themOption(

            select,

            lop.MaLop,

            lop.MaLop + ' - ' + lop.TenLop

        );

    });

    if (danhSachLopHoc.some(
        lop => lop.MaLop === giaTriCu
    )) {

        select.value = giaTriCu;

    }

}


// ==========================================
// 7. HIỂN THỊ DANH SÁCH ĐĂNG KÝ
// ==========================================

function hienThiDanhSach(danhSach) {

    const tbody = document.getElementById('bangDangKy');

    tbody.innerHTML = '';

    document.getElementById('soLuongHienThi')
        .textContent =
            `Hiển thị ${danhSach.length}/${danhSachDangKy.length} đăng ký`;

    if (danhSach.length === 0) {

        tbody.innerHTML = `
            <tr>
                <td colspan="12"
                    class="text-center text-muted">

                    Không tìm thấy đăng ký.

                </td>
            </tr>
        `;

        return;

    }

    danhSach.forEach((dk, index) => {

        const tr = document.createElement('tr');

        const lop = danhSachLopHoc.find(

            item => item.MaLop === dk.MaLop

        );

        themO(tr, index + 1);

        themO(tr, dk.MaDK);

        themO(tr, dk.MaHV);

        themO(tr, dk.TenHocVien);

        themO(tr, dk.TenLop || dk.MaLop);

        themO(tr, dinhDangNgay(dk.NgayDangKy));

        themO(tr, dinhDangNgay(lop?.NgayBatDau));

        themO(tr, dinhDangNgay(dk.HanThanhToan));

        themO(tr, dinhDangTien(dk.TongHocPhi));

        // Trạng thái thanh toán

        const tdTrangThai = document.createElement('td');

        const badge = document.createElement('span');

        const trangThai = layTrangThai(dk);

        badge.className =
            'badge ' + layMauTrangThai(trangThai);

        badge.textContent = trangThai;

        tdTrangThai.appendChild(badge);

        tr.appendChild(tdTrangThai);

        // Nhân viên tư vấn

        themO(tr, dk.TenNhanVien || dk.MaNV);

        // Cột thao tác

        const tdThaoTac = document.createElement('td');

        tdThaoTac.className = 'cot-thao-tac';

        const btnXem = taoNut(

            'Xem',

            'btn btn-info btn-sm me-1',

            () => xemChiTietDangKy(dk.MaDK)

        );

        tdThaoTac.appendChild(btnXem);
        tdThaoTac.appendChild(taoNut('Chuyển lớp','btn btn-outline-primary btn-sm me-1',()=>chuyenLop93(dk)));

        // Chỉ hiện nút hủy nếu chưa thanh toán

        if (dk.TrangThai === 'Chưa thanh toán') {

            const btnHuy = taoNut(

                'Hủy',

                'btn btn-danger btn-sm',

                () => moFormHuy(dk)

            );

            tdThaoTac.appendChild(btnHuy);

        }

        tr.appendChild(tdThaoTac);

        tbody.appendChild(tr);

    });

}
// ==========================================
// 8. TÌM KIẾM, LỌC VÀ SẮP XẾP
// ==========================================

function capNhatBoLocNgay() {

    const tuyChon = document.getElementById(
        'locThoiGian'
    ).value === 'custom';

    document.getElementById('khungTuNgay')
        .classList.toggle('d-none', !tuyChon);

    document.getElementById('khungDenNgay')
        .classList.toggle('d-none', !tuyChon);

    document.getElementById('loiBoLocNgay')
        .classList.add('d-none');

    if (tuyChon) {

        const homNay = layNgayHienTai();

        document.getElementById('tuNgay').max = homNay;

        document.getElementById('denNgay').max = homNay;

        if (!document.getElementById('tuNgay').value) {

            document.getElementById('tuNgay').value =
                congNgay(homNay, -6);

        }

        if (!document.getElementById('denNgay').value) {

            document.getElementById('denNgay').value =
                homNay;

        }

    }

}


// Xác định khoảng thời gian cần lọc

function layKhoangThoiGian() {

    const luaChon = document.getElementById(
        'locThoiGian'
    ).value;

    const homNay = layNgayHienTai();

    let tuNgay = '';

    let denNgay = '';

    switch (luaChon) {

        case 'today':

            tuNgay = homNay;
            denNgay = homNay;

            break;

        case 'yesterday':

            tuNgay = congNgay(homNay, -1);
            denNgay = tuNgay;

            break;

        case '7':

            tuNgay = congNgay(homNay, -6);
            denNgay = homNay;

            break;

        case '30':

            tuNgay = congNgay(homNay, -29);
            denNgay = homNay;

            break;

        case 'month':

            tuNgay = homNay.slice(0, 7) + '-01';
            denNgay = homNay;

            break;

        case 'custom':

            tuNgay = document.getElementById(
                'tuNgay'
            ).value;

            denNgay = document.getElementById(
                'denNgay'
            ).value;

            if (!tuNgay || !denNgay) {

                throw new Error(
                    'Vui lòng chọn đầy đủ từ ngày và đến ngày!'
                );

            }

            if (tuNgay > denNgay) {

                throw new Error(
                    'Từ ngày không được lớn hơn đến ngày!'
                );

            }

            if (denNgay > homNay) {

                throw new Error(
                    'Ngày kết thúc không được lớn hơn ngày hiện tại!'
                );

            }

            break;

    }

    return { tuNgay, denNgay };

}


// Tìm kiếm và lọc danh sách đăng ký

function timKiemDangKy() {

    if (!duLieuSanSang) return;

    const tuKhoa = chuanHoaChuoi(
        document.getElementById('tuKhoa').value
    );

    const maLop = document.getElementById(
        'locLopHoc'
    ).value;

    const trangThai = document.getElementById(
        'locTrangThai'
    ).value;

    const sapXep = document.getElementById(
        'sapXep'
    ).value;

    const thongBaoLoi = document.getElementById(
        'loiBoLocNgay'
    );

    thongBaoLoi.classList.add('d-none');

    let khoangThoiGian;

    try {

        khoangThoiGian = layKhoangThoiGian();

    } catch (error) {

        thongBaoLoi.textContent = error.message;

        thongBaoLoi.classList.remove('d-none');

        hienThiDanhSach([]);

        return;

    }

    const { tuNgay, denNgay } = khoangThoiGian;

    const ketQua = danhSachDangKy.filter(dk => {

        // Lọc theo từ khóa

        const dungTuKhoa = [

            dk.MaDK,
            dk.MaHV,
            dk.TenHocVien,
            dk.MaLop,
            dk.TenLop,
            dk.TenKH,
            dk.TenNhanVien

        ].some(giaTri =>

            chuanHoaChuoi(giaTri).includes(tuKhoa)

        );

        // Lọc theo lớp học

        const dungLop =
            maLop === '' ||
            dk.MaLop === maLop;

        // Lọc theo trạng thái thanh toán

        let dungTrangThai = true;

        if (trangThai === 'Quá hạn') {

            dungTrangThai =
                layTrangThai(dk) === 'Quá hạn';

        } else if (trangThai !== '') {

            dungTrangThai =
                dk.TrangThai === trangThai;

        }

        // Lọc theo ngày đăng ký

        const ngayDangKy = dk.NgayDangKy

            ? String(dk.NgayDangKy).slice(0, 10)

            : '';

        let dungThoiGian = true;

        if (tuNgay || denNgay) {

            dungThoiGian =

                ngayDangKy !== '' &&

                (!tuNgay || ngayDangKy >= tuNgay) &&

                (!denNgay || ngayDangKy <= denNgay);

        }

        return dungTuKhoa &&
            dungLop &&
            dungTrangThai &&
            dungThoiGian;

    });


    // Sắp xếp danh sách đăng ký

    ketQua.sort((a, b) => {

        const ngayA = String(
            a.NgayDangKy ?? ''
        ).slice(0, 10);

        const ngayB = String(
            b.NgayDangKy ?? ''
        ).slice(0, 10);

        // Đăng ký thiếu ngày luôn nằm cuối

        if (!ngayA && ngayB) return 1;

        if (ngayA && !ngayB) return -1;

        // Ưu tiên sắp xếp theo ngày đăng ký

        const soSanhNgay = ngayA.localeCompare(ngayB);

        if (soSanhNgay !== 0) {

            return sapXep === 'old'

                ? soSanhNgay

                : -soSanhNgay;

        }

        // Nếu trùng ngày thì sắp xếp theo mã đăng ký

        const soSanhMa = String(a.MaDK ?? '')
            .localeCompare(

                String(b.MaDK ?? ''),

                'vi',

                { numeric: true }

            );

        return sapXep === 'old'

            ? soSanhMa

            : -soSanhMa;

    });

    hienThiDanhSach(ketQua);

}


// Làm mới danh sách

async function lamMoiDanhSach() {

    if (dangXuLy || dangTaiDuLieu) return;

    xoaBoLoc();

    anThongBao();

    await taiDuLieu();

}


// Đặt lại toàn bộ bộ lọc

function xoaBoLoc() {

    document.getElementById('tuKhoa').value = '';

    document.getElementById('locLopHoc').value = '';

    document.getElementById('locTrangThai').value = '';

    document.getElementById('locThoiGian').value = '';

    document.getElementById('sapXep').value = 'new';

    document.getElementById('tuNgay').value = '';

    document.getElementById('denNgay').value = '';

    capNhatBoLocNgay();

}




// ==========================================
// 9. TẠO MÃ ĐĂNG KÝ TỰ ĐỘNG
// ==========================================

function taoMaDangKy() {

    let soLonNhat = 0;

    danhSachDangKy.forEach(dk => {

        const ketQua = String(dk.MaDK)
            .match(/^DK(\d+)$/i);

        if (ketQua) {

            const so = Number(ketQua[1]);

            if (so > soLonNhat) {

                soLonNhat = so;

            }

        }

    });

    const maMoi = 'DK' +

        String(soLonNhat + 1).padStart(3, '0');

    return maMoi.length <= 10 ? maMoi : '';

}


// ==========================================
// 10. MỞ FORM ĐĂNG KÝ
// ==========================================

async function moFormDangKy(taiLai = true) {

    if (dangXuLy || dangTaiDuLieu) return;

    anThongBao();

    // Cập nhật dữ liệu mới nhất

    if (taiLai) {

        const thanhCong = await taiDuLieu();

        if (!thanhCong) return;

    }

    if (!duLieuSanSang) return;

    const maMoi = taoMaDangKy();

    if (!maMoi) {

        hienThiThongBao(
            'Không thể tạo mã đăng ký mới!',
            'danger'
        );

        return;

    }

    document.getElementById('formDangKy').reset();

    anThongBaoModal();

    anCanhBao();

    // Tự động tạo mã đăng ký

    document.getElementById('maDK').value = maMoi;

    // Ngày đăng ký mặc định là hôm nay

    const homNay = layNgayHienTai();

    document.getElementById('ngayDangKy').value =
        homNay;

    document.getElementById('ngayDangKy').max =
        homNay;

    // Hạn thanh toán mặc định sau 7 ngày

    document.getElementById('hanThanhToan').value =
        congNgay(homNay, 7);

    document.getElementById('hanThanhToan').min =
        homNay;

    // Hiển thị học viên và khóa học

    hienThiLuaChonHocVien();

    hienThiLuaChonKhoaHoc();

    // Xóa thông tin lớp học cũ

    document.getElementById('chonLopHoc')
        .innerHTML = `
            <option value="">-- Chọn lớp học --</option>
        `;

    document.getElementById('chonLopHoc')
        .disabled = true;

    document.getElementById('tongHocPhi').value = '';

    xoaThongTinLopHoc();

    document.getElementById('btnLuu').disabled = true;

    // Cập nhật trạng thái menu

    document.getElementById('menuDangKy')
        .classList.add('active');

    document.getElementById('menuDanhSach')
        .classList.remove('active');

    modalDangKy.show();

}


// ==========================================
// 11. HIỂN THỊ DANH SÁCH HỌC VIÊN
// ==========================================

function hienThiLuaChonHocVien() {

    const select = document.getElementById('chonHocVien');

    select.innerHTML = `
        <option value="">-- Chọn học viên --</option>
    `;

    danhSachHocVien.forEach(hocVien => {

        themOption(

            select,

            hocVien.MaHV,

            hocVien.MaHV + ' - ' + hocVien.HoTen

        );

    });

}


// ==========================================
// 12. HIỂN THỊ DANH SÁCH KHÓA HỌC
// ==========================================

function hienThiLuaChonKhoaHoc() {

    const select = document.getElementById('chonKhoaHoc');

    select.innerHTML = `
        <option value="">-- Chọn khóa học --</option>
    `;

    danhSachKhoaHoc.forEach(khoaHoc => {

        themOption(

            select,

            khoaHoc.MaKH,

            khoaHoc.MaKH + ' - ' + khoaHoc.TenKH

        );

    });

}


// ==========================================
// 13. TÍNH SỐ CHỖ CÒN TRỐNG
// ==========================================

function tinhChoConTrong(lop) {

    if (
        lop.SiSoToiDa == null ||
        lop.SiSoHienTai == null
    ) {

        return null;

    }

    const toiDa = Number(lop.SiSoToiDa);

    const hienTai = Number(lop.SiSoHienTai);

    if (
        !Number.isInteger(toiDa) ||
        !Number.isInteger(hienTai) ||
        toiDa <= 0 ||
        hienTai < 0
    ) {

        return null;

    }

    return Math.max(0, toiDa - hienTai);

}


// ==========================================
// 14. LỌC LỚP THEO KHÓA HỌC
// ==========================================

function hienThiLopTheoKhoaHoc() {

    const maKH = document.getElementById(
        'chonKhoaHoc'
    ).value;

    const select = document.getElementById('chonLopHoc');

    select.innerHTML = `
        <option value="">-- Chọn lớp học --</option>
    `;

    select.disabled = true;

    document.getElementById('tongHocPhi').value = '';

    document.getElementById('btnLuu').disabled = true;

    xoaThongTinLopHoc();

    anCanhBao();

    anThongBaoModal();

    const khoaHoc = danhSachKhoaHoc.find(

        item => item.MaKH === maKH

    );

    if (!khoaHoc) return;

    // Tự động hiển thị học phí

    document.getElementById('tongHocPhi').value =
        dinhDangTien(khoaHoc.HocPhi);

    // Chỉ hiển thị lớp đang mở và còn chỗ

    const lopPhuHop = danhSachLopHoc.filter(lop => {

        const choTrong = tinhChoConTrong(lop);

        return lop.MaKH === maKH &&

            lop.TrangThai === 'Đang mở' &&

            choTrong !== null &&

            choTrong > 0;

    });

    if (lopPhuHop.length === 0) {

        hienThiCanhBao(

            'Khóa học này chưa có lớp đang mở còn chỗ trống.'

        );

        return;

    }

    lopPhuHop.forEach(lop => {

        themOption(

            select,

            lop.MaLop,

            `${lop.MaLop} - ${lop.TenLop} - ${lop.CaHoc} (Còn ${tinhChoConTrong(lop)} chỗ)`

        );

    });

    select.disabled = false;

}


// ==========================================
// 15. HIỂN THỊ THÔNG TIN LỚP HỌC
// ==========================================

async function hienThiThongTinLopHoc() {

    const maLop = document.getElementById(
        'chonLopHoc'
    ).value;

    xoaThongTinLopHoc();

    anCanhBao();

    anThongBaoModal();

    const lop = danhSachLopHoc.find(

        item => item.MaLop === maLop

    );

    if (!lop) {

        kiemTraDangKySoBo();

        return;

    }

    // Chỉ hiển thị hai thông tin cần thiết

    document.getElementById('ngayBatDau').value =
        dinhDangNgay(lop.NgayBatDau);

    document.getElementById('caHoc').value =
        lop.CaHoc ?? '';

    // Kiểm tra lịch học ngầm

    await kiemTraLichHoc(maLop);

}

function xoaThongTinLopHoc() {

    lanTaiLich++;

    dangTaiLich = false;

    lichHocHopLe = false;

    document.getElementById('ngayBatDau').value = '';

    document.getElementById('caHoc').value = '';

    document.getElementById('btnLuu').disabled = true;

}


// ==========================================
// 16. KIỂM TRA LỊCH HỌC NGẦM
// ==========================================

async function kiemTraLichHoc(maLop) {

    const maLanTai = ++lanTaiLich;

    dangTaiLich = true;

    lichHocHopLe = false;

    document.getElementById('btnLuu').disabled = true;

    try {

        const data = await goiAPI(

            '/api/lichhoc-lop/' +
                encodeURIComponent(maLop)

        );

        // Bỏ qua dữ liệu nếu đã chọn lớp khác

        if (maLanTai !== lanTaiLich) return;

        if (!Array.isArray(data)) {

            throw new Error(
                'Dữ liệu lịch học không hợp lệ!'
            );

        }

        lichHocHopLe = data.length > 0;

        dangTaiLich = false;

        kiemTraDangKySoBo();

    } catch (error) {

        if (maLanTai !== lanTaiLich) return;

        dangTaiLich = false;

        lichHocHopLe = false;

        document.getElementById('btnLuu')
            .disabled = true;

        hienThiCanhBao(error.message);

    }

}


// ==========================================
// 17. KIỂM TRA ĐĂNG KÝ SƠ BỘ
// ==========================================

function kiemTraDangKySoBo() {

    anCanhBao();

    const btnLuu = document.getElementById('btnLuu');

    btnLuu.disabled = true;

    const maHV = document.getElementById(
        'chonHocVien'
    ).value;

    const maLop = document.getElementById(
        'chonLopHoc'
    ).value;

    const maKH = document.getElementById(
        'chonKhoaHoc'
    ).value;

    if (!maLop) {

        if (maKH) {

            const coLop = danhSachLopHoc.some(lop =>

                lop.MaKH === maKH &&

                lop.TrangThai === 'Đang mở' &&

                tinhChoConTrong(lop) > 0

            );

            if (!coLop) {

                hienThiCanhBao(
                    'Khóa học này chưa có lớp đang mở còn chỗ trống.'
                );

            }

        }

        return false;

    }

    const lop = danhSachLopHoc.find(

        item => item.MaLop === maLop

    );

    // Kiểm tra trạng thái lớp

    if (!lop || lop.TrangThai !== 'Đang mở') {

        hienThiCanhBao(
            'Lớp học không còn mở đăng ký!'
        );

        return false;

    }

    // Kiểm tra sĩ số

    const choTrong = tinhChoConTrong(lop);

    if (choTrong === null || choTrong <= 0) {

        hienThiCanhBao(
            'Lớp học đã hết chỗ hoặc sĩ số không hợp lệ!'
        );

        return false;

    }

    // Kiểm tra trùng đăng ký

    if (maHV) {

        const daDangKy = danhSachDangKy.some(dk =>

            dk.MaHV === maHV &&

            dk.MaLop === maLop

        );

        if (daDangKy) {

            hienThiCanhBao(
                'Học viên đã đăng ký lớp học này!'
            );

            return false;

        }

    }

    // Kiểm tra lịch học

    if (dangTaiLich) {

        return false;

    }

    if (!lichHocHopLe) {

        hienThiCanhBao(
            'Lớp học chưa có lịch học hợp lệ hoặc không thể tải lịch học!'
        );

        return false;

    }

    if (!maHV) return false;

    // Kiểm tra học phí

    const khoaHoc = danhSachKhoaHoc.find(

        item => item.MaKH === maKH

    );

    if (
        !khoaHoc ||
        khoaHoc.HocPhi == null ||
        !Number.isFinite(Number(khoaHoc.HocPhi)) ||
        Number(khoaHoc.HocPhi) < 0
    ) {

        hienThiCanhBao(
            'Học phí của khóa học không hợp lệ!'
        );

        return false;

    }

    // Đủ điều kiện sơ bộ

    btnLuu.disabled = dangXuLy;

    return true;

}


// ==========================================
// 18. LẤY DỮ LIỆU BIỂU MẪU
// ==========================================

function layDuLieuForm() {

    return {

        MaDK: document.getElementById('maDK')
            .value.trim().toUpperCase(),

        MaHV: document.getElementById('chonHocVien')
            .value,

        MaLop: document.getElementById('chonLopHoc')
            .value,

        NgayDangKy: document.getElementById('ngayDangKy')
            .value,

        HanThanhToan: document.getElementById('hanThanhToan')
            .value

    };

}


// ==========================================
// 19. KIỂM TRA DỮ LIỆU
// ==========================================

function kiemTraDuLieu(data) {

    if (!/^[A-Z0-9]{1,10}$/.test(data.MaDK)) {

        throw new Error('Mã đăng ký không hợp lệ!');

    }

    if (!data.MaHV) {

        throw new Error('Vui lòng chọn học viên!');

    }

    if (!data.MaLop) {

        throw new Error('Vui lòng chọn lớp học!');

    }

    if (!data.NgayDangKy || !data.HanThanhToan) {

        throw new Error(
            'Vui lòng nhập đầy đủ ngày đăng ký và hạn thanh toán!'
        );

    }

    if (data.NgayDangKy > layNgayHienTai()) {

        throw new Error(
            'Ngày đăng ký không được lớn hơn ngày hiện tại!'
        );

    }

    if (data.HanThanhToan < data.NgayDangKy) {

        throw new Error(
            'Hạn thanh toán không được trước ngày đăng ký!'
        );

    }

    if (!kiemTraDangKySoBo()) {

        throw new Error(

            document.getElementById('canhBaoDangKy')
                .textContent ||

            'Thông tin đăng ký chưa hợp lệ!'

        );

    }

}


// ==========================================
// 20. LƯU ĐĂNG KÝ
// ==========================================

async function luuDangKy(event) {

    event.preventDefault();

    if (dangXuLy) return;

    anThongBaoModal();

    const btnLuu = document.getElementById('btnLuu');

    dangXuLy = true;

    btnLuu.disabled = true;

    btnLuu.textContent = 'Đang đăng ký...';

    try {

        const data = layDuLieuForm();

        kiemTraDuLieu(data);

        // Backend tự xác định:
        // MaNV, TongHocPhi, TrangThai
        // Đồng thời kiểm tra trùng lịch học

        await goiAPI('/api/dangky', {

            method: 'POST',

            headers: {

                'Content-Type': 'application/json'

            },

            body: JSON.stringify(data)

        });

        dangXuLy = false;

        modalDangKy.hide();

        xoaBoLoc();

        hienThiThongBao(

            'Đăng ký học thành công!',

            'success'

        );

        await taiDuLieu();

    } catch (error) {

        hienThiThongBaoModal(error.message);

    } finally {

        dangXuLy = false;

        btnLuu.textContent = 'Xác nhận đăng ký';

        kiemTraDangKySoBo();

    }

}


// ==========================================
// 21. XEM CHI TIẾT ĐĂNG KÝ
// ==========================================

async function xemChiTietDangKy(maDK) {

    if (dangXuLy || dangTaiDuLieu) return;

    dangXuLy = true;

    anThongBao();

    try {

        // Cập nhật dữ liệu mới nhất

        const [
            dangKyMoi,
            lopHocMoi
        ] = await Promise.all([

            goiAPI('/api/tuvan/dang-ky'),

            goiAPI('/api/danhsach-lophoc')

        ]);

        if (
            !Array.isArray(dangKyMoi) ||
            !Array.isArray(lopHocMoi)
        ) {

            throw new Error(
                'Dữ liệu trả về không hợp lệ!'
            );

        }

        danhSachDangKy = dangKyMoi;

        danhSachLopHoc = lopHocMoi;

        hienThiThongKe();

        hienThiBoLocLopHoc();

        timKiemDangKy();

        const dk = danhSachDangKy.find(

            item => item.MaDK === maDK

        );

        if (!dk) {

            throw new Error(
                'Không tìm thấy đăng ký!'
            );

        }

        const lop = danhSachLopHoc.find(

            item => item.MaLop === dk.MaLop

        );

        const tbody = document.getElementById('bangChiTiet');

        tbody.innerHTML = '';

        const thongTin = [

            ['Mã đăng ký', dk.MaDK],

            ['Mã học viên', dk.MaHV],

            ['Họ và tên học viên', dk.TenHocVien],

            ['Mã lớp', dk.MaLop],

            ['Tên lớp', dk.TenLop],

            ['Khóa học', dk.TenKH || lop?.TenKH],

            ['Giảng viên', lop?.TenGiangVien],

            ['Ngày đăng ký', dinhDangNgay(dk.NgayDangKy)],

            ['Ngày bắt đầu', dinhDangNgay(lop?.NgayBatDau)],

            ['Ngày kết thúc', dinhDangNgay(lop?.NgayKetThuc)],

            ['Ca học', lop?.CaHoc],

            ['Phòng học', lop?.PhongHoc],

            ['Hạn thanh toán', dinhDangNgay(dk.HanThanhToan)],

            ['Tổng học phí', dinhDangTien(dk.TongHocPhi)],

            ['Trạng thái thanh toán', dk.TinhTrang || layTrangThai(dk)],
            ['Đã thu', dinhDangTien(dk.DaThu)],
            ['Còn nợ', dinhDangTien(dk.ConNo)],
            ['Phiếu thu', dk.MaPhieuThu || '—'],

            ['Mã nhân viên', dk.MaNV],

            ['Nhân viên tư vấn', dk.TenNhanVien]

        ];

        thongTin.forEach(([ten, giaTri]) => {

            const tr = document.createElement('tr');

            const th = document.createElement('th');

            th.scope = 'row';

            th.textContent = ten;

            tr.appendChild(th);

            themO(tr, giaTri);

            tbody.appendChild(tr);

        });

        modalChiTiet.show();

    } catch (error) {

        hienThiThongBao(error.message, 'danger');

    } finally {

        dangXuLy = false;

    }

}


// ==========================================
// 22. MỞ MODAL HỦY ĐĂNG KÝ
// ==========================================

function moFormHuy(dk) {

    if (dangXuLy || dangTaiDuLieu) return;

    if (dk.TrangThai !== 'Chưa thanh toán') {

        hienThiThongBao(

            'Không được hủy đăng ký đã thanh toán!',

            'danger'

        );

        return;

    }

    maDangKyCanHuy = dk.MaDK;

    document.getElementById('noiDungHuy')
        .textContent =

            `Bạn có chắc chắn muốn hủy đăng ký ${dk.MaDK} của học viên ${dk.TenHocVien || dk.MaHV} tại lớp ${dk.TenLop || dk.MaLop} không?`;

    document.getElementById('thongBaoHuy')
        .classList.add('d-none');

    modalHuy.show();

}


// ==========================================
// 23. HỦY ĐĂNG KÝ
// ==========================================

async function huyDangKy() {

    if (dangXuLy || !maDangKyCanHuy) return;

    const btnHuy = document.getElementById(
        'btnXacNhanHuy'
    );

    const thongBaoHuy = document.getElementById(
        'thongBaoHuy'
    );

    thongBaoHuy.classList.add('d-none');

    dangXuLy = true;

    btnHuy.disabled = true;

    btnHuy.textContent = 'Đang xử lý...';

    try {

        await goiAPI(

            '/api/dangky/' +
                encodeURIComponent(maDangKyCanHuy),

            {

                method: 'DELETE'

            }

        );

        dangXuLy = false;

        modalHuy.hide();

        maDangKyCanHuy = null;

        xoaBoLoc();

        hienThiThongBao(

            'Hủy đăng ký thành công!',

            'success'

        );

        await taiDuLieu();

    } catch (error) {

        thongBaoHuy.textContent = error.message;

        thongBaoHuy.classList.remove('d-none');

    } finally {

        dangXuLy = false;

        btnHuy.disabled = false;

        btnHuy.textContent = 'Xác nhận hủy đăng ký';

    }

}


// ==========================================
// 24. CÁC HÀM TẠO PHẦN TỬ
// ==========================================

function themO(tr, giaTri) {

    const td = document.createElement('td');

    td.textContent = giaTri ?? '—';

    tr.appendChild(td);

}

function themOption(select, value, noiDung) {

    const option = document.createElement('option');

    option.value = value;

    option.textContent = noiDung;

    select.appendChild(option);

}

function taoNut(noiDung, className, hamXuLy) {

    const button = document.createElement('button');

    button.type = 'button';

    button.className = className;

    button.textContent = noiDung;

    button.addEventListener('click', hamXuLy);

    return button;

}


// ==========================================
// 25. CHUẨN HÓA CHUỖI TÌM KIẾM
// ==========================================

function chuanHoaChuoi(giaTri) {

    return String(giaTri ?? '')

        .normalize('NFD')

        .replace(/[\u0300-\u036f]/g, '')

        .replace(/đ/g, 'd')

        .replace(/Đ/g, 'D')

        .toLowerCase()

        .trim();

}


// ==========================================
// 26. XỬ LÝ NGÀY
// ==========================================

function layNgayHienTai() {

    const cacPhan = new Intl.DateTimeFormat('en-CA', {

        timeZone: 'Asia/Ho_Chi_Minh',

        year: 'numeric',

        month: '2-digit',

        day: '2-digit'

    }).formatToParts(new Date());

    const layPhan = loai =>

        cacPhan.find(phan => phan.type === loai).value;

    return `${layPhan('year')}-${layPhan('month')}-${layPhan('day')}`;

}
function congNgay(chuoiNgay, soNgay) {

    const ngay = new Date(
        chuoiNgay + 'T00:00:00Z'
    );

    ngay.setUTCDate(
        ngay.getUTCDate() + soNgay
    );

    return ngay.toISOString().slice(0, 10);

}

function dinhDangNgay(giaTri) {

    if (!giaTri) return '—';

    const [nam, thang, ngay] =

        String(giaTri).slice(0, 10).split('-');

    if (!nam || !thang || !ngay) return '—';

    return `${ngay}/${thang}/${nam}`;

}


// ==========================================
// 27. ĐỊNH DẠNG TIỀN
// ==========================================

function dinhDangTien(giaTri) {

    if (
        giaTri === null ||
        giaTri === undefined ||
        giaTri === ''
    ) {

        return '—';

    }

    const soTien = Number(giaTri);

    if (!Number.isFinite(soTien)) {

        return '—';

    }

    return soTien.toLocaleString('vi-VN') + ' đ';

}


// ==========================================
// 28. HIỂN THỊ THÔNG BÁO
// ==========================================

function hienThiThongBao(noiDung, loai) {

    const thongBao = document.getElementById('thongBao');

    thongBao.className = 'alert alert-' + loai;

    thongBao.textContent = noiDung;

}

function anThongBao() {

    document.getElementById('thongBao')
        .classList.add('d-none');

}

function hienThiThongBaoModal(noiDung) {

    const thongBao = document.getElementById(
        'thongBaoModal'
    );

    thongBao.textContent = noiDung;

    thongBao.classList.remove('d-none');

}

function anThongBaoModal() {

    document.getElementById('thongBaoModal')
        .classList.add('d-none');

}

function hienThiCanhBao(noiDung) {

    const canhBao = document.getElementById(
        'canhBaoDangKy'
    );

    canhBao.textContent = noiDung;

    canhBao.classList.remove('d-none');

}

function anCanhBao() {

    const canhBao = document.getElementById(
        'canhBaoDangKy'
    );

    canhBao.textContent = '';

    canhBao.classList.add('d-none');

}


// ==========================================
// 29. CẬP NHẬT KHI QUAY LẠI TRANG
// ==========================================

window.addEventListener('pageshow', function (event) {

    if (event.persisted && !dangXuLy) {

        if (document.getElementById('modalDangKy')
            .classList.contains('show')) {

            // Mở lại trang để tránh dùng dữ liệu form cũ

            window.location.reload();

        } else {

            taiDuLieu();

        }

    }

});


function chuyenLop93(dk){
 const list=danhSachLopHoc.filter(l=>l.MaLop!==dk.MaLop && l.MaKH===dk.MaKH && l.TrangThai==='Đang mở' && tinhChoConTrong(l)>0);
 const box=document.createElement('dialog');
 box.style.cssText='border:0;border-radius:20px;padding:26px;color:#123e67;width:min(92vw,480px);box-shadow:0 24px 70px #15395555';
 box.innerHTML='<form><h4>Chuyển lớp</h4><p></p><label class="d-block mb-3">Lớp đang mở cùng khóa<select class="form-select mt-1" required></select></label><label class="d-block">Lý do chuyển lớp<textarea class="form-control mt-1" maxlength="200" required></textarea></label><div class="text-danger my-3" role="alert"></div><div class="d-flex justify-content-end gap-2"><button type="button" class="btn btn-light">Đóng</button><button class="btn btn-primary">Xác nhận chuyển</button></div></form>';
 const $=q=>box.querySelector(q),send=$('button:last-child'),close=$('button'),msg=$('[role=alert]');
 $('p').textContent=dk.MaDK+' · '+dk.TenHocVien+' · '+dk.TenLop;
 $('select').add(new Option('Chọn lớp mới',''));
 for(const l of list)$('select').add(new Option(l.MaLop+' · '+l.TenLop+' · '+(l.CaHoc||'')+' · Còn '+tinhChoConTrong(l)+' chỗ',l.MaLop));
 if(!list.length){msg.textContent='Chưa có lớp khác đang mở và còn chỗ trong khóa này.';send.disabled=true}
 close.onclick=()=>box.close();
 box.oncancel=e=>{if(close.disabled)e.preventDefault()};
 box.onclose=()=>box.remove();
 $('form').onsubmit=async e=>{
   e.preventDefault();
   if(send.disabled)return;
   send.disabled=close.disabled=true;msg.textContent='';
   try{
     const r=await goiAPI('/api/tuvan/chuyen-lop',{method:'POST',headers:{'Content-Type':'application/json'},
       body:JSON.stringify({MaDK:dk.MaDK,MaHV:dk.MaHV,MaLopCu:dk.MaLop,MaLopMoi:$('select').value,LyDo:$('textarea').value.trim()})});
     box.close();await taiDuLieu();hienThiThongBao(r.message,'success');
   }catch(err){msg.textContent=err.message;send.disabled=close.disabled=false}
 };
 document.body.append(box);box.showModal();
}
