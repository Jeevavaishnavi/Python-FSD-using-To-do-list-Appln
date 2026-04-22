const API_BASE = 'http://localhost:8000/api';

let tasks = [];
let currentFilter = 'all';
let currentCategory = null;
let currentView = 'list';
let currentSort = 'date_asc';
let selectedPriority = 'medium';
let selectedCategory = 'Work';
let searchQuery = '';
let editingId = null;
let sidebarOpen = true;

const sortModes = ['date_asc', 'date_desc', 'priority_desc', 'title_asc'];
const sortLabels = { date_asc: '↑ Date', date_desc: '↓ Date', priority_desc: '! Priority', title_asc: 'A-Z Title' };

document.addEventListener('DOMContentLoaded', () => {
  setDateDisplay();
  loadTasks();
  setTodayMinDate();
});

function setDateDisplay() {
  const now = new Date();
  const days = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  document.getElementById('dateDay').textContent = days[now.getDay()];
  document.getElementById('dateFull').textContent =
    `${months[now.getMonth()]} ${now.getDate()}, ${now.getFullYear()}`;
}

function setTodayMinDate() {
  const t = new Date().toISOString().split('T')[0];
  document.getElementById('taskDate').min = t;
  document.getElementById('taskDate').value = t;
}

async function loadTasks() {
  try {
    const res = await fetch(`${API_BASE}/tasks/`);
    if (!res.ok) throw new Error('Network error');
    const data = await res.json();
    if (Array.isArray(data)) {
      tasks = data;
    } else if (data && Array.isArray(data.results)) {
      tasks = data.results;
    } else {
      tasks = [];
    }
  } catch (err) {
    console.warn('API unavailable, demo mode:', err.message);
    tasks = [];
    seedDemoTasks();
  }
  render();
}

