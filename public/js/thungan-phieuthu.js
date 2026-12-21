
// ==========================================
// QUẢN LÝ PHIẾU THU VÀ LỊCH SỬ THANH TOÁN
// NHÂN VIÊN THU NGÂN - ANI
// ==========================================

let danhSachPhieuThu = [];

let modalChiTiet;

let dangTaiDuLieu = false;

let dangXemChiTiet = false;

let phieuThuDangXem = null;

let cheDoLichSu = false;


// ==========================================
// 1. KHỞI TẠO TRANG
// ==========================================

document.addEventListener('DOMContentLoaded', function () {

    modalChiTiet = new bootstrap.Modal(

        document.getElementById('modalChiTiet')

    );

    // Xác định chế độ giao diện

    khoiTaoCheDoTrang();

    // Nút tìm kiếm

    document.getElementById('btnTimKiem')
        .addEventListener('click', timKiemPhieuThu);

    // Tìm kiếm ngay khi nhập

    document.getElementById('tuKhoa')
        .addEventListener('input', timKiemPhieuThu);

    // Tìm kiếm khi nhấn Enter

    document.getElementById('tuKhoa')
        .addEventListener('keydown', function (event) {

            if (event.key === 'Enter') {

                event.preventDefault();

                timKiemPhieuThu();

            }

        });

    // Lọc phương thức

    document.getElementById('locPhuongThuc')
        .addEventListener('change', timKiemPhieuThu);

    // Lọc khoảng thời gian

    document.getElementById('tuNgay')
        .addEventListener('change', timKiemPhieuThu);

    document.getElementById('denNgay')
        .addEventListener('change', timKiemPhieuThu);

    // Sắp xếp

    document.getElementById('sapXep')
        .addEventListener('change', timKiemPhieuThu);

    // Làm mới

    document.getElementById('btnLamMoi')
        .addEventListener('click', lamMoiDanhSach);

    // In phiếu thu

    document.getElementById('btnInPhieuThu')
        .addEventListener('click', inPhieuThu);

    // Tải dữ liệu

    taiDuLieu();

});


// ==========================================
// 2. KHỞI TẠO CHẾ ĐỘ TRANG
// ==========================================

function khoiTaoCheDoTrang() {

    const params = new URLSearchParams(

        window.location.search

    );

    cheDoLichSu = params.get('lichsu') === '1';

    const menuPhieuThu =
        document.getElementById('menuPhieuThu');

    const menuLichSu =
        document.getElementById('menuLichSu');

    if (cheDoLichSu) {

        document.title =
            'Lịch sử thanh toán - ANI English Center';

        document.getElementById('tieuDeTrang')
            .textContent = 'Lịch sử thanh toán';

        document.getElementById('tieuDeNoiDung')
            .textContent = 'Lịch sử thanh toán học phí';

        document.getElementById('moTaTrang')
            .textContent =

                'Theo dõi các giao dịch thanh toán ' +

                'học phí đã được ghi nhận tại trung tâm.';

        document.getElementById('tieuDeDanhSach')
            .textContent = 'Danh sách giao dịch thanh toán';

        document.getElementById('sapXep')
            .value = 'moi-nhat';

        menuPhieuThu.classList.remove('active');

        menuLichSu.classList.add('active');

    } else {

        document.getElementById('sapXep')
            .value = 'ma-phieu';

        menuPhieuThu.classList.add('active');

        menuLichSu.classList.remove('active');

    }

}


// ==========================================
// 3. GỌI API
// ==========================================

async function goiAPI(url) {

    const response = await fetch(url, {

        method: 'GET',

        cache: 'no-store'

    });

    if (response.status === 401) {

        window.location.replace('/login.html');

        throw new Error(
            'Phiên đăng nhập đã hết hạn!'
        );

    }

    if (response.status === 403) {

        throw new Error(

            'Bạn không có quyền truy cập dữ liệu này!'

        );

    }

    const data = await response.json()
        .catch(() => null);

    if (!response.ok) {

        throw new Error(

            data?.message ||

            'Không thể tải dữ liệu từ máy chủ!'

        );

    }

    if (data === null) {

        throw new Error(
            'Dữ liệu trả về không hợp lệ!'
        );

    }

    return data;

}


