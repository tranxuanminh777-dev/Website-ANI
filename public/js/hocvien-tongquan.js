
// ==========================================
// 1. HÀM GỌI API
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
// 2. CÁC HÀM HỖ TRỢ
// ==========================================

function ganGiaTri(id, giaTri) {

    document.getElementById(id).textContent =
        giaTri ?? '--';
}


function dinhDangTien(soTien) {

    return new Intl.NumberFormat(
        'vi-VN',
        {
            style: 'currency',
            currency: 'VND'
        }
    ).format(Number(soTien || 0));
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


function dinhDangGio(gio) {

    if (!gio) {
        return '--';
    }

    const ketQua = String(gio).match(
        /(?:^|T)(\d{2}:\d{2})/
    );

    return ketQua ? ketQua[1] : '--';
}


function layThoiGianVietNam() {

    const parts = new Intl.DateTimeFormat(
        'en-CA',
        {
            timeZone: 'Asia/Ho_Chi_Minh',
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
            hourCycle: 'h23'
        }
    ).formatToParts(new Date());

    const layPhan = type =>
        parts.find(p => p.type === type).value;

    return {

        ngay:
            layPhan('year') + '-' +
            layPhan('month') + '-' +
            layPhan('day'),

        gio:
            layPhan('hour') + ':' +
            layPhan('minute')

    };
}


// ==========================================
// 3. HIỂN THỊ THÔNG BÁO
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
        document.getElementById('danhSachLichHoc');

    tbody.textContent = '';

    const dong = tbody.insertRow();

    const o = dong.insertCell();

    o.colSpan = 9;

    o.className = 'text-center text-muted py-3';

    o.textContent = noiDung;
}


// ==========================================
// 4. TẢI THỐNG KÊ TỔNG QUAN
// ==========================================

async function taiThongKe() {

    anThongBao('thongBaoThongKe');

    try {

        const data = await goiAPI(
            '/api/hv/thongke'
        );

        ganGiaTri(
            'tongLopHoc',
            data.TongLopHoc
        );

        ganGiaTri(
            'tongBuoiHomNay',
            data.TongBuoiHomNay
        );

        ganGiaTri(
            'tongChuaThanhToan',
            dinhDangTien(data.TongChuaThanhToan)
        );

        ganGiaTri(
            'tongKetQua',
            data.TongKetQua
        );

    } catch (error) {

        ganGiaTri('tongLopHoc', '--');

        ganGiaTri('tongBuoiHomNay', '--');

        ganGiaTri('tongChuaThanhToan', '--');

        ganGiaTri('tongKetQua', '--');

        hienThiLoi(
            'thongBaoThongKe',
            error.message
        );

        console.error(error);
    }
}


// ==========================================
// 5. LỌC LỊCH HỌC SẮP TỚI
// ==========================================

function locLichHocSapToi(danhSach) {

    const hienTai = layThoiGianVietNam();

    return danhSach.filter(lich => {

        if (
            !lich.NgayHoc ||
            !lich.GioBatDau ||
            !lich.GioKetThuc ||
            lich.TrangThai === 'Đã kết thúc'
        ) {
            return false;
        }

        const ngay = String(lich.NgayHoc)
            .substring(0, 10);

        const gioKetThuc =
            dinhDangGio(lich.GioKetThuc);

        if (ngay > hienTai.ngay) {

            return true;
        }

        if (ngay === hienTai.ngay) {

            return gioKetThuc !== '--' &&
                   gioKetThuc > hienTai.gio;
        }

        return false;

    }).sort((a, b) => {

        const ngayA = String(a.NgayHoc)
            .substring(0, 10);

        const ngayB = String(b.NgayHoc)
            .substring(0, 10);

        return ngayA.localeCompare(ngayB) ||

            dinhDangGio(a.GioBatDau)
                .localeCompare(
                    dinhDangGio(b.GioBatDau)
                ) ||

            String(a.MaCTLH)
                .localeCompare(String(b.MaCTLH));

    }).slice(0, 5);
}


// ==========================================
// 6. HIỂN THỊ TRẠNG THÁI BUỔI HỌC
// ==========================================

function taoTrangThai(lich) {

    const hienTai = layThoiGianVietNam();

    const ngay = String(lich.NgayHoc)
        .substring(0, 10);

    const gioBatDau =
        dinhDangGio(lich.GioBatDau);

    const badge = document.createElement('span');

    if (ngay === hienTai.ngay) {

        if (gioBatDau <= hienTai.gio) {

            badge.className = 'badge bg-success';

            badge.textContent = 'Đang diễn ra';

        } else {

            badge.className = 'badge bg-warning text-dark';

            badge.textContent = 'Hôm nay';
        }

    } else {

        badge.className = 'badge bg-primary';

        badge.textContent = 'Sắp diễn ra';
    }

    return badge;
}


// ==========================================
// 7. HIỂN THỊ DANH SÁCH LỊCH HỌC
// ==========================================

function themO(dong, noiDung) {

    const o = dong.insertCell();

    o.textContent = noiDung ?? '--';

    return o;
}


function hienThiLichHoc(danhSach) {

    const tbody =
        document.getElementById('danhSachLichHoc');

    tbody.textContent = '';

    if (danhSach.length === 0) {

        hienThiDongThongBao(
            'Bạn không có buổi học nào sắp diễn ra.'
        );

        return;
    }

    danhSach.forEach((lich, index) => {

        const dong = tbody.insertRow();

        themO(dong, index + 1);

        themO(dong, lich.MaLop);

        themO(dong, lich.TenLop);

        themO(
            dong,
            dinhDangNgay(lich.NgayHoc)
        );

        themO(
            dong,
            dinhDangGio(lich.GioBatDau)
        );

        themO(
            dong,
            dinhDangGio(lich.GioKetThuc)
        );

        themO(dong, lich.PhongHoc);

        themO(dong, lich.TenGiangVien);

        const oTrangThai = dong.insertCell();

        oTrangThai.appendChild(
            taoTrangThai(lich)
        );
    });
}


// ==========================================
// 8. TẢI LỊCH HỌC
// ==========================================

async function taiLichHoc() {

    anThongBao('thongBaoLichHoc');

    hienThiDongThongBao(
        'Đang tải lịch học...'
    );

    try {

        const data = await goiAPI(
            '/api/hv/lichhoc'
        );

        if (!Array.isArray(data)) {

            throw new Error(
                'Dữ liệu lịch học không hợp lệ!'
            );
        }

        const lichSapToi =
            locLichHocSapToi(data);

        hienThiLichHoc(lichSapToi);

    } catch (error) {

        hienThiLoi(
            'thongBaoLichHoc',
            error.message
        );

        hienThiDongThongBao(
            'Không thể tải lịch học!'
        );

        console.error(error);
    }
}


// ==========================================
// 9. KHỞI TẠO TRANG
// ==========================================

async function khoiTaoTrang() {

    await Promise.all([

        taiThongKe(),

        taiLichHoc()

    ]);
}


document.addEventListener(
    'DOMContentLoaded',
    khoiTaoTrang
);


window.addEventListener(
    'pageshow',
    function(event) {

        if (event.persisted) {

            khoiTaoTrang();
        }
    }
);