async function apiCreateTask(data) {
  try {
    const res = await fetch(`${API_BASE}/tasks/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify(data)
    });
    if (!res.ok) { console.error('Create error:', res.status, await res.text()); return null; }
    return await res.json();
  } catch (err) { console.error('Create failed:', err.message); return null; }
}

async function apiUpdateTask(id, data) {
  try {
    const res = await fetch(`${API_BASE}/tasks/${id}/`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify(data)
    });
    if (!res.ok) { console.error('Update error:', res.status, await res.text()); return null; }
    return await res.json();
  } catch (err) { console.error('Update failed:', err.message); return null; }
}

async function apiDeleteTask(id) {
  try {
    const res = await fetch(`${API_BASE}/tasks/${id}/`, { method: 'DELETE' });
    return res.ok;
  } catch (err) { console.error('Delete failed:', err.message); return false; }
}

async function apiToggleTask(id) {
  try {
    const res = await fetch(`${API_BASE}/tasks/${id}/toggle/`, {
      method: 'PATCH',
      headers: { 'Accept': 'application/json' }
    });
    if (!res.ok) { console.error('Toggle error:', res.status); return null; }
    return await res.json();
  } catch (err) { console.error('Toggle failed:', err.message); return null; }
}

function seedDemoTasks() {
  const today = new Date().toISOString().split('T')[0];
  const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];
  const tomorrow = new Date(Date.now() + 86400000).toISOString().split('T')[0];
  tasks = [
    { id:1, title:'Draft Project Proposal', description:'Outline Q4 roadmap', due_date: yesterday, priority:'high', category:'Work', tags:['urgent'], completed:false },
    { id:2, title:'Take Trash Out', description:'', due_date: today, priority:'medium', category:'Personal', tags:[], completed:false },
    { id:3, title:'Get Groceries', description:'Fruits, veggies, bread', due_date: today, priority:'medium', category:'Personal', tags:['errands'], completed:false },
    { id:4, title:'Send Mail', description:'', due_date: today, priority:'low', category:'Personal', tags:[], completed:false },
    { id:5, title:'Read Design Systems Book', description:'Chapter 4', due_date: tomorrow, priority:'low', category:'Study', tags:['reading'], completed:true },
    { id:6, title:'Morning Workout', description:'30 min cardio', due_date: today, priority:'high', category:'Health', tags:['fitness'], completed:true },
    { id:7, title:'Review Q3 Financials', description:'Cross-check P&L', due_date: tomorrow, priority:'high', category:'Finance', tags:['quarterly'], completed:false },
  ];
}

function ensureArray() {
  if (!Array.isArray(tasks)) tasks = [];
}

function getFilteredTasks() {
  ensureArray();
  const today = new Date().toISOString().split('T')[0];
  let filtered = [...tasks];

  if (currentCategory) {
    filtered = filtered.filter(t => t.category === currentCategory);
  } else {
    switch (currentFilter) {
      case 'today':     filtered = filtered.filter(t => t.due_date === today && !t.completed); break;
      case 'pending':   filtered = filtered.filter(t => !t.completed); break;
      case 'overdue':   filtered = filtered.filter(t => t.due_date < today && !t.completed); break;
      case 'completed': filtered = filtered.filter(t => t.completed); break;
    }
  }

  if (searchQuery) {
    const q = searchQuery.toLowerCase();
    filtered = filtered.filter(t =>
      t.title.toLowerCase().includes(q) ||
      (t.description && t.description.toLowerCase().includes(q)) ||
      (Array.isArray(t.tags) && t.tags.some(tag => tag.toLowerCase().includes(q)))
    );
  }

  filtered.sort((a, b) => {
    switch (currentSort) {
      case 'date_asc':      return (a.due_date || '9999') < (b.due_date || '9999') ? -1 : 1;
      case 'date_desc':     return (a.due_date || '') > (b.due_date || '') ? -1 : 1;
      case 'priority_desc': const p = {high:3,medium:2,low:1}; return (p[b.priority]||0)-(p[a.priority]||0);
      case 'title_asc':     return a.title.localeCompare(b.title);
      default: return 0;
    }
  });

  return filtered;
}

function setFilter(filter, btn) {
  currentFilter = filter;
  currentCategory = null;
  document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  const labels = { all:'All Tasks', today:"Today's Tasks", pending:'Pending', overdue:'Overdue', completed:'Completed' };
  document.getElementById('boardTitle').textContent = labels[filter] || filter;
  render();
}

function filterByCategory(cat) {
  currentCategory = currentCategory === cat ? null : cat;
  currentFilter = 'all';
  document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
  document.querySelector('[data-filter="all"]').classList.add('active');
  document.getElementById('boardTitle').textContent = currentCategory ? `${currentCategory} Tasks` : 'All Tasks';
  render();
}

function setView(view, btn) {
  currentView = view;
  document.querySelectorAll('.view-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  document.getElementById('taskList').classList.toggle('grid-view', view === 'grid');
  render();
}

function cycleSortMode() {
  const idx = sortModes.indexOf(currentSort);
  currentSort = sortModes[(idx + 1) % sortModes.length];
  document.getElementById('sortLabel').textContent = sortLabels[currentSort];
  render();
}

function handleSearch(val) {
  searchQuery = val;
  render();
}

function toggleSidebar() {
  const sidebar = document.getElementById('sidebar');
  const main = document.querySelector('.main-content');
  if (window.innerWidth <= 900) {
    sidebar.classList.toggle('open');
  } else {
    sidebarOpen = !sidebarOpen;
    sidebar.classList.toggle('hidden', !sidebarOpen);
    main.classList.toggle('full', !sidebarOpen);
  }
}

function render() {
  ensureArray();
  updateCounts();
  updateStats();
  updateProgress();
  renderTasks();
}

function updateCounts() {
  ensureArray();
  const today = new Date().toISOString().split('T')[0];
  document.getElementById('count-all').textContent       = tasks.length;
  document.getElementById('count-today').textContent     = tasks.filter(t => t.due_date === today && !t.completed).length;
  document.getElementById('count-pending').textContent   = tasks.filter(t => !t.completed).length;
  document.getElementById('count-overdue').textContent   = tasks.filter(t => t.due_date < today && !t.completed).length;
  document.getElementById('count-completed').textContent = tasks.filter(t => t.completed).length;
}

function updateStats() {
  ensureArray();
  const today = new Date().toISOString().split('T')[0];
  document.getElementById('statTotal').textContent   = tasks.length;
  document.getElementById('statToday').textContent   = tasks.filter(t => t.due_date === today && !t.completed).length;
  document.getElementById('statOverdue').textContent = tasks.filter(t => t.due_date < today && !t.completed).length;
  document.getElementById('statDone').textContent    = tasks.filter(t => t.completed).length;
}

function updateProgress() {
  ensureArray();
  const today = new Date().toISOString().split('T')[0];
  const todayAll  = tasks.filter(t => t.due_date === today);
  const todayDone = todayAll.filter(t => t.completed);
  const pct = todayAll.length ? Math.round((todayDone.length / todayAll.length) * 100) : 0;
  const circ = 213.6;
  document.getElementById('progressCircle').style.strokeDashoffset = circ - (pct / 100) * circ;
  document.getElementById('progressPct').textContent = `${pct}%`;
}

function renderTasks() {
  ensureArray();
  const list = document.getElementById('taskList');
  const empty = document.getElementById('emptyState');
  const filtered = getFilteredTasks();

  if (!filtered.length) {
    list.innerHTML = '';
    empty.style.display = 'flex';
    return;
  }
  empty.style.display = 'none';
  list.innerHTML = filtered.map(t => renderTask(t)).join('');
  list.classList.toggle('grid-view', currentView === 'grid');
}

function renderTask(t) {
  const today = new Date().toISOString().split('T')[0];
  const isOverdue = t.due_date && t.due_date < today && !t.completed;
  const isToday   = t.due_date === today;
  const dateClass = isOverdue ? 'overdue' : isToday ? 'today-due' : '';
  const dateLabel = t.due_date ? formatDate(t.due_date) + (isOverdue ? ' ⚠' : isToday ? ' ●' : '') : '—';
  const catColor  = { Work:'#f97316', Personal:'#a78bfa', Health:'#06b6d4', Finance:'#ec4899', Study:'#10b981' }[t.category] || '#6b7280';
  const tags = Array.isArray(t.tags) ? t.tags : (typeof t.tags === 'string' ? t.tags.split(',').map(s=>s.trim()).filter(Boolean) : []);

  return `
    <div class="task-card ${t.completed?'completed':''} ${currentView==='grid'?'grid-view':''}"
         data-priority="${t.priority}" data-id="${t.id}" onclick="handleCardClick(event,${t.id})">
      <div class="task-check" onclick="toggleTask(event,${t.id})"></div>
      <div class="task-body">
        <div class="task-title">${escHtml(t.title)}</div>
        ${t.description ? `<div class="task-desc">${escHtml(t.description)}</div>` : ''}
        <div class="task-meta">
          <span class="task-date ${dateClass}">⊙ ${dateLabel}</span>
          <span class="task-cat" style="color:${catColor}">${t.category}</span>
          ${tags.length ? `<div class="task-tags">${tags.map(tag=>`<span class="task-tag">#${tag}</span>`).join('')}</div>` : ''}
        </div>
      </div>
      <div class="task-actions" onclick="event.stopPropagation()">
        <button class="task-action-btn" onclick="openEditModal(${t.id})" title="Edit">✎</button>
        <button class="task-action-btn danger" onclick="deleteTask(${t.id})" title="Delete">✕</button>
      </div>
      <div class="priority-dot" data-p="${t.priority}" style="margin-top:3px"></div>
    </div>`;
}

function formatDate(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr + 'T00:00:00');
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  return `${months[d.getMonth()]} ${d.getDate()}`;
}

function escHtml(str) {
  return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

async function saveTask() {
  const title = document.getElementById('taskTitle').value.trim();
  if (!title) { showToast('Please enter a task title', 'error'); return; }

  const tags = document.getElementById('taskTags').value.split(',').map(s=>s.trim()).filter(Boolean);
  const data = {
    title,
    description: document.getElementById('taskDesc').value.trim(),
    due_date:    document.getElementById('taskDate').value || null,
    priority:    selectedPriority,
    category:    selectedCategory,
    tags,
    completed:   false
  };

  ensureArray();

  if (editingId) {
    const existing = tasks.find(t => t.id == editingId);
    const result   = await apiUpdateTask(editingId, data);
    const idx      = tasks.findIndex(t => t.id == editingId);
    if (idx !== -1) tasks[idx] = result || { ...existing, ...data };
    showToast('Task updated ✓', 'success');
  } else {
    const result  = await apiCreateTask(data);
    const newTask = result || { ...data, id: Date.now() };
    tasks.unshift(newTask);
    showToast('Task created ✓', 'success');
  }

  closeModal();
  render();
}

async function toggleTask(e, id) {
  e.stopPropagation();
  ensureArray();
  const task = tasks.find(t => t.id == id);
  if (!task) return;
  task.completed = !task.completed;
  const result = await apiToggleTask(id);
  if (result) {
    const idx = tasks.findIndex(t => t.id == id);
    if (idx !== -1) tasks[idx] = result;
  }
  showToast(task.completed ? 'Task completed! 🎉' : 'Marked as pending', 'success');
  render();
}

async function deleteTask(id) {
  ensureArray();
  tasks = tasks.filter(t => t.id != id);
  await apiDeleteTask(id);
  showToast('Task deleted', '');
  render();
}

function handleCardClick(e, id) {
  if (e.target.classList.contains('task-action-btn') || e.target.classList.contains('task-check')) return;
}

function openModal() {
  editingId = null;
  document.getElementById('modalTitle').textContent = 'New Task';
  document.getElementById('taskTitle').value = '';
  document.getElementById('taskDesc').value  = '';
  document.getElementById('taskTags').value  = '';
  document.getElementById('editId').value    = '';
  setTodayMinDate();
  setPriority('medium', document.querySelector('.pri-btn[data-p="medium"]'));
  setCategory('Work',   document.querySelector('.cat-btn[data-cat="Work"]'));
  document.getElementById('modalOverlay').classList.add('open');
  setTimeout(() => document.getElementById('taskTitle').focus(), 100);
}

function openEditModal(id) {
  ensureArray();
  const t = tasks.find(task => task.id == id);
  if (!t) return;
  editingId = id;
  document.getElementById('modalTitle').textContent = 'Edit Task';
  document.getElementById('taskTitle').value = t.title;
  document.getElementById('taskDesc').value  = t.description || '';
  document.getElementById('taskDate').value  = t.due_date || '';
  document.getElementById('taskTags').value  = Array.isArray(t.tags) ? t.tags.join(', ') : (t.tags || '');
  document.getElementById('editId').value    = id;
  setPriority(t.priority,  document.querySelector(`.pri-btn[data-p="${t.priority}"]`));
  setCategory(t.category,  document.querySelector(`.cat-btn[data-cat="${t.category}"]`));
  document.getElementById('modalOverlay').classList.add('open');
}

function closeModal() {
  document.getElementById('modalOverlay').classList.remove('open');
  editingId = null;
}

function closeModalOutside(e) {
  if (e.target === document.getElementById('modalOverlay')) closeModal();
}

function setPriority(p, btn) {
  selectedPriority = p;
  document.querySelectorAll('.pri-btn').forEach(b => b.classList.remove('active'));
  if (btn) btn.classList.add('active');
}

function setCategory(cat, btn) {
  selectedCategory = cat;
  document.querySelectorAll('.cat-btn').forEach(b => b.classList.remove('active'));
  if (btn) btn.classList.add('active');
}

let toastTimer;
function showToast(msg, type = '') {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.className = `toast ${type} show`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2800);
}

document.addEventListener('keydown', e => {
  if (e.key === 'Escape') closeModal();
  if ((e.metaKey || e.ctrlKey) && e.key === 'k') { e.preventDefault(); openModal(); }
  if ((e.metaKey || e.ctrlKey) && e.key === '/') { e.preventDefault(); document.getElementById('searchInput').focus(); }
});