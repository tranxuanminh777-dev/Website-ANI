
// ==========================================
// TRA CỨU LỚP HỌC - NHÂN VIÊN TƯ VẤN
// ==========================================

let danhSachLopHoc = [];

let danhSachKhoaHoc = [];

let modalLopHoc;

let dangTaiChiTiet = false;


// ==========================================
// 1. KHỞI TẠO
// ==========================================

document.addEventListener('DOMContentLoaded', function () {

    modalLopHoc = new bootstrap.Modal(

        document.getElementById('modalLopHoc')

    );

    document.getElementById('btnTimKiem')
        .addEventListener('click', timKiemLopHoc);

    document.getElementById('btnLamMoi')
        .addEventListener('click', lamMoiDanhSach);

    document.getElementById('locKhoaHoc')
        .addEventListener('change', timKiemLopHoc);

    document.getElementById('locTrangThai')
        .addEventListener('change', timKiemLopHoc);

    document.getElementById('tuKhoa')
        .addEventListener('keydown', function (event) {

            if (event.key === 'Enter') {

                event.preventDefault();

                timKiemLopHoc();

            }

        });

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

        throw new Error('Phiên đăng nhập đã hết hạn!');

    }

    if (response.status === 403) {

        throw new Error(
            'Bạn không có quyền truy cập dữ liệu này!'
        );

    }

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {

        throw new Error(

            data.message ||

            'Không thể tải dữ liệu từ máy chủ!'

        );

    }

    return data;

}


// ==========================================
// 3. TẢI DỮ LIỆU
// ==========================================

async function taiDuLieu() {

    const btnLamMoi = document.getElementById('btnLamMoi');

    btnLamMoi.disabled = true;

    anThongBao();

    try {

        const [lopHoc, khoaHoc] = await Promise.all([

            goiAPI('/api/danhsach-lophoc'),

            goiAPI('/api/khoahoc')

        ]);

        if (!Array.isArray(lopHoc) ||
            !Array.isArray(khoaHoc)) {

            throw new Error(
                'Dữ liệu trả về không đúng định dạng!'
            );

        }

        danhSachLopHoc = lopHoc;

        danhSachKhoaHoc = khoaHoc;

        hienThiThongKe();

        hienThiBoLocKhoaHoc();

        timKiemLopHoc();

    } catch (error) {

        console.error('Lỗi tải lớp học:', error);

        danhSachLopHoc = [];

        danhSachKhoaHoc = [];

        [
            'tongLopHoc',
            'tongDangMo',
            'tongDangHoc',
            'tongKetThuc'
        ].forEach(id => {

            document.getElementById(id)
                .textContent = '--';

        });

        hienThiBoLocKhoaHoc();

        hienThiThongBao(error.message, 'danger');

        document.getElementById('bangLopHoc')
            .innerHTML = `
                <tr>
                    <td colspan="13"
                        class="text-center text-danger">

                        Không thể tải danh sách lớp học.

                    </td>
                </tr>
            `;

        document.getElementById('soLuongHienThi')
            .textContent = 'Không thể tải dữ liệu.';

    } finally {

        btnLamMoi.disabled = false;

    }

}


// ==========================================
// 4. HIỂN THỊ THỐNG KÊ
// ==========================================

function hienThiThongKe() {

    const tongLopHoc = danhSachLopHoc.length;

    const tongDangMo = danhSachLopHoc.filter(

        lop => lop.TrangThai === 'Đang mở'

    ).length;

    const tongDangHoc = danhSachLopHoc.filter(

        lop => lop.TrangThai === 'Đang học'

    ).length;

    const tongKetThuc = danhSachLopHoc.filter(

        lop => lop.TrangThai === 'Đã kết thúc'

    ).length;

    document.getElementById('tongLopHoc')
        .textContent = tongLopHoc;

    document.getElementById('tongDangMo')
        .textContent = tongDangMo;

    document.getElementById('tongDangHoc')
        .textContent = tongDangHoc;

    document.getElementById('tongKetThuc')
        .textContent = tongKetThuc;

}


// ==========================================
// 5. HIỂN THỊ BỘ LỌC KHÓA HỌC
// ==========================================

function hienThiBoLocKhoaHoc() {

    const select = document.getElementById('locKhoaHoc');

    const giaTriCu = select.value;

    select.innerHTML = `
        <option value="">Tất cả khóa học</option>
    `;

    danhSachKhoaHoc.forEach(khoaHoc => {

        const option = document.createElement('option');

        option.value = khoaHoc.MaKH;

        option.textContent =
            khoaHoc.MaKH + ' - ' + khoaHoc.TenKH;

        select.appendChild(option);

    });

    if (danhSachKhoaHoc.some(
        khoaHoc => khoaHoc.MaKH === giaTriCu
    )) {

        select.value = giaTriCu;

    }

}


