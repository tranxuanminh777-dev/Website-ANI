
// ==========================================
// THU VÀ THEO DÕI HỌC PHÍ - ANI
// NHÂN VIÊN THU NGÂN
// ==========================================

let danhSachHocPhi = [];
let danhSachLopHoc = [];
let danhSachChoThu = [];

let modalThuHocPhi;
let modalChiTiet;
let modalThanhCong;

let dangTaiDuLieu = false;
let dangMoForm = false;
let dangLuu = false;
let dangXemChiTiet = false;


// ==========================================
// 1. KHỞI TẠO TRANG
// ==========================================

document.addEventListener('DOMContentLoaded', async function () {

    modalThuHocPhi = new bootstrap.Modal(
        document.getElementById('modalThuHocPhi')
    );

    modalChiTiet = new bootstrap.Modal(
        document.getElementById('modalChiTiet')
    );

    modalThanhCong = new bootstrap.Modal(
        document.getElementById('modalThanhCong')
    );

    // Tìm kiếm

    document.getElementById('btnTimKiem')
        .addEventListener('click', timKiemHocPhi);

    document.getElementById('tuKhoa')
        .addEventListener('input', timKiemHocPhi);

    document.getElementById('tuKhoa')
        .addEventListener('keydown', function (event) {

            if (event.key === 'Enter') {

                event.preventDefault();

                timKiemHocPhi();

            }

        });

    // Bộ lọc

    document.getElementById('locLopHoc')
        .addEventListener('change', timKiemHocPhi);

    document.getElementById('locTrangThai')
        .addEventListener('change', timKiemHocPhi);

    // Làm mới

    document.getElementById('btnLamMoi')
        .addEventListener('click', lamMoiDanhSach);

    // Mở form thu học phí

    document.getElementById('btnThuHocPhi')
        .addEventListener('click', function () {

            moFormThuHocPhi();

        });

    // Chọn đăng ký

    document.getElementById('chonDangKy')
        .addEventListener('change', hienThiThongTinThu);

    // Chọn phương thức

    document.getElementById('phuongThuc')
        .addEventListener('change', function () {

            document.getElementById('xacNhanDaNhanTien')
                .checked = false;

            capNhatNutXacNhan();

        });

    // Xác nhận đã nhận tiền

    document.getElementById('xacNhanDaNhanTien')
        .addEventListener('change', capNhatNutXacNhan);

    // Gửi form thanh toán

    document.getElementById('formThuHocPhi')
        .addEventListener('submit', thuHocPhi);

    // Không đóng modal trong lúc đang lưu

    document.getElementById('modalThuHocPhi')
        .addEventListener('hide.bs.modal', function (event) {

            if (dangLuu) {

                event.preventDefault();

            }

        });

    // Khôi phục menu khi đóng form

    document.getElementById('modalThuHocPhi')
        .addEventListener('hidden.bs.modal', function () {

            kichHoatMenuTheoDoi();

            window.history.replaceState(
                {},
                '',
                'thungan-hocphi.html'
            );

        });

    // Tải dữ liệu ban đầu

    const thanhCong = await taiDuLieu();

    // Mở form nếu truy cập từ menu Thu học phí

    const params = new URLSearchParams(
        window.location.search
    );

    if (thanhCong && params.get('thu') === '1') {

        await moFormThuHocPhi();

    }

});


// ==========================================
// 2. GỌI API
// ==========================================

async function goiAPI(url, options = {}) {

    const response = await fetch(url, {

        method: 'GET',

        cache: 'no-store',

        ...options

    });

    if (response.status === 401) {

        window.location.replace('/login.html');

        throw new Error(
            'Phiên đăng nhập đã hết hạn!'
        );

    }

    if (response.status === 403) {

        throw new Error(
            'Bạn không có quyền thực hiện chức năng này!'
        );

    }

    const data = await response.json()
        .catch(() => null);

    if (!response.ok) {

        const error = new Error(

            data?.message ||

            'Không thể thực hiện yêu cầu!'

        );

        error.status = response.status;

        throw error;

    }

    if (data === null) {

        throw new Error(
            'Dữ liệu trả về không hợp lệ!'
        );

    }

    return data;

}


// ==========================================
// 3. TẢI DỮ LIỆU
// ==========================================