// ==========================================
// 4. TẢI DỮ LIỆU TỪ SQL SERVER
// ==========================================

async function taiDuLieu() {

    if (dangTaiDuLieu) return;

    dangTaiDuLieu = true;

    anThongBao();

    document.getElementById('btnLamMoi')
        .disabled = true;

    document.getElementById('bangPhieuThu')
        .innerHTML = `

            <tr>
                <td colspan="12"
                    class="text-center text-muted">

                    Đang tải dữ liệu...

                </td>
            </tr>

        `;

    try {

        const [

            hocPhi,

            thongKe

        ] = await Promise.all([

            goiAPI('/api/danhsach-hocphi'),

            goiAPI('/api/thongke-hocphi')

        ]);

        if (
            !Array.isArray(hocPhi) ||
            !thongKe ||
            typeof thongKe !== 'object'
        ) {

            throw new Error(
                'Dữ liệu phiếu thu không hợp lệ!'
            );

        }

        // Chỉ lấy những đăng ký đã có phiếu thu

        danhSachPhieuThu = hocPhi.filter(item =>

            item.MaPhieuThu &&

            item.NgayThanhToan

        );

        // Hiển thị thống kê

        hienThiThongKe(thongKe);

        // Hiển thị danh sách

        timKiemPhieuThu();

    } catch (error) {

        console.error(
            'Lỗi tải danh sách phiếu thu:',
            error
        );

        danhSachPhieuThu = [];

        xoaThongKe();

        document.getElementById('soLuongHienThi')
            .textContent = '0';

        document.getElementById('tongTienKetQua')
            .textContent = '--';

        hienThiThongBao(error.message);

        document.getElementById('bangPhieuThu')
            .innerHTML = `

                <tr>
                    <td colspan="12"
                        class="text-center text-danger">

                        Không thể tải danh sách phiếu thu.

                    </td>
                </tr>

            `;

    } finally {

        dangTaiDuLieu = false;

        document.getElementById('btnLamMoi')
            .disabled = false;

    }

}


// ==========================================
// 5. HIỂN THỊ THỐNG KÊ
// ==========================================

function hienThiThongKe(thongKe) {

    const danhSachTienMat =
        danhSachPhieuThu.filter(item =>

            item.PhuongThuc === 'Tiền mặt'

        );

    const danhSachChuyenKhoan =
        danhSachPhieuThu.filter(item =>

            item.PhuongThuc === 'Chuyển khoản'

        );

    const tongTienMat =
        tinhTongTien(danhSachTienMat);

    const tongChuyenKhoan =
        tinhTongTien(danhSachChuyenKhoan);

    document.getElementById('tongPhieuThu')
        .textContent = thongKe.TongPhieuThu ?? '--';

    document.getElementById('tongDaThu')
        .textContent = dinhDangTien(

            thongKe.TongDaThu

        );

    document.getElementById('tongTienMat')
        .textContent = dinhDangTien(tongTienMat);

    document.getElementById('tongChuyenKhoan')
        .textContent = dinhDangTien(tongChuyenKhoan);

    document.getElementById('soPhieuTienMat')
        .textContent =

            `${danhSachTienMat.length} phiếu thu tiền mặt`;

    document.getElementById('soPhieuChuyenKhoan')
        .textContent =

            `${danhSachChuyenKhoan.length} phiếu thu chuyển khoản`;

}


// ==========================================
// 6. TÍNH TỔNG SỐ TIỀN
// ==========================================

