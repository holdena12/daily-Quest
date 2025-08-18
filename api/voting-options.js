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

  if (req.method !== 'GET') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  let pool;
  try {
    // Create database connection
    pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: { rejectUnauthorized: false }
    });
    
    // Mock voting options for now - you can expand this later
    const mockVotingOptions = [
      {
        id: 1,
        title: "Go for a 15-minute bike ride",
        description: "Get outside and enjoy a quick bike ride",
        type: "fitness",
        difficulty: "Easy",
        xp: 60,
        votes: 31,
        totalVoters: 47
      },
      {
        id: 2,
        title: "Prepare a healthy snack",
        description: "Make a quick nutritious snack using fresh ingredients",
        type: "wellness",
        difficulty: "Easy",
        xp: 50,
        votes: 28,
        totalVoters: 47
      },
      {
        id: 3,
        title: "Tidy up one room for 15 minutes",
        description: "Pick one room and spend a quick 15 minutes organizing",
        type: "productivity",
        difficulty: "Easy",
        xp: 60,
        votes: 35,
        totalVoters: 47
      },
      {
        id: 4,
        title: "Take a 10-minute device break",
        description: "Step away from all screens for 10 minutes",
        type: "mindfulness",
        difficulty: "Easy",
        xp: 40,
        votes: 22,
        totalVoters: 47
      }
    ];
    
    res.status(200).json(mockVotingOptions);
    
  } catch (error) {
    console.error('Voting options error:', error);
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