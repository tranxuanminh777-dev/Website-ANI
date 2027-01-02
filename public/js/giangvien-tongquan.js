
// ==========================================
// TRANG TỔNG QUAN GIẢNG VIÊN
// ANI ENGLISH CENTER
// ==========================================


// ==========================================
// 1. HÀM GỌI API
// ==========================================

async function goiAPI(url) {

    const response = await fetch(url, {
        method: 'GET',
        cache: 'no-store'
    });

    if (response.status === 401) {

        window.location.replace('login.html');

        throw new Error('Phiên đăng nhập đã hết hạn!');
    }

    if (response.status === 403) {

        throw new Error(
            'Bạn không có quyền truy cập dữ liệu này!'
        );
    }

    const data = await response.json();

    if (!response.ok) {

        throw new Error(
            data.message || 'Không thể tải dữ liệu!'
        );
    }

    return data;
}


// ==========================================
// 2. ĐỊNH DẠNG NGÀY THÁNG
// ==========================================

function dinhDangNgay(ngay) {

    if (!ngay) {
        return '--';
    }

    const chuoiNgay = String(ngay).slice(0, 10);

    const [nam, thang, ngayHoc] = chuoiNgay.split('-');

    if (!nam || !thang || !ngayHoc) {
        return '--';
    }

    return `${ngayHoc}/${thang}/${nam}`;
}


// ==========================================
// 3. ĐỊNH DẠNG GIỜ HỌC
// ==========================================

function dinhDangGio(gio) {

    if (!gio) {
        return '--';
    }

    const ketQua = String(gio).match(
        /(?:^|T)(\d{2}:\d{2})/
    );

    return ketQua ? ketQua[1] : '--';
}


// ==========================================
// 4. LẤY THỜI GIAN HIỆN TẠI VIỆT NAM
// ==========================================

function layThoiGianHienTai() {

    const parts = new Intl.DateTimeFormat('en-GB', {

        timeZone: 'Asia/Ho_Chi_Minh',

        year: 'numeric',
        month: '2-digit',
        day: '2-digit',

        hour: '2-digit',
        minute: '2-digit',

        hourCycle: 'h23'

    }).formatToParts(new Date());

    const giaTri = {};

    parts.forEach(part => {

        giaTri[part.type] = part.value;

    });

    return {

        ngay:
            `${giaTri.year}-${giaTri.month}-${giaTri.day}`,

        gio:
            `${giaTri.hour}:${giaTri.minute}`
    };
}


// ==========================================
// 5. HIỂN THỊ THÔNG BÁO
// ==========================================

function hienThiThongBao(message) {

    const thongBao = document.getElementById(
        'thongBaoThongKe'
    );

    thongBao.textContent = message;

    thongBao.classList.remove('d-none');
}


function anThongBao() {

    const thongBao = document.getElementById(
        'thongBaoThongKe'
    );

    thongBao.textContent = '';

    thongBao.classList.add('d-none');
}


// ==========================================
// 6. HIỂN THỊ THỐNG KÊ
// ==========================================

function hienThiThongKe(data) {

    document.getElementById('tongLopHoc')
        .textContent = data.TongLopHoc ?? 0;

    document.getElementById('tongHocVien')
        .textContent = data.TongHocVien ?? 0;

    document.getElementById('tongBuoiHomNay')
        .textContent = data.TongBuoiHomNay ?? 0;

    document.getElementById('tongKetQua')
        .textContent = data.TongKetQua ?? 0;
}


// ==========================================
// 7. TẠO Ô DỮ LIỆU TRONG BẢNG
// ==========================================

function taoO(hang, noiDung) {

    const td = document.createElement('td');

    td.textContent = noiDung ?? '--';

    hang.appendChild(td);

    return td;
}


// ==========================================
// 8. HIỂN THỊ BẢNG TRỐNG
// ==========================================

function hienThiBangTrong(message) {

    const tbody = document.getElementById(
        'bangLichDay'
    );

    tbody.replaceChildren();

    const tr = document.createElement('tr');

    const td = document.createElement('td');

    td.colSpan = 8;

    td.className = 'text-center text-muted';

    td.textContent = message;

    tr.appendChild(td);

    tbody.appendChild(tr);
}


// ==========================================
// 9. HIỂN THỊ LỊCH GIẢNG DẠY SẮP TỚI
// ==========================================

