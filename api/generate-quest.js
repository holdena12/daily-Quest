const db = require('../postgresql');

// Quest generation templates
const questTemplates = {
  fitness: [
    {
      title: "Take a {duration}-minute walk outside",
      description: "Get some fresh air and light exercise",
      duration: [10, 15, 20, 30],
      xp: [40, 50, 60, 80]
    },
    {
      title: "Do {count} push-ups or modified push-ups",
      description: "Build upper body strength at your own pace",
      count: [5, 10, 15, 20],
      xp: [30, 50, 70, 90]
    },
    {
      title: "Stretch for {duration} minutes",
      description: "Improve flexibility and reduce tension",
      duration: [5, 10, 15],
      xp: [30, 50, 70]
    },
    {
      title: "Take the stairs instead of elevator today",
      description: "Choose the more active option when possible",
      xp: [40]
    }
  ],
  health: [
    {
      title: "Drink {count} glasses of water",
      description: "Stay hydrated throughout the day",
      count: [6, 7, 8],
      xp: [40, 50, 60]
    },
    {
      title: "Eat a piece of fruit as a snack",
      description: "Choose a healthy, natural snack option",
      xp: [30]
    },
    {
      title: "Take vitamins or supplements if you have them",
      description: "Support your health with supplements",
      xp: [20]
    }
  ],
  productivity: [
    {
      title: "Organize your {area} for {duration} minutes",
      description: "Declutter and organize a small space",
      area: ["desk", "bedroom", "kitchen counter", "digital files"],
      duration: [10, 15, 20],
      xp: [50, 60, 70]
    },
    {
      title: "Write down 3 things you want to accomplish tomorrow",
      description: "Plan ahead for a productive day",
      xp: [40]
    },
    {
      title: "Complete one small task you've been putting off",
      description: "Tackle something from your mental to-do list",
      xp: [60]
    }
  ],
  social: [
    {
      title: "Send a thoughtful message to {person}",
      description: "Reach out and strengthen your relationships",
      person: ["a family member", "an old friend", "someone you care about"],
      xp: [50]
    },
    {
      title: "Give someone a genuine compliment",
      description: "Brighten someone's day with kind words",
      xp: [40]
    },
    {
      title: "Ask someone how their day is going",
      description: "Show interest in others and practice active listening",
      xp: [30]
    }
  ],
  wellness: [
    {
      title: "Take {duration} minutes to relax without screens",
      description: "Give your mind a break from digital stimulation",
      duration: [10, 15, 20],
      xp: [40, 50, 60]
    },
    {
      title: "Practice deep breathing for {duration} minutes",
      description: "Reduce stress and center yourself",
      duration: [5, 10],
      xp: [30, 50]
    },
    {
      title: "Spend {duration} minutes in nature or by a window",
      description: "Connect with the natural world",
      duration: [10, 15],
      xp: [40, 50]
    }
  ],
  mindfulness: [
    {
      title: "Write down 3 things you're grateful for",
      description: "Practice gratitude to boost positive thinking",
      xp: [40]
    },
    {
      title: "Spend {duration} minutes in quiet reflection",
      description: "Take time to think and be present",
      duration: [5, 10, 15],
      xp: [30, 50, 70]
    },
    {
      title: "Notice and appreciate something beautiful around you",
      description: "Practice mindful observation",
      xp: [30]
    }
  ],
  kindness: [
    {
      title: "Do something small but kind for {recipient}",
      description: "Spread kindness through simple actions",
      recipient: ["a family member", "a coworker", "a neighbor", "a stranger"],
      xp: [50]
    },
    {
      title: "Hold the door open for someone",
      description: "Practice small acts of courtesy",
      xp: [20]
    },
    {
      title: "Say thank you to someone who helps you today",
      description: "Express appreciation for others",
      xp: [30]
    }
  ]
};

function generateRandomQuest() {
  const types = Object.keys(questTemplates);
  const randomType = types[Math.floor(Math.random() * types.length)];
  const templates = questTemplates[randomType];
  const template = templates[Math.floor(Math.random() * templates.length)];
  
  let title = template.title;
  let xp = Array.isArray(template.xp) ? template.xp[Math.floor(Math.random() * template.xp.length)] : template.xp;
  
  // Replace placeholders
  Object.keys(template).forEach(key => {
    if (key !== 'title' && key !== 'description' && key !== 'xp' && Array.isArray(template[key])) {
      const value = template[key][Math.floor(Math.random() * template[key].length)];
      title = title.replace(`{${key}}`, value);
      
      // Adjust XP based on difficulty/duration
      if (key === 'duration' && Array.isArray(template.xp)) {
        const index = template[key].indexOf(value);
        xp = template.xp[index] || xp;
      } else if (key === 'count' && Array.isArray(template.xp)) {
        const index = template[key].indexOf(value);
        xp = template.xp[index] || xp;
      }
    }
  });
  
  // Determine difficulty based on XP
  let difficulty = 'Easy';
  if (xp >= 80) difficulty = 'Hard';
  else if (xp >= 50) difficulty = 'Medium';
  
  return {
    title,
    description: template.description,
    type: randomType,
    difficulty,
    xp,
    duration: Math.floor(xp / 3) // Rough estimate of minutes based on XP
  };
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

  if (req.method !== 'GET') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  try {
    // Generate a random quest
    const quest = generateRandomQuest();
    
    res.status(200).json(quest);
    
  } catch (error) {
    console.error('Quest generation error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};
