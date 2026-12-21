// ==================================================
// ANI ENGLISH CENTER
// QUẢN LÝ GIAO DIỆN DÙNG CHUNG
// ==================================================

(function () {

    'use strict';

    // ==================================================
    // 1. KHAI BÁO ICON CHO MENU
    // ==================================================

    const danhSachIcon = [

        ['Tổng quan', 'bi-grid-1x2'],
        ['Thông tin cá nhân', 'bi-person-circle'],

        ['Quản lý học viên', 'bi-people'],
        ['Tra cứu học viên', 'bi-person-search'],
        ['Danh sách học viên', 'bi-people'],

        ['Quản lý giảng viên', 'bi-person-video3'],

        ['Quản lý khóa học', 'bi-book'],
        ['Tra cứu khóa học', 'bi-book'],

        ['Quản lý lớp học', 'bi-mortarboard'],
        ['Tra cứu lớp học', 'bi-mortarboard'],
        ['Lớp học của tôi', 'bi-mortarboard'],
        ['Lớp học phụ trách', 'bi-mortarboard'],

        ['Quản lý lịch học', 'bi-calendar-week'],
        ['Lịch học', 'bi-calendar-week'],
        ['Lịch giảng dạy', 'bi-calendar-week'],

        ['Đăng ký học', 'bi-file-earmark-plus'],
        ['Danh sách đăng ký', 'bi-clipboard-data'],
        ['Quản lý đăng ký', 'bi-clipboard-data'],
        ['Tra cứu đăng ký', 'bi-search'],

        ['Điểm danh học viên', 'bi-person-check'],
        ['Theo dõi điểm danh', 'bi-clipboard-check'],
        ['Quản lý điểm danh', 'bi-clipboard-check'],

        ['Thu học phí', 'bi-cash-coin'],
        ['Theo dõi học phí', 'bi-wallet2'],
        ['Quản lý học phí', 'bi-wallet2'],

        ['Quản lý phiếu thu', 'bi-receipt'],
        ['Lịch sử thanh toán', 'bi-clock-history'],

        ['Nhập kết quả học tập', 'bi-pencil-square'],
        ['Theo dõi kết quả học tập', 'bi-bar-chart'],
        ['Quản lý kết quả học tập', 'bi-bar-chart'],
        ['Kết quả học tập', 'bi-bar-chart'],

        ['Đăng xuất', 'bi-box-arrow-right']

    ];


    // ==================================================
    // 2. TẢI BOOTSTRAP ICONS
    // ==================================================

    function taiBootstrapIcons() {

        if (document.getElementById('aniBootstrapIcons')) {
            return;
        }

        const link = document.createElement('link');

        link.id = 'aniBootstrapIcons';
        link.rel = 'stylesheet';

        link.href =
            'https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.3/font/bootstrap-icons.min.css';

        document.head.appendChild(link);

    }


    // ==================================================
    // 3. LẤY ICON THEO TÊN MENU
    // ==================================================

    function layIcon(tenMenu) {

        const ketQua = danhSachIcon.find(
            item => item[0] === tenMenu
        );

        return ketQua
            ? ketQua[1]
            : 'bi-circle';

    }


    // ==================================================
    // 4. TỰ ĐỘNG THÊM ICON VÀO SIDEBAR
    // ==================================================

    function nangCapMenu(sidebar) {

        const cacMenu = sidebar.querySelectorAll(
            'a.menu-item'
        );

        cacMenu.forEach(menu => {

            if (menu.dataset.aniEnhanced === 'true') {
                return;
            }

            const tenMenu = menu.textContent
                .trim()
                .replace(/\s+/g, ' ');

            const icon = document.createElement('i');

            icon.className = `bi ${layIcon(tenMenu)}`;

            icon.setAttribute('aria-hidden', 'true');

            const text = document.createElement('span');

            text.className = 'menu-text';

            text.textContent = tenMenu;

            menu.replaceChildren(icon, text);

            menu.title = tenMenu;

            menu.setAttribute('aria-label', tenMenu);

            menu.dataset.aniEnhanced = 'true';

            if (menu.classList.contains('active')) {

                menu.setAttribute('aria-current', 'page');

            }

        });

    }


    // ==================================================
    // 5. XÁC ĐỊNH NHÓM CHỨC NĂNG
    // ==================================================

    function layNhomMenu(tenMenu, vaiTro) {

        if (tenMenu === 'Đăng xuất') {
            return '';
        }

        if (
            tenMenu === 'Tổng quan' ||
            tenMenu === 'Thông tin cá nhân'
        ) {
            return 'TỔNG QUAN';
        }

        if (vaiTro.includes('HỌC VIÊN')) {

            if (
                tenMenu.includes('học phí') ||
                tenMenu.includes('thanh toán')
            ) {
                return 'TÀI CHÍNH';
            }

            return 'HỌC TẬP';

        }

        if (vaiTro.includes('TƯ VẤN')) {

            if (tenMenu.includes('đăng ký') ||
                tenMenu === 'Đăng ký học') {

                return 'ĐĂNG KÝ';

            }

            return 'QUẢN LÝ HỌC VIÊN';

        }

        if (vaiTro.includes('THU NGÂN')) {

            if (tenMenu.startsWith('Tra cứu')) {

                return 'TRA CỨU';

            }

            return 'TÀI CHÍNH';

        }

        if (vaiTro.includes('GIẢNG VIÊN')) {

            if (
                tenMenu.toLowerCase().includes('điểm danh') ||
                tenMenu.includes('kết quả')
            ) {
                return 'ĐIỂM DANH VÀ KẾT QUẢ';
            }

            return 'GIẢNG DẠY';

        }

        if (vaiTro.includes('QUẢN LÝ')) {

            if (
                tenMenu.includes('đăng ký') ||
                tenMenu.includes('điểm danh') ||
                tenMenu.includes('học phí') ||
                tenMenu.includes('kết quả')
            ) {
                return 'NGHIỆP VỤ';
            }

            return 'QUẢN LÝ ĐÀO TẠO';

        }

        return 'CHỨC NĂNG';

    }


    // ==================================================
    // 6. CHIA NHÓM MENU
    // ==================================================

    function chiaNhomMenu(sidebar) {

        const heading = sidebar.querySelector(
            '.sidebar-heading'
        );

        const vaiTro = heading
            ? heading.textContent.trim().toUpperCase()
            : '';

        let nhomTruoc = '';

        sidebar.querySelectorAll('a.menu-item')
            .forEach(menu => {

                const tenMenu = menu.querySelector(
                    '.menu-text'
                )?.textContent.trim() || '';

                const nhom = layNhomMenu(
                    tenMenu,
                    vaiTro
                );

                if (!nhom || nhom === nhomTruoc) {
                    return;
                }

                const tieuDe = document.createElement('div');

                tieuDe.className = 'menu-group-title';

                tieuDe.textContent = nhom;

                menu.before(tieuDe);

                nhomTruoc = nhom;

            });

    }


    // ==================================================
    // 7. THU GỌN VÀ MỞ RỘNG SIDEBAR
    // ==================================================

    function taoNutThuGon(sidebar) {

        const topbar = document.querySelector('.topbar');

        if (!topbar) return;

        if (document.getElementById('btnToggleSidebar')) {
            return;
        }

        let tieuDe = topbar.querySelector('h4');

        // Tự động tạo tiêu đề nếu Topbar chưa có
        if (!tieuDe) {

            const menuDangChon = sidebar.querySelector(
                '.menu-item.active'
            );

            tieuDe = document.createElement('h4');

            tieuDe.textContent = menuDangChon
                ? menuDangChon.textContent.trim()
                : document.title.split(' - ')[0].trim();

            tieuDe.className = 'mb-0';

            topbar.prepend(tieuDe);

        }

        if (!sidebar.id) {
            sidebar.id = 'aniSidebar';
        }

        const khungTrai = document.createElement('div');

        khungTrai.className = 'topbar-left';

        const nut = document.createElement('button');

        nut.type = 'button';

        nut.id = 'btnToggleSidebar';

        nut.className = 'sidebar-toggle';

        nut.setAttribute('aria-controls', sidebar.id);

        nut.innerHTML = '<i class="bi bi-list" aria-hidden="true"></i>';

        tieuDe.before(khungTrai);

        khungTrai.appendChild(nut);

        khungTrai.appendChild(tieuDe);


        function capNhatNut() {

            const thuGon = document.body.classList
                .contains('sidebar-collapsed');

            const manHinhNho = window.matchMedia(
                '(max-width: 767.98px)'
            ).matches;

            const dangMo = manHinhNho
                ? document.body.classList.contains(
                    'sidebar-mobile-open'
                )
                : !thuGon;

            nut.title = dangMo
                ? 'Thu gọn menu'
                : 'Mở rộng menu';

            nut.setAttribute('aria-label', nut.title);

            nut.setAttribute(
                'aria-expanded',
                String(dangMo)
            );

        }


        // Khôi phục trạng thái Sidebar đã lưu

        try {

            const trangThai = localStorage.getItem(
                'aniSidebarCollapsed'
            );

            if (trangThai === 'true') {

                document.body.classList.add(
                    'sidebar-collapsed'
                );

            }

        } catch (error) {

            console.warn(
                'Không thể đọc trạng thái Sidebar.'
            );

        }


        // Sự kiện nhấn nút

        nut.addEventListener('click', function () {

            const manHinhNho = window.matchMedia(
                '(max-width: 767.98px)'
            ).matches;

            if (manHinhNho) {

                document.body.classList.toggle(
                    'sidebar-mobile-open'
                );

            } else {

                const thuGon = document.body.classList
                    .toggle('sidebar-collapsed');

                try {

                    localStorage.setItem(
                        'aniSidebarCollapsed',
                        String(thuGon)
                    );

                } catch (error) {

                    console.warn(
                        'Không thể lưu trạng thái Sidebar.'
                    );

                }

            }

            capNhatNut();

        });


        window.addEventListener('resize', capNhatNut);

        capNhatNut();

    }


    // ==================================================
    // 8. KHỞI TẠO GIAO DIỆN
    // ==================================================

    function khoiTaoGiaoDien() {

        const sidebar = document.querySelector('.sidebar');

        // Không áp dụng cho trang đăng nhập

        if (!sidebar) return;

        if (sidebar.dataset.layoutReady === 'true') {
            return;
        }

        taiBootstrapIcons();

        nangCapMenu(sidebar);

        chiaNhomMenu(sidebar);

        taoNutThuGon(sidebar);

        sidebar.dataset.layoutReady = 'true';

        document.body.classList.add('ani-layout-ready');

    }


    // ==================================================
    // 9. CHẠY KHI TRANG ĐÃ SẴN SÀNG
    // ==================================================

    if (document.readyState === 'loading') {

        document.addEventListener(
            'DOMContentLoaded',
            khoiTaoGiaoDien
        );

    } else {

        khoiTaoGiaoDien();

    }

})();
// ==================================================
// ANI ENGLISH CENTER
// NÂNG CẤP TOPBAR DÙNG CHUNG
// ==================================================

