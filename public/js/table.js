// ==================================================
// ANI ENGLISH CENTER
// PHÂN TRANG BẢNG DỮ LIỆU DÙNG CHUNG
// ==================================================

(function () {

    'use strict';

    const danhSachBang = new Map();

    // ==================================================
    // 1. TẠO NÚT PHÂN TRANG
    // ==================================================

    function taoNut(noiDung, tieuDe, suKien) {

        const li = document.createElement('li');

        li.className = 'page-item';

        const button = document.createElement('button');

        button.type = 'button';
        button.className = 'page-link';
        button.textContent = noiDung;
        button.title = tieuDe;

        button.setAttribute('aria-label', tieuDe);

        button.addEventListener('click', suKien);

        li.appendChild(button);

        return li;

    }


    // ==================================================
    // 2. LẤY CÁC DÒNG DỮ LIỆU
    // ==================================================

    function layDongDuLieu(tbody) {

        return Array.from(tbody.rows).filter(row => {

            // Bỏ qua dòng thông báo tải hoặc dữ liệu trống

            if (row.cells.length <= 1) {
                return false;
            }

            if (row.classList.contains('d-none')) {
                return false;
            }

            if (row.hidden || row.style.display === 'none') {
                return false;
            }

            return true;

        });

    }


    // ==================================================
    // 3. HIỂN THỊ TRANG HIỆN TẠI
    // ==================================================

    function hienThiTrang(trangThai) {

        const cacDong = layDongDuLieu(
            trangThai.tbody
        );

        const tongBanGhi = cacDong.length;

        const tongTrang = Math.max(
            1,
            Math.ceil(
                tongBanGhi / trangThai.soDong
            )
        );

        trangThai.trang = Math.min(
            Math.max(1, trangThai.trang),
            tongTrang
        );

        const batDau =
            (trangThai.trang - 1) * trangThai.soDong;

        const ketThuc = Math.min(
            batDau + trangThai.soDong,
            tongBanGhi
        );

        // Xóa trạng thái phân trang cũ

        Array.from(trangThai.tbody.rows)
            .forEach(row => {

                row.removeAttribute(
                    'data-ani-page-hidden'
                );

            });

        // Ẩn các dòng không thuộc trang hiện tại

        cacDong.forEach((row, index) => {

            if (
                index < batDau ||
                index >= ketThuc
            ) {

                row.setAttribute(
                    'data-ani-page-hidden',
                    'true'
                );

            }

        });

        // Hiển thị thông tin số lượng

        trangThai.thongTin.textContent =

            `Hiển thị ${tongBanGhi ? batDau + 1 : 0}` +

            `–${ketThuc} / ${tongBanGhi} bản ghi`;

        trangThai.khung.hidden =
            tongBanGhi === 0;

        // Tạo lại các nút điều hướng

        trangThai.dieuHuong.replaceChildren();

        function chuyenTrang(trangMoi) {

            trangThai.trang = trangMoi;

            hienThiTrang(trangThai);

        }

        function themNut(
            noiDung,
            tieuDe,
            trangMoi,
            voHieuHoa = false,
            dangChon = false
        ) {

            const nut = taoNut(
                noiDung,
                tieuDe,
                () => chuyenTrang(trangMoi)
            );

            if (voHieuHoa) {

                nut.classList.add('disabled');

                nut.querySelector('button')
                    .disabled = true;

            }

            if (dangChon) {

                nut.classList.add('active');

                nut.querySelector('button')
                    .setAttribute(
                        'aria-current',
                        'page'
                    );

            }

            trangThai.dieuHuong.appendChild(nut);

        }

        // Trang đầu

        themNut(
            '«',
            'Trang đầu',
            1,
            trangThai.trang === 1
        );

        // Trang trước

        themNut(
            '‹',
            'Trang trước',
            trangThai.trang - 1,
            trangThai.trang === 1
        );

        // Các số trang

        const trangDau = Math.max(
            1,
            Math.min(
                trangThai.trang - 2,
                tongTrang - 4
            )
        );

        const trangCuoi = Math.min(
            tongTrang,
            trangDau + 4
        );

        for (
            let i = trangDau;
            i <= trangCuoi;
            i++
        ) {

            themNut(
                String(i),
                `Trang ${i}`,
                i,
                false,
                i === trangThai.trang
            );

        }

        // Trang sau

        themNut(
            '›',
            'Trang sau',
            trangThai.trang + 1,
            trangThai.trang === tongTrang
        );

        // Trang cuối

        themNut(
            '»',
            'Trang cuối',
            tongTrang,
            trangThai.trang === tongTrang
        );

    }


    // ==================================================
    // 4. TẠO GIAO DIỆN PHÂN TRANG
    // ==================================================

    function khoiTaoBang(table) {

        if (danhSachBang.has(table)) {
            return;
        }

        const tbody = table.tBodies[0];

        const khungBang = table.closest(
            '.table-responsive'
        );

        if (!tbody || !khungBang) {
            return;
        }

        // Không áp dụng cho bảng trong modal

        if (table.closest('.modal')) {
            return;
        }

        // Không áp dụng nếu bảng được đánh dấu bỏ qua

        if (table.hasAttribute('data-no-pagination')) {
            return;
        }

        // Chỉ áp dụng cho bảng có tiêu đề

        if (!table.tHead) {
            return;
        }

        // Không áp dụng cho bảng nhập liệu trực tiếp

        if (tbody.querySelector(
            'input, select, textarea, [contenteditable="true"]'
        )) {
            return;
        }

        const khung = document.createElement('div');

        khung.className =
            'pagination-wrapper ani-pagination';

        const khungTrai = document.createElement('div');

        khungTrai.className =
            'ani-pagination-left';

        const pageSize = document.createElement('div');

        pageSize.className = 'page-size';

        const label = document.createElement('span');

        label.textContent = 'Hiển thị';

        const select = document.createElement('select');

        select.className =
            'form-select form-select-sm';

        select.setAttribute(
            'aria-label',
            'Số bản ghi mỗi trang'
        );

        [10, 20, 50].forEach(soLuong => {

            const option =
                document.createElement('option');

            option.value = String(soLuong);

            option.textContent = String(soLuong);

            select.appendChild(option);

        });

        const donVi = document.createElement('span');

        donVi.textContent = 'bản ghi';

        pageSize.append(
            label,
            select,
            donVi
        );

        const thongTin = document.createElement('div');

        thongTin.className = 'pagination-info';

        khungTrai.append(
            pageSize,
            thongTin
        );

        const dieuHuong = document.createElement('ul');

        dieuHuong.className =
            'pagination pagination-sm';

        khung.append(
            khungTrai,
            dieuHuong
        );

        khungBang.after(khung);

        const trangThai = {

            table,
            tbody,
            khung,
            thongTin,
            dieuHuong,

            trang: 1,
            soDong: 10

        };

        danhSachBang.set(
            table,
            trangThai
        );

        select.addEventListener('change', function () {

            trangThai.soDong = Number(select.value);

            trangThai.trang = 1;

            hienThiTrang(trangThai);

        });


        // ==================================================
        // 5. THEO DÕI KHI DỮ LIỆU THAY ĐỔI
        // ==================================================

        const observer = new MutationObserver(() => {

            // Nếu bảng chuyển sang chế độ nhập liệu,
            // tạm ngừng phân trang để tránh ẩn dữ liệu cần lưu.

            if (tbody.querySelector(
                'input, select, textarea, [contenteditable="true"]'
            )) {

                khung.hidden = true;

                Array.from(tbody.rows).forEach(row => {

                    row.removeAttribute(
                        'data-ani-page-hidden'
                    );

                });

                return;

            }

            // Sau khi tìm kiếm hoặc lọc,
            // tự động quay về trang đầu tiên

            trangThai.trang = 1;

            hienThiTrang(trangThai);

        });

        observer.observe(tbody, {

            childList: true,

            subtree: true,

            attributes: true,

            attributeFilter: [
                'class',
                'style',
                'hidden'
            ]

        });

        hienThiTrang(trangThai);

    }


    // ==================================================
    // 6. KHỞI TẠO CÁC BẢNG PHÙ HỢP
    // ==================================================

    function khoiTaoPhanTrang() {

        const cacBang = document.querySelectorAll(
            '.main-content .table-responsive table'
        );

        cacBang.forEach(khoiTaoBang);

    }


    // ==================================================
    // 7. CHẠY KHI TRANG SẴN SÀNG
    // ==================================================

    if (document.readyState === 'loading') {

        document.addEventListener(
            'DOMContentLoaded',
            khoiTaoPhanTrang
        );

    } else {

        khoiTaoPhanTrang();

    }

})();
// ==================================================
// ANI ENGLISH CENTER
// NÂNG CẤP THANH CUỘN VÀ TIÊU ĐỀ BẢNG
// ==================================================

