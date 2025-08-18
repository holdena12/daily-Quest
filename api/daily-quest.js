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

  const today = new Date();
  const dayOfYear = Math.floor((today - new Date(today.getFullYear(), 0, 0)) / 1000 / 60 / 60 / 24);

  const questPool = [
    {
      title: "Take a 15-minute walk",
      description: "Get outside and enjoy some fresh air and movement",
      type: "fitness"
    },
    {
      title: "Drink 8 glasses of water",
      description: "Stay hydrated throughout the day",
      type: "health"
    },
    {
      title: "Call someone you care about",
      description: "Reach out to a friend or family member you haven't spoken to recently",
      type: "social"
    },
    {
      title: "Organize one small space",
      description: "Spend 10 minutes tidying up your desk, a drawer, or a corner of your room",
      type: "organization"
    },
    {
      title: "Practice gratitude",
      description: "Think of 3 things you're grateful for today",
      type: "mindfulness"
    },
    {
      title: "Do 10 jumping jacks",
      description: "Get your heart rate up with some quick movement",
      type: "fitness"
    },
    {
      title: "Eat one piece of fruit",
      description: "Add some natural vitamins to your day",
      type: "nutrition"
    },
    {
      title: "Compliment someone",
      description: "Brighten someone's day with a genuine compliment",
      type: "kindness"
    },
    {
      title: "Dance to one song",
      description: "Put on your favorite song and move your body",
      type: "fun"
    }
  ];

  const questIndex = dayOfYear % questPool.length;
  const todaysQuest = questPool[questIndex];

  const dailyQuest = {
    id: 'daily-' + today.toISOString().split('T')[0],
    ...todaysQuest,
    difficulty: "Easy",
    xp: 50,
    completed: false,
    isDaily: true,
    communityParticipants: Math.floor(Math.random() * 150) + 50,
    date: today.toISOString().split('T')[0]
  };

  res.status(200).json(dailyQuest);
};
