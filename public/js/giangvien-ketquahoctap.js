
// ==========================================
// 1. KHAI BÁO BIẾN
// ==========================================

const cheDoNhap = new URLSearchParams(
    window.location.search
).get('nhap') === '1';

const chonLop = document.getElementById('chonLop');

const danhSachKetQua =
    document.getElementById('danhSachKetQua');

const formKetQua =
    document.getElementById('formKetQua');

const modalElement =
    document.getElementById('modalKetQua');

const modalKetQua = new bootstrap.Modal(modalElement);

let danhSachLop = [];
let danhSachHocVien = [];

let lopHienTai = null;
let hocVienDangChon = null;

let dangTai = false;
let dangLuu = false;
let cheDoModal = 'xem';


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

        throw new Error(
            'Phiên đăng nhập đã hết hạn!'
        );
    }

    const data = await response.json();

    if (!response.ok) {

        throw new Error(
            data.message ||
            'Không thể thực hiện yêu cầu!'
        );
    }

    return data;
}


// ==========================================
// 3. CÁC HÀM HỖ TRỢ
// ==========================================

function ganGiaTri(id, giaTri) {

    document.getElementById(id).textContent =
        giaTri ?? '--';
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

function layNgayHomNay() {

    const parts = new Intl.DateTimeFormat(
        'en-CA',
        {
            timeZone: 'Asia/Ho_Chi_Minh',
            year: 'numeric',
            month: '2-digit',
            day: '2-digit'
        }
    ).formatToParts(new Date());

    const layPhan = type =>
        parts.find(p => p.type === type).value;

    return layPhan('year') + '-' +
           layPhan('month') + '-' +
           layPhan('day');
}

function chuanHoaChuoi(chuoi) {

    return String(chuoi ?? '')
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/đ/g, 'd')
        .trim();
}

function daNhapDiem(hv) {

    return hv.MaKQ != null &&
           hv.Diem != null &&
           String(hv.Diem).trim() !== '' &&
           Number.isFinite(Number(hv.Diem));
}

function lopDaKetThuc(lop) {

    return lop != null &&
           lop.TrangThai === 'Đã kết thúc' &&
           Boolean(lop.NgayKetThuc) &&
           String(lop.NgayKetThuc)
               .substring(0, 10) < layNgayHomNay();
}

function duocNhapDiem() {

    return cheDoNhap &&
           lopDaKetThuc(lopHienTai);
}

function dinhDangDiem(diem) {

    if (diem == null || diem === '') {
        return '--';
    }

    const so = Number(diem);

    return Number.isFinite(so)
        ? so.toFixed(2)
        : '--';
}


// ==========================================
// 4. HIỂN THỊ THÔNG BÁO
// ==========================================

function hienThiThongBao(noiDung, loai = 'success') {

    const thongBao =
        document.getElementById('thongBao');

    thongBao.className = 'alert alert-' + loai;

    thongBao.textContent = noiDung;
}

function anThongBao() {

    document.getElementById('thongBao')
        .classList.add('d-none');
}

function hienThiLoiForm(noiDung) {

    const thongBao =
        document.getElementById('thongBaoForm');

    thongBao.textContent = noiDung;

    thongBao.classList.remove('d-none');
}

function anLoiForm() {

    document.getElementById('thongBaoForm')
        .classList.add('d-none');
}

function hienThiDongThongBao(noiDung) {

    danhSachKetQua.textContent = '';

    const dong = danhSachKetQua.insertRow();

    const o = dong.insertCell();

    o.colSpan = 9;

    o.className = 'text-center text-muted py-3';

    o.textContent = noiDung;

    ganGiaTri('soLuongHienThi', 0);
}


// ==========================================
// 5. THIẾT LẬP CHẾ ĐỘ TRANG
// ==========================================

