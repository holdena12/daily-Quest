const db = require('../postgresql');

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
    // Parse request body
    let body = req.body;
    if (typeof body === 'string') {
      body = JSON.parse(body);
    }
    
    const { optionId } = body;
    
    if (!optionId) {
      return res.status(400).json({ error: 'Option ID is required' });
    }
    
    // Check authentication
    const sessionToken = getSessionTokenFromRequest(req);
    if (!sessionToken) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    
    // Initialize database
    await db.init();
    
    const user = await db.getSessionUser(sessionToken);
    if (!user) {
      return res.status(401).json({ error: 'Invalid session' });
    }
    
    // Cast vote
    await db.castVote(user.id, optionId);
    
    res.status(200).json({ message: 'Vote cast successfully' });
    
  } catch (error) {
    console.error('Vote error:', error);
    
    if (error.code === '23505') { // PostgreSQL unique violation
      return res.status(409).json({ error: 'You have already voted for this option today' });
    }
    
    res.status(500).json({ error: 'Internal server error' });
  }
};
