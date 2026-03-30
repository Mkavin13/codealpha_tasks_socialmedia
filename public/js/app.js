// ===== STATE =====
const state = {
  currentUser: null,
  currentPage: 'home',
  storyData: { stories: [], currentUserIdx: 0, currentStoryIdx: 0, timer: null },
  storyGroups: []
};

// ===== API HELPERS =====
const api = {
  async get(url) {
    const res = await fetch(url);
    return res.json();
  },
  async post(url, data) {
    const isFormData = data instanceof FormData;
    const res = await fetch(url, {
      method: 'POST',
      headers: isFormData ? {} : { 'Content-Type': 'application/json' },
      body: isFormData ? data : JSON.stringify(data)
    });
    return res.json();
  },
  async put(url, data) {
    const isFormData = data instanceof FormData;
    const res = await fetch(url, {
      method: 'PUT',
      headers: isFormData ? {} : { 'Content-Type': 'application/json' },
      body: isFormData ? data : JSON.stringify(data)
    });
    return res.json();
  },
  async delete(url) {
    const res = await fetch(url, { method: 'DELETE' });
    return res.json();
  }
};

// ===== UTILITIES =====
function showToast(msg, duration = 3000) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.style.display = 'block';
  setTimeout(() => { t.style.display = 'none'; }, duration);
}

function timeAgo(date) {
  const diff = (Date.now() - new Date(date)) / 1000;
  if (diff < 60) return 'Just now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h`;
  if (diff < 604800) return `${Math.floor(diff / 86400)}d`;
  return new Date(date).toLocaleDateString();
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.appendChild(document.createTextNode(str || ''));
  return div.innerHTML;
}

