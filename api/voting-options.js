const db = require('../postgresql');

module.exports = async (req, res) => {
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

  try {
    // Initialize database
    await db.init();
    
    // Get voting options for tomorrow's quest
    const votingOptions = await db.getVotingOptions();
    
    // Format the response to match frontend expectations
    const formattedOptions = votingOptions.map(option => ({
      id: option.id,
      title: option.title,
      description: option.description,
      type: option.type,
      difficulty: option.difficulty,
      xp: option.xp_reward,
      votes: parseInt(option.votes) || 0,
      totalVoters: parseInt(option.total_voters) || 0
    }));
    
    res.status(200).json(formattedOptions);
    
  } catch (error) {
    console.error('Voting options error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};
