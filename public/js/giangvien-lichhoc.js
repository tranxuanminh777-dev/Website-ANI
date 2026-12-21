
// ==========================================
// LỊCH GIẢNG DẠY - GIẢNG VIÊN
// ANI ENGLISH CENTER
// ==========================================

let danhSachLopHoc = [];

let danhSachLichHoc = [];

let modalChiTiet;

let lanTaiDanhSach = 0;

let lanTaiChiTiet = 0;

let daTaiDuLieu = false;


// ==========================================
// 1. GỌI API
// ==========================================

async function goiAPI(url) {

    const response = await fetch(url, {
        method: 'GET',
        cache: 'no-store'
    });

    if (response.status === 401) {

        window.location.replace('login.html');

        throw new Error(
            'Phiên đăng nhập đã hết hạn!'
        );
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
// 2. CHUẨN HÓA TIẾNG VIỆT
// ==========================================

function chuanHoa(chuoi) {

    return String(chuoi ?? '')

        .normalize('NFD')

        .replace(/[\u0300-\u036f]/g, '')

        .replace(/đ/g, 'd')

        .replace(/Đ/g, 'D')

        .toLowerCase()

        .trim();
}


// ==========================================
// 3. LẤY CHUỖI NGÀY
// ==========================================

function layChuoiNgay(ngay) {

    const chuoiNgay = String(
        ngay ?? ''
    ).slice(0, 10);

    if (!/^\d{4}-\d{2}-\d{2}$/.test(chuoiNgay)) {

        return '';
    }

    return chuoiNgay;
}


// ==========================================
// 4. ĐỊNH DẠNG NGÀY
// ==========================================

function dinhDangNgay(ngay) {

    const chuoiNgay = layChuoiNgay(ngay);

    if (!chuoiNgay) {

        return '--';
    }

    const [nam, thang, ngayHoc] =
        chuoiNgay.split('-');

    return `${ngayHoc}/${thang}/${nam}`;
}


// ==========================================
// 5. ĐỊNH DẠNG GIỜ
// ==========================================

function dinhDangGio(gio) {

    if (!gio) {

        return '--';
    }

    const ketQua = String(gio).match(
        /(?:^|T)(\d{2}:\d{2})/
    );

    if (!ketQua) {

        return '--';
    }

    const [h, m] = ketQua[1]
        .split(':')
        .map(Number);

    if (
        h < 0 || h > 23 ||
        m < 0 || m > 59
    ) {

        return '--';
    }

    return ketQua[1];
}


// ==========================================
// 6. XÁC ĐỊNH THỨ TRONG TUẦN
// ==========================================

function layThu(ngay) {

    const chuoiNgay = layChuoiNgay(ngay);

    if (!chuoiNgay) {

        return '--';
    }

    const date = new Date(
        chuoiNgay + 'T00:00:00Z'
    );

    const danhSachThu = [

        'Chủ nhật',

        'Thứ hai',

        'Thứ ba',

        'Thứ tư',

        'Thứ năm',

        'Thứ sáu',

        'Thứ bảy'

    ];

    return danhSachThu[
        date.getUTCDay()
    ] || '--';
}


// ==========================================
// 7. LẤY THỜI GIAN HIỆN TẠI VIỆT NAM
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
// 8. XÁC ĐỊNH TRẠNG THÁI BUỔI HỌC
// ==========================================

function layTrangThaiBuoiHoc(
    lich,
    hienTai = layThoiGianHienTai()
) {

    const ngayHoc = layChuoiNgay(
        lich.NgayHoc
    );

    const gioBatDau = dinhDangGio(
        lich.GioBatDau
    );

    const gioKetThuc = dinhDangGio(
        lich.GioKetThuc
    );


    // Kiểm tra dữ liệu thời gian

    if (
        !ngayHoc ||
        gioBatDau === '--' ||
        gioKetThuc === '--' ||
        gioBatDau >= gioKetThuc
    ) {

        return 'Chưa xác định';
    }


    // Buổi học trước hôm nay

    if (ngayHoc < hienTai.ngay) {

        return 'Đã qua';
    }


    // Buổi học sau hôm nay

    if (ngayHoc > hienTai.ngay) {

        return 'Sắp diễn ra';
    }


    // Buổi học hôm nay đã kết thúc

    if (hienTai.gio >= gioKetThuc) {

        return 'Đã qua';
    }


    // Buổi học hôm nay chưa bắt đầu

    if (hienTai.gio < gioBatDau) {

        return 'Sắp diễn ra';
    }


    // Đang trong thời gian học

    return 'Đang diễn ra';
}


// ==========================================
// 9. TÍNH THỜI LƯỢNG BUỔI HỌC
// ==========================================

function tinhThoiLuong(gioBatDau, gioKetThuc) {

    const batDau = dinhDangGio(gioBatDau);

    const ketThuc = dinhDangGio(gioKetThuc);


    if (
        batDau === '--' ||
        ketThuc === '--'
    ) {

        return '--';
    }


    const [h1, m1] = batDau
        .split(':')
        .map(Number);


    const [h2, m2] = ketThuc
        .split(':')
        .map(Number);


    const tongPhut =

        (h2 * 60 + m2) -

        (h1 * 60 + m1);


    if (tongPhut <= 0) {

        return '--';
    }

    return `${tongPhut} phút`;
}


// ==========================================
// 10. HIỂN THỊ THÔNG BÁO
// ==========================================

function hienThiThongBao(message) {

    const thongBao = document.getElementById(
        'thongBao'
    );

    thongBao.textContent = message;

    thongBao.classList.remove('d-none');
}


function anThongBao() {

    const thongBao = document.getElementById(
        'thongBao'
    );

    thongBao.textContent = '';

    thongBao.classList.add('d-none');
}


// ==========================================
// 11. THÔNG BÁO LỖI BỘ LỌC
// ==========================================

function hienThiLoiBoLoc(message) {

    const thongBao = document.getElementById(
        'thongBaoBoLoc'
    );

    thongBao.textContent = message;

    thongBao.classList.remove('d-none');
}


function anLoiBoLoc() {

    const thongBao = document.getElementById(
        'thongBaoBoLoc'
    );

    thongBao.textContent = '';

    thongBao.classList.add('d-none');
}


// ==========================================
// 12. TẠO Ô DỮ LIỆU
// ==========================================

function taoO(hang, noiDung) {

    const td = document.createElement('td');

    td.textContent = noiDung ?? '--';

    hang.appendChild(td);

    return td;
}


// ==========================================
// 13. HIỂN THỊ BẢNG TRỐNG
// ==========================================

function hienThiBangTrong(message) {

    const tbody = document.getElementById(
        'bangLichHoc'
    );

    tbody.replaceChildren();


    const tr = document.createElement('tr');

    const td = document.createElement('td');


    td.colSpan = 11;

    td.className = 'text-center text-muted';

    td.textContent = message;


    tr.appendChild(td);

    tbody.appendChild(tr);
}


// ==========================================
// 14. TẠO BADGE TRẠNG THÁI
// ==========================================

function taoBadgeTrangThai(trangThai) {

    const badge = document.createElement('span');


    switch (trangThai) {

        case 'Sắp diễn ra':

            badge.className = 'badge bg-info text-dark';

            break;

        case 'Đang diễn ra':

            badge.className = 'badge bg-success';

            break;

        case 'Đã qua':

            badge.className = 'badge bg-secondary';

            break;

        default:

            badge.className = 'badge bg-warning text-dark';

    }


    badge.textContent = trangThai;

    return badge;
}


// ==========================================
// 15. THỐNG KÊ LỊCH GIẢNG DẠY
// ==========================================

function hienThiThongKe() {

    const hienTai = layThoiGianHienTai();


    const tongBuoiDay =
        danhSachLichHoc.length;


    const tongHomNay = danhSachLichHoc.filter(

        lich =>

            layChuoiNgay(lich.NgayHoc) ===
            hienTai.ngay

    ).length;


    const tongSapToi = danhSachLichHoc.filter(

        lich =>

            layChuoiNgay(lich.NgayHoc) >
            hienTai.ngay

    ).length;


    const tongDaQua = danhSachLichHoc.filter(

        lich => {

            const ngayHoc = layChuoiNgay(
                lich.NgayHoc
            );

            return (
                ngayHoc &&
                ngayHoc < hienTai.ngay
            );

        }

    ).length;


    document.getElementById('tongBuoiDay')
        .textContent = tongBuoiDay;


    document.getElementById('tongHomNay')
        .textContent = tongHomNay;


    document.getElementById('tongSapToi')
        .textContent = tongSapToi;


    document.getElementById('tongDaQua')
        .textContent = tongDaQua;
}


// ==========================================
// 16. HIỂN THỊ BỘ LỌC LỚP HỌC
// ==========================================

function hienThiBoLocLopHoc() {

    const select = document.getElementById(
        'locLopHoc'
    );

    const lopDangChon = select.value;

    select.replaceChildren();


    const optionTatCa =
        document.createElement('option');

    optionTatCa.value = '';

    optionTatCa.textContent = 'Tất cả lớp học';

    select.appendChild(optionTatCa);


    danhSachLopHoc.forEach(lop => {

        const option =
            document.createElement('option');

        option.value = lop.MaLop;

        option.textContent =
            `${lop.MaLop} - ${lop.TenLop}`;

        select.appendChild(option);

    });


    if (
        danhSachLopHoc.some(
            lop => lop.MaLop === lopDangChon
        )
    ) {

        select.value = lopDangChon;

    } else {

        select.value = '';

    }
}


// ==========================================
// 17. HIỂN THỊ DANH SÁCH LỊCH HỌC
// ==========================================

function hienThiDanhSach(danhSach, hienTai) {

    const tbody = document.getElementById(
        'bangLichHoc'
    );

    tbody.replaceChildren();


    document.getElementById('soKetQua')
        .textContent =
        `Hiển thị ${danhSach.length}/${danhSachLichHoc.length} buổi học`;


    if (danhSach.length === 0) {

        hienThiBangTrong(
            'Không tìm thấy lịch giảng dạy phù hợp.'
        );

        return;
    }


    danhSach.forEach((lich, index) => {

        const tr = document.createElement('tr');


        taoO(tr, index + 1);

        

        taoO(tr, lich.MaLop);

        taoO(tr, lich.TenLop);

        taoO(tr, dinhDangNgay(lich.NgayHoc));

        taoO(tr, layThu(lich.NgayHoc));

        taoO(tr, lich.CaHoc);

        taoO(tr, dinhDangGio(lich.GioBatDau));

        taoO(tr, dinhDangGio(lich.GioKetThuc));

        taoO(tr, lich.PhongHoc);


        // TRẠNG THÁI BUỔI HỌC

        const trangThai = layTrangThaiBuoiHoc(
            lich,
            hienTai
        );


        const tdTrangThai =
            document.createElement('td');


        tdTrangThai.appendChild(
            taoBadgeTrangThai(trangThai)
        );


        tr.appendChild(tdTrangThai);


        // NÚT XEM CHI TIẾT

        const tdThaoTac =
            document.createElement('td');

        tdThaoTac.className = 'cot-thao-tac';


        const btnXem =
            document.createElement('button');

        btnXem.type = 'button';

        btnXem.className = 'btn btn-info btn-sm';

        btnXem.textContent = 'Xem';


        btnXem.addEventListener('click', () => {

            xemChiTiet(
                lich.MaLop,
                lich.MaCTLH
            );

        });


        tdThaoTac.appendChild(btnXem);

        tr.appendChild(tdThaoTac);

        tbody.appendChild(tr);

    });
}


// ==========================================
// 18. TÌM KIẾM, LỌC VÀ SẮP XẾP
// ==========================================

function timKiemVaLoc() {

    if (!daTaiDuLieu) {

        return;
    }


    anLoiBoLoc();


    const hienTai = layThoiGianHienTai();


    const tuKhoa = chuanHoa(

        document.getElementById('tuKhoa').value

    );


    const maLop = document.getElementById(
        'locLopHoc'
    ).value;


    const trangThai = document.getElementById(
        'locTrangThai'
    ).value;


    const tuNgay = document.getElementById(
        'tuNgay'
    ).value;


    const denNgay = document.getElementById(
        'denNgay'
    ).value;


    const sapXep = document.getElementById(
        'sapXep'
    ).value;


    // Kiểm tra khoảng ngày

    if (
        tuNgay &&
        denNgay &&
        tuNgay > denNgay
    ) {

        hienThiLoiBoLoc(
            'Từ ngày không được lớn hơn đến ngày!'
        );


        document.getElementById('soKetQua')
            .textContent = 'Khoảng ngày không hợp lệ.';


        hienThiBangTrong(
            'Vui lòng kiểm tra lại khoảng ngày.'
        );

        return;
    }


    // LỌC DỮ LIỆU

    const ketQua = danhSachLichHoc.filter(lich => {

        const noiDung = chuanHoa([

            lich.MaCTLH,

            lich.MaLich,

            lich.MaLop,

            lich.TenLop,

            lich.PhongHoc,

            lich.CaHoc

        ].join(' '));


        const ngayHoc = layChuoiNgay(
            lich.NgayHoc
        );


        const trangThaiBuoiHoc =
            layTrangThaiBuoiHoc(
                lich,
                hienTai
            );


        const dungTuKhoa =
            noiDung.includes(tuKhoa);


        const dungLop =
            !maLop ||
            lich.MaLop === maLop;


        const dungTrangThai =
            !trangThai ||
            trangThaiBuoiHoc === trangThai;


        const dungTuNgay =
            !tuNgay ||
            (ngayHoc && ngayHoc >= tuNgay);


        const dungDenNgay =
            !denNgay ||
            (ngayHoc && ngayHoc <= denNgay);


        return (

            dungTuKhoa &&

            dungLop &&

            dungTrangThai &&

            dungTuNgay &&

            dungDenNgay

        );

    });


    // SẮP XẾP THEO NGÀY VÀ GIỜ HỌC

    ketQua.sort((a, b) => {

        const ngayA = layChuoiNgay(a.NgayHoc);

        const ngayB = layChuoiNgay(b.NgayHoc);


        const gioA = dinhDangGio(a.GioBatDau);

        const gioB = dinhDangGio(b.GioBatDau);


        const thuTu =

            ngayA.localeCompare(ngayB) ||

            gioA.localeCompare(gioB) ||

            String(a.MaCTLH).localeCompare(
                String(b.MaCTLH)
            );


        return sapXep === 'giam'
            ? -thuTu
            : thuTu;

    });


    hienThiDanhSach(
        ketQua,
        hienTai
    );
}


// ==========================================
// 19. TẢI DỮ LIỆU TỪ BACKEND
// ==========================================

async function taiDanhSachLichHoc() {

    const lanTai = ++lanTaiDanhSach;

    daTaiDuLieu = false;


    anThongBao();

    anLoiBoLoc();


    const btnLamMoi = document.getElementById(
        'btnLamMoi'
    );

    btnLamMoi.disabled = true;


    document.getElementById('soKetQua')
        .textContent = 'Đang tải dữ liệu...';


    hienThiBangTrong(
        'Đang tải lịch giảng dạy...'
    );


    try {

        const [cacLop, lichHoc] =
            await Promise.all([

                goiAPI(
                    '/api/gv/lophoc'
                ),

                goiAPI(
                    '/api/gv/lichhoc'
                )

            ]);


        if (lanTai !== lanTaiDanhSach) {

            return;
        }


        if (
            !Array.isArray(cacLop) ||
            !Array.isArray(lichHoc)
        ) {

            throw new Error(
                'Dữ liệu lịch giảng dạy không đúng định dạng!'
            );
        }


        // Kiểm tra lịch thuộc lớp phụ trách

        const maLopHopLe = new Set(

            cacLop.map(lop => lop.MaLop)

        );


        if (
            lichHoc.some(
                lich => !maLopHopLe.has(lich.MaLop)
            )
        ) {

            throw new Error(
                'Dữ liệu lớp và lịch học không đồng nhất. Vui lòng làm mới!'
            );
        }


        danhSachLopHoc = cacLop;

        danhSachLichHoc = lichHoc;

        daTaiDuLieu = true;


        hienThiThongKe();

        hienThiBoLocLopHoc();

        timKiemVaLoc();

    } catch (error) {

        if (lanTai !== lanTaiDanhSach) {

            return;
        }


        console.error(
            'Lỗi tải lịch giảng dạy:',
            error
        );


        danhSachLopHoc = [];

        danhSachLichHoc = [];

        daTaiDuLieu = false;


        hienThiThongBao(error.message);


        [

            'tongBuoiDay',

            'tongHomNay',

            'tongSapToi',

            'tongDaQua'

        ].forEach(id => {

            document.getElementById(id)
                .textContent = '--';

        });


        hienThiBoLocLopHoc();


        document.getElementById('soKetQua')
            .textContent = 'Không thể tải dữ liệu.';


        hienThiBangTrong(
            'Không thể tải lịch giảng dạy.'
        );

    } finally {

        if (lanTai === lanTaiDanhSach) {

            btnLamMoi.disabled = false;

        }

    }
}


// ==========================================
// 20. GÁN GIÁ TRỊ CHO Ô CHI TIẾT
// ==========================================

function ganGiaTri(id, giaTri) {

    document.getElementById(id).value =
        giaTri ?? '--';
}


// ==========================================
// 21. HIỂN THỊ THÔNG TIN CHI TIẾT
// ==========================================

function hienThiThongTinChiTiet(lich, lop) {

    // THÔNG TIN LỚP HỌC

    ganGiaTri(
        'ctMaLop',
        lop.MaLop
    );

    ganGiaTri(
        'ctTenLop',
        lop.TenLop
    );

    ganGiaTri(
        'ctTenKH',
        lop.TenKH
    );

    ganGiaTri(
        'ctCaHoc',
        lop.CaHoc
    );

    ganGiaTri(
        'ctSiSoHienTai',
        lop.SiSoHienTai
    );

    ganGiaTri(
        'ctPhongHoc',
        lich.PhongHoc ?? lop.PhongHoc
    );


    // THÔNG TIN BUỔI HỌC

    ganGiaTri(
        'ctMaLich',
        lich.MaLich
    );

    

    ganGiaTri(
        'ctNgayHoc',
        dinhDangNgay(lich.NgayHoc)
    );

    ganGiaTri(
        'ctThu',
        layThu(lich.NgayHoc)
    );

    ganGiaTri(
        'ctGioBatDau',
        dinhDangGio(lich.GioBatDau)
    );

    ganGiaTri(
        'ctGioKetThuc',
        dinhDangGio(lich.GioKetThuc)
    );

    ganGiaTri(

        'ctThoiLuong',

        tinhThoiLuong(
            lich.GioBatDau,
            lich.GioKetThuc
        )

    );

    ganGiaTri(
        'ctTrangThai',
        layTrangThaiBuoiHoc(lich)
    );


    // THÔNG TIN ĐIỂM DANH

    ganGiaTri(
        'ctSoDaDiemDanh',
        lich.SoDaDiemDanh
    );


    const duocDiemDanh =

        lich.DuocDiemDanh === true ||

        lich.DuocDiemDanh === 1 ||

        lich.DuocDiemDanh === '1';


    const khongDuocDiemDanh =

        lich.DuocDiemDanh === false ||

        lich.DuocDiemDanh === 0 ||

        lich.DuocDiemDanh === '0';


    ganGiaTri(

        'ctDuocDiemDanh',

        duocDiemDanh

            ? 'Được phép điểm danh'

            : khongDuocDiemDanh

                ? 'Chưa được phép điểm danh'

                : 'Chưa xác định'

    );
}


// ==========================================
// 22. XEM CHI TIẾT BUỔI HỌC
// ==========================================

async function xemChiTiet(maLop, maCTLH) {

    const lanTai = ++lanTaiChiTiet;


    const thongBao = document.getElementById(
        'thongBaoChiTiet'
    );


    const noiDung = document.getElementById(
        'noiDungChiTiet'
    );


    const dangTai = document.getElementById(
        'dangTaiChiTiet'
    );


    thongBao.textContent = '';

    thongBao.classList.add('d-none');

    noiDung.classList.add('d-none');

    dangTai.classList.remove('d-none');


    document.getElementById('tieuDeChiTiet')
        .textContent = 'Chi tiết buổi học';


    modalChiTiet.show();


    try {

        const ma = encodeURIComponent(maLop);


        // Lấy dữ liệu mới nhất

        const [lop, lichHoc] =
            await Promise.all([

                goiAPI(
                    `/api/gv/lophoc/${ma}`
                ),

                goiAPI(
                    `/api/gv/lichhoc/${ma}`
                )

            ]);


        if (lanTai !== lanTaiChiTiet) {

            return;
        }


        if (
            !lop ||
            typeof lop !== 'object' ||
            Array.isArray(lop) ||
            !Array.isArray(lichHoc)
        ) {

            throw new Error(
                'Dữ liệu chi tiết không đúng định dạng!'
            );
        }


        // Tìm đúng buổi học

        const lich = lichHoc.find(item =>

            item.MaCTLH === maCTLH &&

            item.MaLop === maLop

        );


        if (
            !lich ||
            lop.MaLop !== maLop
        ) {

            throw new Error(
                'Không tìm thấy thông tin buổi học!'
            );
        }


        hienThiThongTinChiTiet(
            lich,
            lop
        );


        noiDung.classList.remove('d-none');

    } catch (error) {

        if (lanTai !== lanTaiChiTiet) {

            return;
        }


        console.error(
            'Lỗi tải chi tiết buổi học:',
            error
        );


        thongBao.textContent = error.message;

        thongBao.classList.remove('d-none');

    } finally {

        if (lanTai === lanTaiChiTiet) {

            dangTai.classList.add('d-none');

        }

    }
}


// ==========================================
// 23. LÀM MỚI DỮ LIỆU
// ==========================================

function lamMoi() {

    document.getElementById(
        'tuKhoa'
    ).value = '';


    document.getElementById(
        'locLopHoc'
    ).value = '';


    document.getElementById(
        'locTrangThai'
    ).value = '';


    document.getElementById(
        'tuNgay'
    ).value = '';


    document.getElementById(
        'denNgay'
    ).value = '';


    document.getElementById(
        'sapXep'
    ).value = 'tang';


    taiDanhSachLichHoc();
}


// ==========================================
// 24. KHỞI TẠO TRANG
// ==========================================

document.addEventListener('DOMContentLoaded', () => {

    const modalElement = document.getElementById(
        'modalChiTiet'
    );


    modalChiTiet = new bootstrap.Modal(
        modalElement
    );


    // Hủy kết quả tải khi đóng modal

    modalElement.addEventListener(

        'hide.bs.modal',

        () => {

            lanTaiChiTiet++;

        }

    );


    // Nút tìm kiếm

    document.getElementById('btnTimKiem')
        .addEventListener(
            'click',
            timKiemVaLoc
        );


    // Tìm kiếm khi nhập từ khóa

    document.getElementById('tuKhoa')
        .addEventListener(
            'input',
            timKiemVaLoc
        );


    // Các bộ lọc và sắp xếp

    [

        'locLopHoc',

        'locTrangThai',

        'tuNgay',

        'denNgay',

        'sapXep'

    ].forEach(id => {

        document.getElementById(id)
            .addEventListener(
                'change',
                timKiemVaLoc
            );

    });


    // Nút làm mới

    document.getElementById('btnLamMoi')
        .addEventListener(
            'click',
            lamMoi
        );


    // Tải dữ liệu khi mở trang

    taiDanhSachLichHoc();


    // Cập nhật trạng thái thời gian mỗi phút
    // Không ghi dữ liệu vào SQL Server

    setInterval(() => {

        if (daTaiDuLieu) {

            hienThiThongKe();

            timKiemVaLoc();

        }

    }, 60000);

});


// ==========================================
// 25. TẢI LẠI KHI QUAY VỀ TRANG
// ==========================================

window.addEventListener('pageshow', event => {

    if (event.persisted) {

        if (modalChiTiet) {

            modalChiTiet.hide();

        }

        taiDanhSachLichHoc();

    }

});
