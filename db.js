// In-memory database (replace with MongoDB/PostgreSQL in production)
const { v4: uuidv4 } = require('uuid');

const db = {
  users: [
    {
      id: 'user1',
      username: 'johndoe',
      email: 'john@example.com',
      password: '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', // password123
      fullName: 'John Doe',
      bio: 'Photography enthusiast 📷 | Travel lover ✈️',
      avatar: 'https://ui-avatars.com/api/?name=John+Doe&background=random&size=150',
      website: 'https://johndoe.com',
      followers: ['user2'],
      following: ['user2'],
      posts: [],
      savedPosts: [],
      createdAt: new Date('2024-01-01')
    },
    {
      id: 'user2',
      username: 'janedoe',
      email: 'jane@example.com',
      password: '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', // password123
      fullName: 'Jane Doe',
      bio: 'Designer & Creator 🎨 | Coffee addict ☕',
      avatar: 'https://ui-avatars.com/api/?name=Jane+Doe&background=random&size=150',
      website: '',
      followers: ['user1'],
      following: ['user1'],
      posts: [],
      savedPosts: [],
      createdAt: new Date('2024-01-02')
    }
  ],
  posts: [
    {
      id: 'post1',
      userId: 'user1',
      imageUrl: 'https://picsum.photos/seed/post1/600/600',
      caption: 'Beautiful sunset today! 🌅 #nature #photography #sunset',
      likes: ['user2'],
      comments: [
        { id: 'c1', userId: 'user2', text: 'Stunning shot! 😍', createdAt: new Date() }
      ],
      location: 'New York, USA',
      tags: ['nature', 'photography', 'sunset'],
      createdAt: new Date(Date.now() - 3600000)
    },
    {
      id: 'post2',
      userId: 'user2',
      imageUrl: 'https://picsum.photos/seed/post2/600/600',
      caption: 'Morning coffee and creativity ☕ #design #morning #coffee',
      likes: ['user1'],
      comments: [],
      location: 'Los Angeles, USA',
      tags: ['design', 'morning', 'coffee'],
      createdAt: new Date(Date.now() - 7200000)
    },
    {
      id: 'post3',
      userId: 'user1',
      imageUrl: 'https://picsum.photos/seed/post3/600/600',
      caption: 'Adventure awaits! 🏔️ #travel #mountains #adventure',
      likes: [],
      comments: [],
      location: 'Rocky Mountains, CO',
      tags: ['travel', 'mountains', 'adventure'],
      createdAt: new Date(Date.now() - 86400000)
    },
    {
      id: 'post4',
      userId: 'user2',
      imageUrl: 'https://picsum.photos/seed/post4/600/600',
      caption: 'City lights never get old ✨ #city #nightlife #urban',
      likes: ['user1'],
      comments: [
        { id: 'c2', userId: 'user1', text: 'Love this vibe!', createdAt: new Date() }
      ],
      location: 'Manhattan, NYC',
      tags: ['city', 'nightlife', 'urban'],
      createdAt: new Date(Date.now() - 172800000)
    }
  ],
  stories: [
    {
      id: 'story1',
      userId: 'user1',
      imageUrl: 'https://picsum.photos/seed/story1/400/700',
      viewers: [],
      expiresAt: new Date(Date.now() + 86400000),
      createdAt: new Date()
    },
    {
      id: 'story2',
      userId: 'user2',
      imageUrl: 'https://picsum.photos/seed/story2/400/700',
      viewers: [],
      expiresAt: new Date(Date.now() + 86400000),
      createdAt: new Date()
    }
  ],
  notifications: []
};

db.users[0].posts = ['post1', 'post3'];
db.users[1].posts = ['post2', 'post4'];

module.exports = { db, uuidv4 };
