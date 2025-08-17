const express = require('express');
const path = require('path');
const cors = require('cors');
const session = require('express-session');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');

const app = express();
const PORT = process.env.PORT || 3000;

// In-memory storage (in production, use a real database)
const users = new Map();
const userSessions = new Map();

// Middleware
app.use(cors({
  origin: true,
  credentials: true
}));
app.use(express.json());
app.use(express.static('public'));
app.use(session({
  secret: 'daily-quest-secret-key',
  resave: false,
  saveUninitialized: false,
  cookie: { 
    secure: false, // Set to true in production with HTTPS
    maxAge: 24 * 60 * 60 * 1000 // 24 hours
  }
}));

// Serve the main HTML file
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Authentication middleware
function requireAuth(req, res, next) {
  if (req.session && req.session.userId) {
    return next();
  } else {
    return res.status(401).json({ error: 'Authentication required' });
  }
}

// Authentication endpoints
app.post('/api/register', async (req, res) => {
  try {
    const { username, email, password } = req.body;
    
    // Validation
    if (!username || !email || !password) {
      return res.status(400).json({ error: 'Username, email, and password are required' });
    }
    
    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }
    
    // Check if user already exists
    for (let user of users.values()) {
      if (user.email === email || user.username === username) {
        return res.status(400).json({ error: 'User already exists with that email or username' });
      }
    }
    
    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);
    
    // Create user
    const userId = uuidv4();
    const newUser = {
      id: userId,
      username,
      email,
      password: hashedPassword,
      createdAt: new Date().toISOString(),
      level: 1,
      xp: 0,
      streak: 0
    };
    
    users.set(userId, newUser);
    
    // Create session
    req.session.userId = userId;
    
    // Return user data (without password)
    const { password: _, ...userResponse } = newUser;
    res.json({ user: userResponse });
    
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.post('/api/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    
    // Find user by email
    let foundUser = null;
    for (let user of users.values()) {
      if (user.email === email) {
        foundUser = user;
        break;
      }
    }
    
    if (!foundUser) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }
    
    // Check password
    const isValidPassword = await bcrypt.compare(password, foundUser.password);
    if (!isValidPassword) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }
    
    // Create session
    req.session.userId = foundUser.id;
    
    // Return user data (without password)
    const { password: _, ...userResponse } = foundUser;
    res.json({ user: userResponse });
    
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.post('/api/logout', (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      console.error('Logout error:', err);
      return res.status(500).json({ error: 'Could not log out' });
    }
    res.json({ message: 'Logged out successfully' });
  });
});

app.get('/api/me', requireAuth, (req, res) => {
  const user = users.get(req.session.userId);
  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }
  
  const { password: _, ...userResponse } = user;
  res.json({ user: userResponse });
});

