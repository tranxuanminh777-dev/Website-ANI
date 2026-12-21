
// ==========================================
// TRA CỨU ĐĂNG KÝ - NHÂN VIÊN THU NGÂN
// ==========================================

let danhSachDangKy = [];

let danhSachLopHoc = [];

let modalChiTiet;

let dangTaiDuLieu = false;

let dangTaiChiTiet = false;


// ==========================================
// 1. KHỞI TẠO TRANG
// ==========================================

document.addEventListener('DOMContentLoaded', function () {

    modalChiTiet = new bootstrap.Modal(

        document.getElementById('modalChiTiet')

    );

    // Nút tìm kiếm

    document.getElementById('btnTimKiem')
        .addEventListener('click', timKiemDangKy);

    // Tìm kiếm ngay khi nhập từ khóa

    document.getElementById('tuKhoa')
        .addEventListener('input', timKiemDangKy);

    // Tìm kiếm khi nhấn Enter

    document.getElementById('tuKhoa')
        .addEventListener('keydown', function (event) {

            if (event.key === 'Enter') {

                event.preventDefault();

                timKiemDangKy();

            }

        });

    // Lọc theo lớp học

    document.getElementById('locLopHoc')
        .addEventListener('change', timKiemDangKy);

    // Lọc theo trạng thái

    document.getElementById('locTrangThai')
        .addEventListener('change', timKiemDangKy);

    // Nút làm mới

    document.getElementById('btnLamMoi')
        .addEventListener('click', lamMoiDanhSach);

    // Tải dữ liệu

    taiDuLieu();

});


// ==========================================
// 2. GỌI API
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
// 3. TẢI DỮ LIỆU TỪ SQL SERVER
// ==========================================

async function taiDuLieu() {

    if (dangTaiDuLieu) return;

    dangTaiDuLieu = true;

    anThongBao();

    const btnLamMoi =
        document.getElementById('btnLamMoi');

    btnLamMoi.disabled = true;

    document.getElementById('bangDangKy')
        .innerHTML = `

            <tr>
                <td colspan="11"
                    class="text-center text-muted">

                    Đang tải dữ liệu...

                </td>
            </tr>

        `;

    try {

        // Tải đồng thời danh sách đăng ký và lớp học

        const [
            dangKy,
            lopHoc
        ] = await Promise.all([

            goiAPI('/api/danhsach-dangky'),

            goiAPI('/api/danhsach-lophoc')

        ]);

        if (
            !Array.isArray(dangKy) ||
            !Array.isArray(lopHoc)
        ) {

            throw new Error(
                'Dữ liệu danh sách không hợp lệ!'
            );

        }

        danhSachDangKy = dangKy;

        danhSachLopHoc = lopHoc;

        // Sắp xếp theo mã đăng ký

        danhSachDangKy.sort((a, b) =>

            String(a.MaDK).localeCompare(

                String(b.MaDK),

                'vi',

                { numeric: true }

            )

        );

        // Hiển thị thống kê

        hienThiThongKe();

        // Hiển thị bộ lọc lớp học

        hienThiBoLocLopHoc();

        // Hiển thị danh sách đăng ký

        timKiemDangKy();

    } catch (error) {

        console.error(
            'Lỗi tải dữ liệu đăng ký:',
            error
        );

        danhSachDangKy = [];

        danhSachLopHoc = [];

        xoaThongKe();

        document.getElementById('soLuongHienThi')
            .textContent = '0';

        hienThiThongBao(error.message);

        document.getElementById('bangDangKy')
            .innerHTML = `

                <tr>
                    <td colspan="11"
                        class="text-center text-danger">

                        Không thể tải danh sách đăng ký.

                    </td>
                </tr>

            `;

    } finally {

        dangTaiDuLieu = false;

        btnLamMoi.disabled = false;

    }

}


// ==========================================
// 4. XÁC ĐỊNH TRẠNG THÁI THANH TOÁN
// ==========================================

function layTrangThai(dangKy) {

    const trangThai = String(
        dangKy.TrangThai ?? ''
    ).trim();

    // Đã thanh toán

    if (trangThai === 'Đã thanh toán') {

        return 'Đã thanh toán';

    }

    // Chưa thanh toán

    if (trangThai === 'Chưa thanh toán') {

        const hanThanhToan = String(

            dangKy.HanThanhToan || ''

        ).slice(0, 10);

        const homNay = layNgayHienTai();

        // Quá hạn khi ngày hiện tại lớn hơn hạn

        if (
            /^\d{4}-\d{2}-\d{2}$/.test(hanThanhToan) &&
            hanThanhToan < homNay
        ) {

            return 'Quá hạn';

        }

        return 'Chưa thanh toán';

    }

    return trangThai || 'Không xác định';

}


