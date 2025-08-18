const { Pool } = require('pg');

function getSessionTokenFromRequest(req) {
  // Try to get session from cookie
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
    // Get session token
    const sessionToken = getSessionTokenFromRequest(req);
    
    // Create database connection
    pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: { rejectUnauthorized: false }
    });
    
    let sessionInfo = null;
    let userInfo = null;
    
    if (sessionToken) {
      // Check session in database
      const sessionResult = await pool.query(`
        SELECT s.*, u.username, u.email
        FROM user_sessions s
        LEFT JOIN users u ON s.user_id = u.id
        WHERE s.session_token = $1
      `, [sessionToken]);
      
      sessionInfo = sessionResult.rows[0];
      
      if (sessionInfo) {
        // Get full user info
        const userResult = await pool.query(`
          SELECT id, username, email, level, xp, streak, created_at
          FROM users
          WHERE id = $1
        `, [sessionInfo.user_id]);
        
        userInfo = userResult.rows[0];
      }
    }
    
    res.status(200).json({
      message: 'Session debug info',
      cookies: req.headers.cookie || 'No cookies',
      sessionToken: sessionToken || 'No session token found',
      sessionInDb: sessionInfo || 'Session not found in database',
      userInfo: userInfo || 'User not found',
      now: new Date().toISOString(),
      allHeaders: req.headers
    });
    
  } catch (error) {
    console.error('Debug me error:', error);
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
