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

  if (req.method !== 'GET') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  let pool;
  try {
    // Get session token
    const sessionToken = getSessionTokenFromRequest(req);
    if (!sessionToken) {
      return res.status(401).json({ error: 'No session token provided' });
    }
    
    // Create database connection
    pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: { rejectUnauthorized: false }
    });
    
    // Get user from session
    const result = await pool.query(`
      SELECT u.id, u.username, u.email, u.level, u.xp, u.streak, u.created_at
      FROM user_sessions s
      JOIN users u ON s.user_id = u.id
      WHERE s.session_token = $1 AND s.expires_at > NOW()
    `, [sessionToken]);
    
    const user = result.rows[0];
    if (!user) {
      return res.status(401).json({ error: 'Invalid or expired session' });
    }
    
    // Return user data
    res.status(200).json({ user });
    
  } catch (error) {
    console.error('Me endpoint error:', error);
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