(function () {

    'use strict';

    // ==================================================
    // 1. XÁC ĐỊNH TRANG TỔNG QUAN THEO VAI TRÒ
    // ==================================================

    function layTrangChu() {

        const tenTrang = window.location.pathname
            .split('/')
            .pop()
            .toLowerCase();

        if (tenTrang.startsWith('quanly')) {
            return 'quanly.html';
        }

        if (tenTrang.startsWith('tuvan')) {
            return 'tuvan.html';
        }

        if (tenTrang.startsWith('thungan')) {
            return 'thungan.html';
        }

        if (tenTrang.startsWith('giangvien')) {
            return 'giangvien.html';
        }

        if (tenTrang.startsWith('hocvien')) {
            return 'hocvien.html';
        }

        return '';

    }


    // ==================================================
    // 2. TẠO ICON
    // ==================================================

    function taoIcon(tenIcon) {

        const icon = document.createElement('i');

        icon.className = `bi ${tenIcon}`;

        icon.setAttribute('aria-hidden', 'true');

        return icon;

    }


    // ==================================================
    // 3. TẠO BREADCRUMB
    // ==================================================

    function taoBreadcrumb(topbar) {

        const khungTrai = topbar.querySelector(
            '.topbar-left'
        );

        const tieuDe = topbar.querySelector('h4');

        if (!khungTrai || !tieuDe) return;

        if (topbar.querySelector('.ani-breadcrumb')) {
            return;
        }

        const khungTieuDe = document.createElement('div');

        khungTieuDe.className = 'topbar-title';

        const breadcrumb = document.createElement('nav');

        breadcrumb.className = 'ani-breadcrumb';

        breadcrumb.setAttribute(
            'aria-label',
            'Đường dẫn trang'
        );

        const trangChu = document.createElement('a');

        trangChu.href = layTrangChu();

        trangChu.appendChild(
            taoIcon('bi-house-door')
        );

        trangChu.appendChild(
            document.createTextNode(' Trang chủ')
        );

        const dauPhanCach = taoIcon(
            'bi-chevron-right'
        );

        dauPhanCach.classList.add(
            'breadcrumb-separator'
        );

        const trangHienTai = document.createElement('span');

        trangHienTai.className = 'breadcrumb-current';

        trangHienTai.setAttribute(
            'aria-current',
            'page'
        );

        function capNhatBreadcrumb() {

            const menuDangChon = document.querySelector(
                '.sidebar .menu-item.active .menu-text'
            );

            trangHienTai.textContent = menuDangChon
                ? menuDangChon.textContent.trim()
                : tieuDe.textContent.trim();

        }

        breadcrumb.append(
            trangChu,
            dauPhanCach,
            trangHienTai
        );

        tieuDe.before(khungTieuDe);

        khungTieuDe.append(
            tieuDe,
            breadcrumb
        );

        capNhatBreadcrumb();

        // Theo dõi khi trang thay đổi menu đang chọn

        const sidebar = document.querySelector('.sidebar');

        if (sidebar) {

            const observer = new MutationObserver(
                capNhatBreadcrumb
            );

            observer.observe(sidebar, {
                attributes: true,
                subtree: true,
                childList: true,
                attributeFilter: ['class']
            });

        }

    }


    // ==================================================
    // 4. TẠO CHỮ CÁI CHO AVATAR
    // ==================================================

    function layChuCaiAvatar(hoTen) {

        const cacTu = hoTen
            .trim()
            .split(/\s+/)
            .filter(Boolean);

        if (cacTu.length === 0) {
            return 'ANI';
        }

        if (cacTu.length === 1) {

            return cacTu[0]
                .slice(0, 2)
                .toUpperCase();

        }

        return cacTu
            .slice(-2)
            .map(tu => tu.charAt(0))
            .join('')
            .toUpperCase();

    }


    // ==================================================
    // 5. TẠO MỤC TRONG MENU TÀI KHOẢN
    // ==================================================

    function taoMucTaiKhoan(
        tenMuc,
        tenIcon,
        classBoSung = ''
    ) {

        const nut = document.createElement('button');

        nut.type = 'button';

        nut.className =
            `ani-account-item ${classBoSung}`;

        nut.appendChild(
            taoIcon(tenIcon)
        );

        nut.appendChild(
            document.createTextNode(tenMuc)
        );

        return nut;

    }


    // ==================================================
    // 6. NÂNG CẤP THÔNG TIN TÀI KHOẢN
    // ==================================================

    function taoTaiKhoan(topbar) {

        const userName = document.getElementById(
            'userName'
        );

        const userRole = document.getElementById(
            'userRole'
        );

        if (!userName || !userRole) return;

        if (document.getElementById('aniAccount')) {
            return;
        }

        const khungCu = userName.parentElement;

        // Chỉ xử lý đúng cấu trúc Topbar cũ

        if (
            !khungCu ||
            khungCu.parentElement !== topbar ||
            !khungCu.contains(userRole)
        ) {
            return;
        }

        const khungPhai = document.createElement('div');

        khungPhai.className = 'topbar-right';

        const taiKhoan = document.createElement('div');

        taiKhoan.id = 'aniAccount';

        taiKhoan.className = 'ani-account';


        // ------------------------------------------
        // Nút mở menu tài khoản
        // ------------------------------------------

        const nutTaiKhoan = document.createElement('button');

        nutTaiKhoan.type = 'button';

        nutTaiKhoan.id = 'btnTaiKhoan';

        nutTaiKhoan.className = 'user-account';

        nutTaiKhoan.setAttribute(
            'aria-expanded',
            'false'
        );

        nutTaiKhoan.setAttribute(
            'aria-controls',
            'aniAccountMenu'
        );


        // Avatar

        const avatar = document.createElement('div');

        avatar.className = 'user-avatar ani-avatar';

        avatar.textContent = 'ANI';

        avatar.setAttribute(
            'aria-hidden',
            'true'
        );


        // Tên và vai trò

        const thongTin = document.createElement('div');

        thongTin.className = 'user-info';

        // Di chuyển ID cũ, không tạo ID mới

        thongTin.append(
            userName,
            userRole
        );

        userRole.classList.add('ani-user-role');


        // Mũi tên

        const muiTen = taoIcon('bi-chevron-down');

        muiTen.classList.add('account-chevron');

        nutTaiKhoan.append(
            avatar,
            thongTin,
            muiTen
        );


        // ------------------------------------------
        // Menu tài khoản
        // ------------------------------------------

        const menu = document.createElement('div');

        menu.id = 'aniAccountMenu';

        menu.className = 'ani-account-menu';

        menu.hidden = true;


        // Tiêu đề menu

        const dauMenu = document.createElement('div');

        dauMenu.className = 'ani-account-header';

        const tieuDe = document.createElement('strong');

        tieuDe.textContent = 'Tài khoản của tôi';

        const tenNguoiDung = document.createElement('div');

        tenNguoiDung.className = 'ani-account-name';

        const vaiTro = document.createElement('small');

        vaiTro.className = 'ani-account-role';

        dauMenu.append(
            tieuDe,
            tenNguoiDung,
            vaiTro
        );

        menu.appendChild(dauMenu);


        // ------------------------------------------
        // Thông tin cá nhân dành cho học viên
        // ------------------------------------------

        if (layTrangChu() === 'hocvien.html') {

            const nutHoSo = taoMucTaiKhoan(
                'Thông tin cá nhân',
                'bi-person-circle'
            );

            nutHoSo.addEventListener('click', function () {

                window.location.href =
                    'hocvien-thongtincanhan.html';

            });

            menu.appendChild(nutHoSo);

        }


        // ------------------------------------------
        // Quay về trang tổng quan
        // ------------------------------------------

        const nutTongQuan = taoMucTaiKhoan(
            'Trang tổng quan',
            'bi-grid-1x2'
        );

        nutTongQuan.addEventListener('click', function () {

            const trangChu = layTrangChu();

            if (trangChu) {

                window.location.href = trangChu;

            }

        });

        menu.appendChild(nutTongQuan);


        // Đường phân cách

        const duongKe = document.createElement('hr');

        duongKe.className = 'ani-account-divider';

        menu.appendChild(duongKe);


        // ------------------------------------------
        // Đăng xuất
        // ------------------------------------------

        const nutDangXuat = taoMucTaiKhoan(
            'Đăng xuất',
            'bi-box-arrow-right',
            'ani-account-logout'
        );

        nutDangXuat.addEventListener('click', function () {

            dongMenu();

            // Sử dụng chức năng đăng xuất cũ

            const btnLogout = document.getElementById(
                'btnLogout'
            );

            if (btnLogout) {

                btnLogout.click();

            }

        });

        menu.appendChild(nutDangXuat);


        // ------------------------------------------
        // Đưa tài khoản vào Topbar
        // ------------------------------------------

        taiKhoan.append(
            nutTaiKhoan,
            menu
        );

        khungPhai.appendChild(taiKhoan);

        khungCu.replaceWith(khungPhai);


        // ==================================================
        // 7. CẬP NHẬT DỮ LIỆU NGƯỜI DÙNG
        // ==================================================

        function capNhatThongTin() {

            const hoTen = userName.textContent.trim();

            const tenVaiTro = userRole.textContent.trim();

            avatar.textContent = layChuCaiAvatar(hoTen);

            tenNguoiDung.textContent =
                hoTen || 'Đang tải thông tin...';

            vaiTro.textContent = tenVaiTro;

        }

        // Theo dõi dữ liệu do auth.js cập nhật

        const observer = new MutationObserver(
            capNhatThongTin
        );

        observer.observe(userName, {
            childList: true,
            characterData: true,
            subtree: true
        });

        observer.observe(userRole, {
            childList: true,
            characterData: true,
            subtree: true
        });

        capNhatThongTin();


        // ==================================================
        // 8. MỞ VÀ ĐÓNG MENU TÀI KHOẢN
        // ==================================================

        function moMenu() {

            menu.hidden = false;

            nutTaiKhoan.setAttribute(
                'aria-expanded',
                'true'
            );

            taiKhoan.classList.add('account-open');

        }


        function dongMenu() {

            menu.hidden = true;

            nutTaiKhoan.setAttribute(
                'aria-expanded',
                'false'
            );

            taiKhoan.classList.remove('account-open');

        }


        nutTaiKhoan.addEventListener('click', function () {

            if (menu.hidden) {

                moMenu();

            } else {

                dongMenu();

            }

        });


        // Nhấn bên ngoài để đóng

        document.addEventListener('click', function (event) {

            if (!taiKhoan.contains(event.target)) {

                dongMenu();

            }

        });


        // Nhấn Escape để đóng

        document.addEventListener('keydown', function (event) {

            if (event.key === 'Escape' && !menu.hidden) {

                dongMenu();

                nutTaiKhoan.focus();

            }

        });

    }


    // ==================================================
    // 9. KHỞI TẠO TOPBAR
    // ==================================================

    function khoiTaoTopbar() {

        const sidebar = document.querySelector('.sidebar');

        const topbar = document.querySelector('.topbar');

        if (!sidebar || !topbar) return;

        if (topbar.dataset.topbarReady === 'true') {
            return;
        }

        taoBreadcrumb(topbar);

        taoTaiKhoan(topbar);

        topbar.dataset.topbarReady = 'true';

    }


    // ==================================================
    // 10. CHẠY KHI TRANG SẴN SÀNG
    // ==================================================

    if (document.readyState === 'loading') {

        document.addEventListener(
            'DOMContentLoaded',
            khoiTaoTopbar
        );

    } else {

        khoiTaoTopbar();

    }

})();
// ==================================================
// TẢI CHỨC NĂNG PHÂN TRANG DÙNG CHUNG
// ==================================================

(function () {

    if (document.getElementById('aniTableScript')) {
        return;
    }

    const script = document.createElement('script');

    script.id = 'aniTableScript';

    script.src = '/js/table.js';

    document.head.appendChild(script);

})();
// ==================================================
// ĐỒNG BỘ TÊN THƯƠNG HIỆU ANI
// ==================================================

(function () {

    function dongBoThuongHieu() {

        const tenTrungTam = document.querySelector(
            '.sidebar h5'
        );

        if (tenTrungTam) {

            tenTrungTam.textContent = 'ANI ENGLISH CENTER';

        }

    }

    if (document.readyState === 'loading') {

        document.addEventListener(
            'DOMContentLoaded',
            dongBoThuongHieu
        );

    } else {

        dongBoThuongHieu();

    }

})();