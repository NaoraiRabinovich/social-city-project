const registerForm = document.getElementById('registerForm');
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

registerForm.addEventListener('submit', async (event) => 
  event.preventDefault();
  messageDiv.textContent = '';
  messageDiv.className = 'message';

  const username = document.getElementById('username').value.trim();
  const email = document.getElementById('email').value.trim();
  const password = document.getElementById('password').value;
  const city = document.getElementById('city').value.trim();
  const age = document.getElementById('age').value;

  if (Number(age) < 16) {
    messageDiv.textContent = 'הגיל חייב להיות לפחות 16.';
    messageDiv.classList.add('error');
    return;
  }

  try {
    const response = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, email, password, city, age })
    });
    const data = await response.json();
    if (!response.ok) {
      messageDiv.textContent = data.message || 'שגיאה בהרשמה.';
      messageDiv.classList.add('error');
      return;
    }
    messageDiv.textContent = data.message;
    messageDiv.classList.add('success');
    setTimeout(() => {
      window.location.href = 'login.html';
    }, 1000);
  } catch (err) {
    messageDiv.textContent = 'שגיאת רשת, נסה שוב.';
    messageDiv.classList.add('error');
    console.error(err);
  }
});