// ==========================================
// 6. TÍNH SỐ CHỖ CÒN TRỐNG
// ==========================================

function tinhChoConTrong(lop) {

    if (lop.SiSoToiDa == null ||
        lop.SiSoHienTai == null) {

        return null;

    }

    const siSoToiDa = Number(lop.SiSoToiDa);

    const siSoHienTai = Number(lop.SiSoHienTai);

    if (!Number.isInteger(siSoToiDa) ||
        !Number.isInteger(siSoHienTai) ||
        siSoToiDa < 0 ||
        siSoHienTai < 0) {

        return null;

    }

    return Math.max(0, siSoToiDa - siSoHienTai);

}


// ==========================================
// 7. HIỂN THỊ DANH SÁCH LỚP HỌC
// ==========================================

function hienThiDanhSach(danhSach) {

    const tbody = document.getElementById('bangLopHoc');

    tbody.innerHTML = '';

    document.getElementById('soLuongHienThi')
        .textContent =
            `Hiển thị ${danhSach.length}/${danhSachLopHoc.length} lớp học`;

    if (danhSach.length === 0) {

        tbody.innerHTML = `
            <tr>
                <td colspan="13"
                    class="text-center text-muted">

                    Không tìm thấy lớp học.

                </td>
            </tr>
        `;

        return;

    }

    danhSach.forEach((lop, index) => {

        const tr = document.createElement('tr');

        const choConTrong = tinhChoConTrong(lop);

        themO(tr, index + 1);

        themO(tr, lop.MaLop);

        themO(tr, lop.TenLop);

        themO(tr, lop.TenKH || lop.MaKH);

        themO(tr, lop.TenGiangVien || lop.MaGV);

        themO(tr, dinhDangNgay(lop.NgayBatDau));

        themO(tr, dinhDangNgay(lop.NgayKetThuc));

        themO(tr, lop.CaHoc);

        themO(tr, lop.PhongHoc);

        // Sĩ số hiện tại / Sĩ số tối đa

        themO(
            tr,
            `${lop.SiSoHienTai ?? '—'}/${lop.SiSoToiDa ?? '—'}`
        );

        // Số chỗ còn trống

        const tdChoTrong = document.createElement('td');

        tdChoTrong.textContent =
            choConTrong === null ? '—' : choConTrong;

        if (choConTrong !== null) {

            tdChoTrong.className = choConTrong > 0

                ? 'text-success fw-bold'

                : 'text-danger fw-bold';

        }

        tr.appendChild(tdChoTrong);

        // Trạng thái lớp học

        const tdTrangThai = document.createElement('td');

        const badge = document.createElement('span');

        badge.className =
            'badge ' + layMauTrangThai(lop.TrangThai);

        badge.textContent =
            lop.TrangThai || 'Chưa xác định';

        tdTrangThai.appendChild(badge);

        tr.appendChild(tdTrangThai);

        // Cột thao tác

        const tdThaoTac = document.createElement('td');

        tdThaoTac.className = 'cot-thao-tac';

        const btnXem = document.createElement('button');

        btnXem.type = 'button';

        btnXem.className = 'btn btn-info btn-sm';

        btnXem.textContent = 'Xem';

        btnXem.addEventListener('click', function () {

            xemChiTietLopHoc(lop.MaLop);

        });

        tdThaoTac.appendChild(btnXem);

        tr.appendChild(tdThaoTac);

        tbody.appendChild(tr);

    });

}


// ==========================================
// 8. TẠO Ô DỮ LIỆU
// ==========================================

function themO(tr, giaTri) {

    const td = document.createElement('td');

    td.textContent = giaTri ?? '—';

    tr.appendChild(td);

}


// ==========================================
// 9. MÀU TRẠNG THÁI
// ==========================================

function layMauTrangThai(trangThai) {

    switch (trangThai) {

        case 'Đang mở':

            return 'bg-success';

        case 'Đang học':

            return 'bg-primary';

        case 'Đã kết thúc':

            return 'bg-secondary';

        default:

            return 'bg-warning text-dark';

    }

}


// ==========================================
// 10. CHUẨN HÓA CHUỖI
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
// 11. TÌM KIẾM VÀ LỌC LỚP HỌC
// ==========================================

