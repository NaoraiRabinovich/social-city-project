const express = require('express');
const pool = require('../db');
const { requireAuth } = require('../middleware/auth.middleware');

const router = express.Router();

// GET /api/comments/post/:postId
router.get('/post/:postId', requireAuth, async (req, res) => {
  try {
    const postId = req.params.postId;
    
    const query = `
      SELECT c.id, c.post_id, c.user_id, c.content, c.created_at, u.username
      FROM comments c
      JOIN users u ON c.user_id = u.id
      WHERE c.post_id = ?
      ORDER BY c.created_at ASC
    `;
    
    const [comments] = await pool.execute(query, [postId]);
    res.json({ success: true, comments });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'שגיאת שרת בטעינת תגובות.' });
  }
});

// POST /api/comments/post/:postId
router.post('/post/:postId', requireAuth, async (req, res) => {
  try {
    const user = req.session.user;
    const postId = req.params.postId;
    const { content } = req.body;

    if (!content || !content.trim()) {
      return res.status(400).json({ success: false, message: 'יש להזין תוכן לתגובה.' });
    }

    if (user.is_blocked === 1) {
      return res.status(403).json({ success: false, message: 'החשבון שלך חסום. לא ניתן להגיב.' });
    }

    // Check if post exists
    const [postCheck] = await pool.execute('SELECT id FROM posts WHERE id = ?', [postId]);
    if (postCheck.length === 0) {
      return res.status(404).json({ success: false, message: 'הפוסט לא נמצא.' });
    }

    await pool.execute(
      'INSERT INTO comments (post_id, user_id, content) VALUES (?, ?, ?)',
      [postId, user.id, content.trim()]
    );

    res.json({ success: true, message: 'התגובה נוספה בהצלחה.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'שגיאת שרת בהוספת תגובה.' });
  }
});

// DELETE /api/comments/:commentId
router.delete('/:commentId', requireAuth, async (req, res) => {
  try {
    const user = req.session.user;
    const commentId = req.params.commentId;

    const [comments] = await pool.execute('SELECT user_id FROM comments WHERE id = ?', [commentId]);
    if (comments.length === 0) {
      return res.status(404).json({ success: false, message: 'התגובה לא נמצאה.' });
    }

    const commentOwnerId = comments[0].user_id;
    if (user.role !== 'admin' && user.id !== commentOwnerId) {
      return res.status(403).json({ success: false, message: 'אין לך הרשאה למחוק תגובה זו.' });
    }

    await pool.execute('DELETE FROM comments WHERE id = ?', [commentId]);
    res.json({ success: true, message: 'התגובה נמחקה בהצלחה.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'שגיאת שרת במחיקת תגובה.' });
  }
});

module.exports = router;