async function taiDuLieu(giuThongBao = false) {

    if (dangTaiDuLieu) return false;

    dangTaiDuLieu = true;

    if (!giuThongBao) {

        anThongBao();

    }

    document.getElementById('btnLamMoi')
        .disabled = true;

    document.getElementById('btnThuHocPhi')
        .disabled = true;

    document.getElementById('bangHocPhi')
        .innerHTML = `

            <tr>
                <td colspan="13"
                    class="text-center text-muted">

                    Đang tải dữ liệu...

                </td>
            </tr>

        `;

    try {

        const [

            hocPhi,

            thongKe,

            lopHoc

        ] = await Promise.all([

            goiAPI('/api/danhsach-hocphi'),

            goiAPI('/api/thongke-hocphi'),

            goiAPI('/api/danhsach-lophoc')

        ]);

        if (
            !Array.isArray(hocPhi) ||
            !Array.isArray(lopHoc) ||
            !thongKe ||
            typeof thongKe !== 'object'
        ) {

            throw new Error(
                'Dữ liệu học phí không hợp lệ!'
            );

        }

        danhSachHocPhi = hocPhi;

        danhSachLopHoc = lopHoc;

        // Sắp xếp theo mã đăng ký

        danhSachHocPhi.sort((a, b) =>

            String(a.MaDK).localeCompare(

                String(b.MaDK),

                'vi',

                { numeric: true }

            )

        );

        hienThiThongKe(thongKe);

        hienThiBoLocLopHoc();

        timKiemHocPhi();

        return true;

    } catch (error) {

        console.error(
            'Lỗi tải học phí:',
            error
        );

        danhSachHocPhi = [];

        danhSachLopHoc = [];

        xoaThongKe();

        document.getElementById('soLuongHienThi')
            .textContent = '0';

        hienThiThongBao(

            giuThongBao

                ? 'Chưa thể cập nhật danh sách. Hãy bấm Làm mới để kiểm tra dữ liệu mới nhất.'

                : error.message,

            'danger'

        );

        document.getElementById('bangHocPhi')
            .innerHTML = `

                <tr>
                    <td colspan="13"
                        class="text-center text-danger">

                        Không thể tải danh sách học phí.

                    </td>
                </tr>

            `;

        return false;

    } finally {

        dangTaiDuLieu = false;

        document.getElementById('btnLamMoi')
            .disabled = false;

        document.getElementById('btnThuHocPhi')
            .disabled = false;

    }

}


// ==========================================
// 4. HIỂN THỊ THỐNG KÊ
// ==========================================

function hienThiThongKe(thongKe) {

    document.getElementById('tongHocPhi')
        .textContent = dinhDangTien(
            thongKe.TongHocPhi
        );

    document.getElementById('tongDaThu')
        .textContent = dinhDangTien(
            thongKe.TongDaThu
        );

    document.getElementById('tongChuaThu')
        .textContent = dinhDangTien(
            thongKe.TongChuaThu
        );

    document.getElementById('tongPhieuThu')
        .textContent = thongKe.TongPhieuThu ?? '--';

    const tongChuaThanhToan =
        danhSachHocPhi.filter(item =>

            item.TrangThai === 'Chưa thanh toán'

        ).length;

    const tongQuaHan =
        danhSachHocPhi.filter(item =>

            layTrangThai(item) === 'Quá hạn'

        ).length;

    document.getElementById('tongChuaThanhToan')
        .textContent = tongChuaThanhToan;

    document.getElementById('tongQuaHan')
        .textContent = tongQuaHan;

}


// ==========================================
// 5. XÁC ĐỊNH TRẠNG THÁI
// ==========================================

function layTrangThai(item) {

    const trangThai = String(
        item.TrangThai ?? ''
    ).trim();

    if (trangThai === 'Đã thanh toán') {

        return 'Đã thanh toán';

    }

    if (trangThai === 'Chưa thanh toán') {

        const han = String(

            item.HanThanhToan || ''

        ).slice(0, 10);

        if (
            /^\d{4}-\d{2}-\d{2}$/.test(han) &&
            han < layNgayHienTai()
        ) {

            return 'Quá hạn';

        }

        return 'Chưa thanh toán';

    }

    return trangThai || 'Không xác định';

}


// ==========================================
// 6. KIỂM TRA ĐĂNG KÝ CÓ THỂ THU
// ==========================================

