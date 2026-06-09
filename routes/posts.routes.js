const express = require('express');
const pool = require('../db');
const { requireAuth } = require('../middleware/auth.middleware');

const router = express.Router();

router.get('/', requireAuth, async (req, res) => {
  try {
    const user = req.session.user;
    let postsQuery = `SELECT 
      p.id, 
      p.content, 
      p.city, 
      p.created_at, 
      p.user_id, 
      u.username,
      (SELECT COUNT(*) FROM likes WHERE likes.post_id = p.id) AS like_count,
      (SELECT COUNT(*) FROM comments WHERE comments.post_id = p.id) AS comment_count,
      EXISTS(
        SELECT 1 FROM likes 
        WHERE likes.post_id = p.id 
        AND likes.user_id = ?
      ) AS liked_by_me
      FROM posts p
      JOIN users u ON p.user_id = u.id`;
    const params = [user.id];

    if (user.role !== 'admin') {
      postsQuery += ' WHERE p.city = ?';
      params.push(user.city);
    }

    postsQuery += ' ORDER BY p.created_at DESC';
    const [posts] = await pool.execute(postsQuery, params);
    
    const postsWithCounts = posts.map(post => ({
      ...post,
      like_count: parseInt(post.like_count) || 0,
      comment_count: parseInt(post.comment_count) || 0,
      liked_by_me: post.liked_by_me ? true : false
    }));
    
    res.json({ success: true, posts: postsWithCounts });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'שגיאת שרת. לא ניתן לטעון את הפוסטים.' });
  }
});

router.post('/', requireAuth, async (req, res) => {
  try {
    const user = req.session.user;
    const { content } = req.body;
    if (!content || !content.trim()) {
      return res.status(400).json({ success: false, message: 'יש להזין תוכן לפוסט.' });
    }
    if (user.is_blocked === 1) {
      return res.status(403).json({ success: false, message: 'החשבון שלך חסום. לא ניתן לפרסם פוסטים.' });
    }
    await pool.execute(
      'INSERT INTO posts (user_id, city, content) VALUES (?, ?, ?)',
      [user.id, user.city, content.trim()]
    );
    res.json({ success: true, message: 'הפוסט פורסם בהצלחה.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'שגיאת שרת. לא ניתן לפרסם את הפוסט.' });
  }
});

router.delete('/:id', requireAuth, async (req, res) => {
  try {
    const user = req.session.user;
    const postId = req.params.id;
    const [rows] = await pool.execute('SELECT user_id FROM posts WHERE id = ?', [postId]);
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'הפוסט לא נמצא.' });
    }
    const postOwnerId = rows[0].user_id;
    if (user.role !== 'admin' && user.id !== postOwnerId) {
      return res.status(403).json({ success: false, message: 'אין לך הרשאה למחוק פוסט זה.' });
    }
    await pool.execute('DELETE FROM posts WHERE id = ?', [postId]);
    res.json({ success: true, message: 'הפוסט נמחק בהצלחה.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'שגיאת שרת. לא ניתן למחוק את הפוסט.' });
  }
});

module.exports = router;
