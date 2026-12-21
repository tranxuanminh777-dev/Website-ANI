
// ==========================================
// 1. KHAI BÁO BIẾN
// ==========================================

const $ = id => document.getElementById(id);

const formLopHoc = $('formLopHoc');

const formBuoiHoc = $('formBuoiHoc');

const modalLopHoc = new bootstrap.Modal(
    $('modalLopHoc')
);

const modalLichHoc = new bootstrap.Modal(
    $('modalLichHoc')
);

let danhSachLop = [];
let danhSachKH = [];
let danhSachGV = [];
let danhSachBuoiHoc = [];

let cheDo = 'them';
let maLopDangSua = '';

let lopDangXemLich = null;
let maLichHienTai = '';

let cheDoBuoiHoc = 'them';
let maBuoiDangSua = '';

// ==========================================
// 2. HÀM GỌI API
// ==========================================

async function goiAPI(url, options = {}) {

    const response = await fetch(url, {
        cache: 'no-store',
        ...options
    });

    if (response.status === 401) {

        window.location.replace('/login.html');

        throw new Error('Bạn chưa đăng nhập!');
    }

    const contentType =
        response.headers.get('content-type') || '';

    if (!contentType.includes('application/json')) {

        throw new Error('API không trả về dữ liệu JSON!');
    }

    const data = await response.json();

    if (!response.ok) {

        throw new Error(
            data.message || 'Không thể thực hiện yêu cầu!'
        );
    }

    return data;
}

// ==========================================
// 3. THÔNG BÁO
// ==========================================

function thongBao(id, noiDung, loai = 'success') {

    $(id).className = 'alert alert-' + loai;

    $(id).textContent = noiDung;
}

function anThongBao(id) {

    $(id).className = 'alert d-none';
}

// ==========================================
// 4. ĐỊNH DẠNG DỮ LIỆU
// ==========================================

function dinhDangNgay(ngay) {

    if (!ngay) return '';

    const parts = ngay.substring(0, 10).split('-');

    return parts[2] + '/' + parts[1] + '/' + parts[0];
}

function dinhDangGio(gio) {

    if (!gio) return '';

    const value = String(gio);

    if (value.includes('T')) {

        return value.split('T')[1].substring(0, 5);
    }

    return value.substring(0, 5);
}

function themO(dong, noiDung) {

    const o = dong.insertCell();

    o.textContent = noiDung ?? '';

    return o;
}

function taoNut(noiDung, className, hamXuLy) {

    const nut = document.createElement('button');

    nut.type = 'button';

    nut.className = 'btn btn-sm ' + className;

    nut.textContent = noiDung;

    nut.addEventListener('click', hamXuLy);

    return nut;
}

// ==========================================
// 5. HIỂN THỊ DANH SÁCH LỚP HỌC
// ==========================================

function hienThiLopHoc(danhSach) {

    const tbody = $('danhSachLopHoc');

    tbody.innerHTML = '';

    if (danhSach.length === 0) {

        const o = tbody.insertRow().insertCell();

        o.colSpan = 11;

        o.className = 'text-center text-secondary';

        o.textContent = 'Không tìm thấy lớp học!';

        return;
    }

    danhSach.forEach(lop => {

        const dong = tbody.insertRow();

        themO(dong, lop.MaLop);
        themO(dong, lop.TenLop);
        themO(dong, lop.TenKH);
        themO(dong, lop.TenGiangVien);

        themO(dong, dinhDangNgay(lop.NgayBatDau));
        themO(dong, dinhDangNgay(lop.NgayKetThuc));

        themO(dong, lop.CaHoc);

        themO(
            dong,
            lop.SiSoHienTai + '/' + lop.SiSoToiDa
        );

        themO(dong, lop.PhongHoc);

        const oTrangThai = dong.insertCell();

        const badge = document.createElement('span');

        badge.className = 'badge ' + (
            lop.TrangThai === 'Đang mở'
                ? 'bg-success'
                : lop.TrangThai === 'Đang học'
                    ? 'bg-primary'
                    : 'bg-secondary'
        );

        badge.textContent = lop.TrangThai;

        oTrangThai.appendChild(badge);

        const oThaoTac = dong.insertCell();

        const nhomNut = document.createElement('div');

        nhomNut.className = 'action-buttons';

        nhomNut.appendChild(
            taoNut('Xem', 'btn-info', () => {
                moFormLopHoc('xem', lop.MaLop);
            })
        );

        nhomNut.appendChild(
            taoNut('Sửa', 'btn-warning', () => {
                moFormLopHoc('sua', lop.MaLop);
            })
        );

        nhomNut.appendChild(
            taoNut('Lịch học', 'btn-primary', () => {
                moLichHoc(lop);
            })
        );

        nhomNut.appendChild(
            taoNut('Xóa', 'btn-danger', () => {
                xoaLopHoc(lop.MaLop);
            })
        );

        oThaoTac.appendChild(nhomNut);
    });
}

