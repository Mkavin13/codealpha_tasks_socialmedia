const express = require('express');
const bcrypt = require('bcryptjs');
const router = express.Router();
const { db, uuidv4 } = require('../db');

// Register
router.post('/register', async (req, res) => {
  try {
    const { username, email, password, fullName } = req.body;
    if (!username || !email || !password || !fullName)
      return res.status(400).json({ error: 'All fields required' });

    if (db.users.find(u => u.username === username))
      return res.status(400).json({ error: 'Username already taken' });
    if (db.users.find(u => u.email === email))
      return res.status(400).json({ error: 'Email already registered' });

    const hashedPassword = await bcrypt.hash(password, 10);
    const newUser = {
      id: uuidv4(),
      username,
      email,
      password: hashedPassword,
      fullName,
      bio: '',
      avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(fullName)}&background=random&size=150`,
      website: '',
      followers: [],
      following: [],
      posts: [],
      savedPosts: [],
      createdAt: new Date()
    };
    db.users.push(newUser);
    req.session.userId = newUser.id;
    const { password: _, ...safeUser } = newUser;
    res.json({ success: true, user: safeUser });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Login
router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    const user = db.users.find(u => u.username === username || u.email === username);
    if (!user) return res.status(400).json({ error: 'Invalid credentials' });

    const match = await bcrypt.compare(password, user.password);
    if (!match) return res.status(400).json({ error: 'Invalid credentials' });

    req.session.userId = user.id;
    const { password: _, ...safeUser } = user;
    res.json({ success: true, user: safeUser });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Logout
router.post('/logout', (req, res) => {
  req.session.destroy();
  res.json({ success: true });
});

// Get current user
router.get('/me', (req, res) => {
  if (!req.session.userId) return res.json({ user: null });
  const user = db.users.find(u => u.id === req.session.userId);
  if (!user) return res.json({ user: null });
  const { password, ...safeUser } = user;
  res.json({ user: safeUser });
});

module.exports = router;
