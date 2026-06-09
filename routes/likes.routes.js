const express = require('express');
const pool = require('../db');
const { requireAuth } = require('../middleware/auth.middleware');

const router = express.Router();

// POST /api/likes/toggle/:postId
router.post('/toggle/:postId', requireAuth, async (req, res) => {
  try {
    const user = req.session.user;
    const postId = req.params.postId;

    // Check if post exists
    const [postCheck] = await pool.execute('SELECT id FROM posts WHERE id = ?', [postId]);
    if (postCheck.length === 0) {
      return res.status(404).json({ success: false, message: 'הפוסט לא נמצא.' });
    }

    // Check if user already liked this post
    const [existingLike] = await pool.execute(
      'SELECT id FROM likes WHERE post_id = ? AND user_id = ?',
      [postId, user.id]
    );

    if (existingLike.length > 0) {
      // Unlike
      await pool.execute(
        'DELETE FROM likes WHERE post_id = ? AND user_id = ?',
        [postId, user.id]
      );

      // Get updated like count
      const [countResult] = await pool.execute(
        'SELECT COUNT(*) AS likeCount FROM likes WHERE post_id = ?',
        [postId]
      );
      const likeCount = countResult[0].likeCount;

      res.json({
        success: true,
        liked: false,
        message: 'הלייק הוסר.',
        likeCount
      });
    } else {
      // Like
      await pool.execute(
        'INSERT INTO likes (post_id, user_id) VALUES (?, ?)',
        [postId, user.id]
      );

      // Get updated like count
      const [countResult] = await pool.execute(
        'SELECT COUNT(*) AS likeCount FROM likes WHERE post_id = ?',
        [postId]
      );
      const likeCount = countResult[0].likeCount;

      res.json({
        success: true,
        liked: true,
        message: 'הלייק נוסף.',
        likeCount
      });
    }
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'שגיאת שרת בעדכון לייק.' });
  }
});

// GET /api/likes/post/:postId
router.get('/post/:postId', requireAuth, async (req, res) => {
  try {
    const user = req.session.user;
    const postId = req.params.postId;

    const [countResult] = await pool.execute(
      'SELECT COUNT(*) AS likeCount FROM likes WHERE post_id = ?',
      [postId]
    );
    const likeCount = countResult[0].likeCount;

    const [likedByMe] = await pool.execute(
      'SELECT id FROM likes WHERE post_id = ? AND user_id = ?',
      [postId, user.id]
    );

    res.json({
      success: true,
      likeCount,
      likedByMe: likedByMe.length > 0
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'שגיאת שרת בטעינת לייקים.' });
  }
});

module.exports = router;
