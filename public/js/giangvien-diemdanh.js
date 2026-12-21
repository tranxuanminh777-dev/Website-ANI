
// ==========================================
// ĐIỂM DANH HỌC VIÊN - GIẢNG VIÊN
// ANI ENGLISH CENTER
// ==========================================

let danhSachLop = [];

let danhSachBuoiHoc = [];

let danhSachHocVien = [];

let buoiHocHienTai = null;

let maLopHienTai = '';

let maBuoiHienTai = '';

let thayDoi = new Map();

let danhSachChoLuu = [];

let modalXacNhan;

let dangLuu = false;

let dangTai = false;

let lanTai = 0;


// ==========================================
// 1. HÀM HỖ TRỢ
// ==========================================

function $(id) {

    return document.getElementById(id);
}


function chuanHoa(chuoi) {

    return String(chuoi ?? '')

        .normalize('NFD')

        .replace(/[\u0300-\u036f]/g, '')

        .replace(/đ/g, 'd')

        .replace(/Đ/g, 'D')

        .toLowerCase()

        .trim();
}


function dinhDangNgay(ngay) {

    const chuoi = String(ngay ?? '').slice(0, 10);

    if (!/^\d{4}-\d{2}-\d{2}$/.test(chuoi)) {

        return '--';
    }

    const [y, m, d] = chuoi.split('-');

    return `${d}/${m}/${y}`;
}


function dinhDangGio(gio) {

    const ketQua = String(gio ?? '').match(
        /(?:^|T)(\d{2}:\d{2})/
    );

    return ketQua ? ketQua[1] : '--';
}


function laTrangThaiHopLe(trangThai) {

    return ['Có mặt', 'Vắng'].includes(trangThai);
}


// ==========================================
// 2. GỌI API
// ==========================================

async function goiAPI(
    url,
    method = 'GET',
    body = null
) {

    const options = {

        method: method,

        cache: 'no-store'

    };


    if (body !== null) {

        options.headers = {

            'Content-Type': 'application/json'

        };

        options.body = JSON.stringify(body);

    }


    const response = await fetch(url, options);


    if (response.status === 401) {

        window.location.replace('login.html');

        throw new Error(
            'Phiên đăng nhập đã hết hạn!'
        );

    }


    const data = await response.json().catch(() => ({}));


    if (!response.ok) {

        const error = new Error(

            data.message ||

            (
                response.status === 403

                    ? 'Bạn không có quyền thực hiện thao tác này!'

                    : 'Không thể xử lý yêu cầu!'
            )

        );

        error.status = response.status;

        throw error;

    }


    return data;
}


// ==========================================
// 3. THÔNG BÁO
// ==========================================

function hienThiThongBao(message, loai = 'danger') {

    const el = $('thongBao');

    el.className = `alert alert-${loai}`;

    el.textContent = message;
}


function anThongBao() {

    $('thongBao').className = 'alert d-none';

    $('thongBao').textContent = '';
}


// ==========================================
// 4. XÁC ĐỊNH CHẾ ĐỘ TRANG
// ==========================================

const cheDoDiemDanh =

    new URLSearchParams(window.location.search)

        .get('them') === '1';


function khoiTaoCheDoTrang() {

    const tieuDe = cheDoDiemDanh

        ? 'Điểm danh học viên'

        : 'Theo dõi điểm danh';


    $('tieuDeTrang').textContent = tieuDe;

    $('tieuDeTopbar').textContent = tieuDe;

    document.title = `${tieuDe} - ANI English Center`;


    $('menuDiemDanh').classList.toggle(
        'active',
        cheDoDiemDanh
    );


    $('menuTheoDoi').classList.toggle(
        'active',
        !cheDoDiemDanh
    );


    $('moTaTrang').textContent = cheDoDiemDanh

        ? 'Ghi nhận và cập nhật điểm danh học viên thuộc các lớp phụ trách.'

        : 'Tra cứu tình trạng điểm danh của học viên theo từng buổi học.';

}


// ==========================================
// 5. KIỂM TRA QUYỀN ĐIỂM DANH
// ==========================================