(function () {

    'use strict';

    function nangCapThanhCuon() {

        const cacBang = document.querySelectorAll(
            '.main-content .table-responsive table'
        );

        cacBang.forEach(table => {

            // Không thay đổi bảng trong modal

            if (table.closest('.modal')) {
                return;
            }

            // Bỏ qua bảng được đánh dấu loại trừ

            if (table.hasAttribute('data-no-sticky')) {
                return;
            }

            // Chỉ áp dụng cho bảng có tiêu đề

            if (!table.tHead) {
                return;
            }

            const khungBang = table.closest(
                '.table-responsive'
            );

            if (!khungBang) {
                return;
            }

            // Loại bỏ cơ chế xoay bảng cũ
            // để tránh xung đột với sticky header

            khungBang.classList.remove('scroll-top');

            // Bổ sung giao diện cuộn mới

            khungBang.classList.add(
                'ani-table-scroll'
            );

            table.classList.add(
                'ani-data-table'
            );

        });

    }

    if (document.readyState === 'loading') {

        document.addEventListener(
            'DOMContentLoaded',
            nangCapThanhCuon
        );

    } else {

        nangCapThanhCuon();

    }

})();
// ==================================================
// ANI ENGLISH CENTER
// NÂNG CẤP ICON NÚT THAO TÁC
// ==================================================

