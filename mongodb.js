require('dotenv').config();
const mongoose = require('mongoose');

// MongoDB connection string (you'll need to replace this with your actual connection string)
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/daily-quest';

// Connect to MongoDB
async function connectDB() {
  try {
    await mongoose.connect(MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log('MongoDB connected successfully');
  } catch (error) {
    console.error('MongoDB connection error:', error);
    process.exit(1);
  }
}

// User Schema
const userSchema = new mongoose.Schema({
  username: { type: String, required: true, unique: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  level: { type: Number, default: 1 },
  xp: { type: Number, default: 0 },
  streak: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now }
});

// Session Schema
const sessionSchema = new mongoose.Schema({
  sessionId: { type: String, required: true, unique: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  expires: { type: Date, required: true }
});

// Quest Completion Schema
const questCompletionSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  questId: { type: String, required: true },
  completedAt: { type: Date, default: Date.now }
});

// Friend Schema
const friendSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  friendId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  status: { type: String, default: 'pending', enum: ['pending', 'accepted', 'rejected'] },
  createdAt: { type: Date, default: Date.now }
});

// Vote Schema
const voteSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  questOption: { type: String, required: true },
  votedAt: { type: Date, default: Date.now }
});

// Create models
const User = mongoose.model('User', userSchema);
const Session = mongoose.model('Session', sessionSchema);
const QuestCompletion = mongoose.model('QuestCompletion', questCompletionSchema);
const Friend = mongoose.model('Friend', friendSchema);
const Vote = mongoose.model('Vote', voteSchema);

// Database operations
const userOps = {
  createUser: async (userData) => {
    try {
      const user = new User(userData);
      await user.save();
      const { password, ...userResponse } = user.toObject();
      return userResponse;
    } catch (error) {
      throw error;
    }
  },

  getUserByEmail: async (email) => {
    try {
      return await User.findOne({ email });
    } catch (error) {
      throw error;
    }
  },

  getUserById: async (id) => {
    try {
      return await User.findById(id);
    } catch (error) {
      throw error;
    }
  },

  updateUserStats: async (userId, updates) => {
    try {
      return await User.findByIdAndUpdate(userId, updates, { new: true });
    } catch (error) {
      throw error;
    }
  }
};

const sessionOps = {
  createSession: async (sessionId, userId, expires) => {
    try {
      await Session.findOneAndUpdate(
        { sessionId },
        { sessionId, userId, expires },
        { upsert: true, new: true }
      );
    } catch (error) {
      throw error;
    }
  },

  getSession: async (sessionId) => {
    try {
      return await Session.findOne({ 
        sessionId, 
        expires: { $gt: new Date() } 
      });
    } catch (error) {
      throw error;
    }
  },

  deleteSession: async (sessionId) => {
    try {
      await Session.deleteOne({ sessionId });
    } catch (error) {
      throw error;
    }
  },

  cleanupExpiredSessions: async () => {
    try {
      await Session.deleteMany({ expires: { $lte: new Date() } });
    } catch (error) {
      throw error;
    }
  }
};

const questOps = {
  recordCompletion: async (userId, questId) => {
    try {
      const completion = new QuestCompletion({ userId, questId });
      await completion.save();
      return completion;
    } catch (error) {
      throw error;
    }
  },

  getCompletions: async (userId) => {
    try {
      return await QuestCompletion.find({ userId }).sort({ completedAt: -1 });
    } catch (error) {
      throw error;
    }
  },

  getCompletionCount: async (userId) => {
    try {
      return await QuestCompletion.countDocuments({ userId });
    } catch (error) {
      throw error;
    }
  }
};

const friendOps = {
  getFriends: async (userId) => {
    try {
      // Get mock friends for now (you can expand this later)
      const mockFriends = [
        { id: 'friend-1', username: 'Alice Johnson', level: 12, xp: 2400, streak: 18, status: 'online', progress: 85 },
        { id: 'friend-2', username: 'Bob Smith', level: 8, xp: 1600, streak: 12, status: 'offline', progress: 72 },
        { id: 'friend-3', username: 'Charlie Brown', level: 15, xp: 3200, streak: 25, status: 'online', progress: 94 },
        { id: 'friend-4', username: 'Diana Prince', level: 6, xp: 1200, streak: 8, status: 'online', progress: 68 },
        { id: 'friend-5', username: 'Eve Wilson', level: 11, xp: 2200, streak: 16, status: 'offline', progress: 91 },
        { id: 'friend-6', username: 'Frank Miller', level: 9, xp: 1800, streak: 14, status: 'online', progress: 77 }
      ];
      return mockFriends;
    } catch (error) {
      throw error;
    }
  },

  addFriend: async (userId, friendId) => {
    try {
      const friend = new Friend({ userId, friendId });
      await friend.save();
      return friend;
    } catch (error) {
      throw error;
    }
  }
};

const voteOps = {
  recordVote: async (userId, questOption) => {
    try {
      await Vote.findOneAndUpdate(
        { userId, questOption },
        { userId, questOption },
        { upsert: true, new: true }
      );
    } catch (error) {
      throw error;
    }
  },

  getVoteCounts: async () => {
    try {
      return await Vote.aggregate([
        { $group: { _id: '$questOption', votes: { $sum: 1 } } },
        { $sort: { votes: -1 } }
      ]);
    } catch (error) {
      throw error;
    }
  },

  getUserVotes: async (userId) => {
    try {
      const votes = await Vote.find({ userId });
      return votes.map(vote => vote.questOption);
    } catch (error) {
      throw error;
    }
  }
};

module.exports = {
  connectDB,
  userOps,
  sessionOps,
  questOps,
  friendOps,
  voteOps
};