function duocDiemDanh() {

    if (!buoiHocHienTai) {

        return false;

    }


    const quyen = buoiHocHienTai.DuocDiemDanh;


    return (

        quyen === true ||

        quyen === 1 ||

        quyen === '1'

    );
}


function duocChinhSua() {

    return (

        cheDoDiemDanh &&

        duocDiemDanh() &&

        !dangLuu &&

        !dangTai

    );
}


// ==========================================
// 6. KHÓA CÁC ĐIỀU KHIỂN KHI XỬ LÝ
// ==========================================

function capNhatDieuKhien() {

    const biKhoa = dangTai || dangLuu;


    $('chonLop').disabled = biKhoa;


    $('chonBuoiHoc').disabled =

        biKhoa ||

        !maLopHienTai ||

        danhSachBuoiHoc.length === 0;


    $('btnLamMoi').disabled = biKhoa;

    $('tuKhoa').disabled = biKhoa;

    $('locTrangThai').disabled = biKhoa;

    $('btnTimKiem').disabled = biKhoa;


    $('khuVucThaoTac').classList.toggle(

        'd-none',

        !cheDoDiemDanh || !duocDiemDanh()

    );


    $('btnTatCaCoMat').disabled =

        !duocChinhSua() ||

        danhSachHocVien.length === 0;


    $('btnHuyThayDoi').disabled =

        !duocChinhSua() ||

        thayDoi.size === 0;


    $('btnLuuTatCa').disabled =

        !duocChinhSua() ||

        thayDoi.size === 0;


    $('btnXacNhanLuu').disabled = biKhoa;

}


// ==========================================
// 7. KIỂM TRA THAY ĐỔI CHƯA LƯU
// ==========================================

function xacNhanBoThayDoi() {

    if (thayDoi.size === 0) {

        return true;

    }


    return window.confirm(

        'Bạn có thay đổi điểm danh chưa lưu. ' +

        'Bạn có muốn bỏ các thay đổi này không?'

    );
}


// ==========================================
// 8. HIỂN THỊ THỐNG KÊ
// ==========================================

function hienThiThongKe() {

    if (!buoiHocHienTai) {

        [

            'tongHocVien',

            'tongCoMat',

            'tongVang',

            'tongChuaDiemDanh'

        ].forEach(id => {

            $(id).textContent = '--';

        });

        return;

    }


    $('tongHocVien').textContent =

        danhSachHocVien.length;


    $('tongCoMat').textContent =

        danhSachHocVien.filter(

            hv => hv.TrangThai === 'Có mặt'

        ).length;


    $('tongVang').textContent =

        danhSachHocVien.filter(

            hv => hv.TrangThai === 'Vắng'

        ).length;


    $('tongChuaDiemDanh').textContent =

        danhSachHocVien.filter(

            hv => !hv.MaPDD

        ).length;

}


// ==========================================
// 9. HIỂN THỊ BẢNG TRỐNG
// ==========================================

function hienThiBangTrong(message) {

    const tbody = $('bangDiemDanh');

    tbody.replaceChildren();


    const tr = document.createElement('tr');

    const td = document.createElement('td');


    td.colSpan = 7;

    td.className = 'text-center text-muted';

    td.textContent = message;


    tr.appendChild(td);

    tbody.appendChild(tr);

}


// ==========================================
// 10. TẠO Ô DỮ LIỆU
// ==========================================

function taoO(tr, noiDung) {

    const td = document.createElement('td');

    td.textContent = noiDung ?? '--';

    tr.appendChild(td);

    return td;
}


// ==========================================
// 11. BADGE TRẠNG THÁI
// ==========================================

function taoBadge(trangThai) {

    const badge = document.createElement('span');


    if (trangThai === 'Có mặt') {

        badge.className = 'badge bg-success';

    } else if (trangThai === 'Vắng') {

        badge.className = 'badge bg-danger';

    } else if (trangThai === 'Chưa điểm danh') {

        badge.className = 'badge bg-warning text-dark';

    } else {

        badge.className = 'badge bg-secondary';

    }


    badge.textContent = trangThai;

    return badge;
}