function formatCaption(caption) {
  if (!caption) return '';
  return escapeHtml(caption).replace(/#(\w+)/g, '<span class="post-hashtag">#$1</span>');
}

// ===== THEME =====
function applyTheme(theme) {
  const isDark = theme === 'dark';
  document.body.classList.toggle('dark-mode', isDark);
  const toggleBtn = document.getElementById('theme-toggle');
  if (toggleBtn) toggleBtn.textContent = isDark ? 'Light mode' : 'Dark mode';
}

function initTheme() {
  const savedTheme = localStorage.getItem('theme') || 'light';
  applyTheme(savedTheme);

  const toggleBtn = document.getElementById('theme-toggle');
  if (!toggleBtn) return;

  toggleBtn.addEventListener('click', () => {
    const nextTheme = document.body.classList.contains('dark-mode') ? 'light' : 'dark';
    localStorage.setItem('theme', nextTheme);
    applyTheme(nextTheme);
  });
}

// ===== AUTH =====
async function checkAuth() {
  const data = await api.get('/api/auth/me');
  if (data.user) {
    state.currentUser = data.user;
    showApp();
  } else {
    showAuthPage();
  }
}

function showApp() {
  document.getElementById('auth-page').style.display = 'none';
  document.getElementById('app').style.display = 'block';
  document.getElementById('nav-avatar').src = state.currentUser.avatar;
  navigateTo('home');
}

function showAuthPage() {
  document.getElementById('auth-page').style.display = 'block';
  document.getElementById('app').style.display = 'none';
}

// ===== NAVIGATION =====
function navigateTo(page, data = {}) {
  const pages = ['home', 'explore', 'profile', 'notifications'];
  pages.forEach(p => {
    const el = document.getElementById(`${p}-page`);
    if (el) el.style.display = p === page ? 'block' : 'none';
  });
  state.currentPage = page;
  document.querySelectorAll('.nav-icon').forEach(el => el.classList.remove('active'));

  if (page === 'home') {
    document.getElementById('nav-home').classList.add('active');
    loadFeed();
    loadStories();
    loadSidebar();
  } else if (page === 'explore') {
    document.getElementById('nav-explore').classList.add('active');
    loadExplore();
  } else if (page === 'profile') {
    loadProfile(data.username || state.currentUser.username);
  } else if (page === 'notifications') {
    loadNotifications();
  }
}

// ===== STORIES =====
async function loadStories() {
  const data = await api.get('/api/stories/feed');
  state.storyGroups = data.stories || [];
  renderStories();
}

function renderStories() {
  const container = document.getElementById('stories-scroll');
  container.innerHTML = `
    <div class="story-item">
      <div class="add-story-btn" onclick="showCreateStory()">+</div>
      <span>Your story</span>
    </div>
  `;
  state.storyGroups.forEach((group, idx) => {
    const hasUnread = group.hasUnread;
    container.innerHTML += `
      <div class="story-item" onclick="openStory(${idx})">
        <div class="story-ring ${hasUnread ? '' : 'viewed'}">
          <div class="story-ring-inner">
            <img src="${escapeHtml(group.user.avatar)}" alt="${escapeHtml(group.user.username)}" loading="lazy">
          </div>
        </div>
        <span>${escapeHtml(group.user.username)}</span>
      </div>
    `;
  });
}

function openStory(groupIdx) {
  state.storyData.currentUserIdx = groupIdx;
  state.storyData.currentStoryIdx = 0;
  displayStory();
  document.getElementById('story-modal').style.display = 'flex';
}

function displayStory() {
  const group = state.storyGroups[state.storyData.currentUserIdx];
  if (!group) { closeStory(); return; }
  const story = group.stories[state.storyData.currentStoryIdx];
  if (!story) { closeStory(); return; }

  document.getElementById('story-avatar').src = group.user.avatar;
  document.getElementById('story-username').textContent = group.user.username;
  document.getElementById('story-time').textContent = timeAgo(story.createdAt);
  document.getElementById('story-image').src = story.imageUrl;

  // Progress bars
  const progress = document.getElementById('story-progress');
  progress.innerHTML = group.stories.map((_, i) => `
    <div class="story-progress-bar ${i < state.storyData.currentStoryIdx ? 'done' : i === state.storyData.currentStoryIdx ? 'active' : ''}"></div>
  `).join('');

  if (state.storyData.timer) clearTimeout(state.storyData.timer);
  state.storyData.timer = setTimeout(() => nextStory(), 5000);

  api.post(`/api/stories/${story.id}/view`, {});
}

function nextStory() {
  const group = state.storyGroups[state.storyData.currentUserIdx];
  if (state.storyData.currentStoryIdx < group.stories.length - 1) {
    state.storyData.currentStoryIdx++;
  } else if (state.storyData.currentUserIdx < state.storyGroups.length - 1) {
    state.storyData.currentUserIdx++;
    state.storyData.currentStoryIdx = 0;
  } else {
    closeStory(); return;
  }
  displayStory();
}

function prevStory() {
  if (state.storyData.currentStoryIdx > 0) {
    state.storyData.currentStoryIdx--;
  } else if (state.storyData.currentUserIdx > 0) {
    state.storyData.currentUserIdx--;
    const group = state.storyGroups[state.storyData.currentUserIdx];
    state.storyData.currentStoryIdx = group.stories.length - 1;
  }
  displayStory();
}

function closeStory() {
  if (state.storyData.timer) clearTimeout(state.storyData.timer);
  document.getElementById('story-modal').style.display = 'none';
}

// ===== FEED =====
async function loadFeed() {
  const container = document.getElementById('feed-container');
  container.innerHTML = '<div style="text-align:center;padding:40px;color:#8e8e8e">Loading feed...</div>';
  const data = await api.get('/api/posts/feed');
  if (!data.posts?.length) {
    container.innerHTML = '<div style="text-align:center;padding:40px;color:#8e8e8e">No posts yet. Follow people to see their posts!</div>';
    return;
  }
  container.innerHTML = data.posts.map(renderPost).join('');
  attachPostEvents();
}

function renderPost(post) {
  const commentsPreview = post.comments.slice(-2).map(c => `
    <div style="font-size:14px;line-height:1.4;padding:0 16px 2px">
      <strong style="font-weight:600;cursor:pointer" onclick="navigateTo('profile',{username:'${escapeHtml(c.user?.username)}'})">
        ${escapeHtml(c.user?.username)}
      </strong> ${formatCaption(c.text)}
    </div>
  `).join('');

  return `
    <div class="post-card" data-post-id="${post.id}">
      <div class="post-header">
        <img src="${escapeHtml(post.user?.avatar)}" class="post-avatar" onclick="navigateTo('profile',{username:'${escapeHtml(post.user?.username)}'})">
        <div class="post-header-info">
          <div class="post-username" onclick="navigateTo('profile',{username:'${escapeHtml(post.user?.username)}'})">
            ${escapeHtml(post.user?.username)}
          </div>
          ${post.location ? `<div class="post-location">${escapeHtml(post.location)}</div>` : ''}
        </div>
        <button class="post-more" onclick="showPostOptions('${post.id}','${post.user?.id}')">···</button>
      </div>
      <div class="post-image-container" data-post-id="${post.id}">
        <img src="${escapeHtml(post.imageUrl)}" class="post-image" loading="lazy" alt="Post">
        <div class="double-tap-heart" id="heart-${post.id}">❤️</div>
      </div>
      <div class="post-actions">
        <button class="post-action-btn like-btn ${post.liked ? 'liked' : ''}" data-post-id="${post.id}">
          <i class="${post.liked ? 'fas' : 'far'} fa-heart"></i>
        </button>
        <button class="post-action-btn comment-btn" data-post-id="${post.id}">
          <i class="far fa-comment"></i>
        </button>
        <button class="post-action-btn share-post-btn">
          <i class="far fa-paper-plane"></i>
        </button>
        <button class="post-action-btn save-btn ${post.saved ? 'saved' : ''}" data-post-id="${post.id}">
          <i class="${post.saved ? 'fas' : 'far'} fa-bookmark"></i>
        </button>
      </div>
      <div class="post-likes" data-post-id="${post.id}">
        ${post.likesCount} ${post.likesCount === 1 ? 'like' : 'likes'}
      </div>
      ${post.caption ? `
        <div class="post-caption">
          <span class="post-caption-username" onclick="navigateTo('profile',{username:'${escapeHtml(post.user?.username)}'})">
            ${escapeHtml(post.user?.username)}
          </span>${formatCaption(post.caption)}
        </div>
      ` : ''}
      ${post.commentsCount > 2 ? `
        <div class="post-comments-count" onclick="openPostModal('${post.id}')">
          View all ${post.commentsCount} comments
        </div>
      ` : ''}
      ${commentsPreview}
      <div class="post-time">${timeAgo(post.createdAt)}</div>
      <div class="post-comment-form">
        <button class="comment-emoji-btn">☺</button>
        <input type="text" class="comment-input" placeholder="Add a comment..." data-post-id="${post.id}">
        <button class="comment-submit" data-post-id="${post.id}" disabled>Post</button>
      </div>
    </div>
  `;
}

function attachPostEvents() {
  // Like buttons
  document.querySelectorAll('.like-btn').forEach(btn => {
    btn.addEventListener('click', () => toggleLike(btn.dataset.postId));
  });

  // Save buttons
  document.querySelectorAll('.save-btn').forEach(btn => {
    btn.addEventListener('click', () => toggleSave(btn.dataset.postId));
  });

  // Comment inputs
  document.querySelectorAll('.comment-input').forEach(input => {
    input.addEventListener('input', function() {
      const submitBtn = document.querySelector(`.comment-submit[data-post-id="${this.dataset.postId}"]`);
      if (submitBtn) submitBtn.disabled = !this.value.trim();
    });
    input.addEventListener('keypress', function(e) {
      if (e.key === 'Enter') {
        const submitBtn = document.querySelector(`.comment-submit[data-post-id="${this.dataset.postId}"]`);
        if (submitBtn && !submitBtn.disabled) submitBtn.click();
      }
    });
  });

  // Comment submit
  document.querySelectorAll('.comment-submit').forEach(btn => {
    btn.addEventListener('click', async function() {
      const input = document.querySelector(`.comment-input[data-post-id="${this.dataset.postId}"]`);
      if (!input?.value.trim()) return;
      await submitComment(this.dataset.postId, input.value.trim());
      input.value = '';
      this.disabled = true;
    });
  });

  // Double tap like on image
  document.querySelectorAll('.post-image-container').forEach(container => {
    let lastTap = 0;
    container.addEventListener('click', function() {
      const now = Date.now();
      if (now - lastTap < 400) {
        const postId = this.dataset.postId;
        const heart = document.getElementById(`heart-${postId}`);
        heart.classList.remove('animate');
        void heart.offsetWidth;
        heart.classList.add('animate');
        const likeBtn = document.querySelector(`.like-btn[data-post-id="${postId}"]`);
        if (likeBtn && !likeBtn.classList.contains('liked')) toggleLike(postId);
      }
      lastTap = now;
    });
  });
}

async function toggleLike(postId) {
  const btn = document.querySelector(`.like-btn[data-post-id="${postId}"]`);
  const likesEl = document.querySelector(`.post-likes[data-post-id="${postId}"]`);
  const data = await api.post(`/api/posts/${postId}/like`, {});
  if (data.error) return;

  if (data.liked) {
    btn.classList.add('liked');
    btn.innerHTML = '<i class="fas fa-heart"></i>';
  } else {
    btn.classList.remove('liked');
    btn.innerHTML = '<i class="far fa-heart"></i>';
  }
  if (likesEl) likesEl.textContent = `${data.likesCount} ${data.likesCount === 1 ? 'like' : 'likes'}`;
}

async function toggleSave(postId) {
  const btn = document.querySelector(`.save-btn[data-post-id="${postId}"]`);
  const data = await api.post(`/api/posts/${postId}/save`, {});
  if (data.error) return;
  if (data.saved) {
    btn.classList.add('saved');
    btn.innerHTML = '<i class="fas fa-bookmark"></i>';
    showToast('Post saved');
  } else {
    btn.classList.remove('saved');
    btn.innerHTML = '<i class="far fa-bookmark"></i>';
    showToast('Post removed from saved');
  }
}

async function submitComment(postId, text) {
  const data = await api.post(`/api/posts/${postId}/comment`, { text });
  if (data.error) return showToast(data.error);
  showToast('Comment posted!');
}

// ===== SIDEBAR =====
async function loadSidebar() {
  const user = state.currentUser;
  document.getElementById('sidebar-user').innerHTML = `
    <img src="${escapeHtml(user.avatar)}" class="sidebar-user-avatar" onclick="navigateTo('profile',{username:'${escapeHtml(user.username)}'})" style="cursor:pointer">
    <div class="sidebar-user-info">
      <div class="username" onclick="navigateTo('profile',{username:'${escapeHtml(user.username)}'})">
        ${escapeHtml(user.username)}
      </div>
      <div class="fullname">${escapeHtml(user.fullName)}</div>
    </div>
    <span class="switch-link" onclick="logout()">Log Out</span>
  `;

  const data = await api.get('/api/users/suggestions/list');
  const list = document.getElementById('suggestions-list');
  list.innerHTML = (data.suggestions || []).map(u => `
    <div class="suggestion-item">
      <img src="${escapeHtml(u.avatar)}" class="suggestion-avatar" onclick="navigateTo('profile',{username:'${escapeHtml(u.username)}'})" style="cursor:pointer">
      <div class="suggestion-info">
        <div class="suggestion-username" onclick="navigateTo('profile',{username:'${escapeHtml(u.username)}'})">
          ${escapeHtml(u.username)}
        </div>
        <div class="suggestion-reason">${u.followersCount} followers</div>
      </div>
      <button class="follow-btn" data-username="${escapeHtml(u.username)}" onclick="toggleFollow('${escapeHtml(u.username)}',this)">
        Follow
      </button>
    </div>
  `).join('');
}

// ===== EXPLORE =====
async function loadExplore() {
  const container = document.getElementById('explore-grid');
  container.innerHTML = '';
  const data = await api.get('/api/posts/explore');
  if (!data.posts?.length) { container.innerHTML = '<p style="padding:40px;text-align:center;color:#8e8e8e">No posts to explore</p>'; return; }

  data.posts.forEach((post, idx) => {
    const isLarge = idx % 7 === 0;
    container.innerHTML += `
      <div class="explore-item ${isLarge ? 'large' : ''}" onclick="openPostModal('${post.id}')">
        <img src="${escapeHtml(post.imageUrl)}" alt="Post" loading="lazy">
        <div class="explore-item-overlay">
          <span><i class="fas fa-heart"></i> ${post.likesCount}</span>
          <span><i class="fas fa-comment"></i> ${post.commentsCount}</span>
        </div>
      </div>
    `;
  });
}

// ===== PROFILE =====
async function loadProfile(username) {
  const container = document.getElementById('profile-container');
  container.innerHTML = '<div style="text-align:center;padding:80px;color:#8e8e8e">Loading...</div>';
  const data = await api.get(`/api/users/${username}`);
  if (data.error) { container.innerHTML = `<p style="text-align:center;padding:40px;color:#8e8e8e">${data.error}</p>`; return; }

  const { user, posts } = data;
  const isOwn = user.isOwnProfile;

  container.innerHTML = `
    <div class="profile-header">
      <div class="profile-avatar-wrap">
        <img src="${escapeHtml(user.avatar)}" class="profile-avatar" alt="${escapeHtml(user.username)}">
      </div>
      <div class="profile-info">
        <div class="profile-username-row">
          <h2>${escapeHtml(user.username)}</h2>
          ${isOwn ? `
            <button class="profile-action-btn" onclick="showEditProfile()">Edit Profile</button>
          ` : `
            <button class="profile-action-btn ${user.isFollowing ? '' : 'primary'}"
              id="follow-btn-profile"
              onclick="toggleFollow('${escapeHtml(user.username)}',this)">
              ${user.isFollowing ? 'Following' : 'Follow'}
            </button>
          `}
        </div>
        <div class="profile-stats">
          <div class="profile-stat">
            <strong>${user.postsCount}</strong>
            <span class="stat-label">posts</span>
          </div>
          <div class="profile-stat">
            <strong id="followers-count">${user.followersCount}</strong>
            <span class="stat-label">followers</span>
          </div>
          <div class="profile-stat">
            <strong>${user.followingCount}</strong>
            <span class="stat-label">following</span>
          </div>
        </div>
        <div class="profile-fullname">${escapeHtml(user.fullName)}</div>
        ${user.bio ? `<div class="profile-bio">${escapeHtml(user.bio)}</div>` : ''}
        ${user.website ? `<div class="profile-website"><a href="${escapeHtml(user.website)}" target="_blank">${escapeHtml(user.website)}</a></div>` : ''}
      </div>
    </div>
    <div class="profile-tabs">
      <div class="profile-tab active"><i class="fas fa-th"></i> POSTS</div>
    </div>
    <div class="profile-grid" id="profile-grid">
      ${posts.length ? posts.map(p => `
        <div class="profile-grid-item" onclick="openPostModal('${p.id}')">
          <img src="${escapeHtml(p.imageUrl)}" alt="Post" loading="lazy">
          <div class="profile-grid-item-overlay">
            <span><i class="fas fa-heart"></i> ${p.likesCount}</span>
            <span><i class="fas fa-comment"></i> ${p.commentsCount}</span>
          </div>
        </div>
      `).join('') : `
        <div class="no-posts" style="grid-column:1/-1">
          <i class="far fa-camera"></i>
          <h3>No Posts Yet</h3>
        </div>
      `}
    </div>
  `;
}

// ===== POST MODAL =====
async function openPostModal(postId) {
  const data = await api.get(`/api/posts/${postId}`);
  if (data.error) return;
  const post = data.post;
  const isOwn = post.user?.id === state.currentUser.id;

  document.getElementById('post-modal-body').innerHTML = `
    <img src="${escapeHtml(post.imageUrl)}" class="post-modal-image" alt="Post">
    <div class="post-modal-details">
      <div class="post-modal-header">
        <img src="${escapeHtml(post.user?.avatar)}" class="post-avatar" onclick="navigateTo('profile',{username:'${escapeHtml(post.user?.username)}'})" style="cursor:pointer;width:32px;height:32px;border-radius:50%;object-fit:cover;">
        <div style="flex:1">
          <div class="post-username" onclick="navigateTo('profile',{username:'${escapeHtml(post.user?.username)}'});closeModal('post-modal')" style="cursor:pointer;font-weight:600;font-size:14px">
            ${escapeHtml(post.user?.username)}
          </div>
          ${post.location ? `<div class="post-location" style="font-size:12px;color:#8e8e8e">${escapeHtml(post.location)}</div>` : ''}
        </div>
        ${isOwn ? `<button onclick="deletePost('${post.id}')" style="color:#ed4956;font-size:13px;font-weight:600;border:none;background:none;cursor:pointer">Delete</button>` : ''}
      </div>
      <div class="post-modal-comments" id="modal-comments-${post.id}">
        ${post.caption ? `
          <div class="post-modal-comment">
            <img src="${escapeHtml(post.user?.avatar)}" alt="">
            <div class="post-modal-comment-text">
              <strong onclick="navigateTo('profile',{username:'${escapeHtml(post.user?.username)}'});closeModal('post-modal')">${escapeHtml(post.user?.username)}</strong>
              ${formatCaption(post.caption)}
            </div>
          </div>
        ` : ''}
        ${post.comments.map(c => `
          <div class="post-modal-comment">
            <img src="${escapeHtml(c.user?.avatar)}" alt="">
            <div class="post-modal-comment-text">
              <strong>${escapeHtml(c.user?.username)}</strong> ${escapeHtml(c.text)}
              <span class="comment-time-small">${timeAgo(c.createdAt)}</span>
            </div>
          </div>
        `).join('')}
      </div>
      <div class="post-modal-actions">
        <div style="display:flex;align-items:center;gap:4px">
          <button class="post-action-btn like-btn ${post.liked ? 'liked' : ''}" data-post-id="${post.id}" onclick="toggleLike('${post.id}');this.innerHTML=this.classList.contains('liked')?'<i class=\\'far fa-heart\\'></i>':'<i class=\\'fas fa-heart\\'></i>'">
            <i class="${post.liked ? 'fas' : 'far'} fa-heart"></i>
          </button>
          <button class="post-action-btn"><i class="far fa-comment"></i></button>
          <button class="post-action-btn save-btn ${post.saved ? 'saved' : ''}" data-post-id="${post.id}" style="margin-left:auto" onclick="toggleSave('${post.id}')">
            <i class="${post.saved ? 'fas' : 'far'} fa-bookmark"></i>
          </button>
        </div>
      </div>
      <div class="post-modal-likes">${post.likesCount} ${post.likesCount === 1 ? 'like' : 'likes'}</div>
      <div class="post-modal-time">${timeAgo(post.createdAt)}</div>
      <div class="post-modal-comment-form">
        <input type="text" id="modal-comment-input-${post.id}" placeholder="Add a comment...">
        <button id="modal-comment-btn-${post.id}" disabled
          onclick="submitModalComment('${post.id}')">Post</button>
      </div>
    </div>
  `;

  const input = document.getElementById(`modal-comment-input-${post.id}`);
  const btn = document.getElementById(`modal-comment-btn-${post.id}`);
  input.addEventListener('input', () => { btn.disabled = !input.value.trim(); });
  input.addEventListener('keypress', (e) => { if (e.key === 'Enter' && !btn.disabled) btn.click(); });

  document.getElementById('post-modal').style.display = 'flex';
}

async function submitModalComment(postId) {
  const input = document.getElementById(`modal-comment-input-${postId}`);
  if (!input?.value.trim()) return;
  const data = await api.post(`/api/posts/${postId}/comment`, { text: input.value.trim() });
  if (data.error) return showToast(data.error);

  const commentsContainer = document.getElementById(`modal-comments-${postId}`);
  commentsContainer.innerHTML += `
    <div class="post-modal-comment">
      <img src="${escapeHtml(state.currentUser.avatar)}" alt="">
      <div class="post-modal-comment-text">
        <strong>${escapeHtml(state.currentUser.username)}</strong> ${escapeHtml(data.comment.text)}
        <span class="comment-time-small">Just now</span>
      </div>
    </div>
  `;
  commentsContainer.scrollTop = commentsContainer.scrollHeight;
  input.value = '';
  document.getElementById(`modal-comment-btn-${postId}`).disabled = true;
}

async function deletePost(postId) {
  if (!confirm('Delete this post?')) return;
  const data = await api.delete(`/api/posts/${postId}`);
  if (data.success) {
    closeModal('post-modal');
    showToast('Post deleted');
    navigateTo(state.currentPage === 'profile' ? 'profile' : 'home', { username: state.currentUser.username });
  }
}

function closeModal(id) {
  document.getElementById(id).style.display = 'none';
}

// ===== FOLLOW =====
async function toggleFollow(username, btn) {
  const data = await api.post(`/api/users/${username}/follow`, {});
  if (data.error) return showToast(data.error);

  if (data.following) {
    btn.textContent = 'Following';
    btn.classList.remove('primary');
    showToast(`Following ${username}`);
  } else {
    btn.textContent = 'Follow';
    btn.classList.add('primary');
  }

  const followersEl = document.getElementById('followers-count');
  if (followersEl) followersEl.textContent = data.followersCount;
}

// ===== NOTIFICATIONS =====
async function loadNotifications() {
  const container = document.getElementById('notifications-list');
  container.innerHTML = '<div style="text-align:center;padding:40px;color:#8e8e8e">Loading...</div>';
  const data = await api.get('/api/users/notifications/all');
  const notifs = data.notifications || [];

  if (!notifs.length) {
    container.innerHTML = '<p style="text-align:center;padding:40px;color:#8e8e8e">No notifications yet</p>';
    return;
  }

  container.innerHTML = notifs.map(n => `
    <div class="notif-item">
      <img src="${escapeHtml(n.fromUser?.avatar)}" class="notif-avatar" onclick="navigateTo('profile',{username:'${escapeHtml(n.fromUser?.username)}'})">
      <div class="notif-text">
        <strong>${escapeHtml(n.fromUser?.username)}</strong>
        ${n.type === 'like' ? 'liked your photo.' : n.type === 'comment' ? 'commented on your photo.' : 'started following you.'}
        <span class="notif-time">${timeAgo(n.createdAt)}</span>
      </div>
      ${n.postImage ? `<img src="${escapeHtml(n.postImage)}" class="notif-post-img" onclick="openPostModal('${n.postId}')">` : ''}
      ${n.type === 'follow' ? `<button class="notif-follow-btn" onclick="toggleFollow('${escapeHtml(n.fromUser?.username)}',this)">Follow</button>` : ''}
    </div>
  `).join('');

  document.getElementById('notif-badge').style.display = 'none';
}

// ===== CREATE POST =====
let selectedFile = null;
let selectedImageUrl = null;

function showCreatePost() {
  document.getElementById('create-modal').style.display = 'flex';
  document.getElementById('create-step-1').style.display = 'block';
  document.getElementById('create-step-2').style.display = 'none';
  document.getElementById('share-btn').style.display = 'none';
  selectedFile = null;
  selectedImageUrl = null;
}

function showPreview(url) {
  document.getElementById('preview-image').src = url;
  document.getElementById('create-step-1').style.display = 'none';
  document.getElementById('create-step-2').style.display = 'block';
  document.getElementById('share-btn').style.display = 'block';
  document.getElementById('create-user-info').innerHTML = `
    <img src="${escapeHtml(state.currentUser.avatar)}" alt="">
    <span>${escapeHtml(state.currentUser.username)}</span>
  `;
}

async function sharePost() {
  const caption = document.getElementById('caption-input').value;
  const location = document.getElementById('location-input').value;

  let body;
  if (selectedFile) {
    body = new FormData();
    body.append('image', selectedFile);
    body.append('caption', caption);
    body.append('location', location);
  } else if (selectedImageUrl) {
    body = new FormData();
    body.append('imageUrl', selectedImageUrl);
    body.append('caption', caption);
    body.append('location', location);
  } else {
    return showToast('Please select an image');
  }

  const data = await api.post('/api/posts', body);
  if (data.error) return showToast(data.error);

  closeModal('create-modal');
  showToast('Post shared!');
  if (state.currentPage === 'home') loadFeed();
  document.getElementById('caption-input').value = '';
  document.getElementById('location-input').value = '';
}

// ===== EDIT PROFILE =====
function showEditProfile() {
  const user = state.currentUser;
  const modal = document.createElement('div');
  modal.className = 'modal';
  modal.id = 'edit-profile-modal';
  modal.innerHTML = `
    <div class="edit-profile-modal">
      <div class="edit-profile-header">
        <button onclick="document.getElementById('edit-profile-modal').remove()" style="font-size:20px;cursor:pointer;background:none;border:none"><i class="fas fa-times"></i></button>
        <h3>Edit Profile</h3>
        <div></div>
      </div>
      <div class="edit-profile-body">
        <div class="edit-profile-avatar-section">
          <img src="${escapeHtml(user.avatar)}" alt="" id="edit-avatar-preview">
          <div>
            <div style="font-weight:600;font-size:14px">${escapeHtml(user.username)}</div>
            <label class="edit-avatar-btn">Change profile photo
              <input type="file" id="edit-avatar-file" accept="image/*" style="display:none">
            </label>
          </div>
        </div>
        <div class="edit-field">
          <label>Name</label>
          <input type="text" id="edit-fullname" value="${escapeHtml(user.fullName)}">
        </div>
        <div class="edit-field">
          <label>Bio</label>
          <textarea id="edit-bio">${escapeHtml(user.bio || '')}</textarea>
        </div>
        <div class="edit-field">
          <label>Website</label>
          <input type="text" id="edit-website" value="${escapeHtml(user.website || '')}">
        </div>
        <button class="edit-submit-btn" onclick="saveProfile()">Save</button>
      </div>
    </div>
  `;
  document.body.appendChild(modal);

  document.getElementById('edit-avatar-file').addEventListener('change', function() {
    if (this.files[0]) {
      const reader = new FileReader();
      reader.onload = e => document.getElementById('edit-avatar-preview').src = e.target.result;
      reader.readAsDataURL(this.files[0]);
    }
  });
}

async function saveProfile() {
  const fd = new FormData();
  fd.append('fullName', document.getElementById('edit-fullname').value);
  fd.append('bio', document.getElementById('edit-bio').value);
  fd.append('website', document.getElementById('edit-website').value);
  const avatarFile = document.getElementById('edit-avatar-file').files[0];
  if (avatarFile) fd.append('avatar', avatarFile);

  const data = await api.put('/api/users/profile/update', fd);
  if (data.error) return showToast(data.error);

  state.currentUser = data.user;
  document.getElementById('nav-avatar').src = data.user.avatar;
  document.getElementById('edit-profile-modal')?.remove();
  showToast('Profile updated!');
  loadProfile(data.user.username);
}

// ===== SEARCH =====
let searchTimeout;
document.getElementById('search-input').addEventListener('input', function() {
  clearTimeout(searchTimeout);
  const q = this.value.trim();
  const dropdown = document.getElementById('search-dropdown');
  if (!q) { dropdown.style.display = 'none'; return; }

  searchTimeout = setTimeout(async () => {
    const data = await api.get(`/api/users/search/query?q=${encodeURIComponent(q)}`);
    if (!data.users?.length) { dropdown.style.display = 'none'; return; }
    dropdown.innerHTML = data.users.map(u => `
      <div class="search-item" onclick="navigateTo('profile',{username:'${escapeHtml(u.username)}'});document.getElementById('search-dropdown').style.display='none';document.getElementById('search-input').value=''">
        <img src="${escapeHtml(u.avatar)}" alt="">
        <div class="search-item-info">
          <p>${escapeHtml(u.username)}</p>
          <span>${escapeHtml(u.fullName)}</span>
        </div>
      </div>
    `).join('');
    dropdown.style.display = 'block';
  }, 300);
});

document.addEventListener('click', e => {
  if (!e.target.closest('.search-wrapper')) {
    document.getElementById('search-dropdown').style.display = 'none';
  }
});

// ===== POST OPTIONS =====
function showPostOptions(postId, ownerId) {
  const isOwn = ownerId === state.currentUser.id;
  const popup = document.createElement('div');
  popup.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.65);z-index:2000;display:flex;align-items:center;justify-content:center';
  popup.innerHTML = `
    <div style="background:#fff;border-radius:12px;width:260px;overflow:hidden;text-align:center">
      ${isOwn ? `
        <button style="display:block;width:100%;padding:14px;border:none;background:none;cursor:pointer;color:#ed4956;font-weight:600;font-size:14px;border-bottom:1px solid #dbdbdb"
          onclick="deletePost('${postId}');this.closest('[style]').remove()">
          Delete
        </button>
      ` : ''}
      <button style="display:block;width:100%;padding:14px;border:none;background:none;cursor:pointer;font-size:14px;border-bottom:1px solid #dbdbdb"
        onclick="copyLink('${postId}');this.closest('[style]').remove()">
        Copy Link
      </button>
      <button style="display:block;width:100%;padding:14px;border:none;background:none;cursor:pointer;font-size:14px"
        onclick="this.closest('[style]').remove()">
        Cancel
      </button>
    </div>
  `;
  popup.addEventListener('click', e => { if (e.target === popup) popup.remove(); });
  document.body.appendChild(popup);
}

