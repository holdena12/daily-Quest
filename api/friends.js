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

  // Mock friends data
  const mockFriends = [
    {
      id: 'friend-1',
      username: 'Alex Chen',
      level: 15,
      xp: 1250,
      streak: 7,
      avatar: '👨‍💻',
      lastActive: '2 hours ago',
      userId: 'user-1'
    },
    {
      id: 'friend-2',
      username: 'Sarah Kim',
      level: 12,
      xp: 980,
      streak: 3,
      avatar: '👩‍🎨',
      lastActive: '1 day ago',
      userId: 'user-2'
    },
    {
      id: 'friend-3',
      username: 'Mike Johnson',
      level: 8,
      xp: 650,
      streak: 5,
      avatar: '👨‍🏫',
      lastActive: '3 hours ago',
      userId: 'user-3'
    }
  ];
  
  res.status(200).json(mockFriends);
};