// ==========================================
// 12. TRẠNG THÁI ĐIỂM DANH HIỆN TẠI
// ==========================================

function layTrangThai(hv) {

    if (!hv.MaPDD) {

        return 'Chưa điểm danh';

    }


    return laTrangThaiHopLe(hv.TrangThai)

        ? hv.TrangThai

        : 'Chưa xác định';

}


// ==========================================
// 13. HIỂN THỊ THÔNG TIN BUỔI HỌC
// ==========================================

function hienThiThongTinBuoiHoc() {

    $('thongTinBuoiHoc').classList.toggle(

        'd-none',

        !buoiHocHienTai

    );


    $('canhBaoBuoiHoc').classList.add('d-none');


    if (!buoiHocHienTai) {

        return;

    }


    $('tenLop').value =

        buoiHocHienTai.TenLop ?? '';


    $('ngayHoc').value =

        dinhDangNgay(buoiHocHienTai.NgayHoc);


    $('phongHoc').value =

        buoiHocHienTai.PhongHoc ?? '';


    $('gioBatDau').value =

        dinhDangGio(buoiHocHienTai.GioBatDau);


    $('gioKetThuc').value =

        dinhDangGio(buoiHocHienTai.GioKetThuc);


    $('quyenDiemDanh').value = duocDiemDanh()

        ? 'Được phép điểm danh'

        : 'Chưa được phép điểm danh';


    if (!duocDiemDanh()) {

        $('canhBaoBuoiHoc').textContent =

            'Buổi học chưa được phép điểm danh. ' +

            'Bạn chỉ có thể xem dữ liệu đã tồn tại, ' +

            'không thể thêm hoặc cập nhật điểm danh.';


        $('canhBaoBuoiHoc').classList.remove('d-none');

    }

}


// ==========================================
// 14. XÓA DỮ LIỆU BUỔI HỌC TRÊN GIAO DIỆN
// ==========================================

function datLaiBuoiHoc() {

    buoiHocHienTai = null;

    danhSachHocVien = [];

    thayDoi.clear();


    hienThiThongKe();

    hienThiThongTinBuoiHoc();

    capNhatSoThayDoi();


    $('soKetQua').textContent =

        'Vui lòng chọn lớp và buổi học.';


    hienThiBangTrong(

        'Vui lòng chọn lớp và buổi học.'

    );

}


// ==========================================
// 15. TẢI DANH SÁCH LỚP
// ==========================================

async function taiDanhSachLop() {

    const lan = ++lanTai;

    dangTai = true;


    anThongBao();

    datLaiBuoiHoc();


    danhSachLop = [];

    danhSachBuoiHoc = [];

    maLopHienTai = '';

    maBuoiHienTai = '';


    $('chonLop').replaceChildren(

        new Option('-- Chọn lớp học --', '')

    );


    $('chonBuoiHoc').replaceChildren(

        new Option('-- Chọn buổi học --', '')

    );


    capNhatDieuKhien();


    try {

        const data = await goiAPI(

            '/api/gv/lophoc'

        );


        if (lan !== lanTai) {

            return;

        }


        if (!Array.isArray(data)) {

            throw new Error(

                'Dữ liệu lớp học không hợp lệ!'

            );

        }


        danhSachLop = data;


        danhSachLop.forEach(lop => {

            $('chonLop').add(

                new Option(

                    `${lop.MaLop} - ${lop.TenLop}`,

                    lop.MaLop

                )

            );

        });


        if (danhSachLop.length === 0) {

            hienThiThongBao(

                'Bạn chưa được phân công lớp học.',

                'info'

            );

        }

    } catch (error) {

        if (lan === lanTai) {

            hienThiThongBao(error.message);

        }

    } finally {

        if (lan === lanTai) {

            dangTai = false;

            capNhatDieuKhien();

        }

    }

}


// ==========================================
// 16. TẢI BUỔI HỌC THEO LỚP
// ==========================================