function copyLink(postId) {
  navigator.clipboard.writeText(`${window.location.origin}/post/${postId}`);
  showToast('Link copied!');
}

// ===== STORY CREATION =====
function showCreateStory() {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = 'image/*';
  input.onchange = async function() {
    if (!this.files[0]) return;
    const fd = new FormData();
    fd.append('image', this.files[0]);
    const data = await api.post('/api/stories', fd);
    if (data.story) {
      showToast('Story added!');
      loadStories();
    }
  };
  input.click();
}

// ===== LOGOUT =====
async function logout() {
  await api.post('/api/auth/logout', {});
  state.currentUser = null;
  showAuthPage();
}

// ===== EVENT LISTENERS =====
// Auth forms
document.getElementById('login-form-el').addEventListener('submit', async e => {
  e.preventDefault();
  const username = document.getElementById('login-username').value;
  const password = document.getElementById('login-password').value;
  const errEl = document.getElementById('login-error');
  const btn = e.target.querySelector('button[type=submit]');
  btn.disabled = true; btn.textContent = 'Logging in...';

  const data = await api.post('/api/auth/login', { username, password });
  btn.disabled = false; btn.textContent = 'Log In';
  if (data.error) { errEl.textContent = data.error; return; }
  errEl.textContent = '';
  state.currentUser = data.user;
  showApp();
});