(function () {

    'use strict';

    // ==================================================
    // 1. DANH SÁCH ICON THAO TÁC
    // ==================================================

    const danhSachThaoTac = [

        {
            ten: ['Xem', 'Chi tiết', 'Xem chi tiết'],
            icon: 'bi-eye',
            className: 'action-view'
        },

        {
            ten: ['Sửa', 'Chỉnh sửa', 'Cập nhật'],
            icon: 'bi-pencil-square',
            className: 'action-edit'
        },

        {
            ten: ['Xóa'],
            icon: 'bi-trash',
            className: 'action-delete'
        },

        {
            ten: ['In', 'In phiếu thu'],
            icon: 'bi-printer',
            className: 'action-print'
        },

        {
            ten: ['Thu học phí', 'Thu tiền', 'Thanh toán'],
            icon: 'bi-cash-coin',
            className: 'action-payment'
        },

        {
            ten: ['Hủy', 'Hủy đăng ký'],
            icon: 'bi-x-circle',
            className: 'action-delete'
        },

        {
            ten: ['Điểm danh'],
            icon: 'bi-clipboard-check',
            className: 'action-view'
        },

        {
            ten: ['Nhập điểm', 'Nhập kết quả'],
            icon: 'bi-pencil-square',
            className: 'action-edit'
        },

        {
            ten: ['Lịch học', 'Xem lịch học'],
            icon: 'bi-calendar-week',
            className: 'action-view'
        }

    ];


    // ==================================================
    // 2. CHUẨN HÓA TÊN NÚT
    // ==================================================

    function chuanHoa(text) {

        return String(text || '')
            .trim()
            .replace(/\s+/g, ' ')
            .toLowerCase();

    }


    // ==================================================
    // 3. TÌM THAO TÁC PHÙ HỢP
    // ==================================================

    function layThaoTac(tenNut) {

        return danhSachThaoTac.find(item =>

            item.ten.some(ten =>

                chuanHoa(ten) === chuanHoa(tenNut)

            )

        );

    }


    // ==================================================
    // 4. NÂNG CẤP MỘT NÚT THAO TÁC
    // ==================================================

    function nangCapNut(nut) {

        if (nut.dataset.aniActionReady === 'true') {
            return;
        }

        if (nut.hasAttribute('data-no-action-icon')) {
            return;
        }

        // Không thay đổi nút chứa biểu mẫu

        if (nut.querySelector(
            'input, select, textarea'
        )) {
            return;
        }

        const tenNut = nut.textContent
            .trim()
            .replace(/\s+/g, ' ');

        const thaoTac = layThaoTac(tenNut);

        if (!thaoTac) {
            return;
        }

        // Giữ nguyên nội dung chữ để tương thích
        // với các hàm JavaScript nghiệp vụ cũ

        const icon = document.createElement('i');

        icon.className = `bi ${thaoTac.icon}`;

        icon.setAttribute('aria-hidden', 'true');

        const khungChu = document.createElement('span');

        khungChu.className = 'ani-action-label';

        // Giữ lại các phần tử con hiện có

        while (nut.firstChild) {

            khungChu.appendChild(nut.firstChild);

        }

        nut.append(
            icon,
            khungChu
        );

        nut.classList.add(
            'ani-action-btn',
            thaoTac.className
        );

        nut.title = tenNut;

        nut.setAttribute(
            'aria-label',
            tenNut
        );

        nut.dataset.aniActionReady = 'true';

    }


    // ==================================================
    // 5. NÂNG CẤP CÁC NÚT TRONG BẢNG
    // ==================================================

    function nangCapNutTrongBang(table) {

        if (table.closest('.modal')) {
            return;
        }

        if (table.hasAttribute('data-no-action-icons')) {
            return;
        }

        const cacNut = table.querySelectorAll(
            'tbody button, tbody a.btn'
        );

        cacNut.forEach(nangCapNut);

    }


    // ==================================================
    // 6. THEO DÕI DỮ LIỆU TẢI LẠI
    // ==================================================

    function khoiTaoIconThaoTac() {

        const cacBang = document.querySelectorAll(
            '.main-content .table-responsive table'
        );

        cacBang.forEach(table => {

            if (table.closest('.modal')) {
                return;
            }

            nangCapNutTrongBang(table);

            const observer = new MutationObserver(() => {

                nangCapNutTrongBang(table);

            });

            observer.observe(table, {

                childList: true,

                subtree: true

            });

        });

    }


    // ==================================================
    // 7. KHỞI TẠO
    // ==================================================

    if (document.readyState === 'loading') {

        document.addEventListener(
            'DOMContentLoaded',
            khoiTaoIconThaoTac
        );

    } else {

        khoiTaoIconThaoTac();

    }

})();
// ==================================================
// ANI ENGLISH CENTER
// NÂNG CẤP KHU VỰC TÌM KIẾM VÀ BỘ LỌC
// ==================================================