function coTheThuHocPhi(item) {

    if (!item) return false;

    const tongTien = Number(
        item.TongHocPhi
    );

    const daThu = Number(
        item.SoTienDaThu ?? 0
    );

    return (

        item.TrangThai === 'Chưa thanh toán' &&

        !item.MaPhieuThu &&

        Number.isFinite(tongTien) &&

        tongTien > 0 &&

        daThu === 0

    );

}


// ==========================================
// 7. TÍNH SỐ TIỀN CÒN PHẢI THU
// ==========================================

function tinhConPhaiThu(item) {

    if (
        item.TongHocPhi === null ||
        item.TongHocPhi === undefined
    ) {

        return null;

    }

    const tongTien = Number(
        item.TongHocPhi
    );

    const daThu = Number(
        item.SoTienDaThu ?? 0
    );

    if (
        !Number.isFinite(tongTien) ||
        !Number.isFinite(daThu)
    ) {

        return null;

    }

    return Math.max(

        0,

        tongTien - daThu

    );

}


// ==========================================
// 8. HIỂN THỊ BỘ LỌC LỚP HỌC
// ==========================================

function hienThiBoLocLopHoc() {

    const select =
        document.getElementById('locLopHoc');

    const giaTriCu = select.value;

    select.innerHTML = `

        <option value="">
            Tất cả lớp học
        </option>

    `;

    const danhSach = [...danhSachLopHoc];

    danhSach.sort((a, b) =>

        String(a.MaLop).localeCompare(

            String(b.MaLop),

            'vi',

            { numeric: true }

        )

    );

    danhSach.forEach(lop => {

        const option =
            document.createElement('option');

        option.value = lop.MaLop;

        option.textContent =
            `${lop.MaLop} - ${lop.TenLop}`;

        select.appendChild(option);

    });

    if (
        Array.from(select.options).some(
            option => option.value === giaTriCu
        )
    ) {

        select.value = giaTriCu;

    }

}


// ==========================================
// 9. TÌM KIẾM VÀ LỌC HỌC PHÍ
// ==========================================

function timKiemHocPhi() {

    const tuKhoa = chuanHoaChuoi(

        document.getElementById('tuKhoa').value

    );

    const maLop =
        document.getElementById('locLopHoc').value;

    const trangThai =
        document.getElementById('locTrangThai').value;

    const ketQua = danhSachHocPhi.filter(item => {

        const noiDung = [

            item.MaDK,

            item.MaHV,

            item.TenHocVien,

            item.MaLop,

            item.TenLop,

            item.MaPhieuThu

        ];

        const dungTuKhoa =

            !tuKhoa ||

            noiDung.some(giaTri =>

                chuanHoaChuoi(giaTri)
                    .includes(tuKhoa)

            );

        const dungLop =

            !maLop ||

            item.MaLop === maLop;

        let dungTrangThai = true;

        if (trangThai === 'Chưa thanh toán') {

            dungTrangThai =

                item.TrangThai === 'Chưa thanh toán';

        } else if (trangThai) {

            dungTrangThai =

                layTrangThai(item) === trangThai;

        }

        return (

            dungTuKhoa &&

            dungLop &&

            dungTrangThai

        );

    });

    hienThiDanhSach(ketQua);

}


// ==========================================
// 10. HIỂN THỊ DANH SÁCH HỌC PHÍ
// ==========================================