function timKiemLopHoc() {

    const tuKhoa = chuanHoaChuoi(

        document.getElementById('tuKhoa').value

    );

    const maKH = document.getElementById(
        'locKhoaHoc'
    ).value;

    const trangThai = document.getElementById(
        'locTrangThai'
    ).value;

    const ketQua = danhSachLopHoc.filter(lop => {

        const dungTuKhoa = [

            lop.MaLop,

            lop.TenLop,

            lop.MaKH,

            lop.TenKH,

            lop.MaGV,

            lop.TenGiangVien,

            lop.PhongHoc,

            lop.CaHoc

        ].some(giaTri =>

            chuanHoaChuoi(giaTri).includes(tuKhoa)

        );

        const dungKhoaHoc =

            maKH === '' ||

            lop.MaKH === maKH;

        const dungTrangThai =

            trangThai === '' ||

            lop.TrangThai === trangThai;

        return dungTuKhoa &&
            dungKhoaHoc &&
            dungTrangThai;

    });

    hienThiDanhSach(ketQua);

}


// ==========================================
// 12. LÀM MỚI DANH SÁCH
// ==========================================

async function lamMoiDanhSach() {

    document.getElementById('tuKhoa').value = '';

    document.getElementById('locKhoaHoc').value = '';

    document.getElementById('locTrangThai').value = '';

    anThongBao();

    await taiDuLieu();

}


// ==========================================
// 13. XEM CHI TIẾT LỚP HỌC
// ==========================================

async function xemChiTietLopHoc(maLop) {

    if (dangTaiChiTiet) return;

    dangTaiChiTiet = true;

    anThongBao();

    const thongBaoLichHoc = document.getElementById(
        'thongBaoLichHoc'
    );

    thongBaoLichHoc.classList.add('d-none');

    try {

        // Tải lại danh sách để cập nhật sĩ số mới nhất

        const lopHocMoi = await goiAPI(
            '/api/danhsach-lophoc'
        );

        if (!Array.isArray(lopHocMoi)) {

            throw new Error('Dữ liệu lớp học không hợp lệ!');

        }

        danhSachLopHoc = lopHocMoi;

        hienThiThongKe();

        timKiemLopHoc();

        const lop = danhSachLopHoc.find(

            item => item.MaLop === maLop

        );

        if (!lop) {

            throw new Error(
                'Không tìm thấy thông tin lớp học!'
            );

        }

        // Lấy thông tin khóa học và học phí

        const khoaHoc = await goiAPI(

            '/api/khoahoc/' +
                encodeURIComponent(lop.MaKH)

        );

        // Hiển thị thông tin lớp học

        document.getElementById('maLop').value =

            lop.MaLop ?? '';

        document.getElementById('tenLop').value =

            lop.TenLop ?? '';

        document.getElementById('tenKhoaHoc').value =

            lop.TenKH || lop.MaKH || '';

        document.getElementById('tenGiangVien').value =

            lop.TenGiangVien || lop.MaGV || '';

        document.getElementById('ngayBatDau').value =

            dinhDangNgay(lop.NgayBatDau);

        document.getElementById('ngayKetThuc').value =

            dinhDangNgay(lop.NgayKetThuc);

        document.getElementById('caHoc').value =

            lop.CaHoc ?? '';

        document.getElementById('phongHoc').value =

            lop.PhongHoc ?? '';

        document.getElementById('trangThai').value =

            lop.TrangThai ?? '';

        document.getElementById('hocPhi').value =

            dinhDangTien(khoaHoc.HocPhi);

        document.getElementById('siSoToiDa').value =

            lop.SiSoToiDa ?? '—';

        document.getElementById('siSoHienTai').value =

            lop.SiSoHienTai ?? '—';

        document.getElementById('choConTrong').value =

            tinhChoConTrong(lop) ?? '—';

        // Chuẩn bị bảng lịch học

        document.getElementById('tongBuoiHoc')
            .textContent = 'Đang tải lịch học...';

        document.getElementById('bangLichHoc')
            .innerHTML = `
                <tr>
                    <td colspan="7"
                        class="text-center text-muted">

                        Đang tải lịch học...

                    </td>
                </tr>
            `;

        modalLopHoc.show();

        // Tải lịch học chi tiết

        await taiLichHoc(lop.MaLop, lop.PhongHoc);

    } catch (error) {

        hienThiThongBao(error.message, 'danger');

    } finally {

        dangTaiChiTiet = false;

    }

}


// ==========================================
// 14. TẢI LỊCH HỌC CHI TIẾT
// ==========================================