(function () {

    'use strict';

    function nangCapBoLoc() {

        const main = document.querySelector(
            '.main-content'
        );
        if (
            window.location.pathname.endsWith(
                '/hocvien-thongtincanhan.html'
            )
        ) {
            return;
        }

        if (!main) return;

        const cacNut = main.querySelectorAll(
            'button'
        );

        cacNut.forEach(nut => {

            if (nut.closest('.modal, table, .topbar')) {
                return;
            }

            const tenNut = nut.textContent
                .trim()
                .replace(/\s+/g, ' ')
                .toLowerCase();

            if (
                tenNut !== 'tìm kiếm' &&
                tenNut !== 'làm mới' &&
                tenNut !== 'lọc'
            ) {
                return;
            }

            // Thêm icon cho nút

            if (!nut.dataset.aniFilterReady) {

                const icon = document.createElement('i');

                icon.className =
                    tenNut === 'làm mới'
                        ? 'bi bi-arrow-clockwise'
                        : tenNut === 'lọc'
                            ? 'bi bi-funnel'
                            : 'bi bi-search';

                icon.setAttribute(
                    'aria-hidden',
                    'true'
                );

                icon.style.marginRight = '7px';

                icon.style.pointerEvents = 'none';

                nut.prepend(icon);

                nut.classList.add(
                    'ani-filter-button'
                );

                nut.dataset.aniFilterReady = 'true';

            }

            // Tìm khung bộ lọc phù hợp

            let khung = nut.closest(
                '.filter-panel, .filter-area, .search-area'
            );

            if (!khung) {

                let parent = nut.parentElement;

                while (parent && parent !== main) {

                    // Không bao toàn bộ bảng dữ liệu

                    if (parent.querySelector(
                        'table, .modal, .stat-card'
                    )) {
                        break;
                    }

                    const coBoLoc = parent.querySelector(

                        'input[type="text"],' +

                        'input[type="search"],' +

                        'input[type="date"],' +

                        'input:not([type]),' +

                        'select'

                    );

                    if (coBoLoc) {

                        khung = parent;

                        break;

                    }

                    parent = parent.parentElement;

                }

            }

            if (!khung) return;

            if (khung.dataset.aniFilterPanel === 'true') {
                return;
            }

            khung.classList.add(
                'ani-filter-panel'
            );

            khung.dataset.aniFilterPanel = 'true';

            const tieuDe = document.createElement('div');

            tieuDe.className =
                'ani-filter-heading';

            const icon = document.createElement('i');

            icon.className = 'bi bi-funnel';

            icon.setAttribute(
                'aria-hidden',
                'true'
            );

            tieuDe.append(

                icon,

                document.createTextNode(
                    'Tìm kiếm và bộ lọc'
                )

            );

            khung.prepend(tieuDe);

        });

    }

    if (document.readyState === 'loading') {

        document.addEventListener(
            'DOMContentLoaded',
            nangCapBoLoc
        );

    } else {

        nangCapBoLoc();

    }

})();
// ==================================================
// ANI ENGLISH CENTER
// XUẤT DỮ LIỆU EXCEL DÙNG CHUNG
// ==================================================