function hienThiDanhSach(danhSach) {

    const tbody =
        document.getElementById('bangHocPhi');

    tbody.innerHTML = '';

    document.getElementById('soLuongHienThi')
        .textContent = danhSach.length;

    if (danhSach.length === 0) {

        tbody.innerHTML = `

            <tr>
                <td colspan="13"
                    class="text-center text-muted">

                    Không tìm thấy dữ liệu phù hợp.

                </td>
            </tr>

        `;

        return;

    }

    danhSach.forEach((item, index) => {

        const tr = document.createElement('tr');

        themO(tr, index + 1);

        themO(tr, item.MaDK);

        themO(tr, item.MaHV);

        themO(tr, item.TenHocVien);

        themO(tr, item.TenLop);

        themO(
            tr,
            dinhDangTien(item.TongHocPhi)
        );

        themO(
            tr,
            dinhDangTien(item.SoTienDaThu ?? 0)
        );

        const tdConPhaiThu =
            document.createElement('td');

        const conPhaiThu = tinhConPhaiThu(item);

        tdConPhaiThu.textContent =
            dinhDangTien(conPhaiThu);

        if (conPhaiThu > 0) {

            tdConPhaiThu.classList.add(
                'text-danger',
                'fw-bold'
            );

        }

        tr.appendChild(tdConPhaiThu);

        themO(
            tr,
            dinhDangNgay(item.HanThanhToan)
        );

        themO(
            tr,
            dinhDangNgay(item.NgayThanhToan)
        );

        themO(tr, item.PhuongThuc);

        // Trạng thái

        const tdTrangThai =
            document.createElement('td');

        tdTrangThai.appendChild(

            taoNhanTrangThai(
                layTrangThai(item)
            )

        );

        tr.appendChild(tdTrangThai);

        // Thao tác

        const tdThaoTac =
            document.createElement('td');

        tdThaoTac.className = 'cot-thao-tac';

        // Nút xem

        const btnXem =
            document.createElement('button');

        btnXem.type = 'button';

        btnXem.className = 'btn btn-info btn-sm';

        btnXem.textContent = 'Xem';

        btnXem.addEventListener('click', function () {

            xemChiTietHocPhi(item.MaDK);

        });

        tdThaoTac.appendChild(btnXem);

        // Chỉ hiện nút Thu nếu chưa thanh toán

        if (coTheThuHocPhi(item)) {

            const btnThu =
                document.createElement('button');

            btnThu.type = 'button';

            btnThu.className =
                'btn btn-success btn-sm ms-2';

            btnThu.textContent = 'Thu';

            btnThu.addEventListener('click', function () {

                moFormThuHocPhi(item.MaDK);

            });

            tdThaoTac.appendChild(btnThu);

        }

        tr.appendChild(tdThaoTac);

        tbody.appendChild(tr);

    });

}


// ==========================================
// 11. MỞ FORM THU HỌC PHÍ
// ==========================================

async function moFormThuHocPhi(maDK = '') {

    if (
        dangMoForm ||
        dangLuu ||
        dangTaiDuLieu
    ) return;

    dangMoForm = true;

    const btnThuHocPhi =
        document.getElementById('btnThuHocPhi');

    btnThuHocPhi.disabled = true;

    try {

        // Lấy dữ liệu mới nhất trước khi thu

        const data = await goiAPI(
            '/api/danhsach-hocphi'
        );

        if (!Array.isArray(data)) {

            throw new Error(
                'Danh sách học phí không hợp lệ!'
            );

        }

        danhSachChoThu = data.filter(

            coTheThuHocPhi

        );

        danhSachChoThu.sort((a, b) =>

            String(a.MaDK).localeCompare(

                String(b.MaDK),

                'vi',

                { numeric: true }

            )

        );

        if (danhSachChoThu.length === 0) {

            hienThiThongBao(

                'Không còn phiếu đăng ký đủ điều kiện thu học phí.',

                'info'

            );

            return;

        }

        if (
            maDK &&
            !danhSachChoThu.some(
                item => item.MaDK === maDK
            )
        ) {

            await taiDuLieu();

            hienThiThongBao(

                'Phiếu đăng ký này không còn đủ điều kiện thanh toán.',

                'warning'

            );

            return;

        }

        // Đặt lại biểu mẫu

        document.getElementById('formThuHocPhi')
            .reset();

        document.getElementById('maPhieuThu')
            .value = 'Tự động tạo khi lưu';

        document.getElementById('ngayThanhToan')
            .value = layNgayHienTai();

        document.getElementById('thongBaoModal')
            .classList.add('d-none');

        xoaThongTinThu();

        // Hiển thị danh sách đăng ký chưa thanh toán

        const select =
            document.getElementById('chonDangKy');

        select.innerHTML = `

            <option value="">
                -- Chọn phiếu đăng ký --
            </option>

        `;

        danhSachChoThu.forEach(item => {

            const option =
                document.createElement('option');

            option.value = item.MaDK;

            option.textContent =

                `${item.MaDK} - ${item.TenHocVien} - ` +

                `${item.TenLop} - ` +

                `${dinhDangTien(item.TongHocPhi)}`;

            select.appendChild(option);

        });

        if (maDK) {

            select.value = maDK;

        }

        hienThiThongTinThu();

        kichHoatMenuThu();

        modalThuHocPhi.show();

    } catch (error) {

        console.error(
            'Lỗi mở form thu học phí:',
            error
        );

        hienThiThongBao(
            error.message,
            'danger'
        );

    } finally {

        dangMoForm = false;

        btnThuHocPhi.disabled = false;

    }

}


