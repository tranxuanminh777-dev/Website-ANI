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
        ['Tra cứu học viên', 'bi-person-badge'],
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
        ['Báo cáo tài chính', 'bi-bar-chart'],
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
            '/css/ani-icons.css';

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
            if (tenMenu === 'Báo cáo tài chính') return 'TÀI CHÍNH';
            if (tenMenu === 'Quản lý học phí' || tenMenu === 'Quản lý phiếu thu') return 'NGHIỆP VỤ HỌC PHÍ';

            if (tenMenu.startsWith('Tra cứu')) {

                return 'TRA CỨU';

            }

            return 'TÀI CHÍNH';

        }

        if (vaiTro.includes('GIẢNG VIÊN')) {

            if (
                tenMenu.toLowerCase().includes('điểm danh') ||
                tenMenu.toLowerCase().includes('kết quả')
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
                tenMenu.toLowerCase().includes('kết quả')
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
            const h = document.querySelector('.content-area > h3');
            if (h && h.nextElementSibling?.matches('p') &&
                (h.classList.contains('ani-welcome') ||
                /^Chào mừng đến với hệ thống ANI[!.]?$/i.test(h.textContent.trim()))) {
                h.classList.add('ani-welcome');
                h.textContent = hoTen && !hoTen.startsWith('Đang tải')
                    ? 'Xin chào, ' + hoTen + '!' : 'Chào mừng đến với hệ thống ANI!';
            }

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

// Chỉ thay biểu tượng văn bản, giữ nguyên các phần tử có sự kiện hoặc mã riêng.
(function () {
    function hienThiBieuTuong() {
        const mau = [
            [/học viên|sĩ số/i,'people'], [/giảng viên/i,'person-video3'],
            [/buổi|lịch|hôm nay/i,'calendar-week'], [/kết quả|điểm số/i,'journal-check'],
            [/điểm danh|chuyên cần/i,'clipboard-check'], [/phiếu thu|hóa đơn/i,'receipt'],
            [/học phí|doanh thu|tiền|thanh toán|công nợ/i,'wallet2'],
            [/đăng ký/i,'file-earmark-plus'], [/lớp/i,'mortarboard'], [/khóa/i,'book']
        ];
        document.querySelectorAll('.stat-card').forEach(card => {
            const box = card.querySelector('.stat-icon');
            const title = card.querySelector('h6')?.textContent.trim();
            if (!box || box.children.length || box.id || !title) return;
            const entry = mau.find(([key]) => key.test(title));
            if (!entry) return;
            const i = document.createElement('i');
            i.className = 'bi bi-' + entry[1];
            i.setAttribute('aria-hidden','true');
            box.replaceChildren(i);
        });
    }
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', hienThiBieuTuong);
    } else hienThiBieuTuong();
})();
// ==================================================
// ANI ENGLISH CENTER
// THÔNG TIN CÁ NHÂN NHÂN VIÊN VÀ GIẢNG VIÊN
// ==================================================

(function () {

    'use strict';

    const API = '/api/thongtincanhan';

    const trang = window.location.pathname
        .split('/')
        .pop()
        .toLowerCase();

    // Chỉ áp dụng cho 4 phân quyền mới

    const hopLe = [
        'quanly',
        'tuvan',
        'thungan',
        'giangvien'
    ].some(ten =>
        trang === ten + '.html' ||
        trang.startsWith(ten + '-')
    );

    if (!hopLe) return;

    let duLieuGoc = null;

    let dangChinhSua = false;

    let dangLuu = false;

    let dangTai = false;

    let hopThoai;

    const $ = id => document.getElementById(id);


    // ==========================================
    // 1. GỌI API
    // ==========================================

    async function goiAPI(options = {}) {

        const response = await fetch(API, {

            cache: 'no-store',

            credentials: 'same-origin',

            ...options

        });

        if (response.status === 401) {

            window.location.replace('/login.html');

            throw new Error('Phiên đăng nhập đã hết hạn!');

        }

        const data = await response.json();

        if (!response.ok) {

            throw new Error(
                data.message || 'Không thể thực hiện yêu cầu!'
            );

        }

        return data;

    }


    // ==========================================
    // 2. TẠO AVATAR
    // ==========================================

    function taoAvatar(hoTen) {

        const tu = String(hoTen || '')
            .trim()
            .split(/\s+/)
            .filter(Boolean);

        if (!tu.length) return 'ANI';

        if (tu.length === 1) {

            return tu[0].slice(0, 2).toUpperCase();

        }

        return (

            tu[tu.length - 2].charAt(0) +

            tu[tu.length - 1].charAt(0)

        ).toUpperCase();

    }


    // ==========================================
    // 3. ĐỊNH DẠNG NGÀY SINH
    // ==========================================

    function dinhDangNgay(ngay) {

        if (!ngay) return 'Chưa cập nhật';

        const text = String(ngay).slice(0, 10);

        if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) {

            return 'Chưa cập nhật';

        }

        const [nam, thang, ngaySinh] = text.split('-');

        return `${ngaySinh}/${thang}/${nam}`;

    }


    // ==========================================
    // 4. HIỂN THỊ THÔNG BÁO
    // ==========================================

    function thongBao(noiDung, loai = 'danger') {

        const tb = $('aniHoSoThongBao');

        tb.className = `alert alert-${loai} mt-3`;

        tb.textContent = noiDung;

        tb.scrollIntoView({
            block: 'nearest'
        });

    }

    function anThongBao() {

        $('aniHoSoThongBao').classList.add('d-none');

    }


    // ==========================================
    // 5. TẠO TRƯỜNG THÔNG TIN CHỈ ĐỌC
    // ==========================================

    function taoTruong(id, nhan) {

        return `

            <div class="col-md-6">

                <label for="${id}" class="form-label">

                    ${nhan}

                </label>

                <div class="ani-profile-input-wrap">

                    <input type="text"
                        id="${id}"
                        class="form-control ani-profile-locked"
                        readonly>

                    <i class="bi bi-lock"></i>

                </div>

            </div>

        `;

    }


    // ==========================================
    // 6. TẠO GIAO DIỆN HỒ SƠ
    // ==========================================

    function taoGiaoDien() {

        hopThoai = document.createElement('div');

        hopThoai.className = 'content-area d-none';

        hopThoai.id = 'aniHoSoCaNhan';

        hopThoai.setAttribute(
            'aria-labelledby',
            'aniHoSoTieuDe'
        );

        hopThoai.innerHTML = `

            <div class="ani-profile-page-header">

                <div>

                    <h3 id="aniHoSoTieuDe">
                        Thông tin cá nhân
                    </h3>

                    <p class="text-muted mb-0">

                        Xem và cập nhật thông tin cá nhân
                        của bạn tại trung tâm Anh ngữ ANI.

                    </p>

                </div>

                <div class="d-flex gap-2 flex-wrap">

                    <button type="button"
                        id="aniHoSoLamMoi"
                        class="btn btn-outline-secondary">

                        Làm mới

                    </button>

                    <button type="button"
                        id="aniHoSoChinhSua"
                        class="btn ani-profile-edit-btn"
                        disabled>

                        <i class="bi bi-pencil-square"></i>
                        Chỉnh sửa

                    </button>

                    <button type="button"
                        id="aniHoSoDong"
                        class="btn btn-outline-secondary"
                        aria-label="Đóng hồ sơ">

                        <i class="bi bi-x-lg"></i>

                    </button>

                </div>

            </div>

            <div id="aniHoSoThongBao"
                class="alert d-none mt-3"
                role="alert">
            </div>

            <div id="aniHoSoDangTai"
                class="text-center py-5 text-muted">

                <span class="spinner-border spinner-border-sm">
                </span>

                Đang tải thông tin cá nhân...

            </div>

            <div id="aniHoSoCard"
                class="ani-profile-card mt-4 d-none">

                <div class="ani-profile-banner">

                    <div id="aniHoSoAvatar"
                        class="ani-profile-avatar">
                    </div>

                    <div class="ani-profile-identity">

                        <span class="ani-profile-brand">

                            ANI ENGLISH CENTER

                        </span>

                        <h2 id="aniHoSoHoTen"></h2>

                        <p class="mb-2">

                            <span id="aniHoSoNhanMa"></span>

                            <strong id="aniHoSoMa"></strong>

                        </p>

                        <span class="ani-profile-role">

                            <i class="bi bi-person-badge me-1"></i>

                            <span id="aniHoSoVaiTro"></span>

                        </span>

                    </div>

                </div>

                <form id="aniHoSoForm"
                    class="ani-profile-body">

                    <div class="ani-profile-section-heading">

                        <div class="ani-profile-section-icon">

                            <i class="bi bi-person-vcard"></i>

                        </div>

                        <div>

                            <h5>Thông tin hồ sơ</h5>

                            <p>Thông tin định danh cá nhân</p>

                        </div>

                    </div>

                    <div id="aniHoSoTruong"
                        class="row g-4">
                    </div>

                    <hr class="ani-profile-divider">

                    <div class="ani-profile-section-heading">

                        <div class="ani-profile-section-icon">

                            <i class="bi bi-telephone"></i>

                        </div>

                        <div>

                            <h5>Thông tin liên hệ</h5>

                            <p>
                                Thông tin liên hệ của bạn
                                tại trung tâm
                            </p>

                        </div>

                    </div>

                    <div id="aniHoSoDangSua"
                        class="ani-profile-edit-notice d-none">

                        <i class="bi bi-pencil-square"></i>

                        Bạn đang chỉnh sửa thông tin liên hệ.

                    </div>

                    <div class="row g-4">

                        <div class="col-md-6">

                            <label for="aniHoSoSDT"
                                class="form-label">

                                Số điện thoại

                            </label>

                            <input type="tel"
                                id="aniHoSoSDT"
                                class="form-control ani-profile-contact"
                                maxlength="10"
                                inputmode="numeric"
                                pattern="0[0-9]{9}"
                                placeholder="Chưa cập nhật"
                                required
                                readonly>

                            <div class="invalid-feedback">

                                Số điện thoại phải gồm 10 chữ số
                                và bắt đầu bằng số 0.

                            </div>

                        </div>

                        ${taoTruong('aniHoSoEmail', 'Email')}

                        <div class="col-12"
                            id="aniHoSoKhungDiaChi">

                            <label for="aniHoSoDiaChi"
                                class="form-label">

                                Địa chỉ

                            </label>

                            <textarea
                                id="aniHoSoDiaChi"
                                class="form-control ani-profile-contact"
                                rows="3"
                                maxlength="200"
                                placeholder="Chưa cập nhật"
                                readonly></textarea>

                        </div>

                    </div>

                    <div class="ani-profile-note">

                        <i class="bi bi-info-circle"></i>

                        <div>

                            <strong>Lưu ý</strong>

                            <p id="aniHoSoGhiChu"
                                class="mb-0">
                            </p>

                        </div>

                    </div>

                    <div id="aniHoSoThaoTac"
                        class="ani-profile-actions d-none">

                        <button type="button"
                            id="aniHoSoHuy"
                            class="btn btn-outline-secondary">

                            <i class="bi bi-x-lg"></i>

                            Hủy thay đổi

                        </button>

                        <button type="submit"
                            id="aniHoSoLuu"
                            class="btn ani-profile-save-btn">

                            <i class="bi bi-check-lg"></i>

                            Lưu thay đổi

                        </button>

                    </div>

                </form>

            </div>

        `;

        document.querySelector('.main-content')
            .appendChild(hopThoai);

    }


    // ==========================================
    // 7. HIỂN THỊ DỮ LIỆU
    // ==========================================

    function ganGiaTri(id, giaTri) {

        $(id).value =

            giaTri == null ||
            String(giaTri).trim() === ''

                ? 'Chưa cập nhật'

                : giaTri;

    }

    function hienThi(data) {

        const laGV = data.VaiTro === 'GiangVien';

        $('aniHoSoTieuDe').textContent = laGV

            ? 'Hồ sơ giảng viên'

            : 'Hồ sơ nhân viên';

        $('aniHoSoAvatar').textContent =
            taoAvatar(data.HoTen);

        $('aniHoSoHoTen').textContent =
            data.HoTen || '';

        $('aniHoSoNhanMa').textContent = laGV

            ? 'Mã giảng viên: '

            : 'Mã nhân viên: ';

        $('aniHoSoMa').textContent = laGV

            ? data.MaGV

            : data.MaNV;

        $('aniHoSoVaiTro').textContent = laGV

            ? 'Giảng viên'

            : data.ChucVu;

        let html = '';

        html += taoTruong(

            'aniHoSoMaNguoiDung',

            laGV ? 'Mã giảng viên' : 'Mã nhân viên'

        );

        html += taoTruong(
            'aniHoSoTen',
            'Họ và tên'
        );

        if (laGV) {

            html += taoTruong(
                'aniHoSoNgaySinh',
                'Ngày sinh'
            );

            html += taoTruong(
                'aniHoSoGioiTinh',
                'Giới tính'
            );

            html += taoTruong(
                'aniHoSoTrinhDo',
                'Trình độ'
            );

            html += taoTruong(
                'aniHoSoBangCap',
                'Bằng cấp'
            );

        } else {

            html += taoTruong(
                'aniHoSoChucVu',
                'Chức vụ'
            );

        }

        html += taoTruong(
            'aniHoSoTenDN',
            'Tên đăng nhập'
        );

        $('aniHoSoTruong').innerHTML = html;

        ganGiaTri(
            'aniHoSoMaNguoiDung',
            laGV ? data.MaGV : data.MaNV
        );

        ganGiaTri('aniHoSoTen', data.HoTen);

        ganGiaTri('aniHoSoTenDN', data.TenDN);

        ganGiaTri('aniHoSoEmail', data.Email);

        if (laGV) {

            ganGiaTri(
                'aniHoSoNgaySinh',
                dinhDangNgay(data.NgaySinh)
            );

            ganGiaTri(
                'aniHoSoGioiTinh',
                data.GioiTinh
            );

            ganGiaTri(
                'aniHoSoTrinhDo',
                data.TrinhDo
            );

            ganGiaTri(
                'aniHoSoBangCap',
                data.BangCap
            );

        } else {

            ganGiaTri(
                'aniHoSoChucVu',
                data.ChucVu
            );

        }

        $('aniHoSoSDT').value =
            data.SoDienThoai ?? '';

        $('aniHoSoDiaChi').value =
            data.DiaChi ?? '';

        $('aniHoSoKhungDiaChi')
            .classList.toggle('d-none', !laGV);

        $('aniHoSoGhiChu').textContent = laGV

            ? 'Bạn có thể cập nhật số điện thoại và địa chỉ. Email được sử dụng để xác thực tài khoản.'

            : 'Bạn có thể cập nhật số điện thoại. Email được sử dụng để xác thực tài khoản.';

        $('aniHoSoCard')
            .classList.remove('d-none');

    }


    // ==========================================
    // 8. TRẠNG THÁI CHỈNH SỬA
    // ==========================================

    function capNhatTrangThai() {

        $('aniHoSoChinhSua').disabled =
            !duLieuGoc || dangTai || dangLuu;

        $('aniHoSoChinhSua')
            .classList.toggle('d-none', dangChinhSua);

        $('aniHoSoLamMoi').disabled =
            dangTai || dangChinhSua || dangLuu;

        $('aniHoSoThaoTac')
            .classList.toggle('d-none', !dangChinhSua);

        $('aniHoSoDangSua')
            .classList.toggle('d-none', !dangChinhSua);

        $('aniHoSoCard')
            .classList.toggle(
                'ani-profile-editing',
                dangChinhSua
            );

        $('aniHoSoSDT').readOnly =
            !dangChinhSua || dangLuu;

        $('aniHoSoDiaChi').readOnly =
            !dangChinhSua || dangLuu;

        $('aniHoSoLuu').disabled = dangLuu;

        $('aniHoSoHuy').disabled = dangLuu;

        $('aniHoSoDong').disabled = dangLuu;

    }


    // ==========================================
    // 9. TẢI THÔNG TIN CÁ NHÂN
    // ==========================================

    async function taiHoSo() {

        if (dangTai || dangLuu || dangChinhSua) return;

        dangTai = true;

        duLieuGoc = null;

        anThongBao();

        $('aniHoSoDangTai').classList.remove('d-none');

        $('aniHoSoCard').classList.add('d-none');

        capNhatTrangThai();

        try {

            const data = await goiAPI();

            if (!data.MaGV && !data.MaNV) {

                throw new Error(
                    'Dữ liệu hồ sơ không hợp lệ!'
                );

            }

            duLieuGoc = data;

            hienThi(data);

        } catch (error) {

            thongBao(error.message);

        } finally {

            dangTai = false;

            $('aniHoSoDangTai').classList.add('d-none');

            capNhatTrangThai();

        }

    }


    // ==========================================
    // 10. LƯU THÔNG TIN CÁ NHÂN
    // ==========================================

    async function luuHoSo(event) {

        event.preventDefault();

        if (!dangChinhSua || dangLuu || !duLieuGoc) {

            return;

        }

        const sdt = $('aniHoSoSDT').value.trim();

        if (!/^0[0-9]{9}$/.test(sdt)) {

            $('aniHoSoSDT').classList.add('is-invalid');

            $('aniHoSoSDT').focus();

            return;

        }

        const data = {

            SoDienThoai: sdt

        };

        if (duLieuGoc.VaiTro === 'GiangVien') {

            data.DiaChi =
                $('aniHoSoDiaChi').value.trim();

            if (data.DiaChi.length > 200) {

                thongBao(
                    'Địa chỉ không được vượt quá 200 ký tự!'
                );

                return;

            }

        }

        dangLuu = true;

        anThongBao();

        capNhatTrangThai();

        try {

            const result = await goiAPI({

                method: 'PUT',

                headers: {
                    'Content-Type': 'application/json'
                },

                body: JSON.stringify(data)

            });

            duLieuGoc = {

                ...duLieuGoc,

                ...data

            };

            dangChinhSua = false;

            hienThi(duLieuGoc);

            thongBao(
                result.message,
                'success'
            );

        } catch (error) {

            thongBao(error.message);

        } finally {

            dangLuu = false;

            capNhatTrangThai();

        }

    }

    // ==========================================
// 11. HIỂN THỊ HỒ SƠ TRÊN TRANG CHÍNH
// ==========================================

function moHoSo() {

    const trangChu = trang.split('-')[0]
        .replace('.html', '') + '.html';

    // Chuyển về trang chính theo phân quyền

    if (
        trang !== trangChu ||
        new URLSearchParams(window.location.search)
            .get('hoso') !== '1'
    ) {

        window.location.href =
            trangChu + '?hoso=1';

        return;

    }

    if (!hopThoai.classList.contains('d-none')) {
        return;
    }

    // Ẩn nội dung trang tổng quan

    document.querySelectorAll(
        '.main-content > .content-area'
    ).forEach(khung => {

        if (khung !== hopThoai) {

            khung.classList.add('d-none');

        }

    });

    // Hiển thị hồ sơ cá nhân

    hopThoai.classList.remove('d-none');

    // Cập nhật tiêu đề trang

    document.title =
        'Thông tin cá nhân - ANI English Center';

    const tieuDe = document.querySelector(
        '.topbar h4'
    );

    if (tieuDe) {

        tieuDe.textContent = 'Thông tin cá nhân';

    }

    // Bỏ trạng thái chọn menu cũ

    document.querySelectorAll(
        '.sidebar .menu-item.active'
    ).forEach(menu => {

        menu.classList.remove('active');

    });

    // Tô vàng mục thông tin cá nhân

    const menuHoSo = $('aniMenuHoSo');

    if (menuHoSo) {

        menuHoSo.classList.add('active');

        menuHoSo.setAttribute(
            'aria-current',
            'page'
        );

    }

    // Cập nhật đường dẫn trang

    const breadcrumb = document.querySelector(
        '.breadcrumb-current'
    );

    if (breadcrumb) {

        breadcrumb.textContent =
            'Thông tin cá nhân';

    }

    // Ẩn nút đóng cửa sổ

    $('aniHoSoDong').classList.add('d-none');

    // Đặt lại trạng thái chỉnh sửa

    dangChinhSua = false;

    $('aniHoSoSDT')
        .classList.remove('is-invalid');

    // Đưa trang về đầu

    window.scrollTo(0, 0);

    // Tải hồ sơ từ SQL Server

    taiHoSo();

}


// Quay về trang tổng quan

function dongHoSo() {

    if (dangLuu) return;

    const trangChu = trang.split('-')[0]
        .replace('.html', '') + '.html';

    window.location.href = trangChu;

}


// Cảnh báo khi rời trang trong lúc chỉnh sửa

window.addEventListener('beforeunload', event => {

    if (dangChinhSua || dangLuu) {

        event.preventDefault();

        event.returnValue = '';

    }

});


    // ==========================================
    // 12. BỔ SUNG MENU THÔNG TIN CÁ NHÂN
    // ==========================================

    function themMenu() {

        const sidebar =
            document.querySelector('.sidebar');

        if (sidebar && !/^(thungan|tuvan)(?:-|\.)/.test(location.pathname.split('/').pop())) {

            const tongQuan = Array.from(
                sidebar.querySelectorAll('a.menu-item')
            ).find(a =>
                a.textContent.trim() === 'Tổng quan'
            );

            if (
                tongQuan &&
                !$('aniMenuHoSo')
            ) {

                const menu = document.createElement('a');

                menu.id = 'aniMenuHoSo';

                menu.href = '#';

                menu.className = 'menu-item';

                menu.title = 'Thông tin cá nhân';

                menu.innerHTML = `

                    <i class="bi bi-person-circle"
                        aria-hidden="true"></i>

                    <span class="menu-text">
                        Thông tin cá nhân
                    </span>

                `;

                menu.addEventListener('click', event => {

                    event.preventDefault();

                    moHoSo();

                });

                tongQuan.after(menu);

            }

        }

        // Bổ sung mục thông tin cá nhân khi bấm avatar

        const menuTaiKhoan =
            $('aniAccountMenu');

        if (
            menuTaiKhoan &&
            !$('aniAvatarHoSo')
        ) {

            const nut = document.createElement('button');

            nut.type = 'button';

            nut.id = 'aniAvatarHoSo';

            nut.className = 'ani-account-item';

            nut.innerHTML = `

                <i class="bi bi-person-circle"
                    aria-hidden="true"></i>

                Thông tin cá nhân

            `;

            nut.addEventListener('click', () => {

                const avatar =
                    document.querySelector(
                        '.user-account'
                    );

                if (
                    avatar &&
                    avatar.getAttribute('aria-expanded')
                        === 'true'
                ) {

                    avatar.click();

                }

                moHoSo();

            });

            const dauMenu = menuTaiKhoan.querySelector(
                '.ani-account-header'
            );

            if (dauMenu) {

                dauMenu.after(nut);

            } else {

                menuTaiKhoan.prepend(nut);

            }

        }

    }


    // ==========================================
    // 13. KHỞI TẠO
    // ==========================================

    function khoiTao() {

        if ($('aniHoSoCaNhan')) return;

        

        taoGiaoDien();

        themMenu();

        // Kiểm tra đường dẫn trang hồ sơ

        const thamSoURL = new URLSearchParams(
            window.location.search
        );

        if (thamSoURL.get('hoso') === '1') {

            moHoSo();

        }

        $('aniHoSoForm').noValidate = true;

        $('aniHoSoForm').addEventListener(
            'submit',
            luuHoSo
        );

        $('aniHoSoLamMoi').addEventListener(
            'click',
            taiHoSo
        );

        $('aniHoSoDong').addEventListener(
            'click',
            dongHoSo
        );

        hopThoai.addEventListener('cancel', event => {

            event.preventDefault();

            dongHoSo();

        });

        $('aniHoSoChinhSua').addEventListener(
            'click',
            () => {

                if (!duLieuGoc || dangLuu) return;

                dangChinhSua = true;

                anThongBao();

                capNhatTrangThai();

                $('aniHoSoSDT').focus();

            }
        );

        $('aniHoSoHuy').addEventListener(
            'click',
            () => {

                if (!duLieuGoc || dangLuu) return;

                dangChinhSua = false;

                hienThi(duLieuGoc);

                anThongBao();

                $('aniHoSoSDT')
                    .classList.remove('is-invalid');

                capNhatTrangThai();

            }
        );

        $('aniHoSoSDT').addEventListener(
            'input',
            () => {

                $('aniHoSoSDT')
                    .classList.remove('is-invalid');

            }
        );

    }

    if (document.readyState === 'loading') {

        document.addEventListener(
            'DOMContentLoaded',
            khoiTao
        );

    } else {

        khoiTao();

    }

})();
// ==================================================
// ANI - TỰ ĐỘNG CUỘN ĐẾN THÔNG BÁO
// ==================================================