function tinhTongTien(danhSach) {

    return danhSach.reduce((tong, item) => {

        const soTien = Number(item.SoTienDaThu);

        return tong + (

            Number.isFinite(soTien) ? soTien : 0

        );

    }, 0);

}


// ==========================================
// 7. TÌM KIẾM VÀ LỌC PHIẾU THU
// ==========================================

function timKiemPhieuThu() {

    const tuKhoa = chuanHoaChuoi(

        document.getElementById('tuKhoa').value

    );

    const phuongThuc =
        document.getElementById('locPhuongThuc').value;

    const tuNgay =
        document.getElementById('tuNgay').value;

    const denNgay =
        document.getElementById('denNgay').value;

    const thongBaoBoLoc =
        document.getElementById('thongBaoBoLoc');

    thongBaoBoLoc.classList.add('d-none');

    // Kiểm tra khoảng thời gian

    if (
        tuNgay &&
        denNgay &&
        tuNgay > denNgay
    ) {

        thongBaoBoLoc.textContent =

            'Từ ngày không được lớn hơn đến ngày!';

        thongBaoBoLoc.classList.remove('d-none');

        hienThiDanhSach([]);

        return;

    }

    const ketQua = danhSachPhieuThu.filter(item => {

        // Điều kiện từ khóa

        const noiDung = [

            item.MaPhieuThu,

            item.MaDK,

            item.MaHV,

            item.TenHocVien,

            item.MaLop,

            item.TenLop,

            item.TenNhanVien

        ];

        const dungTuKhoa =

            !tuKhoa ||

            noiDung.some(giaTri =>

                chuanHoaChuoi(giaTri)
                    .includes(tuKhoa)

            );

        // Điều kiện phương thức

        const dungPhuongThuc =

            !phuongThuc ||

            item.PhuongThuc === phuongThuc;

        // Điều kiện ngày thanh toán

        const ngayThanhToan = String(

            item.NgayThanhToan || ''

        ).slice(0, 10);

        const dungTuNgay =

            !tuNgay ||

            ngayThanhToan >= tuNgay;

        const dungDenNgay =

            !denNgay ||

            ngayThanhToan <= denNgay;

        return (

            dungTuKhoa &&

            dungPhuongThuc &&

            dungTuNgay &&

            dungDenNgay

        );

    });

    // Sắp xếp kết quả

    sapXepDanhSach(ketQua);

    // Hiển thị

    hienThiDanhSach(ketQua);

}


// ==========================================
// 8. SẮP XẾP DANH SÁCH
// ==========================================

function sapXepDanhSach(danhSach) {

    const kieuSapXep =
        document.getElementById('sapXep').value;

    danhSach.sort((a, b) => {

        const ngayA = String(

            a.NgayThanhToan || ''

        ).slice(0, 10);

        const ngayB = String(

            b.NgayThanhToan || ''

        ).slice(0, 10);

        const maA = String(a.MaPhieuThu || '');

        const maB = String(b.MaPhieuThu || '');

        const tienA = Number(a.SoTienDaThu) || 0;

        const tienB = Number(b.SoTienDaThu) || 0;

        // Mới nhất

        if (kieuSapXep === 'moi-nhat') {

            return (

                ngayB.localeCompare(ngayA) ||

                maB.localeCompare(

                    maA,

                    'vi',

                    { numeric: true }

                )

            );

        }

        // Cũ nhất

        if (kieuSapXep === 'cu-nhat') {

            return (

                ngayA.localeCompare(ngayB) ||

                maA.localeCompare(

                    maB,

                    'vi',

                    { numeric: true }

                )

            );

        }

        // Số tiền giảm dần

        if (kieuSapXep === 'tien-giam') {

            return tienB - tienA;

        }

        // Số tiền tăng dần

        if (kieuSapXep === 'tien-tang') {

            return tienA - tienB;

        }

        // Theo mã phiếu thu

        return maA.localeCompare(

            maB,

            'vi',

            { numeric: true }

        );

    });

}