// Get user profile by ID
app.get('/api/profile/:userId', requireAuth, (req, res) => {
  const { userId } = req.params;
  
  // Handle mock friend profiles
  if (userId.startsWith('friend-')) {
    const friendNames = {
      'friend-1': 'Alice Johnson',
      'friend-2': 'Bob Smith', 
      'friend-3': 'Charlie Brown',
      'friend-4': 'Diana Prince',
      'friend-5': 'Eve Wilson',
      'friend-6': 'Frank Miller'
    };
    
    const friendName = friendNames[userId];
    if (!friendName) {
      return res.status(404).json({ error: 'Friend not found' });
    }
    
    const mockProfile = {
      id: userId,
      username: friendName,
      level: Math.floor(Math.random() * 15) + 1,
      xp: Math.floor(Math.random() * 3000) + 500,
      streak: Math.floor(Math.random() * 25) + 1,
      completedQuests: Math.floor(Math.random() * 75) + 15,
      joinDate: new Date(Date.now() - Math.random() * 365 * 24 * 60 * 60 * 1000).toISOString(),
      recentActivity: [
        {
          id: 1,
          type: 'quest_completed',
          title: 'Completed "Drink 8 glasses of water"',
          time: Math.floor(Math.random() * 6) + 1 + ' hours ago',
          icon: '✅'
        },
        {
          id: 2,
          type: 'streak',
          title: `Maintained ${Math.floor(Math.random() * 15) + 1} day streak`,
          time: '1 day ago',
          icon: '🔥'
        },
        {
          id: 3,
          type: 'level_up',
          title: 'Reached a new level!',
          time: Math.floor(Math.random() * 5) + 2 + ' days ago',
          icon: '🏆'
        }
      ],
      achievements: [
        { id: 1, name: 'First Steps', icon: '👶', earned: true, description: 'Complete your first quest' },
        { id: 2, name: 'Week Warrior', icon: '⚡', earned: Math.random() > 0.3, description: 'Maintain a 7-day streak' },
        { id: 3, name: 'Social Butterfly', icon: '🦋', earned: true, description: 'Add your first friend' },
        { id: 4, name: 'Quest Master', icon: '🎯', earned: Math.random() > 0.7, description: 'Complete 100 quests' },
        { id: 5, name: 'Level Up', icon: '🚀', earned: Math.random() > 0.4, description: 'Reach level 5' },
        { id: 6, name: 'Consistent', icon: '📅', earned: Math.random() > 0.8, description: 'Maintain a 30-day streak' }
      ]
    };
    
    return res.json({ profile: mockProfile });
  }
  
  const user = users.get(userId);
  
  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }
  
  // Don't include password in response
  const { password: _, ...userProfile } = user;
  
  // Add mock additional profile data
  const profileData = {
    ...userProfile,
    completedQuests: Math.floor(Math.random() * 50) + 10,
    joinDate: userProfile.createdAt,
    recentActivity: [
      {
        id: 1,
        type: 'quest_completed',
        title: 'Completed "Take a 10-minute walk"',
        time: '2 hours ago',
        icon: '✅'
      },
      {
        id: 2,
        type: 'level_up',
        title: 'Reached Level ' + userProfile.level,
        time: '1 day ago',
        icon: '🏆'
      },
      {
        id: 3,
        type: 'streak',
        title: 'Maintained ' + userProfile.streak + ' day streak',
        time: '2 days ago',
        icon: '🔥'
      }
    ],
    achievements: [
      { id: 1, name: 'First Steps', icon: '👶', earned: true, description: 'Complete your first quest' },
      { id: 2, name: 'Week Warrior', icon: '⚡', earned: userProfile.streak >= 7, description: 'Maintain a 7-day streak' },
      { id: 3, name: 'Social Butterfly', icon: '🦋', earned: true, description: 'Add your first friend' },
      { id: 4, name: 'Quest Master', icon: '🎯', earned: false, description: 'Complete 100 quests' },
      { id: 5, name: 'Level Up', icon: '🚀', earned: userProfile.level >= 5, description: 'Reach level 5' },
      { id: 6, name: 'Consistent', icon: '📅', earned: userProfile.streak >= 30, description: 'Maintain a 30-day streak' }
    ]
  };
  
  res.json({ profile: profileData });
});

// API endpoint for single daily quest
app.get('/api/daily-quest', (req, res) => {
  // Get today's date to determine the daily quest
  const today = new Date();
  const dayOfYear = Math.floor((today - new Date(today.getFullYear(), 0, 0)) / 1000 / 60 / 60 / 24);
  
  // Community quest pool - one for each day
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
      title: "Take 5 deep breaths",
      description: "Pause and focus on your breathing for a moment of calm",
      type: "wellness"
    },
    {
      title: "Dance to one song",
      description: "Put on your favorite song and move your body",
      type: "fun"
    }
  ];
  
  // Select quest based on day of year (cycles through the pool)
  const questIndex = dayOfYear % questPool.length;
  const todaysQuest = questPool[questIndex];
  
  // Create the daily quest object
  const dailyQuest = {
    id: 'daily-' + today.toISOString().split('T')[0], // daily-2024-08-17
    ...todaysQuest,
    difficulty: "Easy",
    xp: 50,
    completed: false,
    isDaily: true,
    communityParticipants: Math.floor(Math.random() * 150) + 50, // 50-200 participants
    date: today.toISOString().split('T')[0]
  };
  
  res.json(dailyQuest);
});

