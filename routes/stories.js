const express = require('express');
const multer = require('multer');
const path = require('path');
const router = express.Router();
const { db, uuidv4 } = require('../db');
const { requireAuth } = require('../middleware/auth');

const storage = multer.diskStorage({
  destination: './uploads/',
  filename: (req, file, cb) => cb(null, uuidv4() + path.extname(file.originalname))
});
const upload = multer({ storage, limits: { fileSize: 10 * 1024 * 1024 } });

// Get stories for feed
router.get('/feed', requireAuth, (req, res) => {
  const now = new Date();
  const following = [...req.user.following, req.user.id];
  const userStories = {};

  db.stories
    .filter(s => following.includes(s.userId) && new Date(s.expiresAt) > now)
    .forEach(story => {
      if (!userStories[story.userId]) userStories[story.userId] = [];
      userStories[story.userId].push(story);
    });

  const result = Object.entries(userStories).map(([userId, stories]) => {
    const user = db.users.find(u => u.id === userId);
    return {
      user: { id: user.id, username: user.username, avatar: user.avatar },
      stories: stories.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt)),
      hasUnread: stories.some(s => !s.viewers.includes(req.user.id))
    };
  });

  res.json({ stories: result });
});

// Create story
router.post('/', requireAuth, upload.single('image'), (req, res) => {
  let imageUrl;
  if (req.file) imageUrl = `/uploads/${req.file.filename}`;
  else if (req.body.imageUrl) imageUrl = req.body.imageUrl;
  else return res.status(400).json({ error: 'Image required' });

  const story = {
    id: uuidv4(),
    userId: req.user.id,
    imageUrl,
    viewers: [],
    expiresAt: new Date(Date.now() + 86400000),
    createdAt: new Date()
  };
  db.stories.push(story);
  res.json({ story });
});

// View story
router.post('/:id/view', requireAuth, (req, res) => {
  const story = db.stories.find(s => s.id === req.params.id);
  if (!story) return res.status(404).json({ error: 'Story not found' });
  if (!story.viewers.includes(req.user.id)) story.viewers.push(req.user.id);
  res.json({ success: true });
});

// Delete story
router.delete('/:id', requireAuth, (req, res) => {
  const idx = db.stories.findIndex(s => s.id === req.params.id && s.userId === req.user.id);
  if (idx === -1) return res.status(404).json({ error: 'Story not found' });
  db.stories.splice(idx, 1);
  res.json({ success: true });
});

module.exports = router;