// ==========================================
// 6. TẢI DỮ LIỆU
// ==========================================

async function loadLopHoc() {

    try {

        danhSachLop = await goiAPI(
            '/api/danhsach-lophoc'
        );

        $('tongLopHoc').textContent = danhSachLop.length;

        $('lopDangMo').textContent =
            danhSachLop.filter(
                lop => lop.TrangThai === 'Đang mở'
            ).length;

        $('tongDangKy').textContent =
            danhSachLop.reduce(
                (tong, lop) =>
                    tong + Number(lop.SiSoHienTai || 0),
                0
            );

        hienThiLopHoc(danhSachLop);

        return true;

    } catch (error) {

        thongBao('thongBao', error.message, 'danger');

        return false;
    }
}

// ==========================================
// 7. TÌM KIẾM LỚP HỌC
// ==========================================

function chuanHoaChuoi(value) {

    return String(value ?? '')
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/đ/g, 'd');
}

function timKiemLopHoc() {

    const keyword = chuanHoaChuoi(
        $('timKiemLopHoc').value.trim()
    );

    const ketQua = danhSachLop.filter(lop => {

        const cacTruong = [
            lop.MaLop,
            lop.TenLop,
            lop.MaKH,
            lop.TenKH,
            lop.MaGV,
            lop.TenGiangVien,
            lop.PhongHoc,
            lop.CaHoc,
            lop.TrangThai
        ];

        return cacTruong.some(value =>
            chuanHoaChuoi(value).includes(keyword)
        );
    });

    hienThiLopHoc(ketQua);
}

$('btnTimKiem').addEventListener(
    'click', timKiemLopHoc
);

$('timKiemLopHoc').addEventListener('keydown', event => {

    if (event.key === 'Enter') {

        event.preventDefault();

        timKiemLopHoc();
    }
});

$('btnLamMoi').addEventListener('click', () => {

    $('timKiemLopHoc').value = '';

    anThongBao('thongBao');

    loadLopHoc();
});

// ==========================================
// 8. TẢI KHÓA HỌC VÀ GIẢNG VIÊN
// ==========================================

function themOption(select, value, text) {

    const option = document.createElement('option');

    option.value = value;

    option.textContent = text;

    select.appendChild(option);
}

async function loadDanhMuc() {

    [danhSachKH, danhSachGV] = await Promise.all([
        goiAPI('/api/khoahoc'),
        goiAPI('/api/giangvien')
    ]);

    $('maKH').innerHTML = '';
    $('maGV').innerHTML = '';

    themOption($('maKH'), '', '-- Chọn khóa học --');

    themOption($('maGV'), '', '-- Chọn giảng viên --');

    danhSachKH.forEach(kh => {

        themOption(
            $('maKH'),
            kh.MaKH,
            kh.MaKH + ' - ' + kh.TenKH
        );
    });

    danhSachGV.forEach(gv => {

        themOption(
            $('maGV'),
            gv.MaGV,
            gv.MaGV + ' - ' + gv.HoTen
        );
    });
}

// ==========================================
// 9. HIỂN THỊ THỜI LƯỢNG KHÓA HỌC
// ==========================================

function hienThiThoiLuong() {

    const kh = danhSachKH.find(
        item => item.MaKH === $('maKH').value
    );

    $('thoiLuongKhoaHoc').textContent = kh
        ? 'Thời lượng: ' + kh.ThoiLuong + ' ngày'
        : '';
}

function tinhNgayKetThuc() {

    const kh = danhSachKH.find(
        item => item.MaKH === $('maKH').value
    );

    const ngay = $('ngayBatDau').value;

    if (!kh || !ngay || cheDo !== 'them') return;

    const date = new Date(ngay + 'T00:00:00Z');

    date.setUTCDate(
        date.getUTCDate() + Number(kh.ThoiLuong) - 1
    );

    $('ngayKetThuc').value =
        date.toISOString().substring(0, 10);
}

