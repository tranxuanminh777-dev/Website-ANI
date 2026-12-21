
const loginForm = document.getElementById('loginForm');
const thongBao = document.getElementById('thongBao');
const btnLogin = document.getElementById('btnLogin');

loginForm.addEventListener('submit', async function (event) {
    event.preventDefault();

    const TenDN = document.getElementById('tenDN').value.trim();
    const MatKhau = document.getElementById('matKhau').value;

    thongBao.classList.add('d-none');

    btnLogin.disabled = true;
    btnLogin.textContent = 'Đang đăng nhập...';

    try {
        const response = await fetch('/api/login', {
            method: 'POST',

            headers: {
                'Content-Type': 'application/json'
            },

            body: JSON.stringify({
                TenDN: TenDN,
                MatKhau: MatKhau
            })
        });

        const data = await response.json();

        if (response.ok) {
            window.location.href = data.redirect;
        } else {
            thongBao.textContent = data.message;
            thongBao.classList.remove('d-none');
        }

    } catch (error) {
        thongBao.textContent = 'Không thể kết nối đến máy chủ!';
        thongBao.classList.remove('d-none');

    } finally {
        btnLogin.disabled = false;
        btnLogin.textContent = 'Đăng nhập';
    }
});