async function taiBuoiHocTheoLop(maLop) {

    const lan = ++lanTai;


    dangTai = true;

    maLopHienTai = maLop;

    maBuoiHienTai = '';

    danhSachBuoiHoc = [];


    anThongBao();

    datLaiBuoiHoc();


    $('chonBuoiHoc').replaceChildren(

        new Option('-- Chọn buổi học --', '')

    );


    capNhatDieuKhien();


    try {

        if (!maLop) {

            return;

        }


        const data = await goiAPI(

            `/api/gv/lichhoc/${encodeURIComponent(maLop)}`

        );


        if (lan !== lanTai) {

            return;

        }


        if (!Array.isArray(data)) {

            throw new Error(

                'Dữ liệu buổi học không hợp lệ!'

            );

        }


        if (data.some(x => x.MaLop !== maLop)) {

            throw new Error(

                'Dữ liệu buổi học không thuộc lớp đã chọn!'

            );

        }


        danhSachBuoiHoc = data.sort((a, b) => {

            return (

                String(a.NgayHoc).localeCompare(

                    String(b.NgayHoc)

                ) ||

                dinhDangGio(a.GioBatDau).localeCompare(

                    dinhDangGio(b.GioBatDau)

                )

            );

        });


        // Chỉ hiển thị ngày và giờ học.
        // Mã buổi học được lưu ngầm trong value.

        danhSachBuoiHoc.forEach(buoi => {

            const ngay = dinhDangNgay(buoi.NgayHoc);

            const batDau = dinhDangGio(buoi.GioBatDau);

            const ketThuc = dinhDangGio(buoi.GioKetThuc);


            $('chonBuoiHoc').add(

                new Option(

                    `${ngay} | ${batDau} - ${ketThuc}`,

                    buoi.MaCTLH

                )

            );

        });


        if (danhSachBuoiHoc.length === 0) {

            hienThiThongBao(

                'Lớp học chưa có lịch học.',

                'info'

            );

        }

    } catch (error) {

        if (lan === lanTai) {

            hienThiThongBao(error.message);

        }

    } finally {

        if (lan === lanTai) {

            dangTai = false;

            capNhatDieuKhien();

        }

    }

}


// ==========================================
// 17. KIỂM TRA DỮ LIỆU ĐIỂM DANH
// ==========================================

function kiemTraDuLieu(data, maCTLH) {

    if (

        !data ||

        !data.buoiHoc ||

        !Array.isArray(data.danhSach)

    ) {

        throw new Error(

            'Dữ liệu điểm danh không hợp lệ!'

        );

    }


    if (

        data.buoiHoc.MaCTLH !== maCTLH ||

        data.buoiHoc.MaLop !== maLopHienTai

    ) {

        throw new Error(

            'Thông tin buổi học không đồng nhất!'

        );

    }


    const maHocVien = new Set();


    for (const hv of data.danhSach) {

        if (

            !hv.MaHV ||

            !hv.MaDK ||

            maHocVien.has(hv.MaHV)

        ) {

            throw new Error(

                'Danh sách học viên thiếu mã hoặc bị trùng. ' +

                'Vui lòng kiểm tra dữ liệu đăng ký.'

            );

        }

        maHocVien.add(hv.MaHV);

    }

}


// ==========================================
// 18. TẢI DANH SÁCH ĐIỂM DANH
// ==========================================

async function taiDiemDanh(maCTLH) {

    const lan = ++lanTai;


    dangTai = true;

    maBuoiHienTai = maCTLH;


    anThongBao();

    datLaiBuoiHoc();

    capNhatDieuKhien();


    try {

        if (!maCTLH) {

            return;

        }


        hienThiBangTrong(

            'Đang tải danh sách điểm danh...'

        );


        const data = await goiAPI(

            `/api/gv/diemdanh/${encodeURIComponent(maCTLH)}`

        );


        if (lan !== lanTai) {

            return;

        }


        kiemTraDuLieu(data, maCTLH);


        buoiHocHienTai = data.buoiHoc;

        danhSachHocVien = data.danhSach;


        hienThiThongKe();

        hienThiThongTinBuoiHoc();

    } catch (error) {

        if (lan === lanTai) {

            hienThiThongBao(error.message);

            hienThiBangTrong(

                'Không thể tải danh sách điểm danh.'

            );

        }

    } finally {

        if (lan === lanTai) {

            dangTai = false;

            capNhatDieuKhien();


            if (buoiHocHienTai) {

                timKiemVaLoc();

            }

        }

    }

}


