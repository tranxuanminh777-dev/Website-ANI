
// ==========================================
// DANH SÁCH HỌC VIÊN - GIẢNG VIÊN
// ANI ENGLISH CENTER
// ==========================================

let danhSachLopHoc = [];

let danhSachHocVien = [];

let modalChiTiet;

let lanTaiChiTiet = 0;

let lanTaiDanhSach = 0;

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
// 3. ĐỊNH DẠNG NGÀY THÁNG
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
// 4. HIỂN THỊ THÔNG BÁO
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
// 5. TẠO Ô DỮ LIỆU TRONG BẢNG
// ==========================================

function taoO(hang, noiDung) {

    const td = document.createElement('td');

    td.textContent = noiDung ?? '--';

    hang.appendChild(td);

    return td;
}


// ==========================================
// 6. HIỂN THỊ BẢNG TRỐNG
// ==========================================

function hienThiBangTrong(message) {

    const tbody = document.getElementById(
        'bangHocVien'
    );

    tbody.replaceChildren();

    const tr = document.createElement('tr');

    const td = document.createElement('td');

    td.colSpan = 10;

    td.className = 'text-center text-muted';

    td.textContent = message;

    tr.appendChild(td);

    tbody.appendChild(tr);
}


// ==========================================
// 7. LẤY DANH SÁCH HỌC VIÊN KHÔNG TRÙNG
// ==========================================

function layHocVienKhongTrung(danhSach) {

    const hocVienMap = new Map();

    danhSach.forEach(hv => {

        if (
            hv.MaHV &&
            !hocVienMap.has(hv.MaHV)
        ) {

            hocVienMap.set(
                hv.MaHV,
                hv
            );

        }

    });

    return Array.from(
        hocVienMap.values()
    );
}


// ==========================================
// 8. HIỂN THỊ THỐNG KÊ
// ==========================================

function hienThiThongKe() {

    // Một học viên có thể đăng ký nhiều lớp.
    // Thống kê theo mã học viên để tránh đếm trùng.

    const hocVienKhongTrung =
        layHocVienKhongTrung(danhSachHocVien);


    const tongHocVien =
        hocVienKhongTrung.length;


    const tongLopHoc =
        danhSachLopHoc.length;


    const tongNam = hocVienKhongTrung.filter(

        hv => chuanHoa(hv.GioiTinh) === 'nam'

    ).length;


    const tongNu = hocVienKhongTrung.filter(

        hv => chuanHoa(hv.GioiTinh) === 'nu'

    ).length;


    document.getElementById('tongHocVien')
        .textContent = tongHocVien;

    document.getElementById('tongLopHoc')
        .textContent = tongLopHoc;

    document.getElementById('tongNam')
        .textContent = tongNam;

    document.getElementById('tongNu')
        .textContent = tongNu;
}


// ==========================================
// 9. HIỂN THỊ DANH SÁCH LỚP TRONG BỘ LỌC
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


    // Giữ lớp đang chọn nếu lớp vẫn còn tồn tại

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
// 10. HIỂN THỊ DANH SÁCH HỌC VIÊN
// ==========================================

function hienThiDanhSach(danhSach) {

    const tbody = document.getElementById(
        'bangHocVien'
    );

    tbody.replaceChildren();


    const soHocVien =
        layHocVienKhongTrung(danhSach).length;


    document.getElementById('soKetQua')
        .textContent =
        `Hiển thị ${danhSach.length}/${danhSachHocVien.length} lượt đăng ký (${soHocVien} học viên)`;


    if (danhSach.length === 0) {

        hienThiBangTrong(
            'Không tìm thấy học viên phù hợp.'
        );

        return;
    }


    danhSach.forEach((hv, index) => {

        const tr = document.createElement('tr');

        taoO(tr, index + 1);

        taoO(tr, hv.MaHV);

        taoO(tr, hv.TenHocVien);

        taoO(tr, dinhDangNgay(hv.NgaySinh));

        taoO(tr, hv.GioiTinh);

        taoO(tr, hv.MaDK);

        taoO(tr, hv.MaLop);

        taoO(tr, hv.TenLop);

        taoO(
            tr,
            dinhDangNgay(hv.NgayDangKy)
        );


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
                hv.MaLop,
                hv.MaDK
            );

        });


        tdThaoTac.appendChild(btnXem);

        tr.appendChild(tdThaoTac);

        tbody.appendChild(tr);

    });
}


