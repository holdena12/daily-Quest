# 🎯 Daily Quest - Community Habit Building App

A modern, social web application that brings people together through daily community challenges. Built with Node.js, Express, and vanilla JavaScript with a beautiful glassmorphism UI.

## ✨ Features

### 🌟 **Single Daily Quest System**
- **One Community Quest Per Day** - Everyone participates in the same challenge
- **Automatic Quest Rotation** - 10 different quests cycle automatically
- **Community Participation** - See how many people are participating
- **Progress Tracking** - Build streaks and track completion rates

### 👥 **Social Features**
- **User Authentication** - Secure login/registration system
- **Friend Profiles** - View detailed profiles with stats and achievements
- **Quest Sharing** - Share today's quest with friends
- **Challenges** - Challenge friends to complete quests
- **Community Voting** - Vote for tomorrow's quests

### 🎨 **Beautiful UI/UX**
- **Glassmorphism Design** - Modern, sleek dark theme
- **Responsive Layout** - Works on all devices
- **Smooth Animations** - Engaging user experience
- **Progress Visualization** - Clear completion tracking

## 🚀 Getting Started

### Prerequisites
- Node.js (v14 or higher)
- npm or yarn
- MongoDB Atlas account (free tier available)

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/yourusername/daily-quest.git
   cd daily-quest
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up MongoDB Atlas**
   - Create account at [MongoDB Atlas](https://www.mongodb.com/atlas)
   - Create a free cluster
   - Get your connection string
   - Create a `.env` file with your connection string

4. **Start the development server**
   ```bash
   npm start
   ```

5. **Open your browser**
   Navigate to `http://localhost:3000`

## 🚀 Deployment to Vercel

### 1. Set up MongoDB Atlas
- Create a MongoDB Atlas account
- Create a free cluster
- Get your connection string

### 2. Deploy to Vercel
```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel

# Set environment variable
vercel env add MONGODB_URI
# Paste your MongoDB connection string when prompted
```

### 3. Environment Variables
Set these in your Vercel dashboard:
- `MONGODB_URI`: Your MongoDB Atlas connection string

## 🏗️ Project Structure

```
daily-Quest/
├── server.js              # Express.js backend server
├── mongodb.js             # MongoDB configuration and models
├── vercel.json            # Vercel deployment configuration
├── package.json           # Project dependencies and scripts
├── public/                # Frontend assets
│   ├── index.html        # Main HTML structure
│   ├── styles.css        # CSS styles and animations
│   └── script.js         # Frontend JavaScript logic
├── .gitignore            # Git ignore rules
└── README.md             # Project documentation
```

## 🎯 Daily Quest Types

The app features 10 different quest categories that rotate daily:

1. **🏃 Fitness** - Physical activities and movement
2. **🍎 Health** - Wellness and self-care
3. **👥 Social** - Connecting with others
4. **📁 Organization** - Decluttering and tidying
5. **🌸 Mindfulness** - Mental wellness practices
6. **💪 Productivity** - Getting things done
7. **💝 Kindness** - Acts of generosity
8. **🎓 Skill Building** - Learning new things
9. **🥗 Nutrition** - Healthy eating habits
10. **🎉 Fun** - Enjoyable activities

## 🔧 API Endpoints

### Authentication
- `POST /api/register` - User registration
- `POST /api/login` - User login
- `POST /api/logout` - User logout
- `GET /api/me` - Get current user profile

### Quests
- `GET /api/daily-quest` - Get today's community quest
- `GET /api/generate-quest` - Generate random quest (for challenges)
- `GET /api/voting-options` - Get quest voting options
- `POST /api/vote` - Vote for tomorrow's quest

### Social
- `GET /api/friends` - Get user's friends list
- `GET /api/profile/:userId` - Get user profile
- `POST /api/invite` - Invite new friends

## 🎨 UI Components

### **Daily Quest Card**
- Large, prominent display of today's quest
- Quest type icons and metadata
- Completion button with visual feedback
- Community participation stats

### **Progress Dashboard**
- Streak tracking
- Monthly completion stats
- Total quests completed
- Daily status indicators

### **Social Hub**
- Friends list with online status
- Profile viewing and interaction
- Quest sharing and challenging
- Community voting interface

## 🚀 Deployment

### Local Development
```bash
npm start
```

### Production
```bash
npm run build
npm run start:prod
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- **Design Inspiration** - Inspired by modern productivity apps
- **UI Framework** - Custom glassmorphism design system
- **Community Focus** - Built around the idea of collective habit building

## 📞 Support

If you have any questions or need help:
- Open an issue on GitHub
- Check the documentation
- Reach out to the community

---

**Built with ❤️ for building better daily habits together!**