(function () {

    'use strict';

    let promiseThuVien = null;


    // ==================================================
    // 1. TẢI THƯ VIỆN EXCEL
    // ==================================================

    function taiThuVienExcel() {

        if (window.XLSX) {

            return Promise.resolve(window.XLSX);

        }

        if (promiseThuVien) {

            return promiseThuVien;

        }

        promiseThuVien = new Promise(
            (resolve, reject) => {

                const script =
                    document.createElement('script');

                script.src =
                    '/vendor/xlsx.full.min.js';

                script.onload = function () {

                    if (window.XLSX) {

                        resolve(window.XLSX);

                    } else {

                        script.remove();

                        reject(
                            new Error(
                                'Không tìm thấy thư viện XLSX.'
                            )
                        );

                    }

                };

                script.onerror = function () {

                    script.remove();

                    reject(
                        new Error(
                            'Không tải được thư viện Excel.'
                        )
                    );

                };

                document.head.appendChild(script);

            }
        ).catch(error => {

            promiseThuVien = null;

            throw error;

        });

        return promiseThuVien;

    }


    // ==================================================
    // 2. CHUẨN HÓA VĂN BẢN
    // ==================================================

    function chuanHoa(text) {

        return String(text || '')
            .trim()
            .replace(/\s+/g, ' ')
            .toLowerCase();

    }


    // ==================================================
    // 3. LẤY CÁC CỘT CẦN XUẤT
    // ==================================================

    function layCotDuLieu(table) {

        const hangTieuDe =
            table.tHead?.rows[0];

        if (!hangTieuDe) return [];

        return Array.from(hangTieuDe.cells)

            .map((cell, index) => ({

                index,

                tenCot: cell.textContent.trim()

            }))

            .filter(cot => {

                const ten = chuanHoa(cot.tenCot);

                return (

                    ten !== 'thao tác' &&

                    ten !== 'hành động' &&

                    ten !== 'chức năng' &&

                    ten !== 'chọn' &&

                    ten !== ''

                );

            });

    }


    // ==================================================
    // 4. LẤY CÁC DÒNG DỮ LIỆU
    // ==================================================

    function layDongDuLieu(table) {

        const tbody = table.tBodies[0];

        if (!tbody) return [];

        return Array.from(tbody.rows)

            .filter(row => {

                if (row.cells.length <= 1) {
                    return false;
                }

                if (row.hidden) {
                    return false;
                }

                if (row.classList.contains('d-none')) {
                    return false;
                }

                if (row.style.display === 'none') {
                    return false;
                }

                // Không loại trừ các dòng bị ẩn
                // bởi chức năng phân trang ANI

                if (
                    !row.hasAttribute(
                        'data-ani-page-hidden'
                    ) &&
                    getComputedStyle(row).display === 'none'
                ) {
                    return false;
                }

                return true;

            });

    }


    // ==================================================
    // 5. XỬ LÝ GIÁ TRỊ Ô DỮ LIỆU
    // ==================================================

    function layGiaTri(cell, tenCot) {

        if (!cell) return '';

        const text = cell.innerText
            .trim()
            .replace(/\s+/g, ' ');

        const ten = chuanHoa(tenCot);

        // Giữ nguyên mã và số điện thoại

        if (
            ten.startsWith('mã') ||
            ten.includes('điện thoại') ||
            ten === 'sđt'
        ) {

            return text;

        }

        // Chuyển tiền Việt Nam thành số

        const laCotTien =

            ten.includes('học phí') ||

            ten.includes('số tiền') ||

            ten.includes('đã thu') ||

            ten.includes('chưa thu') ||

            ten.includes('còn lại');

        if (laCotTien) {

            const giaTri = text

                .replace(/VNĐ|VND|₫|đ/gi, '')

                .trim();

            if (
                /^\d+$/.test(giaTri) ||
                /^\d{1,3}(\.\d{3})+$/.test(giaTri)
            ) {

                return Number(
                    giaTri.replace(/\./g, '')
                );

            }

        }

        // Chuyển một số cột định lượng thành số

        const laCotSo =

            ten === 'stt' ||

            ten.includes('sĩ số') ||

            ten.includes('thời lượng') ||

            ten.includes('số lượng');

        if (
            laCotSo &&
            /^\d+$/.test(text)
        ) {

            return Number(text);

        }

        // Các dữ liệu khác giữ dạng văn bản

        return text;

    }


    // ==================================================
    // 6. TẠO TÊN FILE
    // ==================================================

    function taoTenFile(table) {

        const tenTrang =

            window.location.pathname

                .split('/')

                .pop()

                .replace(/\.html$/i, '');

        const ngay = new Intl.DateTimeFormat(

            'en-CA',

            {
                timeZone: 'Asia/Ho_Chi_Minh',
                year: 'numeric',
                month: '2-digit',
                day: '2-digit'
            }

        ).formatToParts(new Date());

        const layPhan = type =>

            ngay.find(
                item => item.type === type
            )?.value || '';

        const ngayXuat =

            `${layPhan('year')}-` +

            `${layPhan('month')}-` +

            `${layPhan('day')}`;

        const thuTu = Array.from(

            document.querySelectorAll(
                '.main-content .ani-data-table'
            )

        ).indexOf(table) + 1;

        return (

            `ANI_${tenTrang}_` +

            `${thuTu}_${ngayXuat}.xlsx`

        );

    }


    // ==================================================
    // 7. THỰC HIỆN XUẤT EXCEL
    // ==================================================

    async function xuatExcel(table, nut) {

        const cacCot = layCotDuLieu(table);

        const cacDong = layDongDuLieu(table);

        if (!cacCot.length || !cacDong.length) {

            alert(
                'Không có dữ liệu để xuất Excel!'
            );

            return;

        }

        if (!confirm(

            `Bạn có muốn xuất ${cacDong.length} ` +

            'bản ghi ra file Excel không?'

        )) {

            return;

        }

        const noiDungCu = nut.innerHTML;

        nut.disabled = true;

        nut.textContent = 'Đang xuất...';

        try {

            const XLSX = await taiThuVienExcel();

            const duLieu = [

                cacCot.map(cot => cot.tenCot),

                ...cacDong.map(row =>

                    cacCot.map(cot =>

                        layGiaTri(

                            row.cells[cot.index],

                            cot.tenCot

                        )

                    )

                )

            ];


            // Tạo bảng tính

            const worksheet =

                XLSX.utils.aoa_to_sheet(duLieu);


            // Điều chỉnh chiều rộng các cột

            worksheet['!cols'] = cacCot.map(

                (cot, index) => {

                    const doDai = Math.max(

                        cot.tenCot.length,

                        ...duLieu.slice(1).map(

                            row =>

                                String(
                                    row[index] ?? ''
                                ).length

                        )

                    );

                    return {

                        wch: Math.min(

                            Math.max(doDai + 4, 12),

                            55

                        )

                    };

                }

            );


            // Bật bộ lọc trong Excel

            worksheet['!autofilter'] = {

                ref: worksheet['!ref']

            };


            // Tạo workbook

            const workbook =

                XLSX.utils.book_new();

            XLSX.utils.book_append_sheet(

                workbook,

                worksheet,

                'Danh sach'

            );


            // Xuất file

            XLSX.writeFile(

                workbook,

                taoTenFile(table)

            );

        } catch (error) {

            console.error(
                'Lỗi xuất Excel:',
                error
            );

            alert(
                'Không thể xuất Excel. ' +
                error.message
            );

        } finally {

            nut.disabled = false;

            nut.innerHTML = noiDungCu;

        }

    }


    // ==================================================
    // 8. TẠO NÚT XUẤT EXCEL
    // ==================================================

    function taoNutExcel(table) {

        if (table.closest('.modal')) {
            return;
        }

        if (table.hasAttribute('data-no-export')) {
            return;
        }

        if (table.hasAttribute('data-no-pagination')) {
            return;
        }

        if (table.dataset.aniExcelReady === 'true') {
            return;
        }

        const tbody = table.tBodies[0];

        if (!tbody || !table.tHead) {
            return;
        }

        // Không xuất bảng nhập liệu

        if (tbody.querySelector(

            'input, select, textarea, ' +

            '[contenteditable="true"]'

        )) {
            return;
        }

        const khungBang = table.closest(
            '.table-responsive'
        );

        if (!khungBang) return;

        const toolbar = document.createElement('div');

        toolbar.className = 'ani-export-toolbar';

        const nut = document.createElement('button');

        nut.type = 'button';

        nut.className =
            'btn btn-outline-success ani-export-btn';

        nut.innerHTML =

            '<i class="bi bi-file-earmark-excel" ' +

            'aria-hidden="true"></i> Xuất Excel';

        nut.addEventListener('click', function () {

            // Kiểm tra lại chế độ nhập liệu
            // trước khi xuất

            if (table.querySelector(

                'tbody input, tbody select, ' +

                'tbody textarea, ' +

                'tbody [contenteditable="true"]'

            )) {

                alert(
                    'Không xuất Excel khi đang nhập liệu!'
                );

                return;

            }

            xuatExcel(table, nut);

        });

        toolbar.appendChild(nut);

        khungBang.before(toolbar);

        table.dataset.aniExcelReady = 'true';

    }


    // ==================================================
    // 9. KHỞI TẠO
    // ==================================================

    function khoiTaoXuatExcel() {

        const tenTrang = window.location.pathname
            .split('/')
            .pop()
            .toLowerCase();

        // Danh sách trang được phép xuất Excel

        const trangDuocXuatExcel = [

            // Nhóm quản lý

            'quanly-hocvien.html',
            'quanly-giangvien.html',
            'quanly-khoahoc.html',
            'quanly-lophoc.html',
            'quanly-dangky.html',
            'quanly-diemdanh.html',
            'quanly-hocphi.html',
            'quanly-ketquahoctap.html',

            // Nhóm nhân viên thu ngân

            'thungan-hocvien.html',
            'thungan-dangky.html',
            'thungan-hocphi.html',
            'thungan-phieuthu.html'

        ];

        if (!trangDuocXuatExcel.includes(tenTrang)) {
            return;
        }

        document.querySelectorAll(
            '.main-content .table-responsive table'
        ).forEach(taoNutExcel);

    }

    if (document.readyState === 'loading') {

        document.addEventListener(

            'DOMContentLoaded',

            khoiTaoXuatExcel

        );

    } else {

        khoiTaoXuatExcel();

    }

})();