function thietLapTrang() {

    if (cheDoNhap) {

        ganGiaTri(
            'tieuDeTrang',
            'Nhập kết quả học tập'
        );

        ganGiaTri(
            'tieuDeNoiDung',
            'Nhập kết quả học tập của học viên'
        );

        ganGiaTri(
            'moTaTrang',
            'Nhập điểm và nhận xét cho học viên thuộc lớp đã kết thúc.'
        );

        document.getElementById('menuNhapKetQua')
            .classList.add('active');

    } else {

        ganGiaTri(
            'tieuDeTrang',
            'Theo dõi kết quả học tập'
        );

        ganGiaTri(
            'tieuDeNoiDung',
            'Theo dõi kết quả học tập của học viên'
        );

        ganGiaTri(
            'moTaTrang',
            'Tra cứu điểm và nhận xét của các lớp học phụ trách.'
        );

        document.getElementById('menuTheoDoiKetQua')
            .classList.add('active');
    }
}

function capNhatTrangThaiTai() {

    chonLop.disabled = dangTai || dangLuu;

    document.getElementById('btnLamMoi').disabled =
        dangTai || dangLuu;

    document.getElementById('timKiemHocVien').disabled =
        dangTai || dangLuu;

    document.getElementById('locTrangThai').disabled =
        dangTai || dangLuu;
}


// ==========================================
// 6. TẢI DANH SÁCH LỚP
// ==========================================

async function taiDanhSachLop(maLopCanGiu = '') {

    dangTai = true;

    capNhatTrangThaiTai();

    lopHienTai = null;
    danhSachHocVien = [];

    hienThiThongTinLop();
    hienThiThongKe();

    hienThiDongThongBao('Đang tải danh sách lớp...');

    try {

        const data = await goiAPI('/api/gv/lophoc');

        if (!Array.isArray(data)) {

            throw new Error(
                'Dữ liệu danh sách lớp không hợp lệ!'
            );
        }

        danhSachLop = data;

        chonLop.textContent = '';

        const optionMacDinh =
            document.createElement('option');

        optionMacDinh.value = '';

        optionMacDinh.textContent = '-- Chọn lớp học --';

        chonLop.appendChild(optionMacDinh);

        danhSachLop.forEach(lop => {

            const option =
                document.createElement('option');

            option.value = lop.MaLop;

            option.textContent =
                lop.MaLop + ' - ' +
                lop.TenLop + ' (' +
                lop.TrangThai + ')';

            chonLop.appendChild(option);
        });

        if (danhSachLop.length === 0) {

            hienThiDongThongBao(
                'Bạn chưa được phân công lớp học nào!'
            );

            return;
        }

        if (
            maLopCanGiu &&
            danhSachLop.some(
                lop => lop.MaLop === maLopCanGiu
            )
        ) {

            chonLop.value = maLopCanGiu;

            await taiKetQuaTheoLop(maLopCanGiu);

        } else {

            hienThiDongThongBao(
                'Vui lòng chọn lớp học!'
            );
        }

    } catch (error) {

        danhSachLop = [];

        chonLop.textContent = '';

        const option = document.createElement('option');

        option.value = '';

        option.textContent = 'Không thể tải danh sách lớp';

        chonLop.appendChild(option);

        hienThiThongBao(error.message, 'danger');

        hienThiDongThongBao(
            'Không thể tải danh sách lớp!'
        );

        console.error(error);

    } finally {

        dangTai = false;

        capNhatTrangThaiTai();
    }
}


// ==========================================
// 7. HIỂN THỊ THÔNG TIN LỚP
// ==========================================