// ==========================================
// 9. HIỂN THỊ DANH SÁCH PHIẾU THU
// ==========================================

function hienThiDanhSach(danhSach) {

    const tbody =
        document.getElementById('bangPhieuThu');

    tbody.innerHTML = '';

    document.getElementById('soLuongHienThi')
        .textContent = danhSach.length;

    document.getElementById('tongTienKetQua')
        .textContent = dinhDangTien(

            tinhTongTien(danhSach)

        );

    // Không có kết quả

    if (danhSach.length === 0) {

        tbody.innerHTML = `

            <tr>
                <td colspan="12"
                    class="text-center text-muted">

                    Không tìm thấy phiếu thu phù hợp.

                </td>
            </tr>

        `;

        return;

    }

    danhSach.forEach((item, index) => {

        const tr = document.createElement('tr');

        // STT

        themO(tr, index + 1);

        // Mã phiếu thu

        themO(tr, item.MaPhieuThu);

        // Mã đăng ký

        themO(tr, item.MaDK);

        // Mã học viên

        themO(tr, item.MaHV);

        // Họ tên

        themO(tr, item.TenHocVien);

        // Lớp học

        themO(tr, item.TenLop);

        // Ngày thanh toán

        themO(

            tr,

            dinhDangNgay(item.NgayThanhToan)

        );

        // Số tiền

        const tdSoTien =
            document.createElement('td');

        tdSoTien.textContent = dinhDangTien(

            item.SoTienDaThu

        );

        tdSoTien.className = 'text-success fw-bold';

        tr.appendChild(tdSoTien);

        // Phương thức

        const tdPhuongThuc =
            document.createElement('td');

        tdPhuongThuc.appendChild(

            taoNhanPhuongThuc(item.PhuongThuc)

        );

        tr.appendChild(tdPhuongThuc);

        // Nhân viên thu ngân

        themO(tr, item.TenNhanVien);

        // Trạng thái

        const tdTrangThai =
            document.createElement('td');

        tdTrangThai.appendChild(

            taoNhanTrangThai(item.TrangThai)

        );

        tr.appendChild(tdTrangThai);

        // Thao tác

        const tdThaoTac =
            document.createElement('td');

        tdThaoTac.className = 'cot-thao-tac';

        const btnXem =
            document.createElement('button');

        btnXem.type = 'button';

        btnXem.className = 'btn btn-info btn-sm';

        btnXem.textContent = 'Xem';

        btnXem.addEventListener('click', function () {

            xemChiTietPhieuThu(item.MaPhieuThu);

        });

        tdThaoTac.appendChild(btnXem);
        // Nút in phiếu thu trực tiếp

        const btnIn = document.createElement('button');

        btnIn.type = 'button';

        btnIn.className = 'btn btn-success btn-sm ms-1';

        btnIn.textContent = 'In phiếu thu';

        btnIn.title = 'In phiếu thu';

        btnIn.setAttribute('aria-label', 'In phiếu thu');

        btnIn.addEventListener('click', async function () {

            if (dangXemChiTiet) return;

            await xemChiTietPhieuThu(item.MaPhieuThu);

            if (
                phieuThuDangXem &&
                phieuThuDangXem.MaPhieuThu === item.MaPhieuThu &&
                !dangXemChiTiet
            ) {

                inPhieuThu();

            }

        });

        tdThaoTac.appendChild(btnIn);

        tr.appendChild(tdThaoTac);

        tbody.appendChild(tr);

    });

}


// ==========================================
// 10. TẠO NHÃN PHƯƠNG THỨC
// ==========================================

function taoNhanPhuongThuc(phuongThuc) {

    const badge =
        document.createElement('span');

    badge.className = 'badge';

    if (phuongThuc === 'Tiền mặt') {

        badge.classList.add('bg-success');

    } else if (phuongThuc === 'Chuyển khoản') {

        badge.classList.add('bg-primary');

    } else {

        badge.classList.add('bg-secondary');

    }

    badge.textContent = phuongThuc || 'Không xác định';

    return badge;

}