// ==========================================
// 19. ĐẾM SỐ THAY ĐỔI CHƯA LƯU
// ==========================================

function capNhatSoThayDoi() {

    $('soThayDoi').textContent =

        thayDoi.size === 0

            ? 'Chưa có thay đổi cần lưu.'

            : `Có ${thayDoi.size} học viên cần lưu điểm danh.`;


    capNhatDieuKhien();

}


// ==========================================
// 20. GHI NHẬN THAY ĐỔI TẠM THỜI
// ==========================================

function ghiNhanThayDoi(hv, trangThai) {

    if (!duocChinhSua()) {

        return;

    }


    if (

        !laTrangThaiHopLe(trangThai) ||

        trangThai === layTrangThai(hv)

    ) {

        thayDoi.delete(hv.MaDK);

    } else {

        thayDoi.set(hv.MaDK, trangThai);

    }


    capNhatSoThayDoi();

}


// ==========================================
// 21. HIỂN THỊ DANH SÁCH HỌC VIÊN
// ==========================================

function hienThiDanhSach(danhSach) {

    const tbody = $('bangDiemDanh');

    tbody.replaceChildren();


    $('soKetQua').textContent =

        `Hiển thị ${danhSach.length}/${danhSachHocVien.length} học viên`;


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

        taoO(tr, hv.MaDK);


        // TRẠNG THÁI ĐÃ LƯU TRONG SQL SERVER

        const trangThaiCu = layTrangThai(hv);

        const tdTrangThai = document.createElement('td');


        tdTrangThai.appendChild(

            taoBadge(trangThaiCu)

        );


        tr.appendChild(tdTrangThai);


        // Ô CHỌN TRẠNG THÁI MỚI

        const tdChon = document.createElement('td');

        const select = document.createElement('select');


        select.className =

            'form-select form-select-sm chon-trang-thai';


        select.add(

            new Option('-- Chọn trạng thái --', '')

        );

        select.add(

            new Option('Có mặt', 'Có mặt')

        );

        select.add(

            new Option('Vắng', 'Vắng')

        );


        select.value =

            thayDoi.get(hv.MaDK) ||

            (

                laTrangThaiHopLe(trangThaiCu)

                    ? trangThaiCu

                    : ''

            );


        select.disabled = !duocChinhSua();


        tdChon.appendChild(select);

        tr.appendChild(tdChon);


        // NÚT LƯU RIÊNG TỪNG HỌC VIÊN

        const tdThaoTac = document.createElement('td');

        tdThaoTac.className = 'cot-thao-tac';


        const btnLuu = document.createElement('button');

        btnLuu.type = 'button';

        btnLuu.className = 'btn btn-primary btn-sm';

        btnLuu.textContent = hv.MaPDD

            ? 'Cập nhật'

            : 'Lưu';


        btnLuu.disabled =

            !duocChinhSua() ||

            !thayDoi.has(hv.MaDK);


        select.addEventListener('change', () => {

            ghiNhanThayDoi(hv, select.value);


            // Nếu bỏ chọn một phiếu đã tồn tại,
            // trả về trạng thái đã lưu, không xóa phiếu.

            if (

                !select.value &&

                laTrangThaiHopLe(trangThaiCu)

            ) {

                select.value = trangThaiCu;

            }


            btnLuu.disabled =

                !duocChinhSua() ||

                !thayDoi.has(hv.MaDK);


            tr.classList.toggle(

                'table-warning',

                thayDoi.has(hv.MaDK)

            );

        });


        btnLuu.addEventListener('click', () => {

            moXacNhanLuu([hv.MaDK]);

        });


        if (cheDoDiemDanh && duocDiemDanh()) {

            tdThaoTac.appendChild(btnLuu);

        } else {

            tdThaoTac.textContent = 'Chỉ xem';

        }


        tr.appendChild(tdThaoTac);


        tr.classList.toggle(

            'table-warning',

            thayDoi.has(hv.MaDK)

        );


        tbody.appendChild(tr);

    });

}