// ==========================================
// 11. TÌM KIẾM VÀ LỌC HỌC VIÊN
// ==========================================

function timKiemVaLoc() {

    if (!daTaiDuLieu) {
        return;
    }


    const tuKhoa = chuanHoa(

        document.getElementById('tuKhoa').value

    );


    const maLop = document.getElementById(
        'locLopHoc'
    ).value;


    const gioiTinh = chuanHoa(

        document.getElementById('locGioiTinh').value

    );


    const ketQua = danhSachHocVien.filter(hv => {

        const noiDung = chuanHoa([

            hv.MaHV,

            hv.TenHocVien,

            hv.MaDK,

            hv.MaLop,

            hv.TenLop

        ].join(' '));


        const dungTuKhoa =
            noiDung.includes(tuKhoa);


        const dungLopHoc =
            !maLop ||
            hv.MaLop === maLop;


        const dungGioiTinh =
            !gioiTinh ||
            chuanHoa(hv.GioiTinh) === gioiTinh;


        return (

            dungTuKhoa &&

            dungLopHoc &&

            dungGioiTinh

        );

    });


    hienThiDanhSach(ketQua);
}


// ==========================================
// 12. TẢI DỮ LIỆU TỪ BACKEND
// ==========================================

async function taiDanhSachHocVien() {

    const lanTai = ++lanTaiDanhSach;

    daTaiDuLieu = false;

    anThongBao();


    const btnLamMoi = document.getElementById(
        'btnLamMoi'
    );

    btnLamMoi.disabled = true;


    document.getElementById('soKetQua')
        .textContent = 'Đang tải dữ liệu...';


    hienThiBangTrong(
        'Đang tải danh sách học viên...'
    );


    try {

        // BƯỚC 1:
        // Lấy các lớp được phân công cho giảng viên

        const cacLop = await goiAPI(
            '/api/gv/lophoc'
        );


        if (!Array.isArray(cacLop)) {

            throw new Error(
                'Dữ liệu lớp học không đúng định dạng!'
            );
        }


        // BƯỚC 2:
        // Lấy học viên của từng lớp

        const ketQuaTheoLop = await Promise.all(

            cacLop.map(async lop => {

                const maLop = encodeURIComponent(
                    lop.MaLop
                );


                const hocVien = await goiAPI(
                    `/api/gv/hocvien/${maLop}`
                );


                if (!Array.isArray(hocVien)) {

                    throw new Error(
                        `Dữ liệu học viên lớp ${lop.MaLop} không hợp lệ!`
                    );
                }


                return hocVien;

            })

        );


        // Bỏ qua kết quả tải cũ

        if (lanTai !== lanTaiDanhSach) {
            return;
        }


        // BƯỚC 3:
        // Gộp học viên của tất cả lớp

        danhSachLopHoc = cacLop;

        danhSachHocVien = ketQuaTheoLop.flat();


        // BƯỚC 4:
        // Sắp xếp theo mã lớp và mã học viên

        danhSachHocVien.sort((a, b) => {

            return (

                String(a.MaLop).localeCompare(
                    String(b.MaLop)
                ) ||

                String(a.MaHV).localeCompare(
                    String(b.MaHV)
                ) ||

                String(a.MaDK).localeCompare(
                    String(b.MaDK)
                )

            );

        });


        daTaiDuLieu = true;


        // BƯỚC 5:
        // Hiển thị dữ liệu

        hienThiThongKe();

        hienThiBoLocLopHoc();

        timKiemVaLoc();

    } catch (error) {

        if (lanTai !== lanTaiDanhSach) {
            return;
        }


        console.error(
            'Lỗi tải danh sách học viên:',
            error
        );


        danhSachLopHoc = [];

        danhSachHocVien = [];

        daTaiDuLieu = false;


        hienThiThongBao(error.message);


        [

            'tongHocVien',

            'tongLopHoc',

            'tongNam',

            'tongNu'

        ].forEach(id => {

            document.getElementById(id)
                .textContent = '--';

        });


        hienThiBoLocLopHoc();


        document.getElementById('soKetQua')
            .textContent = 'Không thể tải dữ liệu.';


        hienThiBangTrong(
            'Không thể tải danh sách học viên.'
        );

    } finally {

        if (lanTai === lanTaiDanhSach) {

            btnLamMoi.disabled = false;

        }

    }
}


