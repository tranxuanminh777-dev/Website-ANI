
async function loadUser() {
    try {
        const response = await fetch('/api/me', {
            cache: 'no-store'
        });

        if (response.status === 401) {
            window.location.replace('/login.html');
            return;
        }

        if (!response.ok) {
            throw new Error('Không thể lấy thông tin người dùng');
        }

        const user = await response.json();

        const hoTen = document.getElementById('userName');
        const vaiTro = document.getElementById('userRole');

        if (hoTen) {
            hoTen.textContent = user.HoTen;
        }

        if (vaiTro) {
            if (user.VaiTro === 'HocVien') {
                vaiTro.textContent = 'Học viên';
            } else if (user.VaiTro === 'GiangVien') {
                vaiTro.textContent = 'Giảng viên';
            } else {
                vaiTro.textContent = user.ChucVu;
            }
        }

    } catch (error) {
        console.error(error);
    }
}

async function logout() {
    try {
        const response = await fetch('/api/logout', {
            method: 'POST'
        });

        if (response.ok) {
            window.location.replace('/login.html');
        } else {
            alert('Đăng xuất thất bại!');
        }

    } catch (error) {
        alert('Không thể kết nối đến máy chủ!');
    }
}

document.addEventListener('DOMContentLoaded', function () {
    loadUser();

    const btnLogout = document.getElementById('btnLogout');

    if (btnLogout) {
        btnLogout.addEventListener('click', function (event) {
            event.preventDefault();
            logout();
        });
    }
});

window.addEventListener('pageshow', function (event) {
    if (event.persisted) {
        loadUser();
    }
});
// ==================================================
// TẢI GIAO DIỆN DÙNG CHUNG
// ==================================================

(function () {

    if (document.getElementById('aniLayoutScript')) {
        return;
    }

    const script = document.createElement('script');

    script.id = 'aniLayoutScript';

    script.src = '/js/layout.js';

    document.head.appendChild(script);

})();