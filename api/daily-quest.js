const { Pool } = require('pg');

function getSessionTokenFromRequest(req) {
  const cookies = req.headers.cookie;
  if (cookies) {
    const sessionCookie = cookies.split(';').find(c => c.trim().startsWith('session='));
    if (sessionCookie) {
      return sessionCookie.split('=')[1];
    }
  }
  return null;
}

module.exports = async (req, res) => {
  // Enable CORS with credentials
  res.setHeader('Access-Control-Allow-Origin', req.headers.origin || '*');
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  let pool;
  try {
    // Create database connection
    pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: { rejectUnauthorized: false }
    });

    // Initialize quest table if it doesn't exist
    await pool.query(`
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

    // Seed default quests if none exist
    const questCount = await pool.query('SELECT COUNT(*) as count FROM quests WHERE is_daily = true');
    if (parseInt(questCount.rows[0].count) === 0) {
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
        }
      ];

      for (const quest of defaultQuests) {
        await pool.query(`
          INSERT INTO quests (title, description, type, difficulty, xp_reward, duration_minutes, is_daily)
          VALUES ($1, $2, $3, $4, $5, $6, true)
        `, [quest.title, quest.description, quest.type, quest.difficulty, quest.xp_reward, quest.duration_minutes]);
      }
    }
    
    if (req.method === 'GET') {
      // Get today's daily quest
      const today = new Date().toISOString().split('T')[0];
      
      let questResult = await pool.query(`
        SELECT * FROM quests 
        WHERE is_daily = true AND date = $1
      `, [today]);

      if (questResult.rows.length === 0) {
        // Generate today's quest from available quests
        const availableQuests = await pool.query(`
          SELECT * FROM quests WHERE is_daily = true AND (date IS NULL OR date != $1)
        `, [today]);

        if (availableQuests.rows.length > 0) {
          const randomQuest = availableQuests.rows[Math.floor(Math.random() * availableQuests.rows.length)];
          
          questResult = await pool.query(`
            UPDATE quests 
            SET date = $1, community_participants = $2 
            WHERE id = $3 
            RETURNING *
          `, [today, Math.floor(Math.random() * 100) + 50, randomQuest.id]);
        }
      }

      const dailyQuest = questResult.rows[0];
      
      if (!dailyQuest) {
        return res.status(404).json({ error: 'No daily quest available' });
      }

      // Check if user has completed it (if authenticated)
      let completed = false;
      const sessionToken = getSessionTokenFromRequest(req);
      if (sessionToken) {
        // Create completion table if it doesn't exist
        await pool.query(`
          CREATE TABLE IF NOT EXISTS user_quest_completions (
            id SERIAL PRIMARY KEY,
            user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
            quest_id INTEGER REFERENCES quests(id) ON DELETE CASCADE,
            completed_at TIMESTAMP DEFAULT NOW(),
            UNIQUE(user_id, quest_id, DATE(completed_at))
          );
        `);

        const userResult = await pool.query(`
          SELECT u.id FROM user_sessions s
          JOIN users u ON s.user_id = u.id
          WHERE s.session_token = $1 AND s.expires_at > NOW()
        `, [sessionToken]);

        if (userResult.rows.length > 0) {
          const userId = userResult.rows[0].id;
          const completionResult = await pool.query(`
            SELECT id FROM user_quest_completions 
            WHERE user_id = $1 AND quest_id = $2 AND DATE(completed_at) = CURRENT_DATE
          `, [userId, dailyQuest.id]);
          completed = completionResult.rows.length > 0;
        }
      }

      res.status(200).json({
        id: dailyQuest.id,
        title: dailyQuest.title,
        description: dailyQuest.description,
        type: dailyQuest.type,
        difficulty: dailyQuest.difficulty,
        xp: dailyQuest.xp_reward,
        completed,
        isDaily: true,
        communityParticipants: dailyQuest.community_participants || 0,
        date: dailyQuest.date
      });
      
    } else {
      res.status(405).json({ error: 'Method not allowed' });
    }
    
  } catch (error) {
    console.error('Daily quest error:', error);
    res.status(500).json({ 
      error: 'Internal server error',
      message: error.message 
    });
  } finally {
    if (pool) {
      await pool.end();
    }
  }
};