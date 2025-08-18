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

  try {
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

    if (req.method === 'GET') {
      // Get user's friends
      const friends = await db.getFriends(user.id);
      
      // Format friends data for frontend
      const formattedFriends = friends.map(friend => ({
        id: friend.id,
        userId: `friend-${friend.id}`,
        name: friend.username,
        status: friend.completed_today ? 'online' : 'offline',
        progress: Math.min(100, Math.floor((friend.xp % 100) + (friend.completed_today ? 25 : 0))),
        avatar: friend.username.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2),
        level: friend.level,
        xp: friend.xp,
        streak: friend.streak
      }));
      
      res.status(200).json(formattedFriends);
      
    } else if (req.method === 'POST') {
      // Add friend
      let body = req.body;
      if (typeof body === 'string') {
        body = JSON.parse(body);
      }
      
      const { friendEmail, friendUsername } = body;
      
      if (!friendEmail && !friendUsername) {
        return res.status(400).json({ error: 'Friend email or username is required' });
      }
      
      // Find friend by email or username
      let friend;
      if (friendEmail) {
        friend = await db.getUserByEmail(friendEmail);
      } else {
        const result = await db.query('SELECT * FROM users WHERE username = $1', [friendUsername]);
        friend = result.rows[0];
      }
      
      if (!friend) {
        return res.status(404).json({ error: 'User not found' });
      }
      
      if (friend.id === user.id) {
        return res.status(400).json({ error: 'Cannot add yourself as a friend' });
      }
      
      // Add friendship
      await db.addFriend(user.id, friend.id);
      
      res.status(200).json({ 
        message: 'Friend added successfully',
        friend: {
          id: friend.id,
          username: friend.username,
          email: friend.email
        }
      });
      
    } else {
      res.status(405).json({ error: 'Method not allowed' });
    }
    
  } catch (error) {
    console.error('Friends API error:', error);
    
    if (error.code === '23505') { // PostgreSQL unique violation
      return res.status(409).json({ error: 'Friendship already exists' });
    }
    
    res.status(500).json({ error: 'Internal server error' });
  }
};