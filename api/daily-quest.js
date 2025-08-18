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
    // Initialize database
    await db.init();
    
    if (req.method === 'GET') {
      // Get today's daily quest
      const dailyQuest = await db.getTodaysDailyQuest();
      
      if (!dailyQuest) {
        return res.status(404).json({ error: 'No daily quest available' });
      }

      // Check if user has completed it (if authenticated)
      let completed = false;
      const sessionToken = getSessionTokenFromRequest(req);
      if (sessionToken) {
        const user = await db.getSessionUser(sessionToken);
        if (user) {
          const completion = await db.getUserQuestCompletion(user.id, dailyQuest.id);
          completed = !!completion;
        }
      }

      res.status(200).json({
        id: dailyQuest.id,
        title: dailyQuest.title,
        description: dailyQuest.description,
        type: dailyQuest.type,
        difficulty: dailyQuest.difficulty,
        xp: dailyQuest.xp_reward,
        completed,
        isDaily: true,
        communityParticipants: dailyQuest.community_participants || 0,
        date: dailyQuest.date
      });
      
    } else if (req.method === 'POST') {
      // Complete daily quest
      const sessionToken = getSessionTokenFromRequest(req);
      if (!sessionToken) {
        return res.status(401).json({ error: 'Authentication required' });
      }
      
      const user = await db.getSessionUser(sessionToken);
      if (!user) {
        return res.status(401).json({ error: 'Invalid session' });
      }
      
      const dailyQuest = await db.getTodaysDailyQuest();
      if (!dailyQuest) {
        return res.status(404).json({ error: 'No daily quest available' });
      }
      
      try {
        const result = await db.completeQuest(user.id, dailyQuest.id);
        
        // Get updated user stats
        const updatedUser = await db.getUserById(user.id);
        
        res.status(200).json({
          message: 'Quest completed successfully!',
          xpEarned: result.xpReward,
          user: updatedUser
        });
        
      } catch (error) {
        if (error.message === 'Quest already completed today') {
          return res.status(409).json({ error: 'Quest already completed today' });
        }
        throw error;
      }
      
    } else {
      res.status(405).json({ error: 'Method not allowed' });
    }
    
  } catch (error) {
    console.error('Daily quest error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};