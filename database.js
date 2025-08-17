const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const bcrypt = require('bcryptjs');

// Database file path
const dbPath = path.join(__dirname, 'daily_quest.db');

// Create database connection
const db = new sqlite3.Database(dbPath);

// Initialize database tables
function initDatabase() {
  return new Promise((resolve, reject) => {
    db.serialize(() => {
      // Users table
      db.run(`
        CREATE TABLE IF NOT EXISTS users (
          id TEXT PRIMARY KEY,
          username TEXT UNIQUE NOT NULL,
          email TEXT UNIQUE NOT NULL,
          password TEXT NOT NULL,
          level INTEGER DEFAULT 1,
          xp INTEGER DEFAULT 0,
          streak INTEGER DEFAULT 0,
          createdAt TEXT DEFAULT CURRENT_TIMESTAMP
        )
      `);

      // Sessions table
      db.run(`
        CREATE TABLE IF NOT EXISTS sessions (
          session_id TEXT PRIMARY KEY,
          user_id TEXT NOT NULL,
          expires TEXT NOT NULL,
          FOREIGN KEY (user_id) REFERENCES users (id)
        )
      `);

      // Quest completions table
      db.run(`
        CREATE TABLE IF NOT EXISTS quest_completions (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          user_id TEXT NOT NULL,
          quest_id TEXT NOT NULL,
          completed_at TEXT DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (user_id) REFERENCES users (id)
        )
      `);

      // Friends table
      db.run(`
        CREATE TABLE IF NOT EXISTS friends (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          user_id TEXT NOT NULL,
          friend_id TEXT NOT NULL,
          status TEXT DEFAULT 'pending',
          created_at TEXT DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (user_id) REFERENCES users (id),
          FOREIGN KEY (friend_id) REFERENCES users (id),
          UNIQUE(user_id, friend_id)
        )
      `);

      // Votes table
      db.run(`
        CREATE TABLE IF NOT EXISTS votes (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          user_id TEXT NOT NULL,
          quest_option TEXT NOT NULL,
          voted_at TEXT DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (user_id) REFERENCES users (id),
          UNIQUE(user_id, quest_option)
        )
      `);

      // Insert some mock friends data if it doesn't exist
      db.run(`
        INSERT OR IGNORE INTO users (id, username, email, password, level, xp, streak, createdAt)
        VALUES 
          ('friend-1', 'Alice Johnson', 'alice@example.com', 'mock', 12, 2400, 18, '2024-01-15'),
          ('friend-2', 'Bob Smith', 'bob@example.com', 'mock', 8, 1600, 12, '2024-02-20'),
          ('friend-3', 'Charlie Brown', 'charlie@example.com', 'mock', 15, 3200, 25, '2024-01-10'),
          ('friend-4', 'Diana Prince', 'diana@example.com', 'mock', 6, 1200, 8, '2024-03-05'),
          ('friend-5', 'Eve Wilson', 'eve@example.com', 'mock', 11, 2200, 16, '2024-02-01'),
          ('friend-6', 'Frank Miller', 'frank@example.com', 'mock', 9, 1800, 14, '2024-01-25')
      `);

      console.log('Database initialized successfully');
      resolve();
    });
  });
}

