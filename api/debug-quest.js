const { Pool } = require('pg');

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
    console.log('Debug quest API called');
    
    // Test database connection
    pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: { rejectUnauthorized: false }
    });

    console.log('Database pool created');

    // Check if quests table exists
    const tableExists = await pool.query(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_name = 'quests'
      );
    `);
    
    console.log('Quests table exists:', tableExists.rows[0].exists);

    // Count quests
    let questCount = 0;
    if (tableExists.rows[0].exists) {
      const countResult = await pool.query('SELECT COUNT(*) as count FROM quests');
      questCount = countResult.rows[0].count;
    }

    console.log('Quest count:', questCount);

    // Try to get today's quest
    const today = new Date().toISOString().split('T')[0];
    console.log('Today:', today);

    let todayQuest = null;
    if (tableExists.rows[0].exists) {
      const todayResult = await pool.query(`
        SELECT * FROM quests 
        WHERE is_daily = true AND date = $1
      `, [today]);
      
      todayQuest = todayResult.rows[0] || null;
      console.log('Today quest:', todayQuest);
    }

    res.status(200).json({
      message: 'Quest debug info',
      database_connected: true,
      quests_table_exists: tableExists.rows[0].exists,
      quest_count: questCount,
      today: today,
      today_quest: todayQuest,
      env_database_url_length: process.env.DATABASE_URL?.length || 0
    });
    
  } catch (error) {
    console.error('Debug quest error:', error);
    res.status(500).json({ 
      error: 'Debug quest error',
      message: error.message,
      stack: error.stack
    });
  } finally {
    if (pool) {
      await pool.end();
    }
  }
};
