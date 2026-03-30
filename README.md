# Reelax Clone

A full-featured Reelax clone built with HTML, CSS, JavaScript (frontend) and Express.js (backend).

## Features

- **Authentication** — Register, login, logout with session management
- **Feed** — View posts from followed users
- **Stories** — Upload, view, and track stories (24hr expiry)
- **Posts** — Create, delete, like, comment, save posts
- **Explore** — Discover all posts sorted by popularity
- **Profile** — View profiles, follow/unfollow users
- **Search** — Real-time user search
- **Notifications** — Like, comment, and follow notifications
- **Edit Profile** — Update name, bio, website, avatar
- **Image Upload** — Upload via file picker, drag & drop, or image URL
- **Double-tap like** — Double-click post images to like

## Tech Stack

- **Frontend**: HTML5, CSS3, Vanilla JavaScript
- **Backend**: Node.js + Express.js
- **Storage**: In-memory (no database required)
- **Session**: express-session
- **File upload**: multer
- **Password hashing**: bcryptjs

## Getting Started

### Prerequisites
- Node.js v16+

### Install & Run

```bash
# Install dependencies
npm install

# Start the server
npm start

# Development (with auto-restart)
npm run dev
```

Open http://localhost:3000 in your browser.

## Demo Accounts

| Username | Password |
|----------|----------|
| johndoe | password123 |
| janedoe | password123 |

## Project Structure

```
instagram-clone/
├── server.js          # Express app entry point
├── db.js              # In-memory database
├── package.json
├── middleware/
│   └── auth.js        # Authentication middleware
├── routes/
│   ├── auth.js        # Login, register, logout
│   ├── posts.js       # CRUD, likes, comments, saves
│   ├── users.js       # Profiles, follow, search, notifications
│   └── stories.js     # Story CRUD
├── public/
│   ├── index.html     # Single-page application
│   ├── css/style.css  # All styles
│   └── js/app.js      # Frontend JavaScript
└── uploads/           # User-uploaded images (auto-created)
```

## Notes

- Data resets when the server restarts (in-memory storage)
- To persist data, replace `db.js` with MongoDB or PostgreSQL
- For production, use environment variables for secrets