// ==========================================
// 22. TÌM KIẾM VÀ LỌC
// ==========================================

function timKiemVaLoc() {

    if (!buoiHocHienTai) {

        return;

    }


    const tuKhoa = chuanHoa(

        $('tuKhoa').value

    );


    const trangThai = $('locTrangThai').value;


    const ketQua = danhSachHocVien.filter(hv => {

        const noiDung = chuanHoa([

            hv.MaHV,

            hv.TenHocVien,

            hv.MaDK

        ].join(' '));


        return (

            noiDung.includes(tuKhoa) &&

            (

                !trangThai ||

                layTrangThai(hv) === trangThai

            )

        );

    });


    hienThiDanhSach(ketQua);

}


// ==========================================
// 23. CHỌN TẤT CẢ CÓ MẶT
// ==========================================

function chonTatCaCoMat() {

    if (!duocChinhSua()) {

        return;

    }


    const dongY = window.confirm(

        'Chọn Có mặt cho toàn bộ học viên trong buổi học? ' +

        'Thao tác này áp dụng cả học viên đang bị ẩn bởi bộ lọc. ' +

        'Dữ liệu chỉ được lưu khi bạn xác nhận lưu điểm danh.'

    );


    if (!dongY) {

        return;

    }


    danhSachHocVien.forEach(hv => {

        ghiNhanThayDoi(hv, 'Có mặt');

    });


    timKiemVaLoc();

    capNhatSoThayDoi();

}


// ==========================================
// 24. HỦY THAY ĐỔI
// ==========================================

function huyThayDoi() {

    if (!duocChinhSua()) {

        return;

    }


    thayDoi.clear();

    timKiemVaLoc();

    capNhatSoThayDoi();

}


// ==========================================
// 25. MỞ MODAL XÁC NHẬN LƯU
// ==========================================

function moXacNhanLuu(cacMaDK) {

    if (!duocChinhSua()) {

        return;

    }


    danhSachChoLuu = [...new Set(cacMaDK)]

        .filter(maDK => thayDoi.has(maDK));


    if (danhSachChoLuu.length === 0) {

        hienThiThongBao(

            'Không có thay đổi cần lưu.',

            'info'

        );

        return;

    }


    $('noiDungXacNhan').textContent =

        `Bạn có muốn lưu điểm danh cho ` +

        `${danhSachChoLuu.length} học viên của lớp ` +

        `${buoiHocHienTai.TenLop}, ngày ` +

        `${dinhDangNgay(buoiHocHienTai.NgayHoc)} không?`;


    modalXacNhan.show();

}


// ==========================================
// 26. LƯU ĐIỂM DANH TỪNG HỌC VIÊN
// ==========================================

async function luuMotHocVien(hv, trangThai, maCTLH) {

    if (!laTrangThaiHopLe(trangThai)) {

        throw new Error(

            'Trạng thái điểm danh không hợp lệ!'

        );

    }


    // ĐÃ CÓ PHIẾU: CẬP NHẬT

    if (hv.MaPDD) {

        return goiAPI(

            `/api/gv/diemdanh/${encodeURIComponent(hv.MaPDD)}`,

            'PUT',

            {

                TrangThai: trangThai

            }

        );

    }


    // CHƯA CÓ PHIẾU: THÊM MỚI

    return goiAPI(

        '/api/gv/diemdanh',

        'POST',

        {

            MaHV: hv.MaHV,

            MaCTLH: maCTLH,

            TrangThai: trangThai

        }

    );

}


// ==========================================
// 27. XÁC NHẬN VÀ LƯU ĐIỂM DANH
// ==========================================

