const express = require('express');
const bcrypt = require('bcrypt');
const pool = require('../db');
const { requireAuth } = require('../middleware/auth.middleware');

const router = express.Router();

router.post('/register', async (req, res) => {
  try {
    const { username, email, password, city, age } = req.body;
    if (!username || !email || !password || !city || !age) {
      return res.status(400).json({ success: false, message: 'יש למלא את כל השדות.' });
    }
    if (Number(age) < 16) {
      return res.status(400).json({ success: false, message: 'הגיל חייב להיות לפחות 16.' });
    }
    const [existing] = await pool.execute('SELECT id FROM users WHERE email = ?', [email]);
    if (existing.length > 0) {
      return res.status(400).json({ success: false, message: 'אימייל כבר קיים במערכת.' });
    }
    const hashedPassword = await bcrypt.hash(password, 10);
    await pool.execute(
      'INSERT INTO users (username, email, password, city, age) VALUES (?, ?, ?, ?, ?)',
      [username, email, hashedPassword, city, age]
    );
    res.json({ success: true, message: 'נרשמת בהצלחה. כעת תוכל להתחבר.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'שגיאת שרת. נסה שוב מאוחר יותר.' });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'יש להזין אימייל וסיסמה.' });
    }
    const [rows] = await pool.execute('SELECT * FROM users WHERE email = ?', [email]);
    if (rows.length === 0) {
      return res.status(400).json({ success: false, message: 'התחברות נכשלה. אימייל או סיסמה לא נכונים.' });
    }
    const user = rows[0];
    const valid = await bcrypt.compare(password, user.password);
    if (!valid) {
      return res.status(400).json({ success: false, message: 'התחברות נכשלה. אימייל או סיסמה לא נכונים.' });
    }
    req.session.user = {
      id: user.id,
      username: user.username,
      email: user.email,
      city: user.city,
      role: user.role,
      is_blocked: user.is_blocked
    };
    res.json({ success: true, message: 'התחברת בהצלחה', user: req.session.user });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'שגיאת שרת. נסה שוב מאוחר יותר.' });
  }
});

router.get('/me', requireAuth, (req, res) => {
  res.json({ success: true, user: req.session.user });
});

router.post('/logout', requireAuth, (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ success: false, message: 'שגיאה בהתנתקות. נסה שוב.' });
    }
    res.clearCookie('connect.sid');
    res.json({ success: true, message: 'התנתקת בהצלחה.' });
  });
});

module.exports = router;
