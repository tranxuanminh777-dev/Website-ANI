
// ==========================================
// QUẢN LÝ HỌC VIÊN - NHÂN VIÊN TƯ VẤN
// ==========================================

let danhSachHocVien = [];

let cheDo = 'them';

let maHocVienDangSua = null;

let maHocVienCanXoa = null;

let modalHocVien;

let modalXoa;

let dangXuLy = false;


// ==========================================
// 1. KHỞI TẠO
// ==========================================

document.addEventListener('DOMContentLoaded', function () {

    modalHocVien = new bootstrap.Modal(
        document.getElementById('modalHocVien')
    );

    modalXoa = new bootstrap.Modal(
        document.getElementById('modalXoa')
    );

    document.getElementById('ngaySinh').max = layNgayHienTai();

    document.getElementById('btnThem')
        .addEventListener('click', moFormThem);

    document.getElementById('btnTimKiem')
        .addEventListener('click', timKiemHocVien);

    document.getElementById('btnLamMoi')
        .addEventListener('click', lamMoiDanhSach);

    document.getElementById('formHocVien')
        .addEventListener('submit', luuHocVien);

    document.getElementById('btnXacNhanXoa')
        .addEventListener('click', xoaHocVien);

    document.getElementById('tuKhoa')
        .addEventListener('keydown', function (event) {

            if (event.key === 'Enter') {

                event.preventDefault();

                timKiemHocVien();

            }

        });

    document.getElementById('maHV')
        .addEventListener('input', function () {

            this.value = this.value.toUpperCase();

        });

    taiDanhSachHocVien();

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
// 3. TẢI DANH SÁCH HỌC VIÊN
// ==========================================

async function taiDanhSachHocVien() {

    try {

        const data = await goiAPI('/api/hocvien');

        if (!Array.isArray(data)) {

            throw new Error('Dữ liệu học viên không hợp lệ!');

        }

        danhSachHocVien = data;

        document.getElementById('tongHocVien')
            .textContent = danhSachHocVien.length;

        hienThiDanhSach(danhSachHocVien);

    } catch (error) {

        hienThiThongBao(dichLoi(error), 'danger');

        document.getElementById('bangHocVien')
            .innerHTML = `
                <tr>
                    <td colspan="9"
                        class="text-center text-danger">
                        Không thể tải danh sách học viên.
                    </td>
                </tr>
            `;

        document.getElementById('soLuongHienThi')
            .textContent = 'Không thể tải dữ liệu.';

    }

}


// ==========================================
// 4. HIỂN THỊ DANH SÁCH
// ==========================================

function hienThiDanhSach(danhSach) {

    const tbody = document.getElementById('bangHocVien');

    tbody.innerHTML = '';

    document.getElementById('soLuongHienThi')
        .textContent =
            `Hiển thị ${danhSach.length}/${danhSachHocVien.length} học viên`;

    if (danhSach.length === 0) {

        tbody.innerHTML = `
            <tr>
                <td colspan="9"
                    class="text-center text-muted">
                    Không tìm thấy học viên.
                </td>
            </tr>
        `;

        return;

    }

    danhSach.forEach((hocVien, index) => {

        const tr = document.createElement('tr');

        themO(tr, index + 1);

        themO(tr, hocVien.MaHV);

        themO(tr, hocVien.HoTen);

        themO(tr, dinhDangNgay(hocVien.NgaySinh));

        themO(tr, hocVien.GioiTinh);

        themO(tr, hocVien.SoDienThoai);

        themO(tr, hocVien.Email);

        themO(tr, hocVien.DiaChi);

        // Cột thao tác

        const tdThaoTac = document.createElement('td');

        tdThaoTac.className = 'cot-thao-tac';

        // Nút xem

        const btnXem = taoNut(
            'Xem',
            'btn btn-info btn-sm me-1',
            () => moFormChiTiet(hocVien.MaHV, 'xem')
        );

        // Nút sửa

        const btnSua = taoNut(
            'Sửa',
            'btn btn-warning btn-sm me-1',
            () => moFormChiTiet(hocVien.MaHV, 'sua')
        );

        // Nút xóa

        const btnXoa = taoNut(
            'Xóa',
            'btn btn-danger btn-sm',
            () => moFormXoa(hocVien)
        );

        tdThaoTac.appendChild(btnXem);

        tdThaoTac.appendChild(btnSua);

        tdThaoTac.appendChild(btnXoa);

        tr.appendChild(tdThaoTac);

        tbody.appendChild(tr);

    });

}


// ==========================================
// 5. TẠO Ô VÀ NÚT THAO TÁC
// ==========================================

function themO(tr, giaTri) {

    const td = document.createElement('td');

    td.textContent = giaTri ?? '—';

    tr.appendChild(td);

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
// 6. TÌM KIẾM HỌC VIÊN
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

function timKiemHocVien() {

    const tuKhoa = chuanHoaChuoi(
        document.getElementById('tuKhoa').value
    );

    const ketQua = danhSachHocVien.filter(hocVien => {

        return [

            hocVien.MaHV,

            hocVien.HoTen,

            hocVien.SoDienThoai,
            hocVien.Email
        ].some(giaTri =>

            chuanHoaChuoi(giaTri).includes(tuKhoa)

        );

    });

    hienThiDanhSach(ketQua);

}


// ==========================================
// 7. LÀM MỚI DANH SÁCH
// ==========================================

async function lamMoiDanhSach() {

    document.getElementById('tuKhoa').value = '';

    anThongBao();

    await taiDanhSachHocVien();

}


// ==========================================
// 8. GỢI Ý MÃ HỌC VIÊN
// ==========================================

function taoMaHocVien() {

    let soLonNhat = 0;

    danhSachHocVien.forEach(hocVien => {

        const ketQua = String(hocVien.MaHV)
            .match(/^HV(\d+)$/i);

        if (ketQua) {

            const so = Number(ketQua[1]);

            if (so > soLonNhat) {

                soLonNhat = so;

            }

        }

    });

    const maMoi = 'HV' +
        String(soLonNhat + 1).padStart(3, '0');

    return maMoi.length <= 10 ? maMoi : '';

}


// ==========================================
// 9. MỞ FORM THÊM HỌC VIÊN
// ==========================================

function moFormThem() {

    if (dangXuLy) return;

    cheDo = 'them';

    maHocVienDangSua = null;

    document.getElementById('formHocVien').reset();

    anThongBaoModal();

    document.getElementById('tieuDeModal')
        .textContent = 'Thêm học viên';

    document.getElementById('nhomMaTK')
        .classList.add('d-none');

    document.getElementById('ghiChuForm')
        .classList.remove('d-none');

    thietLapTrangThaiForm(false);

    document.getElementById('maHV').readOnly = true;

    document.getElementById('maHV').value = taoMaHocVien();

    document.getElementById('btnLuu')
        .classList.remove('d-none');

    modalHocVien.show();

}


// ==========================================
// 10. MỞ FORM XEM HOẶC SỬA
// ==========================================

async function moFormChiTiet(maHV, loai) {

    if (dangXuLy) return;

    dangXuLy = true;

    try {

        const hocVien = await goiAPI(

            '/api/hocvien/' + encodeURIComponent(maHV)

        );

        cheDo = loai;

        maHocVienDangSua = hocVien.MaHV;

        document.getElementById('formHocVien').reset();

        anThongBaoModal();

        document.getElementById('tieuDeModal')
            .textContent = loai === 'xem'
                ? 'Chi tiết học viên'
                : 'Cập nhật thông tin học viên';

        document.getElementById('maHV').value =
            hocVien.MaHV ?? '';

        document.getElementById('hoTen').value =
            hocVien.HoTen ?? '';

        document.getElementById('ngaySinh').value =
            hocVien.NgaySinh
                ? String(hocVien.NgaySinh).slice(0, 10)
                : '';

        document.getElementById('gioiTinh').value =
            hocVien.GioiTinh ?? '';

        document.getElementById('soDienThoai').value =
            hocVien.SoDienThoai ?? '';

        document.getElementById('email').value =
            hocVien.Email ?? '';

        document.getElementById('diaChi').value =
            hocVien.DiaChi ?? '';

        document.getElementById('maTK').value =
            hocVien.MaTK || 'Chưa có tài khoản';

        document.getElementById('nhomMaTK')
            .classList.remove('d-none');

        const chiXem = loai === 'xem';

        thietLapTrangThaiForm(chiXem);

        // Không cho thay đổi mã học viên

        document.getElementById('maHV').readOnly = true;

        document.getElementById('btnLuu')
            .classList.toggle('d-none', chiXem);

        document.getElementById('ghiChuForm')
            .classList.toggle('d-none', chiXem);

        modalHocVien.show();

    } catch (error) {

        hienThiThongBao(dichLoi(error), 'danger');

    } finally {

        dangXuLy = false;

    }

}


// ==========================================
// 11. THIẾT LẬP TRẠNG THÁI FORM
// ==========================================

function thietLapTrangThaiForm(chiXem) {

    const danhSachTruong = [

        'maHV',

        'hoTen',

        'ngaySinh',

        'soDienThoai',

        'email',

        'diaChi'

    ];

    danhSachTruong.forEach(id => {

        document.getElementById(id).readOnly = chiXem;

    });

    document.getElementById('gioiTinh')
        .disabled = chiXem;

    document.getElementById('maTK')
        .readOnly = true;

}


// ==========================================
// 12. LẤY DỮ LIỆU TỪ FORM
// ==========================================

function layDuLieuForm() {

    return {

        MaHV: document.getElementById('maHV')
            .value.trim().toUpperCase(),

        HoTen: document.getElementById('hoTen')
            .value.trim(),

        NgaySinh: document.getElementById('ngaySinh')
            .value,

        GioiTinh: document.getElementById('gioiTinh')
            .value,

        SoDienThoai: document.getElementById('soDienThoai')
            .value.trim(),

        Email: document.getElementById('email')
            .value.trim() || null,

        DiaChi: document.getElementById('diaChi')
            .value.trim()

    };

}


// ==========================================
// 13. KIỂM TRA DỮ LIỆU
// ==========================================

function kiemTraDuLieu(data) {

    if (!/^[A-Z0-9]{1,10}$/.test(data.MaHV)) {

        throw new Error(
            'Mã học viên phải gồm chữ in hoa và số, tối đa 10 ký tự!'
        );

    }

    if (!data.HoTen) {

        throw new Error('Họ và tên không được để trống!');

    }

    if (!data.NgaySinh) {

        throw new Error('Vui lòng nhập ngày sinh!');

    }

    if (data.NgaySinh > layNgayHienTai()) {

        throw new Error('Ngày sinh không được lớn hơn ngày hiện tại!');

    }

    if (!['Nam', 'Nữ'].includes(data.GioiTinh)) {

        throw new Error('Vui lòng chọn giới tính!');

    }

    if (!/^[0-9]{9,15}$/.test(data.SoDienThoai)) {

        throw new Error(
            'Số điện thoại phải gồm từ 9 đến 15 chữ số!'
        );

    }

    if (data.Email &&
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.Email)) {

        throw new Error('Email không đúng định dạng!');

    }

    if (!data.DiaChi) {

        throw new Error('Địa chỉ không được để trống!');

    }

}


// ==========================================
// 14. THÊM HOẶC CẬP NHẬT HỌC VIÊN
// ==========================================

async function luuHocVien(event) {

    event.preventDefault();

    if (dangXuLy || cheDo === 'xem') return;

    const btnLuu = document.getElementById('btnLuu');

    anThongBaoModal();

    dangXuLy = true;

    btnLuu.disabled = true;

    btnLuu.textContent = 'Đang lưu...';

    try {

        const data = layDuLieuForm();

        kiemTraDuLieu(data);

        if (cheDo === 'them') {

            await goiAPI('/api/hocvien', {

                method: 'POST',

                headers: {

                    'Content-Type': 'application/json'

                },

                body: JSON.stringify(data)

            });

            hienThiThongBao(

                'Thêm học viên thành công!',

                'success'

            );

        } else if (cheDo === 'sua') {

            await goiAPI(

                '/api/hocvien/' +
                    encodeURIComponent(maHocVienDangSua),

                {

                    method: 'PUT',

                    headers: {

                        'Content-Type': 'application/json'

                    },

                    body: JSON.stringify(data)

                }

            );

            hienThiThongBao(

                'Cập nhật thông tin học viên thành công!',

                'success'

            );

        }

        modalHocVien.hide();

        document.getElementById('tuKhoa').value = '';

        await taiDanhSachHocVien();

    } catch (error) {

        hienThiThongBaoModal(dichLoi(error));

    } finally {

        dangXuLy = false;

        btnLuu.disabled = false;

        btnLuu.textContent = 'Lưu thông tin';

    }

}


// ==========================================
// 15. MỞ FORM XÁC NHẬN XÓA
// ==========================================

function moFormXoa(hocVien) {

    if (dangXuLy) return;

    maHocVienCanXoa = hocVien.MaHV;

    document.getElementById('noiDungXoa')
        .textContent =
            `Bạn có chắc chắn muốn xóa học viên ${hocVien.HoTen} (${hocVien.MaHV}) không?`;

    document.getElementById('thongBaoXoa')
        .classList.add('d-none');

    modalXoa.show();

}


// ==========================================
// 16. XÓA HỌC VIÊN
// ==========================================

async function xoaHocVien() {

    if (dangXuLy || !maHocVienCanXoa) return;

    const btnXoa = document.getElementById('btnXacNhanXoa');

    const thongBaoXoa = document.getElementById('thongBaoXoa');

    thongBaoXoa.classList.add('d-none');

    dangXuLy = true;

    btnXoa.disabled = true;

    btnXoa.textContent = 'Đang xóa...';

    try {

        await goiAPI(

            '/api/hocvien/' +
                encodeURIComponent(maHocVienCanXoa),

            {

                method: 'DELETE'

            }

        );

        modalXoa.hide();

        maHocVienCanXoa = null;

        hienThiThongBao(

            'Xóa học viên thành công!',

            'success'

        );

        document.getElementById('tuKhoa').value = '';

        await taiDanhSachHocVien();

    } catch (error) {

        thongBaoXoa.textContent = dichLoi(error);

        thongBaoXoa.classList.remove('d-none');

    } finally {

        dangXuLy = false;

        btnXoa.disabled = false;

        btnXoa.textContent = 'Xác nhận xóa';

    }

}


// ==========================================
// 17. ĐỊNH DẠNG NGÀY
// ==========================================

function dinhDangNgay(giaTri) {

    if (!giaTri) return '—';

    const [nam, thang, ngay] =
        String(giaTri).slice(0, 10).split('-');

    if (!nam || !thang || !ngay) return '—';

    return `${ngay}/${thang}/${nam}`;

}

function layNgayHienTai() {

    const homNay = new Date();

    const nam = homNay.getFullYear();

    const thang = String(
        homNay.getMonth() + 1
    ).padStart(2, '0');

    const ngay = String(
        homNay.getDate()
    ).padStart(2, '0');

    return `${nam}-${thang}-${ngay}`;

}


// ==========================================
// 18. HIỂN THỊ THÔNG BÁO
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

    const thongBao = document.getElementById('thongBaoModal');

    thongBao.textContent = noiDung;

    thongBao.classList.remove('d-none');

}

function anThongBaoModal() {

    document.getElementById('thongBaoModal')
        .classList.add('d-none');

}


// ==========================================
// 19. CẬP NHẬT KHI QUAY LẠI TRANG
// ==========================================

window.addEventListener('pageshow', function (event) {

    if (event.persisted) {

        lamMoiDanhSach();

    }

});
// ==========================================
// VIỆT HÓA THÔNG BÁO LỖI
// ==========================================

function dichLoi(error) {

    const loi = String(error?.message || '').trim();

    console.error('Chi tiết lỗi:', error);

    if (loi.includes('ketQua is not defined')) {
        return 'Không thể xử lý kết quả thêm học viên. Vui lòng tải lại trang và kiểm tra danh sách học viên.';
    }

    if (loi.includes('Failed to fetch') ||
        loi.includes('NetworkError')) {
        return 'Không thể kết nối đến máy chủ. Vui lòng kiểm tra kết nối mạng.';
    }

    if (loi.includes('Unexpected token') ||
        loi.includes('Unexpected end of JSON')) {
        return 'Máy chủ trả về dữ liệu không hợp lệ. Vui lòng thử lại sau.';
    }

    if (/duplicate key|unique key/i.test(loi)) {
        return 'Thông tin đã tồn tại trong hệ thống. Vui lòng kiểm tra lại dữ liệu.';
    }

    if (/foreign key/i.test(loi)) {
        return 'Không thể thực hiện thao tác vì đang có dữ liệu liên quan.';
    }

    if (/timeout|timed out/i.test(loi)) {
        return 'Thời gian xử lý quá lâu. Vui lòng thử lại sau.';
    }

    if (error instanceof ReferenceError ||
        error instanceof TypeError ||
        error instanceof SyntaxError) {
        return 'Đã xảy ra lỗi khi xử lý dữ liệu. Vui lòng tải lại trang và thử lại.';
    }

    // Giữ lại các thông báo nghiệp vụ bằng tiếng Việt
    if (/^(Vui lòng|Không |Mã |Họ |Ngày |Số |Email|Địa chỉ|Trùng |Cần |Phiên |Dữ liệu|Học viên|Tài khoản|Bạn |Chưa |Đã )/i.test(loi)) {
        return loi;
    }

    return 'Hệ thống đang gặp sự cố. Vui lòng thử lại sau hoặc liên hệ quản lý.';
}
