-- Database schema for stage 1 authentication flow
CREATE DATABASE IF NOT EXISTS social_city CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci;
USE social_city;

CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  city VARCHAR(100) NOT NULL,
  age INT NOT NULL,
  role ENUM('user','admin') DEFAULT 'user',
  is_blocked TINYINT DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS posts (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  city VARCHAR(100) NOT NULL,
  content TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS comments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  post_id INT NOT NULL,
  user_id INT NOT NULL,
  content TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS likes (
  id INT AUTO_INCREMENT PRIMARY KEY,
  post_id INT NOT NULL,
  user_id INT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY unique_like (post_id, user_id),
  FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- הערה: כדי להוסיף משתמש admin לבדיקה, השתמש ב-phpMyAdmin או בפקודה זו אחרי הרשמה רגילה:
-- UPDATE users SET role='admin' WHERE email='admin@socialcity.co.il';
--
-- אם תרצה להוסיף משתמש admin ישירות עם סיסמה מוצפנת, אתה צריך להוציא קודם את ה-hash ב-bcrypt.
-- דוגמה: הסיסמה Admin123 כ-bcrypt hash = $2b$10$YJjK3J1K5L9M2Z7Q8W3X4YjK3J1K5L9M2Z7Q8W3X4Y (זה לדוגמה בלבד)
--
-- פקודת SQL דוגמה (עם hash אמיתי):
-- INSERT INTO users (username, email, password, city, age, role) 
-- VALUES ('מנהל מערכת', 'admin@socialcity.co.il', '[BCRYPT_HASH]', 'קריית אתא', 30, 'admin');