// ==========================================
// 12. HIỂN THỊ THÔNG TIN THU HỌC PHÍ
// ==========================================

function hienThiThongTinThu() {

    const maDK =
        document.getElementById('chonDangKy').value;

    const item = danhSachChoThu.find(

        hocPhi => hocPhi.MaDK === maDK

    );

    document.getElementById('thongBaoModal')
        .classList.add('d-none');

    document.getElementById('xacNhanDaNhanTien')
        .checked = false;

    if (!coTheThuHocPhi(item)) {

        xoaThongTinThu();

        capNhatNutXacNhan();

        return;

    }

    document.getElementById('maHocVien')
        .value = item.MaHV ?? '';

    document.getElementById('tenHocVien')
        .value = item.TenHocVien ?? '';

    document.getElementById('tenLopHoc')
        .value = item.TenLop ?? '';

    document.getElementById('hanThanhToan')
        .value = dinhDangNgay(
            item.HanThanhToan
        );

    document.getElementById('hocPhiPhaiThu')
        .value = dinhDangTien(
            item.TongHocPhi
        );

    document.getElementById('soTienCanThu')
        .textContent = dinhDangTien(
            item.TongHocPhi
        );

    const quaHan =
        layTrangThai(item) === 'Quá hạn';

    document.getElementById('canhBaoQuaHan')
        .classList.toggle('d-none', !quaHan);

    capNhatNutXacNhan();

}


// ==========================================
// 13. XÓA THÔNG TIN THU
// ==========================================

function xoaThongTinThu() {

    const danhSachId = [

        'maHocVien',

        'tenHocVien',

        'tenLopHoc',

        'hanThanhToan',

        'hocPhiPhaiThu'

    ];

    danhSachId.forEach(id => {

        document.getElementById(id).value = '';

    });

    document.getElementById('soTienCanThu')
        .textContent = '0 đ';

    document.getElementById('canhBaoQuaHan')
        .classList.add('d-none');

}


// ==========================================
// 14. KIỂM TRA NÚT XÁC NHẬN
// ==========================================

function capNhatNutXacNhan() {

    const maDK =
        document.getElementById('chonDangKy').value;

    const phuongThuc =
        document.getElementById('phuongThuc').value;

    const daXacNhan =
        document.getElementById('xacNhanDaNhanTien')
            .checked;

    const item = danhSachChoThu.find(

        hocPhi => hocPhi.MaDK === maDK

    );

    const phuongThucHopLe = [

        'Tiền mặt',

        'Chuyển khoản'

    ].includes(phuongThuc);

    document.getElementById('btnXacNhanThu')
        .disabled = !(

            coTheThuHocPhi(item) &&

            phuongThucHopLe &&

            daXacNhan &&

            !dangLuu

        );

}


// ==========================================
// 15. THỰC HIỆN THU HỌC PHÍ
// ==========================================

