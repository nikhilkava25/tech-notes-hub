// STATE
let posts = [];
let currentView = 'list';
let selectedPostId = null;
let currentTagFilter = 'all';
let searchQuery = '';

// DOM elements
const postsContainer = document.getElementById('postsListContainer');
const detailContainer = document.getElementById('detailContainer');
const searchInput = document.getElementById('searchInput');
const tagFilterContainer = document.getElementById('tagFilterContainer');
const modal = document.getElementById('postModal');
const blogForm = document.getElementById('blogForm');
const newPostBtn = document.getElementById('newPostBtn');
const closeModalBtn = document.getElementById('closeModalBtn');
const themeToggle = document.getElementById('themeToggle');

// localStorage helpers
function saveToLocalStorage() {
  localStorage.setItem('tech_notes_posts', JSON.stringify(posts));
}

function loadPostsFromStorage() {
  const stored = localStorage.getItem('tech_notes_posts');
  if (stored) {
    posts = JSON.parse(stored);
  } else {
    posts = [
      {
        id: Date.now() + 1,
        title: "Getting started with Web Components",
        content: "Web Components are a set of **browser APIs** that allow you to create reusable custom elements. Example: `customElements.define('my-card', ...)` \n\n```js\nclass MyCard extends HTMLElement {}\n```",
        tags: ["javascript", "webdev"],
        date: new Date(Date.now() - 86400000 * 2).toISOString()
      },
      {
        id: Date.now() + 2,
        title: "LocalStorage best practices for frontend apps",
        content: "Always serialize/deserialize with JSON. Use **try/catch** for quota errors. In this blog we use localStorage to persist posts.",
        tags: ["javascript", "tutorial", "storage"],
        date: new Date(Date.now() - 86400000).toISOString()
      },
      {
        id: Date.now() + 3,
        title: "Research Note: AI code generation trends",
        content: "Recent papers show LLMs improve developer productivity by 40%. Consider using prompt engineering for **better results**.",
        tags: ["research", "ai", "trends"],
        date: new Date().toISOString()
      }
    ];
    saveToLocalStorage();
  }
}

function formatDate(iso) {
  const d = new Date(iso);
  return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}

