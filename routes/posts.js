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
const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = /jpeg|jpg|png|gif|webp/;
    cb(null, allowed.test(path.extname(file.originalname).toLowerCase()) && allowed.test(file.mimetype));
  }
});

// Get feed posts
router.get('/feed', requireAuth, (req, res) => {
  const following = [...req.user.following, req.user.id];
  const posts = db.posts
    .filter(p => following.includes(p.userId))
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .map(post => enrichPost(post, req.user.id));
  res.json({ posts });
});

// Get explore posts
router.get('/explore', requireAuth, (req, res) => {
  const posts = [...db.posts]
    .sort((a, b) => b.likes.length - a.likes.length)
    .map(post => enrichPost(post, req.user.id));
  res.json({ posts });
});

// Create post
router.post('/', requireAuth, upload.single('image'), (req, res) => {
  const { caption, location } = req.body;
  let imageUrl;

  if (req.file) {
    imageUrl = `/uploads/${req.file.filename}`;
  } else if (req.body.imageUrl) {
    imageUrl = req.body.imageUrl;
  } else {
    return res.status(400).json({ error: 'Image required' });
  }

  const tags = (caption || '').match(/#\w+/g)?.map(t => t.slice(1)) || [];
  const newPost = {
    id: uuidv4(),
    userId: req.user.id,
    imageUrl,
    caption: caption || '',
    likes: [],
    comments: [],
    location: location || '',
    tags,
    createdAt: new Date()
  };
  db.posts.unshift(newPost);
  req.user.posts.unshift(newPost.id);
  res.json({ post: enrichPost(newPost, req.user.id) });
});

// Like/unlike post
router.post('/:id/like', requireAuth, (req, res) => {
  const post = db.posts.find(p => p.id === req.params.id);
  if (!post) return res.status(404).json({ error: 'Post not found' });

  const idx = post.likes.indexOf(req.user.id);
  if (idx === -1) {
    post.likes.push(req.user.id);
    // Add notification
    if (post.userId !== req.user.id) {
      db.notifications.push({
        id: uuidv4(), type: 'like',
        fromUserId: req.user.id, toUserId: post.userId,
        postId: post.id, read: false, createdAt: new Date()
      });
    }
  } else {
    post.likes.splice(idx, 1);
  }
  res.json({ liked: idx === -1, likesCount: post.likes.length });
});

// Add comment
router.post('/:id/comment', requireAuth, (req, res) => {
  const post = db.posts.find(p => p.id === req.params.id);
  if (!post) return res.status(404).json({ error: 'Post not found' });

  const { text } = req.body;
  if (!text?.trim()) return res.status(400).json({ error: 'Comment text required' });

  const comment = { id: uuidv4(), userId: req.user.id, text: text.trim(), createdAt: new Date() };
  post.comments.push(comment);

  if (post.userId !== req.user.id) {
    db.notifications.push({
      id: uuidv4(), type: 'comment',
      fromUserId: req.user.id, toUserId: post.userId,
      postId: post.id, read: false, createdAt: new Date()
    });
  }

  const user = db.users.find(u => u.id === req.user.id);
  res.json({ comment: { ...comment, user: { username: user.username, avatar: user.avatar } } });
});

// Save/unsave post
router.post('/:id/save', requireAuth, (req, res) => {
  const post = db.posts.find(p => p.id === req.params.id);
  if (!post) return res.status(404).json({ error: 'Post not found' });

  const idx = req.user.savedPosts.indexOf(req.params.id);
  if (idx === -1) req.user.savedPosts.push(req.params.id);
  else req.user.savedPosts.splice(idx, 1);
  res.json({ saved: idx === -1 });
});

// Delete post
router.delete('/:id', requireAuth, (req, res) => {
  const idx = db.posts.findIndex(p => p.id === req.params.id && p.userId === req.user.id);
  if (idx === -1) return res.status(404).json({ error: 'Post not found' });
  db.posts.splice(idx, 1);
  req.user.posts = req.user.posts.filter(id => id !== req.params.id);
  res.json({ success: true });
});

// Get single post
router.get('/:id', requireAuth, (req, res) => {
  const post = db.posts.find(p => p.id === req.params.id);
  if (!post) return res.status(404).json({ error: 'Post not found' });
  res.json({ post: enrichPost(post, req.user.id) });
});

function enrichPost(post, currentUserId) {
  const user = db.users.find(u => u.id === post.userId);
  const comments = post.comments.map(c => {
    const cu = db.users.find(u => u.id === c.userId);
    return { ...c, user: { username: cu?.username, avatar: cu?.avatar } };
  });
  return {
    ...post,
    user: { id: user?.id, username: user?.username, avatar: user?.avatar, fullName: user?.fullName },
    liked: post.likes.includes(currentUserId),
    saved: db.users.find(u => u.id === currentUserId)?.savedPosts.includes(post.id) || false,
    likesCount: post.likes.length,
    commentsCount: post.comments.length,
    comments
  };
}

module.exports = router;