async function xacNhanLuu() {

    if (

        !duocChinhSua() ||

        danhSachChoLuu.length === 0

    ) {

        return;

    }


    const maCTLH = maBuoiHienTai;


    const congViec = danhSachChoLuu.map(maDK => ({

        maDK: maDK,

        trangThai: thayDoi.get(maDK)

    }));


    danhSachChoLuu = [];

    dangLuu = true;


    modalXacNhan.hide();

    anThongBao();

    capNhatDieuKhien();

    timKiemVaLoc();


    let thanhCong = 0;

    const thatBai = [];


    // Lưu tuần tự để tránh gửi nhiều yêu cầu
    // thay đổi dữ liệu cùng lúc.

    try {

        // Kiểm tra lại dữ liệu mới nhất trước khi lưu.

        const duLieuMoi = await goiAPI(

            `/api/gv/diemdanh/${encodeURIComponent(maCTLH)}`

        );


        kiemTraDuLieu(duLieuMoi, maCTLH);


        buoiHocHienTai = duLieuMoi.buoiHoc;


        if (!duocDiemDanh()) {

            throw new Error(

                'Buổi học hiện không được phép điểm danh!'

            );

        }


        for (const viec of congViec) {

            const hvCu = danhSachHocVien.find(

                hv => hv.MaDK === viec.maDK

            );


            const hvMoi = duLieuMoi.danhSach.find(

                hv => hv.MaDK === viec.maDK

            );


            if (!hvCu || !hvMoi) {

                thatBai.push(

                    `${viec.maDK}: Không tìm thấy học viên.`

                );

                continue;

            }


            // Không ghi đè dữ liệu đã thay đổi
            // kể từ thời điểm tải danh sách.

            if (

                (hvCu.MaPDD || '') !== (hvMoi.MaPDD || '') ||

                layTrangThai(hvCu) !== layTrangThai(hvMoi)

            ) {

                thatBai.push(

                    `${hvMoi.MaHV}: Dữ liệu đã thay đổi, cần kiểm tra lại.`

                );

                continue;

            }


            try {

                await luuMotHocVien(

                    hvMoi,

                    viec.trangThai,

                    maCTLH

                );


                thanhCong++;

                thayDoi.delete(viec.maDK);

            } catch (error) {

                thatBai.push(

                    `${hvMoi.MaHV}: ${error.message}`

                );


                // Dừng nếu mất quyền hoặc phiên đăng nhập.

                if (

                    error.status === 401 ||

                    error.status === 403

                ) {

                    break;

                }

            }

        }

    } catch (error) {

        thatBai.push(error.message);

    }


    // TẢI LẠI DỮ LIỆU THỰC TẾ SAU KHI LƯU

    try {

        const data = await goiAPI(

            `/api/gv/diemdanh/${encodeURIComponent(maCTLH)}`

        );


        kiemTraDuLieu(data, maCTLH);


        buoiHocHienTai = data.buoiHoc;

        danhSachHocVien = data.danhSach;


        // Xóa thay đổi tạm nếu dữ liệu đã được lưu.
        // Giữ lại những thay đổi chưa lưu thành công.

        for (const [maDK, trangThai] of thayDoi) {

            const hv = danhSachHocVien.find(

                x => x.MaDK === maDK

            );


            if (

                !hv ||

                layTrangThai(hv) === trangThai

            ) {

                thayDoi.delete(maDK);

            }

        }


        if (!duocDiemDanh()) {

            thayDoi.clear();

        }


        hienThiThongKe();

        hienThiThongTinBuoiHoc();


        if (thatBai.length === 0) {

            hienThiThongBao(

                `Đã lưu điểm danh thành công cho ${thanhCong} học viên!`,

                'success'

            );

        } else {

            hienThiThongBao(

                `Đã lưu thành công ${thanhCong} học viên. ` +

                `Một số thao tác chưa hoàn thành: ` +

                thatBai.join(' | ') +

                ' Hãy kiểm tra lại dữ liệu trước khi lưu tiếp.',

                'warning'

            );

        }

    } catch (error) {

        // Không tự động gửi lại yêu cầu ghi.
        // Có thể một số phiếu đã được lưu thành công.

        datLaiBuoiHoc();


        hienThiThongBao(

            `Có ${thanhCong} yêu cầu lưu được xác nhận thành công. ` +

            'Không thể tải lại dữ liệu. ' +

            'Hãy nhấn Làm mới để kiểm tra trước khi lưu tiếp. ' +

            error.message,

            'warning'

        );

    } finally {

        dangLuu = false;

        capNhatSoThayDoi();

        timKiemVaLoc();

    }

}


