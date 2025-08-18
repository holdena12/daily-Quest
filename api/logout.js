const db = require('../postgresql');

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
  // Enable CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  try {
    // Initialize database
    await db.init();
    
    // Get session token
    const sessionToken = getSessionTokenFromRequest(req);
    if (sessionToken) {
      // Delete session from database
      await db.deleteSession(sessionToken);
    }
    
    // Clear session cookie
    res.setHeader('Set-Cookie', 'session=; HttpOnly; Path=/; Max-Age=0; SameSite=Lax');
    
    res.status(200).json({ message: 'Logged out successfully' });
    
  } catch (error) {
    console.error('Logout error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};