function hienThiLichDay(danhSach) {

    const tbody = document.getElementById(
        'bangLichDay'
    );

    tbody.replaceChildren();

    const hienTai = layThoiGianHienTai();

    // Lọc những buổi học chưa kết thúc

    const lichSapToi = danhSach

        .filter(item => {

            const ngayHoc = String(
                item.NgayHoc || ''
            ).slice(0, 10);

            const gioBatDau = dinhDangGio(
                item.GioBatDau
            );

            const gioKetThuc = dinhDangGio(
                item.GioKetThuc
            );

            if (
                !/^\d{4}-\d{2}-\d{2}$/.test(ngayHoc) ||
                gioBatDau === '--' ||
                gioKetThuc === '--'
            ) {
                return false;
            }

            // Không hiển thị lớp đã kết thúc

            if (item.TrangThai === 'Đã kết thúc') {
                return false;
            }

            // Buổi học trong tương lai

            if (ngayHoc > hienTai.ngay) {
                return true;
            }

            // Buổi học hôm nay chưa kết thúc

            if (
                ngayHoc === hienTai.ngay &&
                gioKetThuc > hienTai.gio
            ) {
                return true;
            }

            return false;

        })

        // Sắp xếp theo ngày và giờ bắt đầu

        .sort((a, b) => {

            const ngayA = String(a.NgayHoc).slice(0, 10);

            const ngayB = String(b.NgayHoc).slice(0, 10);

            const gioA = dinhDangGio(a.GioBatDau);

            const gioB = dinhDangGio(b.GioBatDau);

            return (
                ngayA.localeCompare(ngayB) ||

                gioA.localeCompare(gioB) ||

                String(a.MaCTLH).localeCompare(
                    String(b.MaCTLH)
                )
            );

        })

        // Chỉ lấy 5 buổi gần nhất

        .slice(0, 5);


    if (lichSapToi.length === 0) {

        hienThiBangTrong(
            'Không có lịch giảng dạy sắp tới.'
        );

        return;
    }


    lichSapToi.forEach((item, index) => {

        const tr = document.createElement('tr');

        taoO(tr, index + 1);

        taoO(tr, item.MaLop);

        taoO(tr, item.TenLop);

        taoO(tr, dinhDangNgay(item.NgayHoc));

        taoO(tr, dinhDangGio(item.GioBatDau));

        taoO(tr, dinhDangGio(item.GioKetThuc));

        taoO(tr, item.PhongHoc);


        // Hiển thị trạng thái buổi học

        const tdTrangThai = document.createElement('td');

        const badge = document.createElement('span');

        const ngayHoc = String(
            item.NgayHoc
        ).slice(0, 10);

        const gioBatDau = dinhDangGio(
            item.GioBatDau
        );

        const gioKetThuc = dinhDangGio(
            item.GioKetThuc
        );


        if (ngayHoc === hienTai.ngay) {

            if (
                hienTai.gio >= gioBatDau &&
                hienTai.gio < gioKetThuc
            ) {

                badge.className = 'badge bg-success';

                badge.textContent = 'Đang diễn ra';

            } else {

                badge.className = 'badge bg-primary';

                badge.textContent = 'Hôm nay';

            }

        } else {

            badge.className = 'badge bg-info text-dark';

            badge.textContent = 'Sắp diễn ra';

        }


        tdTrangThai.appendChild(badge);

        tr.appendChild(tdTrangThai);

        tbody.appendChild(tr);

    });

}


// ==========================================
// 10. TẢI DỮ LIỆU TỪ SQL SERVER
// ==========================================

async function taiDuLieuTongQuan() {

    anThongBao();

    try {

        const [thongKe, lichDay] = await Promise.all([

            goiAPI('/api/gv/thongke'),

            goiAPI('/api/gv/lichhoc')

        ]);

        if (
            !thongKe ||
            typeof thongKe !== 'object' ||
            Array.isArray(thongKe) ||
            !Array.isArray(lichDay)
        ) {

            throw new Error(
                'Dữ liệu trả về không đúng định dạng!'
            );
        }

        hienThiThongKe(thongKe);

        hienThiLichDay(lichDay);
        window.aniGvSchedule = lichDay;
        window.dispatchEvent(new Event("ani-gv-schedule"));

    } catch (error) {

        console.error(
            'Lỗi tải dữ liệu tổng quan:',
            error
        );

        hienThiThongBao(error.message);

        document.getElementById('tongLopHoc')
            .textContent = '--';

        document.getElementById('tongHocVien')
            .textContent = '--';

        document.getElementById('tongBuoiHomNay')
            .textContent = '--';

        document.getElementById('tongKetQua')
            .textContent = '--';

        hienThiBangTrong(
            'Không thể tải lịch giảng dạy.'
        );
        window.aniGvSchedule = null;
        window.dispatchEvent(new Event('ani-gv-schedule'));

    }

}


// ==========================================
// 11. KHỞI TẠO TRANG
// ==========================================

document.addEventListener(
    'DOMContentLoaded',
    taiDuLieuTongQuan
);


// Tải lại dữ liệu khi quay về trang bằng nút Back

window.addEventListener('pageshow', event => {

    if (event.persisted) {

        taiDuLieuTongQuan();

    }

});