async function taiLichHoc(maLop, phongHoc) {

    const thongBao = document.getElementById(
        'thongBaoLichHoc'
    );

    thongBao.classList.add('d-none');

    try {

        const danhSachLichHoc = await goiAPI(

            '/api/lichhoc-lop/' +
                encodeURIComponent(maLop)

        );

        if (!Array.isArray(danhSachLichHoc)) {

            throw new Error(
                'Dữ liệu lịch học không hợp lệ!'
            );

        }

        hienThiLichHoc(danhSachLichHoc, phongHoc);

    } catch (error) {

        thongBao.textContent = error.message;

        thongBao.classList.remove('d-none');

        document.getElementById('tongBuoiHoc')
            .textContent = 'Không thể tải lịch học.';

        document.getElementById('bangLichHoc')
            .innerHTML = `
                <tr>
                    <td colspan="7"
                        class="text-center text-danger">

                        Không thể tải dữ liệu lịch học.

                    </td>
                </tr>
            `;

    }

}


// ==========================================
// 15. HIỂN THỊ LỊCH HỌC
// ==========================================

function hienThiLichHoc(danhSach, phongHoc) {

    const tbody = document.getElementById('bangLichHoc');

    tbody.innerHTML = '';

    document.getElementById('tongBuoiHoc')
        .textContent =
            `Tổng số buổi học: ${danhSach.length}`;

    if (danhSach.length === 0) {

        tbody.innerHTML = `
            <tr>
                <td colspan="7"
                    class="text-center text-muted">

                    Lớp học chưa có lịch học.

                </td>
            </tr>
        `;

        return;

    }

    const danhSachSapXep = [...danhSach].sort((a, b) => {

        const ngayA = String(a.NgayHoc ?? '').slice(0, 10);

        const ngayB = String(b.NgayHoc ?? '').slice(0, 10);

        return ngayA.localeCompare(ngayB) ||

            dinhDangGio(a.GioBatDau).localeCompare(
                dinhDangGio(b.GioBatDau)
            );

    });

    danhSachSapXep.forEach((buoiHoc, index) => {

        const tr = document.createElement('tr');

        themO(tr, index + 1);

        themO(tr, buoiHoc.MaCTLH);

        themO(tr, dinhDangNgay(buoiHoc.NgayHoc));

        themO(tr, layThuTrongTuan(buoiHoc.NgayHoc));

        themO(tr, dinhDangGio(buoiHoc.GioBatDau));

        themO(tr, dinhDangGio(buoiHoc.GioKetThuc));

        themO(tr, phongHoc);

        tbody.appendChild(tr);

    });

}


// ==========================================
// 16. ĐỊNH DẠNG NGÀY
// ==========================================

function dinhDangNgay(giaTri) {

    if (!giaTri) return '—';

    const [nam, thang, ngay] =

        String(giaTri).slice(0, 10).split('-');

    if (!nam || !thang || !ngay) return '—';

    return `${ngay}/${thang}/${nam}`;

}


// ==========================================
// 17. ĐỊNH DẠNG GIỜ
// ==========================================

function dinhDangGio(giaTri) {

    if (!giaTri) return '—';

    const chuoi = String(giaTri);

    // SQL Server TIME trả về dạng ISO

    const dangISO = chuoi.match(
        /T(\d{2}:\d{2})/
    );

    if (dangISO) {

        return dangISO[1];

    }

    // Trường hợp trả về HH:mm:ss

    const dangGio = chuoi.match(
        /^(\d{2}:\d{2})/
    );

    if (dangGio) {

        return dangGio[1];

    }

    return '—';

}


// ==========================================
// 18. XÁC ĐỊNH THỨ TRONG TUẦN
// ==========================================

function layThuTrongTuan(giaTri) {

    if (!giaTri) return '—';

    const chuoiNgay = String(giaTri).slice(0, 10);

    const ngay = new Date(chuoiNgay + 'T00:00:00Z');

    if (Number.isNaN(ngay.getTime())) {

        return '—';

    }

    const danhSachThu = [

        'Chủ nhật',

        'Thứ hai',

        'Thứ ba',

        'Thứ tư',

        'Thứ năm',

        'Thứ sáu',

        'Thứ bảy'

    ];

    return danhSachThu[ngay.getUTCDay()];

}


// ==========================================
// 19. ĐỊNH DẠNG HỌC PHÍ
// ==========================================

function dinhDangTien(giaTri) {

    if (giaTri === null ||
        giaTri === undefined ||
        giaTri === '') {

        return '—';

    }

    const soTien = Number(giaTri);

    if (!Number.isFinite(soTien)) {

        return '—';

    }

    return soTien.toLocaleString('vi-VN') + ' đ';

}


// ==========================================
// 20. HIỂN THỊ THÔNG BÁO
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


// ==========================================
// 21. CẬP NHẬT KHI QUAY LẠI TRANG
// ==========================================

window.addEventListener('pageshow', function (event) {

    if (event.persisted) {

        taiDuLieu();

    }

});
