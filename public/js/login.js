const loginForm = document.getElementById('loginForm');
const messageDiv = document.getElementById('message');
const passwordInput = document.getElementById('password');
const togglePassword = document.getElementById('togglePassword');

if (togglePassword && passwordInput) {
  togglePassword.addEventListener('click', () => {
    const isHidden = passwordInput.type === 'password';
    passwordInput.type = isHidden ? 'text' : 'password';
    togglePassword.textContent = isHidden ? '🙈' : '👁';
  });
}

loginForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  messageDiv.textContent = '';
  messageDiv.className = 'message';

  const email = document.getElementById('email').value.trim();
  const password = document.getElementById('password').value;

  try {
    const response = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    const data = await response.json();
    if (!response.ok) {
      messageDiv.textContent = data.message || 'שגיאה בהתחברות.';
      messageDiv.classList.add('error');
      return;
    }
    messageDiv.textContent = data.message;
    messageDiv.classList.add('success');
    window.location.href = 'home.html';
  } catch (err) {
    messageDiv.textContent = 'שגיאת רשת, נסה שוב.';
    messageDiv.classList.add('error');
    console.error(err);
  }
});