// API endpoint for friends
app.get('/api/friends', (req, res) => {
  res.json([
    { id: 1, name: 'Alice Johnson', status: 'online', progress: 85, avatar: 'AJ' },
    { id: 2, name: 'Bob Smith', status: 'offline', progress: 72, avatar: 'BS' },
    { id: 3, name: 'Charlie Brown', status: 'online', progress: 94, avatar: 'CB' },
    { id: 4, name: 'Diana Prince', status: 'online', progress: 68, avatar: 'DP' },
    { id: 5, name: 'Eve Wilson', status: 'offline', progress: 91, avatar: 'EW' },
    { id: 6, name: 'Frank Miller', status: 'online', progress: 77, avatar: 'FM' }
  ]);
});

// API endpoint for sending invitations
app.post('/api/invite', (req, res) => {
  const { email } = req.body;
  console.log(`Invitation sent to: ${email}`);
  res.json({ success: true, message: `Invitation sent to ${email}` });
});

// API endpoint for sharing quests
app.post('/api/share-quest', (req, res) => {
  const { questId, friendIds } = req.body;
  console.log(`Quest ${questId} shared with friends: ${friendIds.join(', ')}`);
  res.json({ success: true, message: `Quest shared successfully` });
});

// API endpoint for encouraging friends
app.post('/api/encourage', (req, res) => {
  const { questId, friendId } = req.body;
  console.log(`Encouragement sent for quest ${questId} to friend ${friendId}`);
  res.json({ success: true, message: 'Encouragement sent!' });
});