function hienThiThongTinLop() {

    const thongTinLop =
        document.getElementById('thongTinLop');

    const canhBao =
        document.getElementById('canhBaoNhapDiem');

    if (!lopHienTai) {

        thongTinLop.classList.add('d-none');

        canhBao.classList.add('d-none');

        return;
    }

    thongTinLop.classList.remove('d-none');

    ganGiaTri('maLop', lopHienTai.MaLop);

    ganGiaTri('tenLop', lopHienTai.TenLop);

    ganGiaTri(
        'ngayBatDau',
        dinhDangNgay(lopHienTai.NgayBatDau)
    );

    ganGiaTri(
        'ngayKetThuc',
        dinhDangNgay(lopHienTai.NgayKetThuc)
    );

    const trangThai =
        document.getElementById('trangThaiLop');

    trangThai.textContent = lopHienTai.TrangThai;

    if (lopHienTai.TrangThai === 'Đã kết thúc') {

        trangThai.className = 'badge bg-secondary';

    } else if (lopHienTai.TrangThai === 'Đang học') {

        trangThai.className = 'badge bg-primary';

    } else {

        trangThai.className = 'badge bg-success';
    }

    if (cheDoNhap && !duocNhapDiem()) {

        canhBao.textContent =
            'Lớp học chưa kết thúc. Bạn chỉ được xem danh sách học viên, chưa được nhập hoặc cập nhật điểm.';

        canhBao.classList.remove('d-none');

    } else {

        canhBao.classList.add('d-none');
    }
}


// ==========================================
// 8. TẢI KẾT QUẢ THEO LỚP
// ==========================================

async function taiKetQuaTheoLop(maLop) {

    dangTai = true;

    capNhatTrangThaiTai();

    danhSachHocVien = [];

    lopHienTai = danhSachLop.find(
        lop => lop.MaLop === maLop
    ) || null;

    hienThiThongTinLop();
    hienThiThongKe();

    if (!lopHienTai) {

        hienThiDongThongBao(
            'Vui lòng chọn lớp học!'
        );

        dangTai = false;

        capNhatTrangThaiTai();

        return false;
    }

    hienThiDongThongBao('Đang tải dữ liệu...');

    try {

        const data = await goiAPI(
            '/api/gv/ketquahoctap/' +
            encodeURIComponent(maLop)
        );

        if (!Array.isArray(data)) {

            throw new Error(
                'Dữ liệu kết quả học tập không hợp lệ!'
            );
        }

        danhSachHocVien = data;

        hienThiThongKe();

        locDanhSach();

        return true;

    } catch (error) {

        danhSachHocVien = [];

        hienThiThongKe();

        hienThiDongThongBao(
            'Không thể tải kết quả học tập!'
        );

        hienThiThongBao(error.message, 'danger');

        console.error(error);

        return false;

    } finally {

        dangTai = false;

        capNhatTrangThaiTai();
    }
}


// ==========================================
// 9. THỐNG KÊ KẾT QUẢ
// ==========================================

function hienThiThongKe() {

    if (!lopHienTai || dangTai && !danhSachHocVien.length) {

        ganGiaTri('tongHocVien', '--');
        ganGiaTri('tongDaNhap', '--');
        ganGiaTri('tongChuaNhap', '--');
        ganGiaTri('diemTrungBinh', '--');

        return;
    }

    const daNhap = danhSachHocVien.filter(daNhapDiem);

    const tongDiem = daNhap.reduce(
        (tong, hv) => tong + Number(hv.Diem),
        0
    );

    const diemTB = daNhap.length > 0
        ? (tongDiem / daNhap.length).toFixed(2)
        : '--';

    ganGiaTri(
        'tongHocVien',
        danhSachHocVien.length
    );

    ganGiaTri(
        'tongDaNhap',
        daNhap.length
    );

    ganGiaTri(
        'tongChuaNhap',
        danhSachHocVien.length - daNhap.length
    );

    ganGiaTri(
        'diemTrungBinh',
        diemTB
    );
}


// ==========================================
// 10. TẠO THÀNH PHẦN BẢNG
// ==========================================

function themO(dong, noiDung) {

    const o = dong.insertCell();

    o.textContent = noiDung ?? '--';

    return o;
}

function themBadge(dong, noiDung, className) {

    const o = dong.insertCell();

    const badge = document.createElement('span');

    badge.className = 'badge ' + className;

    badge.textContent = noiDung;

    o.appendChild(badge);

    return o;
}

function taoNut(tenNut, className, xuLy) {

    const nut = document.createElement('button');

    nut.type = 'button';

    nut.className = 'btn btn-sm ' + className;

    nut.textContent = tenNut;

    nut.addEventListener('click', xuLy);

    return nut;
}