$('maKH').addEventListener('change', () => {

    hienThiThoiLuong();

    tinhNgayKetThuc();
});

$('ngayBatDau').addEventListener(
    'change', tinhNgayKetThuc
);

// ==========================================
// 10. MỞ FORM LỚP HỌC
// ==========================================

async function moFormLopHoc(mode, maLop = '') {

    try {

        cheDo = mode;

        maLopDangSua = maLop;

        await loadDanhMuc();

        formLopHoc.reset();

        anThongBao('thongBaoForm');

        $('thoiLuongKhoaHoc').textContent = '';

        formLopHoc.querySelectorAll('input').forEach(input => {

            input.readOnly = mode === 'xem';
        });

        formLopHoc.querySelectorAll('select').forEach(select => {

            select.disabled = mode === 'xem';
        });

        $('btnLuuLopHoc').classList.toggle(
            'd-none', mode === 'xem'
        );

        if (mode === 'them') {

            $('tieuDeModal').textContent = 'Thêm lớp học';

            $('siSoToiDa').value = 25;

            $('trangThai').value = 'Đang mở';

        } else {

            const lop = await goiAPI(
                '/api/lophoc/' + encodeURIComponent(maLop)
            );

            $('maLop').value = lop.MaLop;
            $('tenLop').value = lop.TenLop;
            $('maKH').value = lop.MaKH;
            $('maGV').value = lop.MaGV;

            $('ngayBatDau').value =
                lop.NgayBatDau?.substring(0, 10) || '';

            $('ngayKetThuc').value =
                lop.NgayKetThuc?.substring(0, 10) || '';

            $('caHoc').value = lop.CaHoc;
            $('siSoToiDa').value = lop.SiSoToiDa;
            $('phongHoc').value = lop.PhongHoc;
            $('trangThai').value = lop.TrangThai;

            $('maLop').readOnly = true;

            $('tieuDeModal').textContent =
                mode === 'xem'
                    ? 'Chi tiết lớp học'
                    : 'Cập nhật lớp học';

            hienThiThoiLuong();
        }

        modalLopHoc.show();

    } catch (error) {

        thongBao('thongBao', error.message, 'danger');
    }
}

$('btnThemLopHoc').addEventListener('click', () => {

    moFormLopHoc('them');
});

// ==========================================
// 11. LƯU LỚP HỌC
// ==========================================

formLopHoc.addEventListener('submit', async event => {

    event.preventDefault();

    if (cheDo === 'xem') return;

    anThongBao('thongBaoForm');

    const data = {

        MaLop: $('maLop').value.trim().toUpperCase(),

        TenLop: $('tenLop').value.trim(),

        MaKH: $('maKH').value,

        MaGV: $('maGV').value,

        NgayBatDau: $('ngayBatDau').value,

        NgayKetThuc: $('ngayKetThuc').value,

        CaHoc: $('caHoc').value,

        SiSoToiDa: Number($('siSoToiDa').value),

        PhongHoc: $('phongHoc').value.trim().toUpperCase(),

        TrangThai: $('trangThai').value
    };

    if (!/^[A-Z0-9]{1,10}$/.test(data.MaLop)) {

        thongBao(
            'thongBaoForm',
            'Mã lớp học không hợp lệ!',
            'danger'
        );

        return;
    }

    if (data.NgayKetThuc < data.NgayBatDau) {

        thongBao(
            'thongBaoForm',
            'Ngày kết thúc không hợp lệ!',
            'danger'
        );

        return;
    }

    if (!Number.isInteger(data.SiSoToiDa) ||
        data.SiSoToiDa <= 0) {

        thongBao(
            'thongBaoForm',
            'Sĩ số tối đa không hợp lệ!',
            'danger'
        );

        return;
    }

    $('btnLuuLopHoc').disabled = true;

    try {

        const url = cheDo === 'them'
            ? '/api/lophoc'
            : '/api/lophoc/' +
                encodeURIComponent(maLopDangSua);

        const result = await goiAPI(url, {

            method: cheDo === 'them' ? 'POST' : 'PUT',

            headers: {
                'Content-Type': 'application/json'
            },

            body: JSON.stringify(data)
        });

        modalLopHoc.hide();

        $('timKiemLopHoc').value = '';

        const ok = await loadLopHoc();

        thongBao(
            'thongBao',
            result.message +
                (ok ? '' : ' Chưa tải lại được danh sách.'),
            ok ? 'success' : 'warning'
        );

    } catch (error) {

        thongBao('thongBaoForm', error.message, 'danger');

    } finally {

        $('btnLuuLopHoc').disabled = false;
    }
});