// ==========================================
// 28. LÀM MỚI DỮ LIỆU
// ==========================================

async function lamMoi() {

    if (dangLuu || dangTai) {

        return;

    }


    if (!xacNhanBoThayDoi()) {

        return;

    }


    thayDoi.clear();


    $('tuKhoa').value = '';

    $('locTrangThai').value = '';


    const maLop = maLopHienTai;

    const maCTLH = maBuoiHienTai;


    // Tải lại danh sách lớp và kiểm tra quyền.

    await taiDanhSachLop();


    if (

        maLop &&

        danhSachLop.some(lop => lop.MaLop === maLop)

    ) {

        $('chonLop').value = maLop;


        await taiBuoiHocTheoLop(maLop);


        if (

            maCTLH &&

            danhSachBuoiHoc.some(

                buoi => buoi.MaCTLH === maCTLH

            )

        ) {

            $('chonBuoiHoc').value = maCTLH;


            await taiDiemDanh(maCTLH);

        }

    }

}


// ==========================================
// 29. KHỞI TẠO TRANG
// ==========================================

document.addEventListener('DOMContentLoaded', () => {

    khoiTaoCheDoTrang();


    modalXacNhan = new bootstrap.Modal(

        $('modalXacNhan')

    );


    // CHỌN LỚP

    $('chonLop').addEventListener('change', () => {

        const maLopMoi = $('chonLop').value;


        if (!xacNhanBoThayDoi()) {

            $('chonLop').value = maLopHienTai;

            return;

        }


        $('tuKhoa').value = '';

        $('locTrangThai').value = '';


        taiBuoiHocTheoLop(maLopMoi);

    });


    // CHỌN BUỔI HỌC

    $('chonBuoiHoc').addEventListener('change', () => {

        const maBuoiMoi = $('chonBuoiHoc').value;


        if (!xacNhanBoThayDoi()) {

            $('chonBuoiHoc').value = maBuoiHienTai;

            return;

        }


        $('tuKhoa').value = '';

        $('locTrangThai').value = '';


        taiDiemDanh(maBuoiMoi);

    });


    // TÌM KIẾM

    $('tuKhoa').addEventListener(

        'input',

        timKiemVaLoc

    );


    $('btnTimKiem').addEventListener(

        'click',

        timKiemVaLoc

    );


    $('locTrangThai').addEventListener(

        'change',

        timKiemVaLoc

    );


    // CHỌN TẤT CẢ CÓ MẶT

    $('btnTatCaCoMat').addEventListener(

        'click',

        chonTatCaCoMat

    );


    // HỦY THAY ĐỔI

    $('btnHuyThayDoi').addEventListener(

        'click',

        huyThayDoi

    );


    // LƯU TẤT CẢ

    $('btnLuuTatCa').addEventListener('click', () => {

        moXacNhanLuu(

            Array.from(thayDoi.keys())

        );

    });


    // XÁC NHẬN LƯU

    $('btnXacNhanLuu').addEventListener(

        'click',

        xacNhanLuu

    );


    // LÀM MỚI

    $('btnLamMoi').addEventListener(

        'click',

        lamMoi

    );


    // TẢI DỮ LIỆU

    taiDanhSachLop();

});


// ==========================================
// 30. CẢNH BÁO KHI RỜI TRANG
// ==========================================

window.addEventListener('beforeunload', event => {

    if (thayDoi.size > 0 || dangLuu) {

        event.preventDefault();

        event.returnValue = '';

    }

});


// ==========================================
// 31. TẢI LẠI KHI QUAY VỀ TRANG
// ==========================================

window.addEventListener('pageshow', event => {

    if (event.persisted) {

        lanTai++;

        dangTai = false;

        dangLuu = false;

        thayDoi.clear();


        if (modalXacNhan) {

            modalXacNhan.hide();

        }


        taiDanhSachLop();

    }

});
