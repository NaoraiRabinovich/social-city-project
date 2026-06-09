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
let expandedComments = {}; // Track which posts have expanded comments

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
      const canDeletePost = currentUser && (currentUser.role === 'admin' || currentUser.id === post.user_id);
      const deleteButtonHTML = canDeletePost 
        ? `<button class="btn btn-delete" data-post-id="${post.id}">מחק</button>` 
        : '';

      const likeButtonText = post.liked_by_me ? 'אהבתי ✓' : 'אהבתי';
      const likeButtonClass = post.liked_by_me ? 'btn btn-like-active' : 'btn btn-like';

      const card = document.createElement('div');
      card.className = 'card post-card';
      card.innerHTML = `
        <div class="post-header">
          <div>
            <div class="post-author">${escapeHtml(post.username)}</div>
            <div class="post-meta">${escapeHtml(post.city)} • ${new Date(post.created_at).toLocaleString('he-IL', { dateStyle: 'medium', timeStyle: 'short' })}</div>
          </div>
          <span class="post-tag">קהילת העיר</span>
        </div>
        <div class="post-content">${escapeHtml(post.content)}</div>
        <div class="post-actions">
          <div class="post-action-buttons">
            <button class="${likeButtonClass}" data-post-id="${post.id}" data-action="like">${likeButtonText}</button>
            <span class="like-count">${post.like_count}</span>
            
            <button class="btn btn-comment-toggle" data-post-id="${post.id}" data-action="toggle-comments">תגובות (${post.comment_count})</button>
            
            <button class="btn btn-secondary" onclick="alert('הדיווח ייבנה בשלב הבא')">דווח</button>
          </div>
          ${deleteButtonHTML}
        </div>

        <div class="comments-section" id="comments-${post.id}" style="display:none;">
          <div class="comments-list" id="comments-list-${post.id}"></div>
          
          <div class="comment-input-box">
            <textarea id="comment-input-${post.id}" placeholder="כתוב תגובה..." maxlength="500"></textarea>
            <button class="btn btn-primary" data-post-id="${post.id}" data-action="add-comment">שלח תגובה</button>
          </div>
        </div>
      `;

      // Add delete post listener
      const deleteButton = card.querySelector('.btn-delete');
      if (deleteButton) {
        deleteButton.addEventListener('click', () => handleDeletePost(post.id));
      }

      // Add like button listener
      const likeButton = card.querySelector('[data-action="like"]');
      if (likeButton) {
        likeButton.addEventListener('click', () => handleLike(post.id));
      }

      // Add toggle comments listener
      const toggleCommentsButton = card.querySelector('.btn-comment-toggle');
      if (toggleCommentsButton) {
        toggleCommentsButton.addEventListener('click', () => handleToggleComments(post.id));
      }

      // Add comment button listener
      const addCommentButton = card.querySelector('[data-action="add-comment"]');
      if (addCommentButton) {
        addCommentButton.addEventListener('click', () => handleAddComment(post.id));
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

async function handleLike(postId) {
  try {
    const response = await fetch(`/api/likes/toggle/${postId}`, { method: 'POST' });
    const data = await response.json();
    
    if (!response.ok) {
      if (response.status === 401) {
        window.location.href = 'login.html';
        return;
      }
      postMessage.textContent = data.message || 'שגיאה בעדכון לייק.';
      postMessage.className = 'message error';
      return;
    }

    // Reload posts to update like count and button state
    loadPosts();
  } catch (err) {
    console.error(err);
    postMessage.textContent = 'שגיאת רשת בעדכון לייק.';
    postMessage.className = 'message error';
  }
}

async function handleToggleComments(postId) {
  const commentsSection = document.getElementById(`comments-${postId}`);
  
  if (expandedComments[postId]) {
    // Collapse
    commentsSection.style.display = 'none';
    expandedComments[postId] = false;
  } else {
    // Expand and load comments
    expandedComments[postId] = true;
    commentsSection.style.display = 'block';
    await loadComments(postId);
  }
}

async function loadComments(postId) {
  try {
    const response = await fetch(`/api/comments/post/${postId}`);
    const data = await response.json();

    if (!response.ok || !data.success) {
      if (response.status === 401) {
        window.location.href = 'login.html';
        return;
      }
      postMessage.textContent = data.message || 'לא ניתן לטעון את התגובות.';
      postMessage.className = 'message error';
      return;
    }

    const commentsList = document.getElementById(`comments-list-${postId}`);
    commentsList.innerHTML = '';

    if (data.comments.length === 0) {
      commentsList.innerHTML = '<p class="no-comments">אין תגובות עדיין</p>';
      return;
    }

    data.comments.forEach((comment) => {
      const canDeleteComment = currentUser && (currentUser.role === 'admin' || currentUser.id === comment.user_id);
      const deleteButtonHTML = canDeleteComment
        ? `<button class="btn btn-delete-comment" data-comment-id="${comment.id}">מחק</button>`
        : '';

      const commentDiv = document.createElement('div');
      commentDiv.className = 'comment-item';
      commentDiv.innerHTML = `
        <div class="comment-header">
          <div class="comment-author">${escapeHtml(comment.username)}</div>
          <div class="comment-time">${new Date(comment.created_at).toLocaleString('he-IL', { dateStyle: 'short', timeStyle: 'short' })}</div>
        </div>
        <div class="comment-content">${escapeHtml(comment.content)}</div>
        ${deleteButtonHTML}
      `;

      const deleteButton = commentDiv.querySelector('.btn-delete-comment');
      if (deleteButton) {
        deleteButton.addEventListener('click', () => handleDeleteComment(postId, comment.id));
      }

      commentsList.appendChild(commentDiv);
    });
  } catch (err) {
    console.error(err);
    postMessage.textContent = 'שגיאת רשת בטעינת תגובות.';
    postMessage.className = 'message error';
  }
}

async function handleAddComment(postId) {
  const textarea = document.getElementById(`comment-input-${postId}`);
  const content = textarea.value.trim();

  if (!content) {
    postMessage.textContent = 'יש להזין תוכן לתגובה.';
    postMessage.className = 'message error';
    return;
  }

  try {
    const response = await fetch(`/api/comments/post/${postId}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content })
    });

    const data = await response.json();

    if (!response.ok) {
      if (response.status === 401) {
        window.location.href = 'login.html';
        return;
      }
      postMessage.textContent = data.message || 'לא ניתן להוסיף את התגובה.';
      postMessage.className = 'message error';
      return;
    }

    textarea.value = '';
    postMessage.textContent = 'התגובה נוספה בהצלחה.';
    postMessage.className = 'message success';

    // Reload comments and posts
    await loadComments(postId);
    await loadPosts();
  } catch (err) {
    console.error(err);
    postMessage.textContent = 'שגיאת רשת בהוספת תגובה.';
    postMessage.className = 'message error';
  }
}

async function handleDeleteComment(postId, commentId) {
  const confirmed = confirm('האם למחוק את התגובה?');
  if (!confirmed) {
    return;
  }

  try {
    const response = await fetch(`/api/comments/${commentId}`, { method: 'DELETE' });
    const data = await response.json();

    if (!response.ok) {
      if (response.status === 401) {
        window.location.href = 'login.html';
        return;
      }
      postMessage.textContent = data.message || 'לא ניתן למחוק את התגובה.';
      postMessage.className = 'message error';
      return;
    }

    postMessage.textContent = 'התגובה נמחקה בהצלחה.';
    postMessage.className = 'message success';
    
    // Reload posts and comments
    await loadPosts();
    if (expandedComments[postId]) {
      await loadComments(postId);
    }
  } catch (err) {
    console.error(err);
    postMessage.textContent = 'שגיאת רשת במחיקה.';
    postMessage.className = 'message error';
  }
}

async function handleDeletePost(postId) {
  const confirmed = confirm('האם אתה בטוח שברצונך למחוק את הפוסט?');
  if (!confirmed) {
    return;
  }
  try {
    const response = await fetch(`/api/posts/${postId}`, { method: 'DELETE' });
    const data = await response.json();
    if (!response.ok) {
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
