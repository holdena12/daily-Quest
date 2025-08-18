module.exports = (req, res) => {
  // Enable CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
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

  // For now, return a mock user response
  // In production, you'd want to check the session and get the real user
  const mockUser = {
    id: 'user-' + Date.now(),
    username: 'User',
    email: 'user@example.com',
    level: 1,
    xp: 0,
    streak: 0,
    createdAt: new Date().toISOString()
  };
  
  res.status(200).json({ user: mockUser });
};