async function thuHocPhi(event) {

    event.preventDefault();

    if (dangLuu) return;

    const maDK =
        document.getElementById('chonDangKy').value;

    const phuongThuc =
        document.getElementById('phuongThuc').value;

    const daXacNhan =
        document.getElementById('xacNhanDaNhanTien')
            .checked;

    const item = danhSachChoThu.find(

        hocPhi => hocPhi.MaDK === maDK

    );

    if (!coTheThuHocPhi(item)) {

        hienThiThongBaoModal(

            'Vui lòng chọn phiếu đăng ký đủ điều kiện thanh toán!'

        );

        return;

    }

    if (
        !['Tiền mặt', 'Chuyển khoản']
            .includes(phuongThuc)
    ) {

        hienThiThongBaoModal(

            'Vui lòng chọn phương thức thanh toán!'

        );

        return;

    }

    if (!daXacNhan) {

        hienThiThongBaoModal(

            'Bạn chưa xác nhận đã nhận đủ học phí!'

        );

        return;

    }

    // Chỉ gửi hai trường được Backend cho phép

    const duLieu = {

        MaDK: maDK,

        PhuongThuc: phuongThuc

    };

    dangLuu = true;

    khoaFormThu(true);

    document.getElementById('thongBaoModal')
        .classList.add('d-none');

    let ketQua;

    try {

        // Gửi yêu cầu thanh toán đến Backend

        ketQua = await goiAPI('/api/hocphi', {

            method: 'POST',

            headers: {

                'Content-Type': 'application/json'

            },

            body: JSON.stringify(duLieu)

        });

    } catch (error) {

        console.error(
            'Lỗi thu học phí:',
            error
        );

        // Không tự động gửi lại yêu cầu thanh toán

        danhSachChoThu = danhSachChoThu.filter(

            hocPhi => hocPhi.MaDK !== maDK

        );

        const select =
            document.getElementById('chonDangKy');

        const option = Array.from(select.options)
            .find(option => option.value === maDK);

        if (option) {

            option.remove();

        }

        select.value = '';

        hienThiThongTinThu();

        hienThiThongBaoModal(

            error.message +

            ' Hãy đóng biểu mẫu và kiểm tra lại trạng thái ' +

            'thanh toán trước khi thực hiện lại.'

        );

        dangLuu = false;

        khoaFormThu(false);

        await taiDuLieu(true);

        return;

    }

    // Backend đã trả về kết quả thành công

    dangLuu = false;

    khoaFormThu(false);

    const phieuThu = ketQua?.phieuThu;

    // Không cho sử dụng lại đăng ký vừa thanh toán

    danhSachChoThu = danhSachChoThu.filter(

        hocPhi => hocPhi.MaDK !== maDK

    );

    document.getElementById('chonDangKy')
        .value = '';

    capNhatNutXacNhan();

    // Đóng form trước khi mở modal kết quả

    const modalElement =
        document.getElementById('modalThuHocPhi');

    const choDongModal = new Promise(resolve => {

        modalElement.addEventListener(

            'hidden.bs.modal',

            resolve,

            { once: true }

        );

    });

    modalThuHocPhi.hide();

    await choDongModal;

    // Hiển thị kết quả phiếu thu

    if (phieuThu && phieuThu.MaPhieuThu) {

        hienThiPhieuThuMoi(phieuThu);

        modalThanhCong.show();

        hienThiThongBao(

            `Thu học phí thành công! Mã phiếu thu: ${phieuThu.MaPhieuThu}`,

            'success'

        );

    } else {

        hienThiThongBao(

            'Máy chủ đã báo thành công. Hãy kiểm tra lại danh sách học phí và phiếu thu.',

            'success'

        );

    }

    // Cập nhật lại danh sách và thống kê

    await taiDuLieu(true);

}


// ==========================================
// 16. KHÓA FORM TRONG LÚC LƯU
// ==========================================

function khoaFormThu(trangThai) {

    const danhSachId = [

        'chonDangKy',

        'phuongThuc',

        'xacNhanDaNhanTien',

        'btnDongModal',

        'btnHuyThu'

    ];

    danhSachId.forEach(id => {

        document.getElementById(id)
            .disabled = trangThai;

    });

    const btn =
        document.getElementById('btnXacNhanThu');

    btn.textContent = trangThai

        ? 'Đang xử lý...'

        : 'Xác nhận thu học phí';

    if (trangThai) {

        btn.disabled = true;

    } else {

        capNhatNutXacNhan();

    }

}


// ==========================================
// 17. HIỂN THỊ PHIẾU THU VỪA TẠO
// ==========================================

function hienThiPhieuThuMoi(phieuThu) {

    const tbody =
        document.getElementById('bangPhieuThuMoi');

    tbody.innerHTML = '';

    themDongChiTiet(
        tbody,
        'Mã phiếu thu',
        phieuThu.MaPhieuThu
    );

    themDongChiTiet(
        tbody,
        'Mã đăng ký',
        phieuThu.MaDK
    );

    themDongChiTiet(
        tbody,
        'Mã học viên',
        phieuThu.MaHV
    );

    themDongChiTiet(
        tbody,
        'Họ và tên học viên',
        phieuThu.TenHocVien
    );

    themDongChiTiet(
        tbody,
        'Lớp học',
        phieuThu.TenLop
    );

    themDongChiTiet(
        tbody,
        'Ngày thanh toán',
        dinhDangNgay(
            phieuThu.NgayThanhToan
        )
    );

    themDongChiTiet(
        tbody,
        'Số tiền đã thu',
        dinhDangTien(
            phieuThu.SoTien
        )
    );

    themDongChiTiet(
        tbody,
        'Phương thức thanh toán',
        phieuThu.PhuongThuc
    );

    themDongChiTiet(
        tbody,
        'Nhân viên thu ngân',
        phieuThu.TenNhanVien || phieuThu.MaNV
    );

    themDongChiTiet(
        tbody,
        'Trạng thái',
        taoNhanTrangThai('Đã thanh toán')
    );

}