// ==========================================
// 11. TẠO NHÃN TRẠNG THÁI
// ==========================================

function taoNhanTrangThai(trangThai) {

    const badge =
        document.createElement('span');

    badge.className = 'badge';

    if (trangThai === 'Đã thanh toán') {

        badge.classList.add('bg-success');

    } else {

        badge.classList.add(

            'bg-warning',

            'text-dark'

        );

    }

    badge.textContent = trangThai || 'Không xác định';

    return badge;

}


// ==========================================
// 12. XEM CHI TIẾT PHIẾU THU
// ==========================================

async function xemChiTietPhieuThu(maPhieuThu) {

    if (dangXemChiTiet) return;

    dangXemChiTiet = true;

    phieuThuDangXem = null;

    const thongBaoChiTiet =
        document.getElementById('thongBaoChiTiet');

    const noiDung =
        document.getElementById('noiDungPhieuThu');

    const dangTai =
        document.getElementById('dangTaiChiTiet');

    const btnIn =
        document.getElementById('btnInPhieuThu');

    thongBaoChiTiet.classList.add('d-none');

    noiDung.classList.add('d-none');

    dangTai.classList.remove('d-none');

    btnIn.disabled = true;

    modalChiTiet.show();

    try {

        const [

            phieuThu,

            danhSachHocPhi

        ] = await Promise.all([

            goiAPI(

                '/api/hocphi/' +

                encodeURIComponent(maPhieuThu)

            ),

            goiAPI('/api/danhsach-hocphi')

        ]);

        if (!Array.isArray(danhSachHocPhi)) {

            throw new Error(
                'Dữ liệu học phí không hợp lệ!'
            );

        }

        const thongTin = danhSachHocPhi.find(

            item => item.MaPhieuThu === maPhieuThu

        );

        if (!thongTin) {

            throw new Error(
                'Không tìm thấy thông tin phiếu thu!'
            );

        }

        if (
            phieuThu.MaPhieuThu !== maPhieuThu ||
            phieuThu.MaDK !== thongTin.MaDK
        ) {

            throw new Error(
                'Thông tin phiếu thu không đồng nhất!'
            );

        }

        // Kết hợp dữ liệu phiếu thu
        // với thông tin học viên và lớp học

        phieuThuDangXem = {

            ...thongTin,

            ...phieuThu,

            SoTienDaThu: phieuThu.SoTien

        };

        // Kiểm tra dữ liệu trước khi in

        const soTien = Number(
            phieuThuDangXem.SoTienDaThu
        );

        const tongHocPhi = Number(
            phieuThuDangXem.TongHocPhi
        );

        if (
            phieuThuDangXem.TrangThai !== 'Đã thanh toán' ||
            !Number.isFinite(soTien) ||
            !Number.isFinite(tongHocPhi) ||
            soTien <= 0 ||
            soTien !== tongHocPhi
        ) {

            throw new Error(

                'Phiếu thu có dữ liệu thanh toán ' +

                'không đồng nhất. Cần kiểm tra lại.'

            );

        }

        hienThiChiTietPhieuThu(phieuThuDangXem);

        noiDung.classList.remove('d-none');

        btnIn.disabled = false;

    } catch (error) {

        console.error(
            'Lỗi xem chi tiết phiếu thu:',
            error
        );

        phieuThuDangXem = null;

        thongBaoChiTiet.textContent = error.message;

        thongBaoChiTiet.classList.remove('d-none');

    } finally {

        dangTai.classList.add('d-none');

        dangXemChiTiet = false;

    }

}


// ==========================================
// 13. HIỂN THỊ NỘI DUNG PHIẾU THU
// ==========================================