// ==========================================
// 5. LẤY NGÀY HIỆN TẠI
//    THEO MÚI GIỜ VIỆT NAM
// ==========================================

function layNgayHienTai() {

    const parts = new Intl.DateTimeFormat(

        'en-GB',

        {

            timeZone: 'Asia/Ho_Chi_Minh',

            year: 'numeric',

            month: '2-digit',

            day: '2-digit'

        }

    ).formatToParts(new Date());

    const nam = parts.find(
        item => item.type === 'year'
    ).value;

    const thang = parts.find(
        item => item.type === 'month'
    ).value;

    const ngay = parts.find(
        item => item.type === 'day'
    ).value;

    return `${nam}-${thang}-${ngay}`;

}


// ==========================================
// 6. HIỂN THỊ THỐNG KÊ
// ==========================================

function hienThiThongKe() {

    const tongDangKy = danhSachDangKy.length;

    const tongDaThanhToan =
        danhSachDangKy.filter(item =>

            item.TrangThai === 'Đã thanh toán'

        ).length;

    const tongChuaThanhToan =
        danhSachDangKy.filter(item =>

            item.TrangThai === 'Chưa thanh toán'

        ).length;

    const tongQuaHan =
        danhSachDangKy.filter(item =>

            layTrangThai(item) === 'Quá hạn'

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
// 7. HIỂN THỊ BỘ LỌC LỚP HỌC
// ==========================================

function hienThiBoLocLopHoc() {

    const select =
        document.getElementById('locLopHoc');

    const giaTriCu = select.value;

    select.innerHTML = `

        <option value="">
            Tất cả lớp học
        </option>

    `;

    const danhSach = [...danhSachLopHoc];

    danhSach.sort((a, b) =>

        String(a.MaLop).localeCompare(

            String(b.MaLop),

            'vi',

            { numeric: true }

        )

    );

    danhSach.forEach(lop => {

        const option =
            document.createElement('option');

        option.value = lop.MaLop;

        option.textContent =
            `${lop.MaLop} - ${lop.TenLop}`;

        select.appendChild(option);

    });

    // Giữ lại lớp đang lọc nếu còn tồn tại

    if (
        Array.from(select.options).some(
            option => option.value === giaTriCu
        )
    ) {

        select.value = giaTriCu;

    }

}


// ==========================================
// 8. TÌM THÔNG TIN LỚP HỌC
// ==========================================

function timLopHoc(maLop) {

    return danhSachLopHoc.find(

        lop => lop.MaLop === maLop

    ) || {};

}


// ==========================================
// 9. TÌM KIẾM VÀ LỌC ĐĂNG KÝ
// ==========================================

function timKiemDangKy() {

    const tuKhoa = chuanHoaChuoi(

        document.getElementById('tuKhoa').value

    );

    const maLop =

        document.getElementById('locLopHoc').value;

    const trangThai =

        document.getElementById('locTrangThai').value;

    const ketQua = danhSachDangKy.filter(item => {

        const lop = timLopHoc(item.MaLop);

        const noiDung = [

            item.MaDK,

            item.MaHV,

            item.TenHocVien,

            item.MaLop,

            item.TenLop || lop.TenLop

        ];

        // Điều kiện từ khóa

        const dungTuKhoa =

            !tuKhoa ||

            noiDung.some(giaTri =>

                chuanHoaChuoi(giaTri)
                    .includes(tuKhoa)

            );

        // Điều kiện lớp học

        const dungLop =

            !maLop ||

            item.MaLop === maLop;

        // Điều kiện trạng thái

        let dungTrangThai = true;

        if (trangThai === 'Chưa thanh toán') {

            // Bao gồm cả đăng ký đã quá hạn

            dungTrangThai =

                item.TrangThai === 'Chưa thanh toán';

        } else if (trangThai) {

            dungTrangThai =

                layTrangThai(item) === trangThai;

        }

        return (

            dungTuKhoa &&

            dungLop &&

            dungTrangThai

        );

    });

    hienThiDanhSach(ketQua);

}


// ==========================================
// 10. HIỂN THỊ DANH SÁCH ĐĂNG KÝ
// ==========================================

function hienThiDanhSach(danhSach) {

    const tbody =
        document.getElementById('bangDangKy');

    tbody.innerHTML = '';

    document.getElementById('soLuongHienThi')
        .textContent = danhSach.length;

    // Không có kết quả

    if (danhSach.length === 0) {

        tbody.innerHTML = `

            <tr>
                <td colspan="11"
                    class="text-center text-muted">

                    Không tìm thấy đăng ký phù hợp.

                </td>
            </tr>

        `;

        return;

    }

    danhSach.forEach((item, index) => {

        const tr = document.createElement('tr');

        const lop = timLopHoc(item.MaLop);

        // STT

        themO(tr, index + 1);

        // Mã đăng ký

        themO(tr, item.MaDK);

        // Mã học viên

        themO(tr, item.MaHV);

        // Họ tên

        themO(tr, item.TenHocVien);

        // Lớp học

        themO(
            tr,
            item.TenLop || lop.TenLop
        );

        // Ngày đăng ký

        themO(
            tr,
            dinhDangNgay(item.NgayDangKy)
        );

        // Ngày bắt đầu lấy từ LOPHOC

        themO(
            tr,
            dinhDangNgay(lop.NgayBatDau)
        );

        // Hạn thanh toán

        themO(
            tr,
            dinhDangNgay(item.HanThanhToan)
        );

        // Tổng học phí

        themO(
            tr,
            dinhDangTien(item.TongHocPhi)
        );

        // Trạng thái

        const tdTrangThai =
            document.createElement('td');

        tdTrangThai.appendChild(

            taoNhanTrangThai(
                layTrangThai(item)
            )

        );

        tr.appendChild(tdTrangThai);

        // Cột thao tác

        const tdThaoTac =
            document.createElement('td');

        tdThaoTac.className = 'cot-thao-tac';

        // Nút xem

        const btnXem =
            document.createElement('button');

        btnXem.type = 'button';

        btnXem.className = 'btn btn-info btn-sm';

        btnXem.textContent = 'Xem';

        btnXem.addEventListener('click', function () {

            xemChiTietDangKy(item.MaDK);

        });

        tdThaoTac.appendChild(btnXem);

        tr.appendChild(tdThaoTac);

        tbody.appendChild(tr);

    });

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

    } else if (trangThai === 'Chưa thanh toán') {

        badge.classList.add(
            'bg-warning',
            'text-dark'
        );

    } else if (trangThai === 'Quá hạn') {

        badge.classList.add('bg-danger');

    } else {

        badge.classList.add('bg-secondary');

    }

    badge.textContent = trangThai;

    return badge;

}


// ==========================================
// 12. XEM CHI TIẾT ĐĂNG KÝ
// ==========================================

async function xemChiTietDangKy(maDK) {

    if (dangTaiChiTiet) return;

    dangTaiChiTiet = true;

    const tbody =
        document.getElementById('bangChiTiet');

    const thongBaoChiTiet =
        document.getElementById('thongBaoChiTiet');

    thongBaoChiTiet.classList.add('d-none');

    tbody.innerHTML = `

        <tr>
            <td class="text-center text-muted">

                Đang tải thông tin...

            </td>
        </tr>

    `;

    modalChiTiet.show();

    try {

        // Lấy dữ liệu mới nhất từ máy chủ

        const [

            dangKy,

            danhSachMoi,

            danhSachLopMoi,

            danhSachHocPhi

        ] = await Promise.all([

            goiAPI(
                '/api/dangky/' +
                encodeURIComponent(maDK)
            ),

            goiAPI('/api/danhsach-dangky'),

            goiAPI('/api/danhsach-lophoc'),

            goiAPI('/api/danhsach-hocphi')

        ]);

        if (
            !Array.isArray(danhSachMoi) ||
            !Array.isArray(danhSachLopMoi) ||
            !Array.isArray(danhSachHocPhi)
        ) {

            throw new Error(
                'Dữ liệu chi tiết không hợp lệ!'
            );

        }

        // Lấy tên học viên, lớp học, nhân viên

        const thongTinDangKy =
            danhSachMoi.find(

                item => item.MaDK === maDK

            ) || {};

        // Lấy thông tin lớp học

        const lop =
            danhSachLopMoi.find(

                item => item.MaLop === dangKy.MaLop

            ) || {};

        // Lấy thông tin học phí

        const hocPhi =
            danhSachHocPhi.find(

                item => item.MaDK === maDK

            ) || {};

        // Tổng học phí

        const tongHocPhi = Number(
            dangKy.TongHocPhi
        );

        // Số tiền đã thu

        const soTienDaThu = Number(
            hocPhi.SoTienDaThu ?? 0
        );

        // Số tiền còn phải thu

        const conPhaiThu = Math.max(

            0,

            tongHocPhi - soTienDaThu

        );

        const trangThai = layTrangThai(dangKy);

        tbody.innerHTML = '';

        // Thông tin đăng ký

        themDongChiTiet(
            tbody,
            'Mã đăng ký',
            dangKy.MaDK
        );

        themDongChiTiet(
            tbody,
            'Mã học viên',
            dangKy.MaHV
        );

        themDongChiTiet(
            tbody,
            'Họ và tên',
            thongTinDangKy.TenHocVien
        );

        themDongChiTiet(
            tbody,
            'Mã lớp học',
            dangKy.MaLop
        );

        themDongChiTiet(
            tbody,
            'Tên lớp học',
            thongTinDangKy.TenLop || lop.TenLop
        );

        themDongChiTiet(
            tbody,
            'Khóa học',
            thongTinDangKy.TenKH || lop.TenKH
        );

        themDongChiTiet(
            tbody,
            'Ngày đăng ký',
            dinhDangNgay(dangKy.NgayDangKy)
        );

        themDongChiTiet(
            tbody,
            'Ngày bắt đầu',
            dinhDangNgay(lop.NgayBatDau)
        );

        themDongChiTiet(
            tbody,
            'Hạn thanh toán',
            dinhDangNgay(dangKy.HanThanhToan)
        );

        themDongChiTiet(
            tbody,
            'Nhân viên tư vấn',
            thongTinDangKy.TenNhanVien ||
            dangKy.MaNV
        );

        // Thông tin học phí

        themDongChiTiet(
            tbody,
            'Tổng học phí',
            dinhDangTien(dangKy.TongHocPhi)
        );

        themDongChiTiet(
            tbody,
            'Số tiền đã thu',
            dinhDangTien(soTienDaThu)
        );

        themDongChiTiet(
            tbody,
            'Còn phải thu',
            dinhDangTien(conPhaiThu)
        );

        themDongChiTiet(
            tbody,
            'Trạng thái thanh toán',
            taoNhanTrangThai(trangThai)
        );

        // Thông tin phiếu thu

        themDongChiTiet(
            tbody,
            'Mã phiếu thu',
            hocPhi.MaPhieuThu
        );

        themDongChiTiet(
            tbody,
            'Ngày thanh toán',
            dinhDangNgay(hocPhi.NgayThanhToan)
        );

        themDongChiTiet(
            tbody,
            'Phương thức thanh toán',
            hocPhi.PhuongThuc
        );

        themDongChiTiet(
            tbody,
            'Nhân viên thu ngân',
            hocPhi.TenNhanVien
        );

    } catch (error) {

        console.error(
            'Lỗi xem chi tiết đăng ký:',
            error
        );

        tbody.innerHTML = '';

        thongBaoChiTiet.textContent = error.message;

        thongBaoChiTiet.classList.remove('d-none');

    } finally {

        dangTaiChiTiet = false;

    }

}


// ==========================================
// 13. TẠO DÒNG THÔNG TIN CHI TIẾT
// ==========================================

function themDongChiTiet(tbody, tenTruong, giaTri) {

    const tr = document.createElement('tr');

    const th = document.createElement('th');

    th.style.width = '40%';

    th.className = 'table-light';

    th.textContent = tenTruong;

    const td = document.createElement('td');

    if (giaTri instanceof HTMLElement) {

        td.appendChild(giaTri);

    } else {

        td.textContent = hienThiGiaTri(giaTri);

    }

    tr.appendChild(th);

    tr.appendChild(td);

    tbody.appendChild(tr);

}


// ==========================================
// 14. LÀM MỚI DANH SÁCH
// ==========================================

async function lamMoiDanhSach() {

    document.getElementById('tuKhoa')
        .value = '';

    document.getElementById('locLopHoc')
        .value = '';

    document.getElementById('locTrangThai')
        .value = '';

    await taiDuLieu();

}


// ==========================================
// 15. CHUẨN HÓA CHUỖI TÌM KIẾM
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
// 16. ĐỊNH DẠNG TIỀN VIỆT NAM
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
// 17. ĐỊNH DẠNG NGÀY THÁNG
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
// 18. HIỂN THỊ GIÁ TRỊ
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
// 19. TẠO Ô DỮ LIỆU
// ==========================================

function themO(tr, giaTri) {

    const td = document.createElement('td');

    td.textContent = hienThiGiaTri(giaTri);

    tr.appendChild(td);

}


// ==========================================
// 20. XÓA THỐNG KÊ KHI CÓ LỖI
// ==========================================

function xoaThongKe() {

    const danhSachId = [

        'tongDangKy',

        'tongDaThanhToan',

        'tongChuaThanhToan',

        'tongQuaHan'

    ];

    danhSachId.forEach(id => {

        document.getElementById(id)
            .textContent = '--';

    });

}


// ==========================================
// 21. HIỂN THỊ THÔNG BÁO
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
// 22. CẬP NHẬT KHI QUAY LẠI TRANG
// ==========================================

window.addEventListener('pageshow', function (event) {

    if (event.persisted) {

        taiDuLieu();

    }

});