// ==========================================
// 13. GÁN GIÁ TRỊ CHO Ô CHI TIẾT
// ==========================================

function ganGiaTri(id, giaTri) {

    document.getElementById(id).value =
        giaTri ?? '';
}


// ==========================================
// 14. HIỂN THỊ THÔNG TIN CHI TIẾT
// ==========================================

function hienThiThongTinChiTiet(hv, lop) {

    // THÔNG TIN HỌC VIÊN

    ganGiaTri(
        'ctMaHV',
        hv.MaHV
    );

    ganGiaTri(
        'ctHoTen',
        hv.TenHocVien
    );

    ganGiaTri(
        'ctNgaySinh',
        dinhDangNgay(hv.NgaySinh)
    );

    ganGiaTri(
        'ctGioiTinh',
        hv.GioiTinh
    );


    // THÔNG TIN ĐĂNG KÝ

    ganGiaTri(
        'ctMaDK',
        hv.MaDK
    );

    ganGiaTri(
        'ctNgayDangKy',
        dinhDangNgay(hv.NgayDangKy)
    );

    ganGiaTri(
        'ctMaLop',
        hv.MaLop
    );

    ganGiaTri(
        'ctTenLop',
        lop.TenLop
    );


    // THÔNG TIN LỚP HỌC

    ganGiaTri(
        'ctTenKH',
        lop.TenKH
    );

    ganGiaTri(
        'ctCaHoc',
        lop.CaHoc
    );

    ganGiaTri(
        'ctPhongHoc',
        lop.PhongHoc
    );

    ganGiaTri(
        'ctTrangThaiLop',
        lop.TrangThai
    );
}


// ==========================================
// 15. XEM CHI TIẾT HỌC VIÊN
// ==========================================

async function xemChiTiet(maLop, maDK) {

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
        .textContent = 'Chi tiết học viên';


    modalChiTiet.show();


    try {

        const ma = encodeURIComponent(maLop);


        // Lấy dữ liệu mới nhất từ Backend

        const [hocVien, lop] = await Promise.all([

            goiAPI(
                `/api/gv/hocvien/${ma}`
            ),

            goiAPI(
                `/api/gv/lophoc/${ma}`
            )

        ]);


        // Không hiển thị dữ liệu nếu modal đã đóng

        if (lanTai !== lanTaiChiTiet) {
            return;
        }


        if (
            !Array.isArray(hocVien) ||
            !lop ||
            typeof lop !== 'object' ||
            Array.isArray(lop)
        ) {

            throw new Error(
                'Dữ liệu chi tiết không đúng định dạng!'
            );
        }


        // Tìm đúng học viên theo mã đăng ký

        const hv = hocVien.find(item =>

            item.MaDK === maDK &&
            item.MaLop === maLop

        );


        if (!hv || lop.MaLop !== maLop) {

            throw new Error(
                'Không tìm thấy thông tin đăng ký học viên!'
            );
        }


        document.getElementById('tieuDeChiTiet')
            .textContent =
            `Chi tiết học viên - ${hv.MaHV}`;


        hienThiThongTinChiTiet(
            hv,
            lop
        );


        noiDung.classList.remove('d-none');

    } catch (error) {

        if (lanTai !== lanTaiChiTiet) {
            return;
        }


        console.error(
            'Lỗi tải chi tiết học viên:',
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
// 16. LÀM MỚI DỮ LIỆU
// ==========================================

function lamMoi() {

    document.getElementById(
        'tuKhoa'
    ).value = '';


    document.getElementById(
        'locLopHoc'
    ).value = '';


    document.getElementById(
        'locGioiTinh'
    ).value = '';


    taiDanhSachHocVien();
}


// ==========================================
// 17. KHỞI TẠO TRANG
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


    // Lọc theo lớp học

    document.getElementById('locLopHoc')
        .addEventListener(
            'change',
            timKiemVaLoc
        );


    // Lọc theo giới tính

    document.getElementById('locGioiTinh')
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

    taiDanhSachHocVien();

});


// ==========================================
// 18. TẢI LẠI KHI QUAY VỀ TRANG
// ==========================================

window.addEventListener('pageshow', event => {

    if (event.persisted) {

        if (modalChiTiet) {

            modalChiTiet.hide();

        }

        taiDanhSachHocVien();

    }

});