// User operations
const userOps = {
  createUser: (userData) => {
    return new Promise((resolve, reject) => {
      const { id, username, email, password, level = 1, xp = 0, streak = 0 } = userData;
      db.run(
        'INSERT INTO users (id, username, email, password, level, xp, streak) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [id, username, email, password, level, xp, streak],
        function(err) {
          if (err) reject(err);
          else resolve({ id, username, email, level, xp, streak, createdAt: new Date().toISOString() });
        }
      );
    });
  },

  getUserByEmail: (email) => {
    return new Promise((resolve, reject) => {
      db.get('SELECT * FROM users WHERE email = ?', [email], (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });
  },

  getUserById: (id) => {
    return new Promise((resolve, reject) => {
      db.get('SELECT * FROM users WHERE id = ?', [id], (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });
  },

  updateUserStats: (userId, updates) => {
    return new Promise((resolve, reject) => {
      const { level, xp, streak } = updates;
      db.run(
        'UPDATE users SET level = ?, xp = ?, streak = ? WHERE id = ?',
        [level, xp, streak, userId],
        function(err) {
          if (err) reject(err);
          else resolve({ changes: this.changes });
        }
      );
    });
  }
};

// Session operations
const sessionOps = {
  createSession: (sessionId, userId, expires) => {
    return new Promise((resolve, reject) => {
      db.run(
        'INSERT OR REPLACE INTO sessions (session_id, user_id, expires) VALUES (?, ?, ?)',
        [sessionId, userId, expires],
        function(err) {
          if (err) reject(err);
          else resolve();
        }
      );
    });
  },

  getSession: (sessionId) => {
    return new Promise((resolve, reject) => {
      db.get(
        'SELECT * FROM sessions WHERE session_id = ? AND expires > datetime("now")',
        [sessionId],
        (err, row) => {
          if (err) reject(err);
          else resolve(row);
        }
      );
    });
  },

  deleteSession: (sessionId) => {
    return new Promise((resolve, reject) => {
      db.run('DELETE FROM sessions WHERE session_id = ?', [sessionId], function(err) {
        if (err) reject(err);
        else resolve();
      });
    });
  },

  cleanupExpiredSessions: () => {
    return new Promise((resolve, reject) => {
      db.run('DELETE FROM sessions WHERE expires <= datetime("now")', function(err) {
        if (err) reject(err);
        else resolve();
      });
    });
  }
};

// Quest operations
const questOps = {
  recordCompletion: (userId, questId) => {
    return new Promise((resolve, reject) => {
      db.run(
        'INSERT INTO quest_completions (user_id, quest_id) VALUES (?, ?)',
        [userId, questId],
        function(err) {
          if (err) reject(err);
          else resolve({ id: this.lastID });
        }
      );
    });
  },

  getCompletions: (userId) => {
    return new Promise((resolve, reject) => {
      db.all(
        'SELECT * FROM quest_completions WHERE user_id = ? ORDER BY completed_at DESC',
        [userId],
        (err, rows) => {
          if (err) reject(err);
          else resolve(rows);
        }
      );
    });
  },

  getCompletionCount: (userId) => {
    return new Promise((resolve, reject) => {
      db.get(
        'SELECT COUNT(*) as count FROM quest_completions WHERE user_id = ?',
        [userId],
        (err, row) => {
          if (err) reject(err);
          else resolve(row ? row.count : 0);
        }
      );
    });
  }
};

// Friend operations
const friendOps = {
  getFriends: (userId) => {
    return new Promise((resolve, reject) => {
      db.all(
        `SELECT u.id, u.username, u.level, u.xp, u.streak, 
                CASE WHEN f.status = 'accepted' THEN 'online' ELSE 'offline' END as status,
                CASE WHEN f.status = 'accepted' THEN 85 ELSE 0 END as progress
         FROM users u
         LEFT JOIN friends f ON (f.user_id = ? AND f.friend_id = u.id) OR (f.friend_id = ? AND f.user_id = u.id)
         WHERE u.id LIKE 'friend-%' OR f.status = 'accepted'
         ORDER BY u.username`,
        [userId, userId],
        (err, rows) => {
          if (err) reject(err);
          else resolve(rows);
        }
      );
    });
  },

  addFriend: (userId, friendId) => {
    return new Promise((resolve, reject) => {
      db.run(
        'INSERT OR IGNORE INTO friends (user_id, friend_id, status) VALUES (?, ?, "pending")',
        [userId, friendId],
        function(err) {
          if (err) reject(err);
          else resolve({ changes: this.changes });
        }
      );
    });
  }
};

// Vote operations
const voteOps = {
  recordVote: (userId, questOption) => {
    return new Promise((resolve, reject) => {
      db.run(
        'INSERT OR REPLACE INTO votes (user_id, quest_option) VALUES (?, ?)',
        [userId, questOption],
        function(err) {
          if (err) reject(err);
          else resolve();
        }
      );
    });
  },

  getVoteCounts: () => {
    return new Promise((resolve, reject) => {
      db.all(
        'SELECT quest_option, COUNT(*) as votes FROM votes GROUP BY quest_option ORDER BY votes DESC',
        (err, rows) => {
          if (err) reject(err);
          else resolve(rows);
        }
      );
    });
  },

  getUserVotes: (userId) => {
    return new Promise((resolve, reject) => {
      db.all(
        'SELECT quest_option FROM votes WHERE user_id = ?',
        [userId],
        (err, rows) => {
          if (err) reject(err);
          else resolve(rows.map(row => row.quest_option));
        }
      );
    });
  }
};

module.exports = {
  db,
  initDatabase,
  userOps,
  sessionOps,
  questOps,
  friendOps,
  voteOps
};