document.getElementById('register-form-el').addEventListener('submit', async e => {
  e.preventDefault();
  const email = document.getElementById('reg-email').value;
  const fullName = document.getElementById('reg-fullname').value;
  const username = document.getElementById('reg-username').value;
  const password = document.getElementById('reg-password').value;
  const errEl = document.getElementById('register-error');
  const btn = e.target.querySelector('button[type=submit]');
  btn.disabled = true; btn.textContent = 'Signing up...';

  const data = await api.post('/api/auth/register', { email, fullName, username, password });
  btn.disabled = false; btn.textContent = 'Sign Up';
  if (data.error) { errEl.textContent = data.error; return; }
  errEl.textContent = '';
  state.currentUser = data.user;
  showApp();
});

document.getElementById('show-register').addEventListener('click', e => {
  e.preventDefault();
  document.getElementById('login-form').closest('.auth-container').style.display = 'none';
  document.getElementById('register-form').style.display = 'flex';
});

document.getElementById('show-login').addEventListener('click', e => {
  e.preventDefault();
  document.getElementById('register-form').style.display = 'none';
  document.getElementById('login-form').closest('.auth-container').style.display = 'flex';
});

// Nav
document.getElementById('nav-home').addEventListener('click', e => { e.preventDefault(); navigateTo('home'); });
document.getElementById('nav-home-logo').addEventListener('click', e => { e.preventDefault(); navigateTo('home'); });
document.getElementById('nav-explore').addEventListener('click', e => { e.preventDefault(); navigateTo('explore'); });
document.getElementById('nav-create').addEventListener('click', e => { e.preventDefault(); showCreatePost(); });
document.getElementById('nav-profile').addEventListener('click', e => { e.preventDefault(); navigateTo('profile', { username: state.currentUser?.username }); });
document.getElementById('nav-notifications').addEventListener('click', e => {
  e.preventDefault();
  navigateTo('notifications');
});
document.getElementById('nav-messages').addEventListener('click', e => { e.preventDefault(); showToast('Messages coming soon!'); });