// ==========================================
// 11. HIỂN THỊ DANH SÁCH
// ==========================================

function hienThiDanhSach(ds) {

    danhSachKetQua.textContent = '';

    ganGiaTri('soLuongHienThi', ds.length);

    if (ds.length === 0) {

        hienThiDongThongBao(
            'Không tìm thấy học viên phù hợp!'
        );

        return;
    }

    ds.forEach((hv, index) => {

        const dong = danhSachKetQua.insertRow();

        const coDiem = daNhapDiem(hv);

        themO(dong, index + 1);

        themO(dong, hv.MaHV);

        themO(dong, hv.TenHocVien);

        themO(dong, hv.MaDK);

        const oDiem = themO(
            dong,
            coDiem ? dinhDangDiem(hv.Diem) : '--'
        );

        oDiem.classList.add('fw-semibold');

        const oNhanXet = themO(
            dong,
            hv.NhanXet || '--'
        );

        oNhanXet.style.minWidth = '200px';

        oNhanXet.style.whiteSpace = 'normal';

        oNhanXet.style.overflowWrap = 'anywhere';

        // Trạng thái nhập điểm
        if (coDiem) {

            themBadge(
                dong,
                'Đã nhập điểm',
                'bg-success'
            );

        } else {

            themBadge(
                dong,
                'Chưa nhập điểm',
                'bg-warning text-dark'
            );
        }

        // Kết quả đánh giá
        if (!coDiem) {

            themBadge(
                dong,
                'Chưa đánh giá',
                'bg-secondary'
            );

        } else if (Number(hv.Diem) >= 5) {

            themBadge(
                dong,
                'Đạt',
                'bg-success'
            );

        } else {

            themBadge(
                dong,
                'Chưa đạt',
                'bg-danger'
            );
        }

        // Thao tác
        const oThaoTac = dong.insertCell();

        const nhomNut = document.createElement('div');

        nhomNut.className = 'd-flex gap-1';

        const btnXem = taoNut(
            'Xem',
            'btn-info',
            () => moModal(hv, 'xem')
        );

        nhomNut.appendChild(btnXem);

        if (duocNhapDiem()) {

            const btnNhap = taoNut(

                coDiem ? 'Cập nhật' : 'Nhập điểm',

                coDiem ? 'btn-warning' : 'btn-success',

                () => moModal(
                    hv,
                    coDiem ? 'sua' : 'nhap'
                )
            );

            nhomNut.appendChild(btnNhap);
        }

        oThaoTac.appendChild(nhomNut);
    });
}


// ==========================================
// 12. TÌM KIẾM VÀ LỌC
// ==========================================

function locDanhSach() {

    if (!lopHienTai) {

        hienThiDongThongBao(
            'Vui lòng chọn lớp học!'
        );

        return;
    }

    const keyword = chuanHoaChuoi(
        document.getElementById(
            'timKiemHocVien'
        ).value
    );

    const trangThai =
        document.getElementById('locTrangThai').value;

    const ds = danhSachHocVien.filter(hv => {

        const noiDung = chuanHoaChuoi(
            [
                hv.MaHV,
                hv.TenHocVien,
                hv.MaDK
            ].join(' ')
        );

        const dungTuKhoa = noiDung.includes(keyword);

        const coDiem = daNhapDiem(hv);

        let dungTrangThai = true;

        if (trangThai === 'dan hap') {

            dungTrangThai = coDiem;

        } else if (trangThai === 'chuanhap') {

            dungTrangThai = !coDiem;

        } else if (trangThai === 'dat') {

            dungTrangThai =
                coDiem && Number(hv.Diem) >= 5;

        } else if (trangThai === 'chuadat') {

            dungTrangThai =
                coDiem && Number(hv.Diem) < 5;
        }

        return dungTuKhoa && dungTrangThai;
    });

    hienThiDanhSach(ds);
}


// ==========================================
// 13. ĐÁNH GIÁ ĐIỂM
// ==========================================

