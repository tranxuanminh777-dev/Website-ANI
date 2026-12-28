# Website quản lý Trung tâm Anh ngữ ANI

Đồ án học phần Hệ cơ sở dữ liệu. Website hỗ trợ quản lý hồ sơ học viên, khóa học, lớp học, đăng ký học, điểm danh, kết quả học tập và thu học phí.

| Vai trò | Nghiệp vụ chính |
| --- | --- |
| Quản lý | Quản lý khóa học, lớp học, giảng viên và báo cáo |
| Tư vấn viên | Quản lý hồ sơ học viên, tư vấn và đăng ký lớp |
| Thu ngân | Thu học phí, tra cứu phiếu thu và xuất báo cáo |
| Giảng viên | Theo dõi lịch dạy, điểm danh và nhập điểm |
| Học viên | Xem lịch học, kết quả, học phí và phiếu thu |

## 1. Chuẩn bị môi trường

Cấu hình dùng để chạy thử trên Windows 10 Home 22H2 gồm Node.js 26.15.0, npm 11.21.3, SQL Server 2025 Standard Developer Edition (64-bit) và Microsoft ODBC Driver 18 for SQL Server (64-bit). Cài thêm SQL Server Management Studio (SSMS) để chạy kịch bản SQL. Git chỉ cần khi tải bằng lệnh clone.

Ứng dụng dùng Node.js, Express, mssql và msnodesqlv8. Giao diện sử dụng HTML, CSS và JavaScript. Các phiên bản trên là cấu hình tham khảo đã sử dụng.

## 2. Tải mã nguồn và cài thư viện

Mở PowerShell trong thư mục muốn lưu dự án và chạy các lệnh sau.

```powershell
git clone https://github.com/tranxuanminh777-dev/Website-ANI.git
Set-Location .\Website-ANI
npm.cmd ci
```

Nếu tải bằng **Code → Download ZIP**, giải nén, mở PowerShell trong thư mục chứa `package.json` và chạy `npm.cmd ci`.

## 3. Khởi tạo cơ sở dữ liệu

1. Mở SSMS, kết nối máy chủ `localhost` bằng Windows Authentication với tài khoản có quyền tạo cơ sở dữ liệu.
2. Nếu đã có `QL_TRUNG_TAM_ANH_NGU_ANI`, hãy dùng một SQL Server riêng để thử bản mẫu. Không xóa cơ sở dữ liệu đang sử dụng.
3. Chọn **File → Open → File**, mở `database/ANI_DATABASE_FULL.sql` và nhấn **F5** để chạy toàn bộ tệp trong cửa sổ truy vấn mới. Tệp đã gồm cấu trúc, dữ liệu mẫu và 7 đối tượng nghiệp vụ.
4. Làm mới mục **Databases**. Mở **New Query** và kiểm tra bằng câu lệnh sau.

```sql
USE [QL_TRUNG_TAM_ANH_NGU_ANI];
GO
SELECT (SELECT COUNT(*) FROM sys.tables WHERE is_ms_shipped=0) AS SoBang,
       (SELECT COUNT(*) FROM sys.views WHERE is_ms_shipped=0) AS SoView,
       (SELECT COUNT(*) FROM sys.procedures WHERE is_ms_shipped=0) AS SoThuTuc,
       (SELECT COUNT(*) FROM sys.triggers WHERE parent_class=1 AND is_disabled=0) AS SoTrigger;
```

Bản mẫu mới cài có 12 bảng, 2 View, 3 Stored Procedure và 2 Trigger. Các thủ tục hỗ trợ Database Diagrams của SSMS có thể làm tăng số thủ tục sau khi tạo sơ đồ.

## 4. Kiểm tra kết nối và cấu hình email

Trong `config/db.js`, kiểm tra tên máy chủ `localhost`, tên cơ sở dữ liệu `QL_TRUNG_TAM_ANH_NGU_ANI` và trình điều khiển ODBC 18. Nếu dùng SQL Server Express có tên instance, thay giá trị server bằng tên thực tế, ví dụ `'localhost\\SQLEXPRESS'` trong JavaScript. Tài khoản Windows chạy Node.js cần quyền truy cập cơ sở dữ liệu này.

Để thử gửi OTP, tạo tệp cấu hình riêng nếu chưa có.

```powershell
if (-not (Test-Path .\config\SMTP.env)) {
    Copy-Item .\config\SMTP.env.example .\config\SMTP.env
}
```

Điền `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER` và `SMTP_PASS` theo tài khoản gửi thư. Giữ tệp này trên máy cá nhân. Các địa chỉ mẫu dùng miền `example.invalid` không nhận được thư. Khi thử OTP, dùng hồ sơ thử với địa chỉ email do bạn kiểm soát. Có thể bỏ qua cấu hình SMTP để chạy các chức năng không cần gửi email.

## 5. Kiểm thử và chạy website

Từ thư mục chứa `package.json`, chạy lần lượt các lệnh sau.

```powershell
npm.cmd test
npm.cmd start
```

Kết quả `OK` xác nhận bộ kiểm thử khôi phục mật khẩu dùng dữ liệu và dịch vụ thư mô phỏng. Kiểm tra thêm thông báo kết nối SQL Server thành công trong Terminal.

Truy cập [trang đăng nhập ANI](http://localhost:3000/login.html) và dùng tài khoản thử nghiệm được cung cấp riêng. Giữ Terminal mở khi sử dụng website. Nhấn **Ctrl + C** để dừng máy chủ.

Nếu không kết nối được SQL Server, kiểm tra dịch vụ SQL Server, tên instance, quyền Windows và ODBC Driver 18. Nếu cổng 3000 đang được dùng bởi một phiên ANI khác, dừng phiên đó trước khi khởi chạy lại.

## 6. Cấu trúc mã nguồn

| Thành phần | Nội dung |
| --- | --- |
| `config/` | Kết nối SQL Server và cấu hình SMTP mẫu |
| `database/` | Kịch bản khởi tạo cơ sở dữ liệu mẫu |
| `public/` | Các trang HTML, CSS, JavaScript, ảnh, phông chữ và thư viện giao diện |
| `services/` | Xử lý tài khoản và khôi phục mật khẩu |
| `tests/` | Kiểm thử tự động |
| `server.js` | Khởi chạy Express, xử lý API và phân quyền |
| `package.json`, `package-lock.json` | Lệnh chạy và phiên bản thư viện |