// ==========================================
// 18. XEM CHI TIẾT HỌC PHÍ
// ==========================================

async function xemChiTietHocPhi(maDK) {

    if (dangXemChiTiet) return;

    dangXemChiTiet = true;

    const tbody =
        document.getElementById('bangChiTiet');

    const thongBaoChiTiet =
        document.getElementById('thongBaoChiTiet');

    thongBaoChiTiet.classList.add('d-none');

    tbody.innerHTML = `

        <tr>
            <td class="text-center text-muted">

                Đang tải thông tin...

            </td>
        </tr>

    `;

    modalChiTiet.show();

    try {

        const data = await goiAPI(
            '/api/danhsach-hocphi'
        );

        if (!Array.isArray(data)) {

            throw new Error(
                'Dữ liệu học phí không hợp lệ!'
            );

        }

        const item = data.find(

            hocPhi => hocPhi.MaDK === maDK

        );

        if (!item) {

            throw new Error(
                'Không tìm thấy phiếu đăng ký!'
            );

        }

        tbody.innerHTML = '';

        themDongChiTiet(
            tbody,
            'Mã đăng ký',
            item.MaDK
        );

        themDongChiTiet(
            tbody,
            'Mã học viên',
            item.MaHV
        );

        themDongChiTiet(
            tbody,
            'Họ và tên',
            item.TenHocVien
        );

        themDongChiTiet(
            tbody,
            'Mã lớp học',
            item.MaLop
        );

        themDongChiTiet(
            tbody,
            'Tên lớp học',
            item.TenLop
        );

        themDongChiTiet(
            tbody,
            'Tổng học phí',
            dinhDangTien(
                item.TongHocPhi
            )
        );

        themDongChiTiet(
            tbody,
            'Số tiền đã thu',
            dinhDangTien(
                item.SoTienDaThu ?? 0
            )
        );

        themDongChiTiet(
            tbody,
            'Còn phải thu',
            dinhDangTien(
                tinhConPhaiThu(item)
            )
        );

        themDongChiTiet(
            tbody,
            'Hạn thanh toán',
            dinhDangNgay(
                item.HanThanhToan
            )
        );

        themDongChiTiet(
            tbody,
            'Trạng thái',
            taoNhanTrangThai(
                layTrangThai(item)
            )
        );

        themDongChiTiet(
            tbody,
            'Mã phiếu thu',
            item.MaPhieuThu
        );

        themDongChiTiet(
            tbody,
            'Ngày thanh toán',
            dinhDangNgay(
                item.NgayThanhToan
            )
        );

        themDongChiTiet(
            tbody,
            'Phương thức thanh toán',
            item.PhuongThuc
        );

        themDongChiTiet(
            tbody,
            'Nhân viên thu ngân',
            item.TenNhanVien
        );

    } catch (error) {

        tbody.innerHTML = '';

        thongBaoChiTiet.textContent =
            error.message;

        thongBaoChiTiet.classList.remove('d-none');

    } finally {

        dangXemChiTiet = false;

    }

}


// ==========================================
// 19. TẠO NHÃN TRẠNG THÁI
// ==========================================

function taoNhanTrangThai(trangThai) {

    const badge =
        document.createElement('span');

    badge.className = 'badge';

    if (trangThai === 'Đã thanh toán') {

        badge.classList.add('bg-success');

    } else if (trangThai === 'Chưa thanh toán') {

        badge.classList.add(
            'bg-warning',
            'text-dark'
        );

    } else if (trangThai === 'Quá hạn') {

        badge.classList.add('bg-danger');

    } else {

        badge.classList.add('bg-secondary');

    }

    badge.textContent = trangThai;

    return badge;

}


// ==========================================
// 20. LÀM MỚI DANH SÁCH
// ==========================================

async function lamMoiDanhSach() {

    document.getElementById('tuKhoa')
        .value = '';

    document.getElementById('locLopHoc')
        .value = '';

    document.getElementById('locTrangThai')
        .value = '';

    await taiDuLieu();

}


// ==========================================
// 21. KÍCH HOẠT MENU
// ==========================================

