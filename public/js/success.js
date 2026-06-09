const userInfoDiv = document.getElementById('userInfo');
const messageDiv = document.getElementById('message');
const logoutButton = document.getElementById('logoutButton');

async function loadUser() {
  try {
    const response = await fetch('/api/auth/me');
    const data = await response.json();
    if (!response.ok || !data.success) {
      window.location.href = 'login.html';
      return;
    }
    const user = data.user;
    userInfoDiv.innerHTML = `
      <p><strong>שם משתמש:</strong> ${user.username}</p>
      <p><strong>אימייל:</strong> ${user.email}</p>
      <p><strong>עיר:</strong> ${user.city}</p>
      <p><strong>תפקיד:</strong> ${user.role}</p>
    `;
  } catch (err) {
    console.error(err);
    window.location.href = 'login.html';
  }
}

logoutButton.addEventListener('click', async () => {
  try {
    const response = await fetch('/api/auth/logout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    });
    const data = await response.json();
    if (response.ok && data.success) {
      window.location.href = 'login.html';
      return;
    }
    messageDiv.textContent = data.message || 'שגיאה בהתנתקות.';
    messageDiv.classList.add('error');
  } catch (err) {
    messageDiv.textContent = 'שגיאת רשת, נסה שוב.';
    messageDiv.classList.add('error');
    console.error(err);
  }
});

loadUser();