function renderMarkdown(content) {
  let html = content;
  html = html.replace(/[&<>]/g, function(m) {
    if (m === '&') return '&amp;';
    if (m === '<') return '&lt;';
    if (m === '>') return '&gt;';
    return m;
  });
  html = html.replace(/```([\s\S]*?)```/g, '<pre><code>$1</code></pre>');
  html = html.replace(/`([^`]+)`/g, '<code>$1</code>');
  html = html.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
  html = html.replace(/\n/g, '<br>');
  return html;
}

function getExcerpt(content, len = 100) {
  const plain = content.replace(/\*\*|`|```/g, '').replace(/\n/g, ' ');
  return plain.length > len ? plain.slice(0, len) + '…' : plain;
}

function getAllUniqueTags() {
  const tagSet = new Set();
  posts.forEach(post => {
    if (post.tags && Array.isArray(post.tags)) {
      post.tags.forEach(t => tagSet.add(t.toLowerCase()));
    }
  });
  return Array.from(tagSet).sort();
}

function getFilteredPosts() {
  return posts.filter(post => {
    const matchesSearch = searchQuery === '' || post.title.toLowerCase().includes(searchQuery) ||
      (post.tags && post.tags.some(tag => tag.toLowerCase().includes(searchQuery)));
    const matchesTag = currentTagFilter === 'all' || (post.tags && post.tags.some(tag => tag.toLowerCase() === currentTagFilter.toLowerCase()));
    return matchesSearch && matchesTag;
  });
}

function renderTagFilters() {
  const tags = getAllUniqueTags();
  let html = `<button class="tag-badge-filter ${currentTagFilter === 'all' ? 'active' : ''}" data-tag="all">all</button>`;
  tags.forEach(tag => {
    html += `<button class="tag-badge-filter ${currentTagFilter === tag ? 'active' : ''}" data-tag="${tag}">${tag}</button>`;
  });
  tagFilterContainer.innerHTML = html;
  document.querySelectorAll('.tag-badge-filter').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const tagVal = btn.getAttribute('data-tag');
      currentTagFilter = tagVal;
      renderTagFilters();
      if (currentView === 'list') renderPostsList();
      else closeDetailView();
    });
  });
}

function deletePostById(id, e) {
  if (e) e.stopPropagation();
  if (confirm('Delete this note permanently?')) {
    posts = posts.filter(p => p.id !== id);
    saveToLocalStorage();
    if (currentView === 'detail' && selectedPostId === id) {
      closeDetailView();
    }
    renderPostsList();
    renderTagFilters();
    if (currentView === 'list') renderPostsList();
  }
}

function showPostDetail(id) {
  const post = posts.find(p => p.id === id);
  if (!post) return;
  selectedPostId = id;
  currentView = 'detail';
  renderDetailView(post);
}

function renderDetailView(post) {
  postsContainer.style.display = 'none';
  detailContainer.style.display = 'block';
  const renderedContent = renderMarkdown(post.content);
  detailContainer.innerHTML = `
    <div class="detail-view">
      <button class="detail-back" id="backToListBtn">← Back to all notes</button>
      <h2>${escapeHtml(post.title)}</h2>
      <div class="post-meta" style="margin-bottom:1rem;">
        <span>📅 ${formatDate(post.date)}</span>
        <div class="tag-group">
          ${post.tags.map(t => `<span class="tag">#${escapeHtml(t)}</span>`).join('')}
        </div>
      </div>
      <div class="detail-content">${renderedContent}</div>
      <div style="margin-top: 2rem; text-align: right;">
        <button class="delete-post" id="detailDeleteBtn" style="background:#ef4444; color:white; border:none; padding:0.4rem 1rem;">🗑 Delete post</button>
      </div>
    </div>
  `;
  document.getElementById('backToListBtn').addEventListener('click', closeDetailView);
  const detailDelete = document.getElementById('detailDeleteBtn');
  if (detailDelete) detailDelete.addEventListener('click', (e) => { deletePostById(post.id, e); closeDetailView(); });
}

function closeDetailView() {
  currentView = 'list';
  selectedPostId = null;
  postsContainer.style.display = 'grid';
  detailContainer.style.display = 'none';
  renderPostsList();
}

function renderPostsList() {
  const filtered = getFilteredPosts();
  if (filtered.length === 0) {
    postsContainer.innerHTML = `<div class="empty-state">📭 No posts match. Write your first technical note ✨</div>`;
    return;
  }
  postsContainer.innerHTML = filtered.map(post => `
    <div class="post-card" data-id="${post.id}">
      <h3>${escapeHtml(post.title)}</h3>
      <div class="post-meta">
        <span>${formatDate(post.date)}</span>
      </div>
      <div class="tag-group">
        ${post.tags.map(t => `<span class="tag">#${escapeHtml(t)}</span>`).join('')}
      </div>
      <div class="excerpt">${escapeHtml(getExcerpt(post.content, 110))}</div>
      <div class="card-footer">
        <button class="delete-post" data-id="${post.id}" title="Delete">🗑 Delete</button>
      </div>
    </div>
  `).join('');

  document.querySelectorAll('.post-card').forEach(card => {
    const id = parseInt(card.getAttribute('data-id'));
    card.addEventListener('click', (e) => {
      if (e.target.classList.contains('delete-post')) return;
      showPostDetail(id);
    });
    const delBtn = card.querySelector('.delete-post');
    if (delBtn) {
      delBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        deletePostById(id, e);
      });
    }
  });
}

function escapeHtml(str) {
  return str.replace(/[&<>]/g, function(m) {
    if (m === '&') return '&amp;';
    if (m === '<') return '&lt;';
    if (m === '>') return '&gt;';
    return m;
  });
}

function addPost(title, content, tagsRaw) {
  if (!title.trim()) return alert("Title is required");
  const tagsArray = tagsRaw.split(',').map(t => t.trim().toLowerCase()).filter(t => t !== "");
  const newPost = {
    id: Date.now(),
    title: title.trim(),
    content: content.trim(),
    tags: tagsArray,
    date: new Date().toISOString(),
  };
  posts.unshift(newPost);
  saveToLocalStorage();
  renderTagFilters();
  if (currentView !== 'list') closeDetailView();
  renderPostsList();
}

function openModal() {
  modal.classList.add('active');
}

function closeModal() {
  modal.classList.remove('active');
  blogForm.reset();
}

function initTheme() {
  const saved = localStorage.getItem('theme');
  if (saved === 'dark') {
    document.body.classList.add('dark');
    themeToggle.textContent = '☀️ Light mode';
  } else {
    document.body.classList.remove('dark');
    themeToggle.textContent = '🌙 Dark mode';
  }
}

function init() {
  loadPostsFromStorage();
  initTheme();
  renderTagFilters();
  renderPostsList();
  postsContainer.style.display = 'grid';
  detailContainer.style.display = 'none';
  currentView = 'list';
}

// Event listeners
newPostBtn.addEventListener('click', openModal);
closeModalBtn.addEventListener('click', closeModal);
modal.addEventListener('click', (e) => {
  if (e.target === modal) closeModal();
});

blogForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const title = document.getElementById('postTitle').value;
  const content = document.getElementById('postContent').value;
  const tagsRaw = document.getElementById('postTags').value;
  addPost(title, content, tagsRaw);
  closeModal();
});

searchInput.addEventListener('input', (e) => {
  searchQuery = e.target.value.toLowerCase();
  if (currentView === 'list') renderPostsList();
  else closeDetailView();
});

themeToggle.addEventListener('click', () => {
  document.body.classList.toggle('dark');
  const isDark = document.body.classList.contains('dark');
  localStorage.setItem('theme', isDark ? 'dark' : 'light');
  themeToggle.textContent = isDark ? '☀️ Light mode' : '🌙 Dark mode';
});

// Start the app
init();