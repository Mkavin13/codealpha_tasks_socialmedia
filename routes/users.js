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
const upload = multer({ storage, limits: { fileSize: 5 * 1024 * 1024 } });

// Get user profile
router.get('/:username', requireAuth, (req, res) => {
  const user = db.users.find(u => u.username === req.params.username);
  if (!user) return res.status(404).json({ error: 'User not found' });

  const posts = db.posts
    .filter(p => p.userId === user.id)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .map(p => ({
      id: p.id, imageUrl: p.imageUrl,
      likesCount: p.likes.length, commentsCount: p.comments.length
    }));

  const { password, email, ...safeUser } = user;
  res.json({
    user: {
      ...safeUser,
      postsCount: posts.length,
      followersCount: user.followers.length,
      followingCount: user.following.length,
      isFollowing: user.followers.includes(req.user.id),
      isOwnProfile: user.id === req.user.id
    },
    posts
  });
});

// Follow/unfollow
router.post('/:username/follow', requireAuth, (req, res) => {
  const target = db.users.find(u => u.username === req.params.username);
  if (!target) return res.status(404).json({ error: 'User not found' });
  if (target.id === req.user.id) return res.status(400).json({ error: 'Cannot follow yourself' });

  const isFollowing = target.followers.includes(req.user.id);
  if (isFollowing) {
    target.followers = target.followers.filter(id => id !== req.user.id);
    req.user.following = req.user.following.filter(id => id !== target.id);
  } else {
    target.followers.push(req.user.id);
    req.user.following.push(target.id);
    db.notifications.push({
      id: uuidv4(), type: 'follow',
      fromUserId: req.user.id, toUserId: target.id,
      read: false, createdAt: new Date()
    });
  }
  res.json({ following: !isFollowing, followersCount: target.followers.length });
});

// Update profile
router.put('/profile/update', requireAuth, upload.single('avatar'), (req, res) => {
  const { fullName, bio, website } = req.body;
  if (fullName) req.user.fullName = fullName;
  if (bio !== undefined) req.user.bio = bio;
  if (website !== undefined) req.user.website = website;
  if (req.file) req.user.avatar = `/uploads/${req.file.filename}`;

  const { password, ...safeUser } = req.user;
  res.json({ user: safeUser });
});

// Search users
router.get('/search/query', requireAuth, (req, res) => {
  const { q } = req.query;
  if (!q) return res.json({ users: [] });

  const results = db.users
    .filter(u => u.username.toLowerCase().includes(q.toLowerCase()) ||
      u.fullName.toLowerCase().includes(q.toLowerCase()))
    .slice(0, 10)
    .map(u => ({
      id: u.id, username: u.username, fullName: u.fullName,
      avatar: u.avatar, followersCount: u.followers.length,
      isFollowing: u.followers.includes(req.user.id)
    }));
  res.json({ users: results });
});

// Get notifications
router.get('/notifications/all', requireAuth, (req, res) => {
  const notifs = db.notifications
    .filter(n => n.toUserId === req.user.id)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, 30)
    .map(n => {
      const fromUser = db.users.find(u => u.id === n.fromUserId);
      const post = n.postId ? db.posts.find(p => p.id === n.postId) : null;
      return {
        ...n,
        fromUser: { username: fromUser?.username, avatar: fromUser?.avatar },
        postImage: post?.imageUrl
      };
    });
  // Mark as read
  db.notifications.filter(n => n.toUserId === req.user.id).forEach(n => n.read = true);
  res.json({ notifications: notifs });
});

// Get suggested users
router.get('/suggestions/list', requireAuth, (req, res) => {
  const suggestions = db.users
    .filter(u => u.id !== req.user.id && !req.user.following.includes(u.id))
    .slice(0, 5)
    .map(u => ({
      id: u.id, username: u.username, fullName: u.fullName,
      avatar: u.avatar, followersCount: u.followers.length
    }));
  res.json({ suggestions });
});

module.exports = router;