function capNhatDanhGia() {

    const giaTri =
        document.getElementById('formDiem').value;

    const diem = Number(giaTri);

    const danhGia =
        document.getElementById('formDanhGia');

    if (
        giaTri.trim() === '' ||
        !Number.isFinite(diem) ||
        diem < 0 ||
        diem > 10
    ) {

        danhGia.value = 'Chưa đánh giá';

        return;
    }

    danhGia.value = diem >= 5
        ? 'Đạt'
        : 'Chưa đạt';
}

function demKyTu() {

    ganGiaTri(
        'soKyTu',
        document.getElementById(
            'formNhanXet'
        ).value.length
    );
}


// ==========================================
// 14. MỞ MODAL
// ==========================================

function moModal(hv, cheDo) {

    if (dangTai || dangLuu) {
        return;
    }

    if (cheDo !== 'xem' && !duocNhapDiem()) {

        hienThiThongBao(
            'Lớp học chưa được phép nhập điểm!',
            'warning'
        );

        return;
    }

    hocVienDangChon = hv;

    cheDoModal = cheDo;

    formKetQua.reset();

    anLoiForm();

    document.getElementById('formMaHV').value =
        hv.MaHV || '';

    document.getElementById('formTenHV').value =
        hv.TenHocVien || '';

    document.getElementById('formMaDK').value =
        hv.MaDK || '';

    document.getElementById('formTenLop').value =
        lopHienTai.TenLop || '';

    document.getElementById('formDiem').value =
        daNhapDiem(hv) ? hv.Diem : '';

    document.getElementById('formNhanXet').value =
        hv.NhanXet || '';

    const chiXem = cheDo === 'xem';

    document.getElementById('formDiem').readOnly =
        chiXem;

    document.getElementById('formNhanXet').readOnly =
        chiXem;

    const btnLuu =
        document.getElementById('btnLuuKetQua');

    btnLuu.classList.toggle('d-none', chiXem);

    btnLuu.disabled = false;

    if (cheDo === 'xem') {

        ganGiaTri(
            'tieuDeModal',
            'Chi tiết kết quả học tập'
        );

    } else if (cheDo === 'nhap') {

        ganGiaTri(
            'tieuDeModal',
            'Nhập kết quả học tập'
        );

        btnLuu.textContent = 'Lưu kết quả';

    } else {

        ganGiaTri(
            'tieuDeModal',
            'Cập nhật kết quả học tập'
        );

        btnLuu.textContent = 'Lưu thay đổi';
    }

    capNhatDanhGia();

    demKyTu();

    modalKetQua.show();
}


// ==========================================
// 15. LƯU KẾT QUẢ HỌC TẬP
// ==========================================

