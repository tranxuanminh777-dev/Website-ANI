
// ==================================================
// ANI ENGLISH CENTER
// BÁO CÁO TÀI CHÍNH - PHIÊN BẢN EXCELJS
// ==================================================

(function () {

    'use strict';

    // ==========================================
    // 1. CẤU HÌNH THƯƠNG HIỆU
    // ==========================================

    const MAU = {
        navy: '142B49',
        gold: 'D5A52A',
        white: 'FFFFFF',
        text: '263548',
        muted: '64748B',
        border: 'DCE3EB',
        stripe: 'F0F4F8',
        green: '15803D',
        greenLight: 'E8F5E9',
        red: 'B91C1C',
        redLight: 'FDECEC',
        goldLight: 'FFF4D5'
    };

    const DINH_DANG_TIEN = '#,##0';
    const DINH_DANG_SO = '#,##0';
    const DINH_DANG_PHAN_TRAM = '0.00%';

    const $ = id => document.getElementById(id);


    // ==========================================
    // 2. KHỞI TẠO
    // ==========================================

    function khoiTao() {

        const ky = $('kyBaoCao');
        const modal = $('modalBaoCaoTaiChinh');
        const nut = $('btnXuatBaoCaoTaiChinh');

        if (!ky || !modal || !nut) return;

        ky.addEventListener('change', function () {

            $('khungNgayBaoCao').classList.toggle(
                'd-none',
                ky.value !== 'custom'
            );

            anLoi();

        });

        modal.addEventListener('show.bs.modal', function () {

            anLoi();

            const homNay = layNgayVietNam();

            $('tuNgayBaoCao').value =
                homNay.slice(0, 7) + '-01';

            $('denNgayBaoCao').value = homNay;

        });

        nut.addEventListener(
            'click',
            xuatBaoCaoTaiChinh
        );

    }


    // ==========================================
    // 3. XỬ LÝ NGÀY THÁNG
    // ==========================================

    function layNgayVietNam() {

        const parts = new Intl.DateTimeFormat(
            'en-CA',
            {
                timeZone: 'Asia/Ho_Chi_Minh',
                year: 'numeric',
                month: '2-digit',
                day: '2-digit'
            }
        ).formatToParts(new Date());

        const lay = type =>
            parts.find(p => p.type === type).value;

        return `${lay('year')}-${lay('month')}-${lay('day')}`;

    }

    function taoNgay(nam, thang, ngay) {

        return new Date(
            Date.UTC(nam, thang - 1, ngay)
        ).toISOString().slice(0, 10);

    }

    function dinhDangNgay(value) {

        if (!value) return '';

        const text = String(value).slice(0, 10);

        if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) {
            return text;
        }

        const [nam, thang, ngay] = text.split('-');

        return `${ngay}/${thang}/${nam}`;

    }

    function ngayExcel(value) {

        if (!value) return null;

        const text = String(value).slice(0, 10);

        if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) {
            return null;
        }

        const [nam, thang, ngay] =
            text.split('-').map(Number);

        return new Date(
            Date.UTC(nam, thang - 1, ngay)
        );

    }

    function layKhoangThoiGian() {

        const ky = $('kyBaoCao').value;
        const homNay = layNgayVietNam();

        const [nam, thang] =
            homNay.split('-').map(Number);

        let tuNgay = '';
        let denNgay = '';

        switch (ky) {

            case 'today':

                tuNgay = homNay;
                denNgay = homNay;
                break;

            case 'month':

                tuNgay = taoNgay(nam, thang, 1);
                denNgay = homNay;
                break;

            case 'lastmonth':

                tuNgay = taoNgay(nam, thang - 1, 1);
                denNgay = taoNgay(nam, thang, 0);
                break;

            case 'year':

                tuNgay = taoNgay(nam, 1, 1);
                denNgay = homNay;
                break;

            case 'custom':

                tuNgay = $('tuNgayBaoCao').value;
                denNgay = $('denNgayBaoCao').value;

                if (!tuNgay || !denNgay) {

                    throw new Error(
                        'Vui lòng chọn đầy đủ khoảng thời gian!'
                    );

                }

                if (tuNgay > denNgay) {

                    throw new Error(
                        'Từ ngày không được lớn hơn đến ngày!'
                    );

                }

                break;

        }

        return { ky, tuNgay, denNgay };

    }

    function tenKyBaoCao(khoangNgay) {

        if (!khoangNgay.tuNgay) {
            return 'Toàn bộ thời gian';
        }

        return (
            dinhDangNgay(khoangNgay.tuNgay) +
            ' - ' +
            dinhDangNgay(khoangNgay.denNgay)
        );

    }


    // ==========================================
    // 4. LẤY DỮ LIỆU TỪ API
    // ==========================================

    async function layDuLieuBaoCao(khoangNgay) {

        const params = new URLSearchParams();

        if (khoangNgay.tuNgay) {
            params.set('tuNgay', khoangNgay.tuNgay);
        }

        if (khoangNgay.denNgay) {
            params.set('denNgay', khoangNgay.denNgay);
        }

        const response = await fetch(
            `/api/baocao/taichinh?${params.toString()}`,
            {
                method: 'GET',
                credentials: 'same-origin',
                cache: 'no-store'
            }
        );

        if (response.status === 401) {

            window.location.replace('login.html');

            throw new Error(
                'Phiên đăng nhập đã hết hạn!'
            );

        }

        const data = await response.json();

        if (!response.ok) {

            throw new Error(
                data.message ||
                'Không thể tải báo cáo tài chính!'
            );

        }

        if (
            !data.tongQuan ||
            !data.baoCaoTheoKy ||
            !Array.isArray(data.chiTietDoanhThu) ||
            !Array.isArray(data.danhSachCongNo) ||
            !Array.isArray(data.doanhThuTheoThang) ||
            !Array.isArray(data.doanhThuTheoKhoaHoc) ||
            !Array.isArray(data.doanhThuTheoPhuongThuc)
        ) {

            throw new Error(
                'API chưa trả về đầy đủ dữ liệu báo cáo!'
            );

        }

        return data;

    }

    function so(value) {

        const n = Number(value ?? 0);

        if (!Number.isFinite(n)) {

            throw new Error(
                'Số liệu tài chính không hợp lệ!'
            );

        }

        return n;

    }


    // ==========================================
    // 5. CÁC HÀM ĐỊNH DẠNG EXCEL
    // ==========================================

    function mauNen(color) {

        return {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FF' + color }
        };

    }

    function font(size = 11, bold = false, color = MAU.text) {

        return {
            name: 'Arial',
            size,
            bold,
            color: { argb: 'FF' + color }
        };

    }

    function vien() {

        const edge = {
            style: 'thin',
            color: { argb: 'FF' + MAU.border }
        };

        return {
            top: edge,
            left: edge,
            bottom: edge,
            right: edge
        };

    }

    function taoSheet(workbook, tenSheet, widths, landscape = false) {

        const sheet = workbook.addWorksheet(
            tenSheet,
            {
                views: [{
                    showGridLines: false,
                    zoomScale: 90
                }],
                properties: {
                    defaultRowHeight: 23,
                    tabColor: {
                        argb: 'FF' + MAU.navy
                    }
                }
            }
        );

        sheet.columns = widths.map(width => ({
            width
        }));

        sheet.pageSetup = {

            paperSize: 9,

            orientation:
                landscape ? 'landscape' : 'portrait',

            fitToPage: true,
            fitToWidth: 1,
            fitToHeight: 0,

            horizontalCentered: true,

            margins: {
                left: 0.3,
                right: 0.3,
                top: 0.5,
                bottom: 0.5,
                header: 0.2,
                footer: 0.2
            }

        };

        sheet.headerFooter.oddFooter =
            'ANI ENGLISH CENTER&CTrang &P / &N';

        return sheet;

    }

    function dongGop(
        sheet,
        rowNumber,
        soCot,
        noiDung,
        background,
        textColor,
        size = 12,
        bold = true,
        height = 28,
        align = 'center'
    ) {

        sheet.mergeCells(
            rowNumber, 1,
            rowNumber, soCot
        );

        const row = sheet.getRow(rowNumber);
        row.height = height;

        const cell = row.getCell(1);

        cell.value = noiDung;
        cell.font = font(size, bold, textColor);
        cell.fill = mauNen(background);

        cell.alignment = {
            horizontal: align,
            vertical: 'middle',
            wrapText: true
        };

    }

    function taoTieuDe(
        sheet,
        soCot,
        tieuDe,
        khoangNgay,
        ghiChu = ''
    ) {

        dongGop(
            sheet, 1, soCot,
            'ANI ENGLISH CENTER',
            MAU.navy, MAU.gold,
            19, true, 36
        );

        dongGop(
            sheet, 2, soCot,
            tieuDe,
            MAU.navy, MAU.white,
            15, true, 32
        );

        dongGop(
            sheet, 3, soCot,
            'Kỳ báo cáo: ' + tenKyBaoCao(khoangNgay),
            MAU.navy, MAU.white,
            11, false, 26
        );

        dongGop(
            sheet, 4, soCot,
            'Ngày lập: ' +
                dinhDangNgay(layNgayVietNam()) +
                '  |  Đơn vị tính: VNĐ',
            MAU.stripe, MAU.muted,
            11, false, 25
        );

        dongGop(
            sheet, 5, soCot,
            ghiChu,
            MAU.white, MAU.muted,
            10, false, 30, 'left'
        );

        sheet.getRow(6).height = 10;

    }

    function taoDongTieuDeBang(sheet, rowNumber, headers) {

        const row = sheet.getRow(rowNumber);

        row.values = headers;
        row.height = 32;

        headers.forEach((_, i) => {

            const cell = row.getCell(i + 1);

            cell.fill = mauNen(MAU.navy);
            cell.font = font(11, true, MAU.white);
            cell.border = vien();

            cell.alignment = {
                horizontal: 'center',
                vertical: 'middle',
                wrapText: true
            };

        });

    }

    function taoDongDuLieu(
        sheet,
        rowNumber,
        values,
        cotTien = [],
        cotNgay = [],
        cotGiua = []
    ) {

        const row = sheet.getRow(rowNumber);

        row.values = values;
        row.height = 30;

        values.forEach((_, i) => {

            const col = i + 1;
            const cell = row.getCell(col);

            cell.font = font();

            cell.fill = mauNen(
                rowNumber % 2 === 0
                    ? MAU.stripe
                    : MAU.white
            );

            cell.border = vien();

            cell.alignment = {
                vertical: 'middle',
                horizontal:
                    cotTien.includes(col)
                        ? 'right'
                        : cotGiua.includes(col) ||
                          cotNgay.includes(col)
                            ? 'center'
                            : 'left',
                wrapText: true
            };

            if (cotTien.includes(col)) {
                cell.numFmt = DINH_DANG_TIEN;
            }

            if (cotNgay.includes(col)) {
                cell.numFmt = 'dd/mm/yyyy';
            }

        });

        return row;

    }

    function taoDongTong(
        sheet,
        rowNumber,
        soCot,
        values,
        cotTien = []
    ) {

        const row = sheet.getRow(rowNumber);

        row.height = 30;

        for (let col = 1; col <= soCot; col++) {

            const cell = row.getCell(col);

            cell.fill = mauNen(MAU.goldLight);
            cell.font = font(11, true, MAU.navy);
            cell.border = vien();

            cell.alignment = {
                vertical: 'middle',
                horizontal:
                    cotTien.includes(col)
                        ? 'right'
                        : 'left'
            };

            if (cotTien.includes(col)) {
                cell.numFmt = DINH_DANG_TIEN;
            }

        }

        Object.entries(values).forEach(([col, value]) => {

            row.getCell(Number(col)).value = value;

        });

    }

    function coDinhTieuDe(sheet, rowNumber, xSplit = 0) {

        sheet.views = [{
            state: 'frozen',
            xSplit,
            ySplit: rowNumber,
            showGridLines: false,
            zoomScale: 90
        }];

        sheet.pageSetup.printTitlesRow =
            `1:${rowNumber}`;

    }

    function datVungIn(sheet, soCot, dongCuoi) {

        const cotCuoi = sheet.getColumn(soCot).letter;

        sheet.pageSetup.printArea =
            `A1:${cotCuoi}${dongCuoi}`;

    }


    // ==========================================
    // 6. SHEET 1 - TỔNG QUAN TÀI CHÍNH
    // ==========================================

    function taoSheetTongQuan(
        workbook,
        data,
        khoangNgay
    ) {

        const sheet = taoSheet(
            workbook,
            'Tổng quan tài chính',
            [44, 31]
        );

        const t = data.tongQuan;
        const k = data.baoCaoTheoKy;

        const tyLeThu = so(t.TongHocPhi) > 0
            ? so(t.TongDaThu) / so(t.TongHocPhi)
            : 0;

        const tyLeNo = so(t.TongHocPhi) > 0
            ? so(t.TongCongNo) / so(t.TongHocPhi)
            : 0;

        taoTieuDe(
            sheet,
            2,
            'BÁO CÁO TỔNG QUAN TÀI CHÍNH',
            khoangNgay,
            'Tổng học phí và công nợ phản ánh số liệu hiện tại.'
        );

        taoDongTieuDeBang(sheet, 7, [
            'I. CHỈ TIÊU TOÀN HỆ THỐNG',
            'GIÁ TRỊ'
        ]);

        const chiTieu = [

            [
                'Tổng học phí phải thu',
                so(t.TongHocPhi)
            ],

            [
                'Tổng doanh thu thực thu',
                so(t.TongDaThu)
            ],

            [
                'Tổng công nợ học phí',
                so(t.TongCongNo)
            ],

            [
                'Tổng số phiếu thu',
                so(t.TongPhieuThu)
            ],

            [
                'Tỷ lệ thu học phí',
                tyLeThu
            ],

            [
                'Tỷ lệ công nợ',
                tyLeNo
            ]

        ];

        chiTieu.forEach((item, i) => {

            const row = taoDongDuLieu(
                sheet,
                8 + i,
                item,
                [2]
            );

            row.height = 29;

            row.getCell(2).font = font(
                12,
                true,
                MAU.navy
            );

        });

        sheet.getCell('B9').font =
            font(12, true, MAU.green);

        sheet.getCell('B9').fill =
            mauNen(MAU.greenLight);

        sheet.getCell('B10').font =
            font(12, true, MAU.red);

        sheet.getCell('B10').fill =
            mauNen(MAU.redLight);

        sheet.getCell('B11').numFmt =
            DINH_DANG_SO;

        sheet.getCell('B12').numFmt =
            DINH_DANG_PHAN_TRAM;

        sheet.getCell('B13').numFmt =
            DINH_DANG_PHAN_TRAM;

        sheet.getRow(14).height = 12;

        taoDongTieuDeBang(sheet, 15, [
            'II. DOANH THU TRONG KỲ',
            'GIÁ TRỊ'
        ]);

        taoDongTong(
            sheet, 16, 2,
            {
                1: 'Doanh thu trong kỳ',
                2: so(k.DoanhThu)
            },
            [2]
        );

        sheet.getCell('B16').font =
            font(15, true, MAU.green);

        sheet.getRow(16).height = 38;

        taoDongDuLieu(
            sheet, 17,
            [
                'Số phiếu thu trong kỳ',
                so(k.SoPhieuThu)
            ],
            [2]
        );

        sheet.getRow(18).height = 12;

        dongGop(
            sheet, 19, 2,
            'Ghi chú: Doanh thu trong kỳ được tính theo ngày thanh toán thực tế.',
            MAU.stripe, MAU.muted,
            10, false, 32, 'left'
        );

        dongGop(
            sheet, 20, 2,
            'Báo cáo phản ánh doanh thu thực thu, không phải lợi nhuận.',
            MAU.white, MAU.muted,
            10, false, 26, 'left'
        );

        const nguoiLap =
            $('userName')?.textContent.trim() || '';

        sheet.getCell('A22').value =
            'NGƯỜI LẬP BÁO CÁO';

        sheet.getCell('B22').value =
            'QUẢN LÝ TRUNG TÂM';

        sheet.getCell('A23').value =
            '(Ký và ghi rõ họ tên)';

        sheet.getCell('B23').value =
            '(Ký và ghi rõ họ tên)';

        ['A22', 'B22', 'A23', 'B23'].forEach(address => {

            const cell = sheet.getCell(address);

            cell.font = font(
                11,
                address.endsWith('22'),
                MAU.navy
            );

            cell.alignment = {
                horizontal: 'center',
                vertical: 'middle'
            };

        });

        sheet.getRow(24).height = 30;
        sheet.getRow(25).height = 30;

        sheet.getCell('A26').value = nguoiLap;

        sheet.getCell('A26').font =
            font(11, true, MAU.navy);

        sheet.getCell('A26').alignment = {
            horizontal: 'center'
        };

        datVungIn(sheet, 2, 27);

    }


    // ==========================================
    // 7. SHEET 2 - CHI TIẾT DOANH THU
    // ==========================================

    function taoSheetDoanhThu(
        workbook,
        data,
        khoangNgay
    ) {

        const sheet = taoSheet(
            workbook,
            'Chi tiết doanh thu',
            [7, 15, 15, 15, 27, 13, 29, 30, 18, 21, 21, 27],
            true
        );

        taoTieuDe(
            sheet,
            12,
            'BÁO CÁO CHI TIẾT DOANH THU',
            khoangNgay,
            'Danh sách các phiếu thu học phí phát sinh trong kỳ báo cáo.'
        );

        taoDongTieuDeBang(sheet, 7, [

            'STT',
            'Mã phiếu thu',
            'Mã đăng ký',
            'Mã học viên',
            'Họ và tên học viên',
            'Mã lớp',
            'Tên lớp học',
            'Tên khóa học',
            'Ngày thanh toán',
            'Số tiền (VNĐ)',
            'Phương thức',
            'Nhân viên thu'

        ]);

        data.chiTietDoanhThu.forEach((item, i) => {

            taoDongDuLieu(
                sheet,
                8 + i,
                [
                    i + 1,
                    item.MaPhieuThu || '',
                    item.MaDK || '',
                    item.MaHV || '',
                    item.TenHocVien || '',
                    item.MaLop || '',
                    item.TenLop || '',
                    item.TenKH || '',
                    ngayExcel(item.NgayThanhToan),
                    so(item.SoTien),
                    item.PhuongThuc || '',
                    item.TenNhanVien || ''
                ],
                [10],
                [9],
                [1, 2, 3, 4, 6, 11]
            );

        });

        const n = data.chiTietDoanhThu.length;
        const dongTong = 8 + n;

        const tong = data.chiTietDoanhThu.reduce(
            (sum, item) => sum + so(item.SoTien),
            0
        );

        taoDongTong(
            sheet,
            dongTong,
            12,
            {
                1: 'TỔNG CỘNG',
                10: n > 0
                    ? {
                        formula: `SUM(J8:J${dongTong - 1})`,
                        result: tong
                    }
                    : 0
            },
            [10]
        );

        sheet.mergeCells(
            dongTong, 1,
            dongTong, 9
        );

        sheet.getCell(`A${dongTong}`).alignment = {
            horizontal: 'center',
            vertical: 'middle'
        };

        sheet.autoFilter = {
            from: 'A7',
            to: `L${Math.max(7, dongTong - 1)}`
        };

        coDinhTieuDe(sheet, 7, 2);
        datVungIn(sheet, 12, dongTong);

    }


    // ==========================================
    // 8. SHEET 3 - CÔNG NỢ HIỆN TẠI
    // ==========================================

    function taoSheetCongNo(
        workbook,
        data,
        khoangNgay
    ) {

        const sheet = taoSheet(
            workbook,
            'Công nợ hiện tại',
            [7, 15, 15, 28, 13, 30, 17, 18, 21, 21, 21, 24],
            true
        );

        taoTieuDe(
            sheet,
            12,
            'BÁO CÁO CÔNG NỢ HỌC PHÍ',
            { tuNgay: '', denNgay: '' },
            'Công nợ tại ngày lập báo cáo, không phụ thuộc kỳ doanh thu đã chọn.'
        );

        taoDongTieuDeBang(sheet, 7, [

            'STT',
            'Mã đăng ký',
            'Mã học viên',
            'Họ và tên học viên',
            'Mã lớp',
            'Tên lớp học',
            'Ngày đăng ký',
            'Hạn thanh toán',
            'Tổng học phí',
            'Đã thu',
            'Còn nợ',
            'Tình trạng'

        ]);

        data.danhSachCongNo.forEach((item, i) => {

            const row = taoDongDuLieu(
                sheet,
                8 + i,
                [
                    i + 1,
                    item.MaDK || '',
                    item.MaHV || '',
                    item.TenHocVien || '',
                    item.MaLop || '',
                    item.TenLop || '',
                    ngayExcel(item.NgayDangKy),
                    ngayExcel(item.HanThanhToan),
                    so(item.TongHocPhi),
                    so(item.DaThu),
                    so(item.ConNo),
                    item.TinhTrang || ''
                ],
                [9, 10, 11],
                [7, 8],
                [1, 2, 3, 5, 12]
            );

            row.getCell(11).font =
                font(11, true, MAU.red);

            const trangThai = row.getCell(12);

            if (item.TinhTrang === 'Quá hạn') {

                trangThai.fill = mauNen(MAU.redLight);

                trangThai.font =
                    font(11, true, MAU.red);

            } else if (
                item.TinhTrang === 'Còn trong hạn'
            ) {

                trangThai.fill =
                    mauNen(MAU.greenLight);

                trangThai.font =
                    font(11, true, MAU.green);

            } else {

                trangThai.fill =
                    mauNen(MAU.goldLight);

            }

        });

        const n = data.danhSachCongNo.length;
        const dongTong = 8 + n;

        const tongCot = (letter, key) => {

            const tong = data.danhSachCongNo.reduce(
                (sum, item) => sum + so(item[key]),
                0
            );

            return n > 0
                ? {
                    formula:
                        `SUM(${letter}8:${letter}${dongTong - 1})`,
                    result: tong
                }
                : 0;

        };

        taoDongTong(
            sheet,
            dongTong,
            12,
            {
                1: 'TỔNG CỘNG',
                9: tongCot('I', 'TongHocPhi'),
                10: tongCot('J', 'DaThu'),
                11: tongCot('K', 'ConNo')
            },
            [9, 10, 11]
        );

        sheet.mergeCells(
            dongTong, 1,
            dongTong, 8
        );

        sheet.getCell(`A${dongTong}`).alignment = {
            horizontal: 'center',
            vertical: 'middle'
        };

        sheet.autoFilter = {
            from: 'A7',
            to: `L${Math.max(7, dongTong - 1)}`
        };

        coDinhTieuDe(sheet, 7, 2);
        datVungIn(sheet, 12, dongTong);

    }


    // ==========================================
    // 9. SHEET 4 - THỐNG KÊ DOANH THU
    // ==========================================

    function taoSheetThongKe(
        workbook,
        data,
        khoangNgay
    ) {

        const sheet = taoSheet(
            workbook,
            'Thống kê doanh thu',
            [49, 25, 20, 20]
        );

        taoTieuDe(
            sheet,
            4,
            'BÁO CÁO THỐNG KÊ DOANH THU',
            khoangNgay,
            'Thống kê doanh thu theo tháng, khóa học và phương thức thanh toán.'
        );

        let r = 7;

        const tongDoanhThu =
            so(data.baoCaoTheoKy.DoanhThu);

        function taoNhom(
            tieuDe,
            tenCot,
            danhSach,
            layTen
        ) {

            dongGop(
                sheet, r++, 4,
                tieuDe,
                MAU.navy, MAU.gold,
                12, true, 30, 'left'
            );

            taoDongTieuDeBang(
                sheet,
                r++,
                [
                    tenCot,
                    'Doanh thu (VNĐ)',
                    'Số phiếu thu',
                    'Tỷ trọng'
                ]
            );

            let tongTien = 0;
            let tongPhieu = 0;

            const dongDau = r;

            danhSach.forEach(item => {

                const doanhThu = so(item.DoanhThu);
                const soPhieu = so(item.SoPhieuThu);

                tongTien += doanhThu;
                tongPhieu += soPhieu;

                const row = taoDongDuLieu(
                    sheet,
                    r++,
                    [
                        layTen(item),
                        doanhThu,
                        soPhieu,
                        tongDoanhThu > 0
                            ? doanhThu / tongDoanhThu
                            : 0
                    ],
                    [2],
                    [],
                    [3, 4]
                );

                row.getCell(3).numFmt =
                    DINH_DANG_SO;

                row.getCell(4).numFmt =
                    DINH_DANG_PHAN_TRAM;

            });

            const coDuLieu = danhSach.length > 0;

            taoDongTong(
                sheet,
                r,
                4,
                {
                    1: 'TỔNG CỘNG',
                    2: coDuLieu
                        ? {
                            formula: `SUM(B${dongDau}:B${r - 1})`,
                            result: tongTien
                        }
                        : 0,
                    3: coDuLieu
                        ? {
                            formula: `SUM(C${dongDau}:C${r - 1})`,
                            result: tongPhieu
                        }
                        : 0,
                    4: tongDoanhThu > 0
                        ? tongTien / tongDoanhThu
                        : 0
                },
                [2]
            );

            sheet.getCell(`C${r}`).numFmt =
                DINH_DANG_SO;

            sheet.getCell(`D${r}`).numFmt =
                DINH_DANG_PHAN_TRAM;

            r += 2;

        }

        taoNhom(
            'I. DOANH THU THEO THÁNG',
            'Tháng/Năm',
            data.doanhThuTheoThang,
            item =>
                `${String(item.Thang).padStart(2, '0')}/${item.Nam}`
        );

        taoNhom(
            'II. DOANH THU THEO KHÓA HỌC',
            'Tên khóa học',
            data.doanhThuTheoKhoaHoc,
            item =>
                `${item.MaKH || ''} - ${item.TenKH || ''}`
        );

        taoNhom(
            'III. DOANH THU THEO PHƯƠNG THỨC THANH TOÁN',
            'Phương thức thanh toán',
            data.doanhThuTheoPhuongThuc,
            item => item.PhuongThuc || 'Chưa xác định'
        );

        dongGop(
            sheet, r, 4,
            'Ghi chú: Tỷ trọng được tính trên tổng doanh thu thực thu trong kỳ.',
            MAU.stripe, MAU.muted,
            10, false, 30, 'left'
        );

        coDinhTieuDe(sheet, 6);
        datVungIn(sheet, 4, r);

    }


    // ==========================================
    // 10. THÔNG BÁO
    // ==========================================

    function hienLoi(message) {

        const el = $('loiBaoCaoTaiChinh');

        el.textContent = message;
        el.classList.remove('d-none');

    }

    function anLoi() {

        const el = $('loiBaoCaoTaiChinh');

        if (el) {

            el.textContent = '';
            el.classList.add('d-none');

        }

    }


    // ==========================================
    // 11. TẢI FILE EXCEL
    // ==========================================

    async function taiFileExcel(workbook, tenFile) {

        const buffer = await workbook.xlsx.writeBuffer();

        const blob = new Blob(
            [buffer],
            {
                type:
                    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
            }
        );

        const url = URL.createObjectURL(blob);

        const link = document.createElement('a');

        link.href = url;
        link.download = tenFile;

        document.body.appendChild(link);

        link.click();
        link.remove();

        setTimeout(
            () => URL.revokeObjectURL(url),
            30000
        );

    }


    // ==========================================
    // 12. XUẤT BÁO CÁO TÀI CHÍNH
    // ==========================================

    async function xuatBaoCaoTaiChinh() {

        const nut = $('btnXuatBaoCaoTaiChinh');

        if (nut.disabled) return;

        const noiDungCu = nut.innerHTML;

        anLoi();

        nut.disabled = true;

        nut.innerHTML = `
            <span class="spinner-border spinner-border-sm me-2"></span>
            Đang tạo báo cáo...
        `;

        try {

            if (!window.ExcelJS) {

                throw new Error(
                    'Không tìm thấy thư viện ExcelJS!'
                );

            }

            const khoangNgay = layKhoangThoiGian();

            const data = await layDuLieuBaoCao(
                khoangNgay
            );

            const workbook = new ExcelJS.Workbook();

            workbook.creator = 'ANI ENGLISH CENTER';

            workbook.lastModifiedBy =
                $('userName')?.textContent.trim() ||
                'ANI ENGLISH CENTER';

            workbook.created = new Date();
            workbook.modified = new Date();

            workbook.calcProperties.fullCalcOnLoad = true;

            taoSheetTongQuan(
                workbook, data, khoangNgay
            );

            taoSheetDoanhThu(
                workbook, data, khoangNgay
            );

            taoSheetCongNo(
                workbook, data, khoangNgay
            );

            taoSheetThongKe(
                workbook, data, khoangNgay
            );

            const tenKy = khoangNgay.tuNgay

                ? `${khoangNgay.tuNgay}_${khoangNgay.denNgay}`

                : 'TOAN_BO';

            const tenFile =
                `ANI_BAO_CAO_TAI_CHINH_${tenKy}_${layNgayVietNam()}.xlsx`;

            await taiFileExcel(
                workbook,
                tenFile
            );

            const modal = bootstrap.Modal.getInstance(
                $('modalBaoCaoTaiChinh')
            );

            if (modal) {
                modal.hide();
            }

        } catch (error) {

            console.error(
                'Lỗi xuất báo cáo tài chính:',
                error
            );

            hienLoi(
                error.message ||
                'Không thể xuất báo cáo tài chính!'
            );

        } finally {

            nut.disabled = false;
            nut.innerHTML = noiDungCu;

        }

    }


    // ==========================================
    // 13. KHỞI CHẠY
    // ==========================================

    if (document.readyState === 'loading') {

        document.addEventListener(
            'DOMContentLoaded',
            khoiTao
        );

    } else {

        khoiTao();

    }

})();