(function () {

    'use strict';

    if (window.aniAutoScrollInstalled) return;

    window.aniAutoScrollInstalled = true;

    let boDem = null;

    const boChon = [
        '.alert',
        '[role="alert"]',
        '[id^="thongBao"]',
        '#aniHoSoThongBao',
        '#ctThongBao'
    ].join(',');

    function cuonDenThongBao(element) {

        if (!element || !element.isConnected) return;

        if (!element.textContent.trim()) return;

        if (element.classList.contains('d-none')) return;

        if (!element.getClientRects().length) return;

        if (element.id === 'thongBaoChinhSua') return;

        const modal = element.closest('.modal');

        const hanCheChuyenDong =
            window.matchMedia(
                '(prefers-reduced-motion: reduce)'
            ).matches;

        const kieuCuon =
            hanCheChuyenDong ? 'instant' : 'smooth';

        // Thông báo trong cửa sổ thêm, sửa, xóa

        if (modal) {

            if (!modal.classList.contains('show')) return;

            element.style.scrollMarginTop = '90px';

            element.scrollIntoView({
                behavior: kieuCuon,
                block: 'start'
            });

            return;
        }

        // Thông báo trên trang chính

        const topbar = document.querySelector('.topbar');

        const khoangCach = topbar
            ? topbar.offsetHeight + 20
            : 30;

        element.style.scrollMarginTop =
            khoangCach + 'px';

        element.scrollIntoView({
            behavior: kieuCuon,
            block: 'start'
        });

    }

    function xuLyThongBao(element) {

        clearTimeout(boDem);

        boDem = setTimeout(() => {

            cuonDenThongBao(element);

        }, 350);

    }

    const observer = new MutationObserver(changes => {

        for (const change of changes) {

            const target =
                change.target.nodeType === 1
                    ? change.target
                    : change.target.parentElement;

            if (!target) continue;

            const thongBao = target.closest(boChon);

            if (
                thongBao &&
                thongBao.textContent.trim() &&
                !thongBao.classList.contains('d-none') &&
                thongBao.id !== 'thongBaoChinhSua'
            ) {
                xuLyThongBao(thongBao);
            }

            for (const node of change.addedNodes) {

                if (node.nodeType !== 1) continue;

                if (
                    node.matches(boChon) &&
                    node.textContent.trim() &&
                    !node.classList.contains('d-none')
                ) {
                    xuLyThongBao(node);
                }

            }

        }

    });

    observer.observe(document.body, {
        childList: true,
        subtree: true,
        characterData: true,
        attributes: true,
        attributeFilter: ['class', 'hidden']
    });

})();