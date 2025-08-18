const { Pool } = require('pg');

// PostgreSQL connection pool
let pool;

function createPool() {
  if (!pool) {
    pool = new Pool({
      connectionString: process.env.DATABASE_URL || process.env.POSTGRES_URL,
      ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
      max: 20,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 2000,
    });

    pool.on('error', (err) => {
      console.error('Unexpected error on idle client', err);
    });
  }
  return pool;
}

// Initialize database schema
async function initializeDatabase() {
  const client = createPool();
  
  try {
    // Create tables if they don't exist
    await client.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        username VARCHAR(50) UNIQUE NOT NULL,
        email VARCHAR(255) UNIQUE NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        level INTEGER DEFAULT 1,
        xp INTEGER DEFAULT 0,
        streak INTEGER DEFAULT 0,
        last_quest_date DATE,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS quests (
        id SERIAL PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        description TEXT,
        type VARCHAR(50),
        difficulty VARCHAR(20),
        xp_reward INTEGER,
        duration_minutes INTEGER,
        is_daily BOOLEAN DEFAULT false,
        date DATE,
        community_participants INTEGER DEFAULT 0,
        created_at TIMESTAMP DEFAULT NOW()
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS user_quest_completions (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        quest_id INTEGER REFERENCES quests(id) ON DELETE CASCADE,
        completed_at TIMESTAMP DEFAULT NOW(),
        response TEXT,
        UNIQUE(user_id, quest_id, DATE(completed_at))
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS friendships (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        friend_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        status VARCHAR(20) DEFAULT 'accepted',
        created_at TIMESTAMP DEFAULT NOW(),
        UNIQUE(user_id, friend_id)
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS quest_votes (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        quest_option_id INTEGER NOT NULL,
        quest_title VARCHAR(255),
        quest_description TEXT,
        quest_type VARCHAR(50),
        quest_difficulty VARCHAR(20),
        quest_xp INTEGER,
        voted_at TIMESTAMP DEFAULT NOW(),
        vote_date DATE DEFAULT CURRENT_DATE,
        UNIQUE(user_id, quest_option_id, vote_date)
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS user_sessions (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        session_token VARCHAR(255) UNIQUE NOT NULL,
        expires_at TIMESTAMP NOT NULL,
        created_at TIMESTAMP DEFAULT NOW()
      );
    `);

    // Create indexes for better performance
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
      CREATE INDEX IF NOT EXISTS idx_users_username ON users(username);
      CREATE INDEX IF NOT EXISTS idx_quest_completions_user_date ON user_quest_completions(user_id, completed_at);
      CREATE INDEX IF NOT EXISTS idx_quests_daily_date ON quests(is_daily, date);
      CREATE INDEX IF NOT EXISTS idx_friendships_user ON friendships(user_id);
      CREATE INDEX IF NOT EXISTS idx_votes_date ON quest_votes(vote_date);
      CREATE INDEX IF NOT EXISTS idx_sessions_token ON user_sessions(session_token);
      CREATE INDEX IF NOT EXISTS idx_sessions_expires ON user_sessions(expires_at);
    `);

    console.log('Database schema initialized successfully');
    
    // Insert default daily quests if none exist
    await seedDefaultQuests(client);
    
  } catch (error) {
    console.error('Error initializing database:', error);
    throw error;
  }
}

async function seedDefaultQuests(client) {
  try {
    const { rows } = await client.query('SELECT COUNT(*) as count FROM quests WHERE is_daily = true');
    
    if (parseInt(rows[0].count) === 0) {
      const defaultQuests = [
        {
          title: "Take a 15-minute walk",
          description: "Get outside and enjoy some fresh air and movement",
          type: "fitness",
          difficulty: "Easy",
          xp_reward: 50,
          duration_minutes: 15
        },
        {
          title: "Drink 8 glasses of water today",
          description: "Stay hydrated throughout the day",
          type: "health",
          difficulty: "Easy", 
          xp_reward: 40,
          duration_minutes: 60
        },
        {
          title: "Organize one small area of your space",
          description: "Pick a drawer, shelf, or corner and tidy it up",
          type: "organization",
          difficulty: "Easy",
          xp_reward: 60,
          duration_minutes: 20
        },
        {
          title: "Call or text a friend you haven't spoken to recently",
          description: "Reconnect with someone you care about",
          type: "social",
          difficulty: "Easy",
          xp_reward: 70,
          duration_minutes: 10
        },
        {
          title: "Practice gratitude for 10 minutes",
          description: "Write down or think about things you're grateful for",
          type: "mindfulness",
          difficulty: "Easy",
          xp_reward: 50,
          duration_minutes: 10
        }
      ];

      for (const quest of defaultQuests) {
        await client.query(`
          INSERT INTO quests (title, description, type, difficulty, xp_reward, duration_minutes, is_daily)
          VALUES ($1, $2, $3, $4, $5, $6, true)
        `, [quest.title, quest.description, quest.type, quest.difficulty, quest.xp_reward, quest.duration_minutes]);
      }
      
      console.log('Default quests seeded successfully');
    }
  } catch (error) {
    console.error('Error seeding default quests:', error);
  }
}

// Database operations
const db = {
  // Initialize
  async init() {
    await initializeDatabase();
  },

  // Query wrapper
  async query(text, params) {
    const client = createPool();
    try {
      const result = await client.query(text, params);
      return result;
    } catch (error) {
      console.error('Database query error:', error);
      throw error;
    }
  },

  // Transaction wrapper
  async transaction(callback) {
    const client = await createPool().connect();
    try {
      await client.query('BEGIN');
      const result = await callback(client);
      await client.query('COMMIT');
      return result;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  },

  // User operations
  async createUser(userData) {
    const { username, email, passwordHash } = userData;
    const result = await this.query(`
      INSERT INTO users (username, email, password_hash) 
      VALUES ($1, $2, $3) 
      RETURNING id, username, email, level, xp, streak, created_at
    `, [username, email, passwordHash]);
    return result.rows[0];
  },

  async getUserByEmail(email) {
    const result = await this.query('SELECT * FROM users WHERE email = $1', [email]);
    return result.rows[0];
  },

  async getUserById(id) {
    const result = await this.query(`
      SELECT id, username, email, level, xp, streak, last_quest_date, created_at 
      FROM users WHERE id = $1
    `, [id]);
    return result.rows[0];
  },

  async updateUserStats(userId, updates) {
    const fields = [];
    const values = [];
    let paramCount = 1;

    Object.entries(updates).forEach(([key, value]) => {
      fields.push(`${key} = $${paramCount}`);
      values.push(value);
      paramCount++;
    });

    values.push(userId);
    
    const result = await this.query(`
      UPDATE users SET ${fields.join(', ')}, updated_at = NOW() 
      WHERE id = $${paramCount}
      RETURNING id, username, email, level, xp, streak
    `, values);
    
    return result.rows[0];
  },

  // Quest operations
  async getTodaysDailyQuest() {
    const today = new Date().toISOString().split('T')[0];
    
    let result = await this.query(`
      SELECT * FROM quests 
      WHERE is_daily = true AND date = $1
    `, [today]);

    if (result.rows.length === 0) {
      // Generate today's quest
      const availableQuests = await this.query(`
        SELECT * FROM quests WHERE is_daily = true AND (date IS NULL OR date != $1)
      `, [today]);

      if (availableQuests.rows.length > 0) {
        const randomQuest = availableQuests.rows[Math.floor(Math.random() * availableQuests.rows.length)];
        
        result = await this.query(`
          UPDATE quests 
          SET date = $1, community_participants = $2 
          WHERE id = $3 
          RETURNING *
        `, [today, Math.floor(Math.random() * 100) + 50, randomQuest.id]);
      }
    }

    return result.rows[0];
  },

  async completeQuest(userId, questId) {
    return await this.transaction(async (client) => {
      // Check if already completed today
      const existing = await client.query(`
        SELECT id FROM user_quest_completions 
        WHERE user_id = $1 AND quest_id = $2 AND DATE(completed_at) = CURRENT_DATE
      `, [userId, questId]);

      if (existing.rows.length > 0) {
        throw new Error('Quest already completed today');
      }

      // Mark quest as completed
      await client.query(`
        INSERT INTO user_quest_completions (user_id, quest_id) 
        VALUES ($1, $2)
      `, [userId, questId]);

      // Get quest details for XP reward
      const questResult = await client.query('SELECT xp_reward FROM quests WHERE id = $1', [questId]);
      const xpReward = questResult.rows[0]?.xp_reward || 0;

      // Update user stats
      await client.query(`
        UPDATE users 
        SET xp = xp + $1, 
            level = CASE WHEN (xp + $1) >= level * 100 THEN level + 1 ELSE level END,
            last_quest_date = CURRENT_DATE,
            streak = CASE 
              WHEN last_quest_date = CURRENT_DATE - INTERVAL '1 day' THEN streak + 1
              WHEN last_quest_date = CURRENT_DATE THEN streak
              ELSE 1 
            END
        WHERE id = $2
      `, [xpReward, userId]);

      return { xpReward };
    });
  },

  async getUserQuestCompletion(userId, questId) {
    const result = await this.query(`
      SELECT * FROM user_quest_completions 
      WHERE user_id = $1 AND quest_id = $2 AND DATE(completed_at) = CURRENT_DATE
    `, [userId, questId]);
    return result.rows[0];
  },

  // Friend operations
  async getFriends(userId) {
    const result = await this.query(`
      SELECT u.id, u.username, u.email, u.level, u.xp, u.streak, 
             CASE WHEN uqc.completed_at IS NOT NULL THEN true ELSE false END as completed_today
      FROM friendships f
      JOIN users u ON (f.friend_id = u.id)
      LEFT JOIN user_quest_completions uqc ON (u.id = uqc.user_id AND DATE(uqc.completed_at) = CURRENT_DATE)
      WHERE f.user_id = $1 AND f.status = 'accepted'
      ORDER BY u.username
    `, [userId]);
    return result.rows;
  },

  async addFriend(userId, friendId) {
    await this.query(`
      INSERT INTO friendships (user_id, friend_id, status) 
      VALUES ($1, $2, 'accepted')
      ON CONFLICT (user_id, friend_id) DO NOTHING
    `, [userId, friendId]);

    // Add reverse relationship
    await this.query(`
      INSERT INTO friendships (user_id, friend_id, status) 
      VALUES ($2, $1, 'accepted')
      ON CONFLICT (user_id, friend_id) DO NOTHING
    `, [userId, friendId]);
  },

  // Voting operations
  async getVotingOptions() {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const tomorrowDate = tomorrow.toISOString().split('T')[0];

    // Get potential quests for voting
    const quests = await this.query(`
      SELECT DISTINCT q.*, 
             COALESCE(v.vote_count, 0) as votes,
             COALESCE(total_voters.total, 0) as total_voters
      FROM quests q
      LEFT JOIN (
        SELECT quest_option_id, COUNT(*) as vote_count
        FROM quest_votes 
        WHERE vote_date = $1
        GROUP BY quest_option_id
      ) v ON q.id = v.quest_option_id
      LEFT JOIN (
        SELECT COUNT(DISTINCT user_id) as total
        FROM quest_votes 
        WHERE vote_date = $1
      ) total_voters ON true
      WHERE q.is_daily = true AND (q.date IS NULL OR q.date != CURRENT_DATE)
      ORDER BY votes DESC, RANDOM()
      LIMIT 4
    `, [tomorrowDate]);

    return quests.rows;
  },

  async castVote(userId, questOptionId) {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const tomorrowDate = tomorrow.toISOString().split('T')[0];

    await this.query(`
      INSERT INTO quest_votes (user_id, quest_option_id, vote_date)
      VALUES ($1, $2, $3)
      ON CONFLICT (user_id, quest_option_id, vote_date) DO NOTHING
    `, [userId, questOptionId, tomorrowDate]);
  },

  // Session management
  async createSession(userId, sessionToken, expiresAt) {
    await this.query(`
      INSERT INTO user_sessions (user_id, session_token, expires_at)
      VALUES ($1, $2, $3)
    `, [userId, sessionToken, expiresAt]);
  },

  async getSessionUser(sessionToken) {
    const result = await this.query(`
      SELECT u.id, u.username, u.email, u.level, u.xp, u.streak
      FROM user_sessions s
      JOIN users u ON s.user_id = u.id
      WHERE s.session_token = $1 AND s.expires_at > NOW()
    `, [sessionToken]);
    return result.rows[0];
  },

  async deleteSession(sessionToken) {
    await this.query('DELETE FROM user_sessions WHERE session_token = $1', [sessionToken]);
  },

  async cleanupExpiredSessions() {
    await this.query('DELETE FROM user_sessions WHERE expires_at <= NOW()');
  }
};

module.exports = db;