function hienThiChiTietPhieuThu(item) {

    ganNoiDung(

        'chiTietMaPhieuThu',

        item.MaPhieuThu

    );

    ganNoiDung(

        'chiTietNgayThanhToan',

        dinhDangNgay(item.NgayThanhToan)

    );

    ganNoiDung('chiTietMaDK', item.MaDK);

    ganNoiDung('chiTietMaHV', item.MaHV);

    ganNoiDung('chiTietHoTen', item.TenHocVien);

    ganNoiDung('chiTietMaLop', item.MaLop);

    ganNoiDung('chiTietTenLop', item.TenLop);

    ganNoiDung(

        'chiTietTongHocPhi',

        dinhDangTien(item.TongHocPhi)

    );

    ganNoiDung(

        'chiTietSoTien',

        dinhDangTien(item.SoTienDaThu)

    );

    ganNoiDung(

        'chiTietPhuongThuc',

        item.PhuongThuc

    );

    ganNoiDung('chiTietMaNV', item.MaNV);

    ganNoiDung('chiTietTenNV', item.TenNhanVien);

    ganNoiDung(

        'chiTietTongTien',

        dinhDangTien(item.SoTienDaThu)

    );

    ganNoiDung(

        'soTienBangChu',

        docSoTienBangChu(item.SoTienDaThu)

    );

    const tdTrangThai =
        document.getElementById('chiTietTrangThai');

    tdTrangThai.innerHTML = '';

    tdTrangThai.appendChild(

        taoNhanTrangThai(item.TrangThai)

    );

}


// ==========================================
// 14. IN PHIẾU THU
// ==========================================

function inPhieuThu() {

    if (!phieuThuDangXem || dangXemChiTiet) {

        return;

    }

    const modal = document.getElementById('modalChiTiet');

    if (modal.classList.contains('show')) {

        window.print();

    } else {

        modal.addEventListener(
            'shown.bs.modal',
            function () {

                if (phieuThuDangXem && !dangXemChiTiet) {

                    window.print();

                }

            },
            { once: true }
        );

    }

}


// ==========================================
// 15. LÀM MỚI DANH SÁCH
// ==========================================

async function lamMoiDanhSach() {

    document.getElementById('tuKhoa')
        .value = '';

    document.getElementById('locPhuongThuc')
        .value = '';

    document.getElementById('tuNgay')
        .value = '';

    document.getElementById('denNgay')
        .value = '';

    document.getElementById('sapXep')
        .value = cheDoLichSu

            ? 'moi-nhat'

            : 'ma-phieu';

    document.getElementById('thongBaoBoLoc')
        .classList.add('d-none');

    await taiDuLieu();

}


// ==========================================
// 16. ĐỌC SỐ TIỀN BẰNG CHỮ
// ==========================================