// API endpoint for generating random lifestyle quests
app.get('/api/generate-quest', (req, res) => {
  const randomQuests = [
    // Health & Fitness
    {
      title: "Take a 10-minute walk",
      description: "Get outside and enjoy a quick refreshing walk",
      type: "fitness",
      difficulty: "Easy",
      xp: 40
    },
    {
      title: "Do 10 push-ups",
      description: "Get your blood pumping with some quick exercise",
      type: "fitness",
      difficulty: "Easy",
      xp: 40
    },
    {
      title: "Stretch for 5 minutes",
      description: "Take care of your body with some gentle stretching",
      type: "wellness",
      difficulty: "Easy",
      xp: 30
    },
    
    // Productivity & Organization
    {
      title: "Clean your desk",
      description: "Organize and tidy up your workspace",
      type: "productivity",
      difficulty: "Easy",
      xp: 60
    },
    {
      title: "Make your bed",
      description: "Start the day right with this simple task",
      type: "organization",
      difficulty: "Easy",
      xp: 30
    },
    {
      title: "Do 20 jumping jacks",
      description: "Get your heart pumping with some quick cardio",
      type: "fitness",
      difficulty: "Easy",
      xp: 40
    },
    
    // Social & Relationships
    {
      title: "Visit a friend or neighbor",
      description: "Drop by and say hello to someone nearby",
      type: "social",
      difficulty: "Medium",
      xp: 80
    },
    {
      title: "Compliment someone genuinely",
      description: "Brighten someone's day with a sincere compliment",
      type: "kindness",
      difficulty: "Easy",
      xp: 60
    },
    {
      title: "Have lunch with a colleague or friend",
      description: "Enjoy a meal and good conversation with someone",
      type: "social",
      difficulty: "Medium",
      xp: 80
    },
    
    // Personal Development
    {
      title: "Learn a new exercise move",
      description: "Try a new workout move or stretch you've never done",
      type: "fitness",
      difficulty: "Easy",
      xp: 50
    },
    {
      title: "Reorganize a drawer or closet",
      description: "Pick one drawer or closet section to organize",
      type: "organization",
      difficulty: "Easy",
      xp: 60
    },
    {
      title: "Practice a hobby for 15 minutes",
      description: "Spend time doing something you enjoy",
      type: "creativity",
      difficulty: "Easy",
      xp: 50
    },
    
    // Mindfulness & Well-being
    {
      title: "Take 5 deep breaths",
      description: "Center yourself with mindful breathing",
      type: "mindfulness",
      difficulty: "Easy",
      xp: 30
    },
    {
      title: "Go outside for 5 minutes",
      description: "Get some fresh air and natural light",
      type: "wellness",
      difficulty: "Easy",
      xp: 30
    },
    {
      title: "Drink a full glass of water",
      description: "Stay hydrated and healthy",
      type: "health",
      difficulty: "Easy",
      xp: 20
    },
    
    // Fun & Spontaneous
    {
      title: "Dance to one song",
      description: "Let loose and have some fun",
      type: "fun",
      difficulty: "Easy",
      xp: 50
    },
    {
      title: "Take a photo of something beautiful",
      description: "Capture a moment of beauty around you",
      type: "creativity",
      difficulty: "Easy",
      xp: 40
    },
    {
      title: "Try a new recipe",
      description: "Experiment in the kitchen with something new",
      type: "creativity",
      difficulty: "Medium",
      xp: 100
    },
    {
      title: "Do 2 minutes of planking",
      description: "Strengthen your core with a plank exercise",
      type: "fitness",
      difficulty: "Easy",
      xp: 40
    },
    {
      title: "Take a cold shower",
      description: "Challenge yourself with a refreshing cold shower",
      type: "wellness",
      difficulty: "Hard",
      xp: 80
    },
    {
      title: "Rearrange one room",
      description: "Change up your living space by rearranging furniture",
      type: "organization",
      difficulty: "Medium",
      xp: 90
    },
    {
      title: "Walk up and down stairs 10 times",
      description: "Get some cardio by using the stairs",
      type: "fitness",
      difficulty: "Easy",
      xp: 50
    },
    {
      title: "Meal prep for tomorrow",
      description: "Prepare healthy meals or snacks for the next day",
      type: "planning",
      difficulty: "Medium",
      xp: 80
    }
  ];
  
  const randomQuest = randomQuests[Math.floor(Math.random() * randomQuests.length)];
  randomQuest.id = Date.now();
  randomQuest.completed = false;
  randomQuest.isShared = false;
  randomQuest.participants = [];
  
  res.json(randomQuest);
});

// API endpoint for voting options
app.get('/api/voting-options', (req, res) => {
  res.json([
    {
      id: 1,
      title: "Go for a 15-minute bike ride",
      description: "Get outside and enjoy a quick bike ride",
      type: "fitness",
      votes: 31,
      totalVoters: 47,
      difficulty: "Easy",
      xp: 60
    },
    {
      id: 2,
      title: "Prepare a healthy snack",
      description: "Make a quick nutritious snack using fresh ingredients",
      type: "wellness",
      votes: 28,
      totalVoters: 47,
      difficulty: "Easy",
      xp: 50
    },
    {
      id: 3,
      title: "Tidy up one room for 15 minutes",
      description: "Pick one room and spend a quick 15 minutes organizing",
      type: "productivity",
      votes: 35,
      totalVoters: 47,
      difficulty: "Easy",
      xp: 60
    },
    {
      id: 4,
      title: "Take a 10-minute device break",
      description: "Step away from all screens for 10 minutes",
      type: "mindfulness",
      votes: 22,
      totalVoters: 47,
      difficulty: "Easy",
      xp: 40
    }
  ]);
});

// API endpoint for voting
app.post('/api/vote', (req, res) => {
  const { optionId } = req.body;
  console.log(`Vote cast for option ${optionId}`);
  res.json({ success: true, message: 'Vote recorded successfully!' });
});

app.listen(PORT, () => {
  console.log(`Daily Quest app running on http://localhost:${PORT}`);
});
