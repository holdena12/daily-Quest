const express = require('express');
const cors = require('cors');
const session = require('express-session');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const { connectDB, userOps, sessionOps, questOps, friendOps, voteOps } = require('../mongodb');

const app = express();

// Middleware
app.use(cors({
  origin: true,
  credentials: true
}));
app.use(express.json());
app.use(session({
  secret: 'daily-quest-secret-key',
  resave: false,
  saveUninitialized: false,
  cookie: { 
    secure: false,
    maxAge: 24 * 60 * 60 * 1000
  }
}));

// Authentication middleware
function requireAuth(req, res, next) {
  if (req.session && req.session.userId) {
    return next();
  } else {
    return res.status(401).json({ error: 'Authentication required' });
  }
}

// API endpoints
app.post('/api/register', async (req, res) => {
  try {
    const { username, email, password } = req.body;
    
    if (!username || !email || !password) {
      return res.status(400).json({ error: 'Username, email, and password are required' });
    }
    
    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }
    
    const existingUser = await userOps.getUserByEmail(email);
    if (existingUser) {
      return res.status(400).json({ error: 'User already exists with that email' });
    }
    
    const hashedPassword = await bcrypt.hash(password, 10);
    const userId = uuidv4();
    const newUser = {
      id: userId,
      username,
      email,
      password: hashedPassword,
      level: 1,
      xp: 0,
      streak: 0
    };
    
    await userOps.createUser(newUser);
    req.session.userId = userId;
    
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
    const foundUser = await userOps.getUserByEmail(email);
    
    if (!foundUser) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }
    
    const isValidPassword = await bcrypt.compare(password, foundUser.password);
    if (!isValidPassword) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }
    
    req.session.userId = foundUser.id;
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
      return res.status(500).json({ error: 'Could not log out' });
    }
    res.json({ message: 'Logged out successfully' });
  });
});

app.get('/api/me', requireAuth, async (req, res) => {
  try {
    const user = await userOps.getUserById(req.session.userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    const { password, ...userResponse } = user;
    res.json({ user: userResponse });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.get('/api/daily-quest', (req, res) => {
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

  res.json(dailyQuest);
});

app.get('/api/friends', requireAuth, (req, res) => {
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
  
  res.json(mockFriends);
});

app.get('/api/profile/:userId', requireAuth, (req, res) => {
  const { userId } = req.params;
  
  // Mock profile data
  const mockProfile = {
    id: userId,
    username: 'User Profile',
    level: 10,
    xp: 750,
    streak: 5,
    avatar: '👤',
    joinDate: '2024-01-15',
    totalQuests: 45,
    achievements: ['First Quest', 'Week Warrior', 'Social Butterfly'],
    bio: 'Passionate about personal growth and helping others achieve their goals.'
  };
  
  res.json(mockProfile);
});

// Export the Express app
module.exports = app;