formKetQua.addEventListener(
    'submit',
    async function(event) {

        event.preventDefault();

        if (
            dangLuu ||
            dangTai ||
            cheDoModal === 'xem' ||
            !hocVienDangChon
        ) {
            return;
        }

        anLoiForm();

        if (!duocNhapDiem()) {

            hienThiLoiForm(
                'Lớp học chưa được phép nhập điểm!'
            );

            return;
        }

        const giaTriDiem =
            document.getElementById('formDiem').value;

        const diem = Number(giaTriDiem);

        const nhanXet =
            document.getElementById('formNhanXet')
                .value.trim();

        // Kiểm tra điểm
        if (
            giaTriDiem.trim() === '' ||
            !Number.isFinite(diem) ||
            diem < 0 ||
            diem > 10
        ) {

            hienThiLoiForm(
                'Vui lòng nhập điểm từ 0 đến 10!'
            );

            return;
        }

        // Kiểm tra số chữ số thập phân
        if (
            Math.abs(
                diem * 100 -
                Math.round(diem * 100)
            ) > 0.000001
        ) {

            hienThiLoiForm(
                'Điểm chỉ được có tối đa 2 chữ số thập phân!'
            );

            return;
        }

        if (nhanXet.length > 500) {

            hienThiLoiForm(
                'Nhận xét không được vượt quá 500 ký tự!'
            );

            return;
        }

        const maDK = hocVienDangChon.MaDK;

        const maLop = lopHienTai.MaLop;

        const xacNhan = confirm(

            'Xác nhận lưu kết quả học tập?\n\n' +

            'Học viên: ' +
            hocVienDangChon.TenHocVien + '\n' +

            'Điểm: ' + diem.toFixed(2) + '\n' +

            'Kết quả: ' +
            (diem >= 5 ? 'Đạt' : 'Chưa đạt')
        );

        if (!xacNhan) {
            return;
        }

        dangLuu = true;

        capNhatTrangThaiTai();

        const btnLuu =
            document.getElementById('btnLuuKetQua');

        const btnDong =
            document.getElementById('btnDongModal');

        btnLuu.disabled = true;

        btnDong.disabled = true;

        document.getElementById('formDiem').readOnly =
            true;

        document.getElementById('formNhanXet').readOnly =
            true;

        btnLuu.textContent = 'Đang lưu...';

        try {

            const data = await goiAPI(

                '/api/gv/ketquahoctap/' +
                encodeURIComponent(maDK),

                {
                    method: 'PUT',

                    headers: {
                        'Content-Type': 'application/json'
                    },

                    body: JSON.stringify({

                        Diem: diem,

                        NhanXet: nhanXet || null

                    })
                }
            );

            dangLuu = false;

            modalKetQua.hide();

            hocVienDangChon = null;

            const daTai = await taiKetQuaTheoLop(maLop);

            if (daTai) {

                hienThiThongBao(
                    data.message ||
                    'Lưu kết quả học tập thành công!'
                );

            } else {

                hienThiThongBao(
                    'Đã lưu kết quả nhưng chưa tải lại được danh sách. Vui lòng làm mới trang.',
                    'warning'
                );
            }

        } catch (error) {

            hienThiLoiForm(error.message);

            console.error(error);

        } finally {

            dangLuu = false;

            capNhatTrangThaiTai();

            btnLuu.disabled = false;

            btnDong.disabled = false;

            document.getElementById('formDiem').readOnly =
                false;

            document.getElementById('formNhanXet').readOnly =
                false;

            btnLuu.textContent =
                cheDoModal === 'sua'
                    ? 'Lưu thay đổi'
                    : 'Lưu kết quả';
        }
    }
);


// Không đóng modal trong lúc đang lưu
modalElement.addEventListener(
    'hide.bs.modal',
    function(event) {

        if (dangLuu) {
            event.preventDefault();
        }
    }
);


// ==========================================
// 16. XỬ LÝ SỰ KIỆN
// ==========================================

chonLop.addEventListener(
    'change',
    async function() {

        if (dangTai || dangLuu) {
            return;
        }

        anThongBao();

        document.getElementById(
            'timKiemHocVien'
        ).value = '';

        document.getElementById(
            'locTrangThai'
        ).value = '';

        await taiKetQuaTheoLop(chonLop.value);
    }
);

document.getElementById('btnLamMoi')
    .addEventListener('click', async function() {

        if (dangTai || dangLuu) {
            return;
        }

        anThongBao();

        await taiDanhSachLop(chonLop.value);
    });

document.getElementById('timKiemHocVien')
    .addEventListener('input', locDanhSach);

document.getElementById('locTrangThai')
    .addEventListener('change', locDanhSach);

document.getElementById('formDiem')
    .addEventListener('input', capNhatDanhGia);

document.getElementById('formNhanXet')
    .addEventListener('input', demKyTu);

window.addEventListener(
    'beforeunload',
    function(event) {

        if (dangLuu) {

            event.preventDefault();

            event.returnValue = '';
        }
    }
);


// ==========================================
// 17. KHỞI TẠO TRANG
// ==========================================

document.addEventListener(
    'DOMContentLoaded',
    async function() {

        thietLapTrang();

        await taiDanhSachLop();
    }
);

window.addEventListener(
    'pageshow',
    async function(event) {

        if (
            event.persisted &&
            !dangTai &&
            !dangLuu
        ) {

            await taiDanhSachLop(chonLop.value);
        }
    }
);
