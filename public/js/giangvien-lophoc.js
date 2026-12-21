
// ==========================================
// LỚP HỌC PHỤ TRÁCH - GIẢNG VIÊN
// ANI ENGLISH CENTER
// ==========================================

let danhSachLopHoc = [];

let modalChiTiet;

let lanTaiChiTiet = 0;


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
// 2. CHUẨN HÓA TIẾNG VIỆT ĐỂ TÌM KIẾM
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
// 3. ĐỊNH DẠNG NGÀY
// ==========================================

function dinhDangNgay(ngay) {

    if (!ngay) {
        return '--';
    }

    const chuoiNgay = String(ngay).slice(0, 10);

    if (!/^\d{4}-\d{2}-\d{2}$/.test(chuoiNgay)) {
        return '--';
    }

    const [nam, thang, ngayHoc] = chuoiNgay.split('-');

    return `${ngayHoc}/${thang}/${nam}`;
}


// ==========================================
// 4. ĐỊNH DẠNG GIỜ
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
// 5. XÁC ĐỊNH THỨ TRONG TUẦN
// ==========================================

function layThu(ngay) {

    if (!ngay) {
        return '--';
    }

    const chuoiNgay = String(ngay).slice(0, 10);

    if (!/^\d{4}-\d{2}-\d{2}$/.test(chuoiNgay)) {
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

    return danhSachThu[date.getUTCDay()] || '--';
}


// ==========================================
// 6. HIỂN THỊ THÔNG BÁO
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
// 7. TẠO Ô DỮ LIỆU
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

function hienThiBangTrong(idBang, soCot, message) {

    const tbody = document.getElementById(idBang);

    tbody.replaceChildren();

    const tr = document.createElement('tr');

    const td = document.createElement('td');

    td.colSpan = soCot;

    td.className = 'text-center text-muted';

    td.textContent = message;

    tr.appendChild(td);

    tbody.appendChild(tr);
}


// ==========================================
// 9. TẠO BADGE TRẠNG THÁI
// ==========================================

function taoBadgeTrangThai(trangThai) {

    const badge = document.createElement('span');

    switch (trangThai) {

        case 'Đang mở':

            badge.className = 'badge bg-success';

            break;

        case 'Đang học':

            badge.className = 'badge bg-primary';

            break;

        case 'Đã kết thúc':

            badge.className = 'badge bg-secondary';

            break;

        default:

            badge.className = 'badge bg-warning text-dark';

    }

    badge.textContent = trangThai || 'Chưa xác định';

    return badge;
}


// ==========================================
// 10. THỐNG KÊ LỚP HỌC
// ==========================================

function hienThiThongKe() {

    const tongLop = danhSachLopHoc.length;

    const dangMo = danhSachLopHoc.filter(
        lop => lop.TrangThai === 'Đang mở'
    ).length;

    const dangHoc = danhSachLopHoc.filter(
        lop => lop.TrangThai === 'Đang học'
    ).length;

    const daKetThuc = danhSachLopHoc.filter(
        lop => lop.TrangThai === 'Đã kết thúc'
    ).length;


    document.getElementById('tongLopHoc')
        .textContent = tongLop;

    document.getElementById('tongDangMo')
        .textContent = dangMo;

    document.getElementById('tongDangHoc')
        .textContent = dangHoc;

    document.getElementById('tongDaKetThuc')
        .textContent = daKetThuc;
}


// ==========================================
// 11. HIỂN THỊ DANH SÁCH LỚP HỌC
// ==========================================

function hienThiDanhSach(danhSach) {

    const tbody = document.getElementById(
        'bangLopHoc'
    );

    tbody.replaceChildren();

    document.getElementById('soKetQua').textContent =
        `Hiển thị ${danhSach.length}/${danhSachLopHoc.length} lớp học`;


    if (danhSach.length === 0) {

        hienThiBangTrong(
            'bangLopHoc',
            11,
            'Không tìm thấy lớp học phù hợp.'
        );

        return;
    }


    danhSach.forEach((lop, index) => {

        const tr = document.createElement('tr');

        taoO(tr, index + 1);

        taoO(tr, lop.MaLop);

        taoO(tr, lop.TenLop);

        taoO(tr, lop.TenKH);

        taoO(tr, dinhDangNgay(lop.NgayBatDau));

        taoO(tr, dinhDangNgay(lop.NgayKetThuc));

        taoO(tr, lop.CaHoc);

        taoO(tr, lop.PhongHoc);

        taoO(
            tr,
            `${lop.SiSoHienTai ?? '--'}/${lop.SiSoToiDa ?? '--'}`
        );


        // TRẠNG THÁI

        const tdTrangThai = document.createElement('td');

        tdTrangThai.appendChild(
            taoBadgeTrangThai(lop.TrangThai)
        );

        tr.appendChild(tdTrangThai);


        // NÚT XEM CHI TIẾT

        const tdThaoTac = document.createElement('td');

        tdThaoTac.className = 'cot-thao-tac';

        const btnXem = document.createElement('button');

        btnXem.type = 'button';

        btnXem.className = 'btn btn-info btn-sm';

        btnXem.textContent = 'Xem';

        btnXem.addEventListener('click', () => {

            xemChiTiet(lop.MaLop);

        });

        tdThaoTac.appendChild(btnXem);

        tr.appendChild(tdThaoTac);

        tbody.appendChild(tr);

    });
}


// ==========================================
// 12. TÌM KIẾM VÀ LỌC LỚP HỌC
// ==========================================

function timKiemVaLoc() {

    const tuKhoa = chuanHoa(
        document.getElementById('tuKhoa').value
    );

    const trangThai = document.getElementById(
        'locTrangThai'
    ).value;


    const ketQua = danhSachLopHoc.filter(lop => {

        const noiDung = chuanHoa([

            lop.MaLop,

            lop.TenLop,

            lop.MaKH,

            lop.TenKH,

            lop.PhongHoc,

            lop.CaHoc

        ].join(' '));


        const dungTuKhoa =
            noiDung.includes(tuKhoa);

        const dungTrangThai =
            !trangThai ||
            lop.TrangThai === trangThai;

        return dungTuKhoa && dungTrangThai;

    });


    hienThiDanhSach(ketQua);
}


// ==========================================
// 13. TẢI DANH SÁCH LỚP TỪ BACKEND
// ==========================================

async function taiDanhSachLopHoc() {

    anThongBao();

    const btnLamMoi = document.getElementById(
        'btnLamMoi'
    );

    btnLamMoi.disabled = true;

    document.getElementById('soKetQua')
        .textContent = 'Đang tải dữ liệu...';

    hienThiBangTrong(
        'bangLopHoc',
        11,
        'Đang tải danh sách lớp học...'
    );


    try {

        const data = await goiAPI(
            '/api/gv/lophoc'
        );

        if (!Array.isArray(data)) {

            throw new Error(
                'Dữ liệu lớp học không đúng định dạng!'
            );
        }

        danhSachLopHoc = data;

        hienThiThongKe();

        timKiemVaLoc();

    } catch (error) {

        console.error(
            'Lỗi tải danh sách lớp:',
            error
        );

        danhSachLopHoc = [];

        hienThiThongBao(error.message);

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
            .textContent = 'Không thể tải dữ liệu.';

        hienThiBangTrong(
            'bangLopHoc',
            11,
            'Không thể tải danh sách lớp học.'
        );

    } finally {

        btnLamMoi.disabled = false;

    }
}


// ==========================================
// 14. GÁN GIÁ TRỊ CHO Ô CHI TIẾT
// ==========================================

function ganGiaTri(id, giaTri) {

    document.getElementById(id).value =
        giaTri ?? '';
}


// ==========================================
// 15. HIỂN THỊ THÔNG TIN CHI TIẾT LỚP
// ==========================================

function hienThiThongTinLop(lop) {

    ganGiaTri('ctMaLop', lop.MaLop);

    ganGiaTri('ctTenLop', lop.TenLop);

    ganGiaTri('ctMaKH', lop.MaKH);

    ganGiaTri('ctTenKH', lop.TenKH);

    ganGiaTri('ctTrinhDo', lop.TrinhDo);

    ganGiaTri(
        'ctThoiLuong',
        lop.ThoiLuong != null
            ? `${lop.ThoiLuong} ngày`
            : '--'
    );

    ganGiaTri('ctTrangThai', lop.TrangThai);

    ganGiaTri(
        'ctNgayBatDau',
        dinhDangNgay(lop.NgayBatDau)
    );

    ganGiaTri(
        'ctNgayKetThuc',
        dinhDangNgay(lop.NgayKetThuc)
    );

    ganGiaTri('ctCaHoc', lop.CaHoc);

    ganGiaTri('ctPhongHoc', lop.PhongHoc);

    ganGiaTri(
        'ctSiSoHienTai',
        lop.SiSoHienTai
    );

    ganGiaTri(
        'ctSiSoToiDa',
        lop.SiSoToiDa
    );

    ganGiaTri(
        'ctNoiDungKH',
        lop.NoiDungKH
    );
}


// ==========================================
// 16. HIỂN THỊ HỌC VIÊN TRONG MODAL
// ==========================================

function hienThiHocVienChiTiet(danhSach) {

    const tbody = document.getElementById(
        'bangHocVienChiTiet'
    );

    tbody.replaceChildren();

    document.getElementById(
        'soHocVienChiTiet'
    ).textContent =
        `Tổng số lượt đăng ký: ${danhSach.length}`;


    if (danhSach.length === 0) {

        hienThiBangTrong(
            'bangHocVienChiTiet',
            7,
            'Lớp chưa có học viên đăng ký.'
        );

        return;
    }


    danhSach.forEach((hv, index) => {

        const tr = document.createElement('tr');

        taoO(tr, index + 1);

        taoO(tr, hv.MaDK);

        taoO(tr, hv.MaHV);

        taoO(tr, hv.TenHocVien);

        taoO(tr, dinhDangNgay(hv.NgaySinh));

        taoO(tr, hv.GioiTinh);

        taoO(tr, dinhDangNgay(hv.NgayDangKy));

        tbody.appendChild(tr);

    });
}


// ==========================================
// 17. HIỂN THỊ LỊCH HỌC TRONG MODAL
// ==========================================

function hienThiLichHocChiTiet(danhSach) {

    const tbody = document.getElementById(
        'bangLichHocChiTiet'
    );

    tbody.replaceChildren();

    document.getElementById(
        'soBuoiHocChiTiet'
    ).textContent =
        `Tổng số buổi học: ${danhSach.length}`;


    if (danhSach.length === 0) {

        hienThiBangTrong(
            'bangLichHocChiTiet',
            7,
            'Lớp chưa có lịch học.'
        );

        return;
    }


    const lichDaSapXep = [...danhSach].sort((a, b) => {

        const ngayA = String(
            a.NgayHoc || ''
        ).slice(0, 10);

        const ngayB = String(
            b.NgayHoc || ''
        ).slice(0, 10);

        return (

            ngayA.localeCompare(ngayB) ||

            dinhDangGio(a.GioBatDau).localeCompare(
                dinhDangGio(b.GioBatDau)
            ) ||

            String(a.MaCTLH).localeCompare(
                String(b.MaCTLH)
            )

        );

    });


    lichDaSapXep.forEach((lich, index) => {

        const tr = document.createElement('tr');

        taoO(tr, index + 1);

        taoO(tr, lich.MaCTLH);

        taoO(tr, dinhDangNgay(lich.NgayHoc));

        taoO(tr, layThu(lich.NgayHoc));

        taoO(tr, dinhDangGio(lich.GioBatDau));

        taoO(tr, dinhDangGio(lich.GioKetThuc));

        taoO(tr, lich.PhongHoc);

        tbody.appendChild(tr);

    });
}


// ==========================================
// 18. XEM CHI TIẾT LỚP HỌC
// ==========================================

async function xemChiTiet(maLop) {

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


    document.getElementById(
        'tieuDeChiTiet'
    ).textContent =
        `Chi tiết lớp học - ${maLop}`;


    modalChiTiet.show();


    try {

        const ma = encodeURIComponent(maLop);

        // Gọi đồng thời 3 API

        const [lop, hocVien, lichHoc] =
            await Promise.all([

                goiAPI(
                    `/api/gv/lophoc/${ma}`
                ),

                goiAPI(
                    `/api/gv/hocvien/${ma}`
                ),

                goiAPI(
                    `/api/gv/lichhoc/${ma}`
                )

            ]);


        // Bỏ qua kết quả nếu modal đã đóng
        // hoặc người dùng đã chọn lớp khác

        if (lanTai !== lanTaiChiTiet) {
            return;
        }


        if (
            !lop ||
            typeof lop !== 'object' ||
            Array.isArray(lop) ||
            !Array.isArray(hocVien) ||
            !Array.isArray(lichHoc)
        ) {

            throw new Error(
                'Dữ liệu chi tiết không đúng định dạng!'
            );
        }


        hienThiThongTinLop(lop);

        hienThiHocVienChiTiet(hocVien);

        hienThiLichHocChiTiet(lichHoc);

        noiDung.classList.remove('d-none');

    } catch (error) {

        if (lanTai !== lanTaiChiTiet) {
            return;
        }

        console.error(
            'Lỗi tải chi tiết lớp học:',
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
// 19. LÀM MỚI DỮ LIỆU
// ==========================================

function lamMoi() {

    document.getElementById(
        'tuKhoa'
    ).value = '';

    document.getElementById(
        'locTrangThai'
    ).value = '';

    taiDanhSachLopHoc();
}


// ==========================================
// 20. KHỞI TẠO TRANG
// ==========================================

document.addEventListener('DOMContentLoaded', () => {

    const modalElement = document.getElementById(
        'modalChiTiet'
    );

    modalChiTiet = new bootstrap.Modal(
        modalElement
    );


    // Hủy kết quả tải chi tiết khi đóng modal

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


    // Lọc trạng thái

    document.getElementById('locTrangThai')
        .addEventListener(
            'change',
            timKiemVaLoc
        );


    // Nút làm mới

    document.getElementById('btnLamMoi')
        .addEventListener(
            'click',
            lamMoi
        );


    // Tải dữ liệu khi mở trang

    taiDanhSachLopHoc();

});


// ==========================================
// 21. TẢI LẠI KHI QUAY VỀ TRANG
// ==========================================

window.addEventListener('pageshow', event => {

    if (event.persisted) {

        if (modalChiTiet) {
            modalChiTiet.hide();
        }

        taiDanhSachLopHoc();

    }

});