// ==========================================
// 12. XÓA LỚP HỌC
// ==========================================

async function xoaLopHoc(maLop) {

    if (!confirm('Bạn có chắc muốn xóa lớp ' + maLop + '?')) {

        return;
    }

    try {

        const result = await goiAPI(
            '/api/lophoc/' + encodeURIComponent(maLop),
            { method: 'DELETE' }
        );

        $('timKiemLopHoc').value = '';

        const ok = await loadLopHoc();

        thongBao(
            'thongBao',
            result.message +
                (ok ? '' : ' Chưa tải lại được danh sách.'),
            ok ? 'success' : 'warning'
        );

    } catch (error) {

        thongBao('thongBao', error.message, 'danger');
    }
}

// ==========================================
// 13. MỞ TRANG LỊCH HỌC
// ==========================================

async function moLichHoc(lop) {

    lopDangXemLich = lop;

    $('tieuDeLichHoc').textContent =
        'Lịch học - ' + lop.TenLop;

    anThongBao('thongBaoLichHoc');

    $('danhSachLichHoc').innerHTML = '';

    $('btnLuuBuoiHoc').disabled = true;

    modalLichHoc.show();

    try {

        await loadLichHoc();

        resetFormBuoiHoc();

        $('btnLuuBuoiHoc').disabled = false;

    } catch (error) {

        thongBao(
            'thongBaoLichHoc',
            error.message,
            'danger'
        );
    }
}

// ==========================================
// 14. TẢI LỊCH HỌC
// ==========================================

async function loadLichHoc() {

    const maLop = lopDangXemLich.MaLop;

    const [buoiHoc, lichHoc] = await Promise.all([

        goiAPI(
            '/api/lichhoc-lop/' +
            encodeURIComponent(maLop)
        ),

        goiAPI('/api/lichhoc')
    ]);

    danhSachBuoiHoc = buoiHoc;

    const lich = lichHoc.filter(
        item => item.MaLop === maLop
    );

    if (lich.length > 1) {

        throw new Error('Lớp có nhiều mã lịch học!');
    }

    maLichHienTai = lich[0]?.MaLich || '';

    const tbody = $('danhSachLichHoc');

    tbody.innerHTML = '';

    if (buoiHoc.length === 0) {

        const o = tbody.insertRow().insertCell();

        o.colSpan = 5;

        o.className = 'text-center';

        o.textContent = 'Lớp chưa có buổi học nào!';

        return;
    }

    buoiHoc.forEach(buoi => {

        const dong = tbody.insertRow();

        themO(dong, lopDangXemLich.MaLop);

        themO(dong, dinhDangNgay(buoi.NgayHoc));

        themO(dong, dinhDangGio(buoi.GioBatDau));

        themO(dong, dinhDangGio(buoi.GioKetThuc));

        const o = dong.insertCell();

        const nhomNut = document.createElement('div');

        nhomNut.className = 'action-buttons';

        nhomNut.appendChild(
            taoNut('Sửa', 'btn-warning', () => {

                suaBuoiHoc(buoi);
            })
        );

        nhomNut.appendChild(
            taoNut('Xóa', 'btn-danger', () => {

                xoaBuoiHoc(buoi.MaCTLH);
            })
        );

        o.appendChild(nhomNut);
    });
}

// ==========================================
// 15. LÀM MỚI FORM BUỔI HỌC
// ==========================================

function resetFormBuoiHoc() {

    cheDoBuoiHoc = 'them';

    maBuoiDangSua = '';

    formBuoiHoc.reset();

    $('maLich').value = maLichHienTai;

    $('maLich').readOnly = Boolean(maLichHienTai);

    $('maCTLH').readOnly = false;

    $('tieuDeBuoiHoc').textContent = 'Thêm buổi học';

    $('ngayHoc').min =
        lopDangXemLich.NgayBatDau?.substring(0, 10) || '';

    $('ngayHoc').max =
        lopDangXemLich.NgayKetThuc?.substring(0, 10) || '';

    if (lopDangXemLich.CaHoc === 'Tối') {

        $('gioBatDau').value = '18:00';

        $('gioKetThuc').value = '19:30';

    } else if (lopDangXemLich.CaHoc === 'Chiều') {

        $('gioBatDau').value = '14:00';

        $('gioKetThuc').value = '15:30';

    } else {

        $('gioBatDau').value = '08:00';

        $('gioKetThuc').value = '09:30';
    }
}