function docSoTienBangChu(giaTri) {

    const soTien = Number(giaTri);

    if (
        !Number.isSafeInteger(soTien) ||
        soTien < 0
    ) {

        return 'Không thể đọc số tiền bằng chữ';

    }

    if (soTien === 0) {

        return 'Không đồng';

    }

    const chuSo = [

        'không',

        'một',

        'hai',

        'ba',

        'bốn',

        'năm',

        'sáu',

        'bảy',

        'tám',

        'chín'

    ];

    const donVi = [

        '',

        'nghìn',

        'triệu',

        'tỷ',

        'nghìn tỷ',

        'triệu tỷ'

    ];

    function docNhomBaSo(so, docDayDu) {

        const tram = Math.floor(so / 100);

        const chuc = Math.floor((so % 100) / 10);

        const donViSo = so % 10;

        let ketQua = '';

        if (tram > 0 || docDayDu) {

            ketQua += chuSo[tram] + ' trăm';

        }

        if (chuc > 1) {

            ketQua += ' ' + chuSo[chuc] + ' mươi';

            if (donViSo === 1) {

                ketQua += ' mốt';

            } else if (donViSo === 5) {

                ketQua += ' lăm';

            } else if (donViSo > 0) {

                ketQua += ' ' + chuSo[donViSo];

            }

        } else if (chuc === 1) {

            ketQua += ' mười';

            if (donViSo === 5) {

                ketQua += ' lăm';

            } else if (donViSo > 0) {

                ketQua += ' ' + chuSo[donViSo];

            }

        } else if (donViSo > 0) {

            if (tram > 0 || docDayDu) {

                ketQua += ' lẻ';

            }

            ketQua += ' ' + chuSo[donViSo];

        }

        return ketQua.trim();

    }

    const cacNhom = [];

    let so = soTien;

    while (so > 0) {

        cacNhom.push(so % 1000);

        so = Math.floor(so / 1000);

    }

    const ketQua = [];

    for (let i = cacNhom.length - 1; i >= 0; i--) {

        const nhom = cacNhom[i];

        if (nhom === 0) continue;

        const docDayDu =

            i < cacNhom.length - 1 &&

            nhom < 100;

        const noiDung = docNhomBaSo(

            nhom,

            docDayDu

        );

        ketQua.push(

            (noiDung + ' ' + donVi[i]).trim()

        );

    }

    let chu = ketQua.join(' ') + ' đồng';

    chu = chu.charAt(0).toUpperCase() + chu.slice(1);

    return chu;

}


// ==========================================
// 17. CHUẨN HÓA CHUỖI TÌM KIẾM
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
// 18. ĐỊNH DẠNG TIỀN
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
// 19. ĐỊNH DẠNG NGÀY
// ==========================================

function dinhDangNgay(giaTri) {

    if (!giaTri) return '—';

    const [nam, thang, ngay] =

        String(giaTri).slice(0, 10).split('-');

    if (!nam || !thang || !ngay) {

        return '—';

    }

    return `${ngay}/${thang}/${nam}`;

}


// ==========================================
// 20. HIỂN THỊ GIÁ TRỊ
// ==========================================

function hienThiGiaTri(giaTri) {

    if (
        giaTri === null ||
        giaTri === undefined ||
        giaTri === ''
    ) {

        return '—';

    }

    return giaTri;

}


// ==========================================
// 21. GÁN NỘI DUNG CHO PHẦN TỬ
// ==========================================

function ganNoiDung(id, giaTri) {

    document.getElementById(id)
        .textContent = hienThiGiaTri(giaTri);

}


// ==========================================
// 22. TẠO Ô DỮ LIỆU TRONG BẢNG
// ==========================================

function themO(tr, giaTri) {

    const td = document.createElement('td');

    td.textContent = hienThiGiaTri(giaTri);

    tr.appendChild(td);

}


// ==========================================
// 23. XÓA THỐNG KÊ KHI CÓ LỖI
// ==========================================

function xoaThongKe() {

    const danhSachId = [

        'tongPhieuThu',

        'tongDaThu',

        'tongTienMat',

        'tongChuyenKhoan'

    ];

    danhSachId.forEach(id => {

        document.getElementById(id)
            .textContent = '--';

    });

    document.getElementById('soPhieuTienMat')
        .textContent = 'Chưa có dữ liệu';

    document.getElementById('soPhieuChuyenKhoan')
        .textContent = 'Chưa có dữ liệu';

}


// ==========================================
// 24. HIỂN THỊ THÔNG BÁO
// ==========================================

function hienThiThongBao(noiDung) {

    const thongBao =
        document.getElementById('thongBao');

    thongBao.textContent = noiDung;

    thongBao.classList.remove('d-none');

}


function anThongBao() {

    document.getElementById('thongBao')
        .classList.add('d-none');

}


// ==========================================
// 25. CẬP NHẬT KHI QUAY LẠI TRANG
// ==========================================

window.addEventListener('pageshow', function (event) {

    if (event.persisted) {

        taiDuLieu();

    }

});
