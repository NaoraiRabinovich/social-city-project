const headerUsername = document.getElementById('headerUsername');
const headerCity = document.getElementById('headerCity');
const roleDisplay = document.getElementById('roleDisplay');
const adminBadge = document.getElementById('adminBadge');
const panelCity = document.getElementById('panelCity');
const publishButton = document.getElementById('publishButton');
const postContent = document.getElementById('postContent');
const postMessage = document.getElementById('postMessage');
const postsList = document.getElementById('postsList');
const emptyState = document.getElementById('emptyState');
const emptyStateTitle = document.getElementById('emptyStateTitle');
const feedTitle = document.getElementById('feedTitle');
const logoutButton = document.getElementById('logoutButton');

let currentUser = null;

async function fetchUser() {
  try {
    const response = await fetch('/api/auth/me');
    const data = await response.json();
    if (!response.ok || !data.success) {
      window.location.href = 'login.html';
      return;
    }
    currentUser = data.user;
    headerUsername.textContent = `שלום, ${currentUser.username}`;
    headerCity.textContent = `עיר: ${currentUser.city}`;
    roleDisplay.textContent = currentUser.role === 'admin' ? 'מנהל' : 'משתמש';
    
    if (currentUser.role === 'admin') {
      adminBadge.style.display = 'inline';
      document.getElementById('adminPanelButton').style.display = 'block';
    }
    
    panelCity.textContent = currentUser.city;
    loadPosts();
  } catch (err) {
    console.error(err);
    window.location.href = 'login.html';
  }
}

async function loadPosts() {
  try {
    const response = await fetch('/api/posts');
    const data = await response.json();
    if (!response.ok || !data.success) {
      if (response.status === 401) {
        window.location.href = 'login.html';
        return;
      }
      postMessage.textContent = data.message || 'לא ניתן לטעון פוסטים כעת.';
      postMessage.className = 'message error';
      return;
    }
    
    // עדכן את כותרת הפיד בהתאם לתפקיד
    if (currentUser.role === 'admin') {
      feedTitle.textContent = 'כל הפוסטים במערכת';
      emptyStateTitle.textContent = 'אין פוסטים במערכת כרגע.';
    } else {
      feedTitle.textContent = 'פוסטים מהעיר שלך';
      emptyStateTitle.textContent = 'עדיין אין פוסטים בעיר שלך.';
    }
    
    const posts = data.posts;
    postsList.innerHTML = '';
    if (posts.length === 0) {
      emptyState.style.display = 'block';
      return;
    }
    emptyState.style.display = 'none';
    posts.forEach((post) => {
      const card = document.createElement('div');
      card.className = 'card post-card';
      
      // בדוק אם המשתמש הנוכחי יכול למחוק את הפוסט
      const canDeletePost = currentUser && (currentUser.role === 'admin' || currentUser.id === post.user_id);
      const deleteButtonHTML = canDeletePost 
        ? `<button class="btn btn-delete" data-id="${post.id}">מחק</button>` 
        : '';
      
      card.innerHTML = `
        <div class="post-header">
          <div>
            <div class="post-author">${post.username}</div>
            <div class="post-meta">${post.city} • ${new Date(post.created_at).toLocaleString('he-IL', { dateStyle: 'medium', timeStyle: 'short' })}</div>
          </div>
          <span class="post-tag">קהילת העיר</span>
        </div>
        <div class="post-content">${escapeHtml(post.content)}</div>
        <div class="post-actions">
          <div>
            <button class="btn btn-secondary" onclick="alert('האפשרות תיבנה בשלב הבא')">תגובה</button>
            <button class="btn btn-secondary" onclick="alert('האפשרות תיבנה בשלב הבא')">אהבתי</button>
            <button class="btn btn-secondary" onclick="alert('האפשרות תיבנה בשלב הבא')">דווח</button>
          </div>
          ${deleteButtonHTML}
        </div>
      `;
      
      const deleteButton = card.querySelector('.btn-delete');
      if (deleteButton) {
        deleteButton.addEventListener('click', () => handleDelete(post.id));
      }
      postsList.appendChild(card);
    });
  } catch (err) {
    console.error(err);
    postMessage.textContent = 'שגיאת רשת בטעינת פוסטים.';
    postMessage.className = 'message error';
  }
}

function escapeHtml(text) {
  const map = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;'
  };
  return text.replace(/[&<>"']/g, function(m) { return map[m]; });
}

async function handleDelete(postId) {
  const confirmed = confirm('האם אתה בטוח שברצונך למחוק את הפוסט?');
  if (!confirmed) {
    return;
  }
  try {
    const response = await fetch(`/api/posts/${postId}`, { method: 'DELETE' });
    const data = await response.json();
    if (!response.ok) {
      // טיפול בשגיאות מהשרת
      if (response.status === 403) {
        postMessage.textContent = 'אין לך הרשאה למחוק את הפוסט הזה';
      } else if (response.status === 404) {
        postMessage.textContent = 'הפוסט לא נמצא';
      } else {
        postMessage.textContent = data.message || 'לא ניתן למחוק את הפוסט.';
      }
      postMessage.className = 'message error';
      return;
    }
    postMessage.textContent = data.message || 'הפוסט נמחק בהצלחה.';
    postMessage.className = 'message success';
    loadPosts();
  } catch (err) {
    console.error(err);
    postMessage.textContent = 'שגיאת רשת במחיקה.';
    postMessage.className = 'message error';
  }
}

publishButton.addEventListener('click', async () => {
  postMessage.textContent = '';
  postMessage.className = 'message';
  const content = postContent.value.trim();
  if (!content) {
    postMessage.textContent = 'יש להזין טקסט לפוסט.';
    postMessage.className = 'message error';
    return;
  }
  try {
    const response = await fetch('/api/posts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content })
    });
    const data = await response.json();
    if (!response.ok || !data.success) {
      if (response.status === 401) {
        window.location.href = 'login.html';
        return;
      }
      postMessage.textContent = data.message || 'לא ניתן לפרסם את הפוסט';
      postMessage.className = 'message error';
      return;
    }
    postContent.value = '';
    postMessage.textContent = data.message;
    postMessage.className = 'message success';
    loadPosts();
  } catch (err) {
    console.error(err);
    postMessage.textContent = 'שגיאת רשת בפרסום הפוסט.';
    postMessage.className = 'message error';
  }
});

logoutButton.addEventListener('click', async () => {
  try {
    const response = await fetch('/api/auth/logout', { method: 'POST' });
    const data = await response.json();
    if (response.ok && data.success) {
      window.location.href = 'login.html';
      return;
    }
    postMessage.textContent = data.message || 'שגיאה בהתנתקות.';
    postMessage.className = 'message error';
  } catch (err) {
    console.error(err);
    postMessage.textContent = 'שגיאת רשת בהתנתקות.';
    postMessage.className = 'message error';
  }
});

fetchUser();
