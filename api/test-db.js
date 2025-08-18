const { Pool } = require('pg');

module.exports = async (req, res) => {
  // Enable CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  try {
    console.log('Testing database connection...');
    console.log('DATABASE_URL present:', !!process.env.DATABASE_URL);
    console.log('DATABASE_URL length:', process.env.DATABASE_URL?.length || 0);
    
    if (!process.env.DATABASE_URL) {
      return res.status(500).json({ 
        error: 'DATABASE_URL not found',
        env_keys: Object.keys(process.env).filter(k => k.includes('DATABASE') || k.includes('POSTGRES'))
      });
    }

    const pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: { rejectUnauthorized: false }
    });

    console.log('Pool created, testing connection...');
    
    const result = await pool.query('SELECT NOW() as current_time');
    console.log('Database query successful:', result.rows[0]);
    
    await pool.end();
    
    res.status(200).json({ 
      success: true, 
      message: 'Database connection working',
      current_time: result.rows[0].current_time
    });
    
  } catch (error) {
    console.error('Database test error:', error);
    res.status(500).json({ 
      error: 'Database connection failed',
      message: error.message,
      code: error.code
    });
  }
};