function kichHoatMenuThu() {

    document.getElementById('menuThuHocPhi')
        .classList.add('active');

    document.getElementById('menuTheoDoiHocPhi')
        .classList.remove('active');

}


function kichHoatMenuTheoDoi() {

    document.getElementById('menuThuHocPhi')
        .classList.remove('active');

    document.getElementById('menuTheoDoiHocPhi')
        .classList.add('active');

}


// ==========================================
// 22. LẤY NGÀY HIỆN TẠI
// ==========================================

function layNgayHienTai() {

    const parts = new Intl.DateTimeFormat(

        'en-GB',

        {

            timeZone: 'Asia/Ho_Chi_Minh',

            year: 'numeric',

            month: '2-digit',

            day: '2-digit'

        }

    ).formatToParts(new Date());

    const nam = parts.find(
        item => item.type === 'year'
    ).value;

    const thang = parts.find(
        item => item.type === 'month'
    ).value;

    const ngay = parts.find(
        item => item.type === 'day'
    ).value;

    return `${nam}-${thang}-${ngay}`;

}


// ==========================================
// 23. CHUẨN HÓA CHUỖI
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
// 24. ĐỊNH DẠNG TIỀN
// ==========================================

function dinhDangTien(giaTri) {

    if (
        giaTri === null ||
        giaTri === undefined ||
        giaTri === ''
    ) {

        return '—';

    }

    const soTien = Number(giaTri);

    if (!Number.isFinite(soTien)) {

        return '—';

    }

    return soTien.toLocaleString('vi-VN') + ' đ';

}


// ==========================================
// 25. ĐỊNH DẠNG NGÀY
// ==========================================

function dinhDangNgay(giaTri) {

    if (!giaTri) return '—';

    const [nam, thang, ngay] =

        String(giaTri).slice(0, 10).split('-');

    if (!nam || !thang || !ngay) {

        return '—';

    }

    return `${ngay}/${thang}/${nam}`;

}


// ==========================================
// 26. HIỂN THỊ GIÁ TRỊ
// ==========================================

function hienThiGiaTri(giaTri) {

    if (
        giaTri === null ||
        giaTri === undefined ||
        giaTri === ''
    ) {

        return '—';

    }

    return giaTri;

}


// ==========================================
// 27. TẠO Ô DỮ LIỆU
// ==========================================

function themO(tr, giaTri) {

    const td = document.createElement('td');

    td.textContent =
        hienThiGiaTri(giaTri);

    tr.appendChild(td);

}


// ==========================================
// 28. TẠO DÒNG CHI TIẾT
// ==========================================

function themDongChiTiet(tbody, tenTruong, giaTri) {

    const tr = document.createElement('tr');

    const th = document.createElement('th');

    th.style.width = '40%';

    th.className = 'table-light';

    th.textContent = tenTruong;

    const td = document.createElement('td');

    if (giaTri instanceof HTMLElement) {

        td.appendChild(giaTri);

    } else {

        td.textContent =
            hienThiGiaTri(giaTri);

    }

    tr.appendChild(th);

    tr.appendChild(td);

    tbody.appendChild(tr);

}


// ==========================================
// 29. XÓA THỐNG KÊ KHI LỖI
// ==========================================

function xoaThongKe() {

    const danhSachId = [

        'tongHocPhi',

        'tongDaThu',

        'tongChuaThu',

        'tongPhieuThu',

        'tongChuaThanhToan',

        'tongQuaHan'

    ];

    danhSachId.forEach(id => {

        document.getElementById(id)
            .textContent = '--';

    });

}


// ==========================================
// 30. HIỂN THỊ THÔNG BÁO
// ==========================================

function hienThiThongBao(noiDung, loai = 'danger') {

    const thongBao =
        document.getElementById('thongBao');

    thongBao.className = `alert alert-${loai}`;

    thongBao.textContent = noiDung;

}


function anThongBao() {

    document.getElementById('thongBao')
        .classList.add('d-none');

}


function hienThiThongBaoModal(noiDung) {

    const thongBao =
        document.getElementById('thongBaoModal');

    thongBao.textContent = noiDung;

    thongBao.classList.remove('d-none');

}


// ==========================================
// 31. CẬP NHẬT KHI QUAY LẠI TRANG
// ==========================================

window.addEventListener('pageshow', function (event) {

    if (event.persisted && !dangLuu) {

        taiDuLieu();

    }

});