// Story modal
document.getElementById('story-close').addEventListener('click', closeStory);
document.getElementById('story-next').addEventListener('click', nextStory);
document.getElementById('story-prev').addEventListener('click', prevStory);
document.getElementById('story-modal').addEventListener('click', e => {
  if (e.target === document.getElementById('story-modal')) closeStory();
});

// Post modal
document.getElementById('post-modal-close').addEventListener('click', () => closeModal('post-modal'));
document.getElementById('post-modal').addEventListener('click', e => {
  if (e.target === document.getElementById('post-modal')) closeModal('post-modal');
});

// Create post modal
document.getElementById('create-close').addEventListener('click', () => closeModal('create-modal'));
document.getElementById('create-modal').addEventListener('click', e => {
  if (e.target === document.getElementById('create-modal')) closeModal('create-modal');
});
document.getElementById('select-from-computer').addEventListener('click', () => {
  document.getElementById('file-input').click();
});
document.getElementById('file-input').addEventListener('change', function() {
  if (!this.files[0]) return;
  selectedFile = this.files[0];
  selectedImageUrl = null;
  const reader = new FileReader();
  reader.onload = e => showPreview(e.target.result);
  reader.readAsDataURL(this.files[0]);
});

// Drag & drop
const uploadArea = document.getElementById('upload-area');
uploadArea.addEventListener('dragover', e => { e.preventDefault(); uploadArea.style.borderColor = '#0095f6'; });
uploadArea.addEventListener('dragleave', () => { uploadArea.style.borderColor = '#dbdbdb'; });
uploadArea.addEventListener('drop', e => {
  e.preventDefault();
  uploadArea.style.borderColor = '#dbdbdb';
  const file = e.dataTransfer.files[0];
  if (file && file.type.startsWith('image/')) {
    selectedFile = file;
    selectedImageUrl = null;
    const reader = new FileReader();
    reader.onload = ev => showPreview(ev.target.result);
    reader.readAsDataURL(file);
  }
});

document.getElementById('use-url-btn').addEventListener('click', () => {
  const url = document.getElementById('image-url-input').value.trim();
  if (!url) return showToast('Please enter an image URL');
  selectedImageUrl = url;
  selectedFile = null;
  showPreview(url);
});

document.getElementById('share-btn').addEventListener('click', sharePost);

const captionInput = document.getElementById('caption-input');
captionInput.addEventListener('input', function() {
  document.getElementById('char-count').textContent = this.value.length;
});

// ===== INIT =====
initTheme();
checkAuth();