$('btnHuySuaBuoiHoc').addEventListener('click', () => {

    resetFormBuoiHoc();

    anThongBao('thongBaoLichHoc');
});

// ==========================================
// 16. SỬA BUỔI HỌC
// ==========================================

function suaBuoiHoc(buoi) {

    cheDoBuoiHoc = 'sua';

    maBuoiDangSua = buoi.MaCTLH;

    $('tieuDeBuoiHoc').textContent = 'Cập nhật buổi học';

    $('maLich').value = buoi.MaLich;

    $('maCTLH').value = buoi.MaCTLH;

    $('maLich').readOnly = true;

    $('maCTLH').readOnly = true;

    $('ngayHoc').value =
        buoi.NgayHoc.substring(0, 10);

    $('gioBatDau').value =
        dinhDangGio(buoi.GioBatDau);

    $('gioKetThuc').value =
        dinhDangGio(buoi.GioKetThuc);
}

// ==========================================
// 17. LƯU BUỔI HỌC
// ==========================================

formBuoiHoc.addEventListener('submit', async event => {

    event.preventDefault();

    anThongBao('thongBaoLichHoc');

    const data = {

        MaLich: $('maLich').value.trim().toUpperCase(),

        MaCTLH: $('maCTLH').value.trim().toUpperCase(),

        NgayHoc: $('ngayHoc').value,

        GioBatDau: $('gioBatDau').value,

        GioKetThuc: $('gioKetThuc').value
    };

    if (data.GioKetThuc <= data.GioBatDau) {

        thongBao(
            'thongBaoLichHoc',
            'Giờ kết thúc phải lớn hơn giờ bắt đầu!',
            'danger'
        );

        return;
    }

    $('btnLuuBuoiHoc').disabled = true;

    try {

        let url = '/api/lichhoc-lop/' +
            encodeURIComponent(lopDangXemLich.MaLop);

        if (cheDoBuoiHoc === 'sua') {

            url += '/' + encodeURIComponent(maBuoiDangSua);
        }

        const result = await goiAPI(url, {

            method: cheDoBuoiHoc === 'them'
                ? 'POST'
                : 'PUT',

            headers: {
                'Content-Type': 'application/json'
            },

            body: JSON.stringify(data)
        });

        try {

            await loadLichHoc();

            resetFormBuoiHoc();

            thongBao('thongBaoLichHoc', result.message);

        } catch (error) {

            thongBao(
                'thongBaoLichHoc',
                result.message + ' Chưa tải lại được lịch học.',
                'warning'
            );
        }

    } catch (error) {

        thongBao(
            'thongBaoLichHoc',
            error.message,
            'danger'
        );

    } finally {

        $('btnLuuBuoiHoc').disabled = false;
    }
});

// ==========================================
// 18. XÓA BUỔI HỌC
// ==========================================

async function xoaBuoiHoc(id) {

    if (!confirm('Bạn có chắc muốn xóa buổi học ' + id + '?')) {

        return;
    }

    try {

        const result = await goiAPI(

            '/api/lichhoc-lop/' +
            encodeURIComponent(lopDangXemLich.MaLop) +
            '/' + encodeURIComponent(id),

            { method: 'DELETE' }
        );

        try {

            await loadLichHoc();

            resetFormBuoiHoc();

            thongBao('thongBaoLichHoc', result.message);

        } catch (error) {

            thongBao(
                'thongBaoLichHoc',
                result.message + ' Chưa tải lại được lịch học.',
                'warning'
            );
        }

    } catch (error) {

        thongBao(
            'thongBaoLichHoc',
            error.message,
            'danger'
        );
    }
}

// ==========================================
// 19. KHỞI TẠO TRANG
// ==========================================

document.addEventListener('DOMContentLoaded', loadLopHoc);

window.addEventListener('pageshow', event => {

    if (event.persisted) {

        loadLopHoc();
    }
});
