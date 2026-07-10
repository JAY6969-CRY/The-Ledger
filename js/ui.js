// ============================================================
// UI Framework — Router, Toasts, Modals, DOM Helpers
// ============================================================

// ---- State ----
let currentView = 'dashboard';
const viewChangeCallbacks = [];

// ============================================================
// ROUTER (hash-based)
// ============================================================

const VALID_VIEWS = ['dashboard', 'habits', 'goals', 'settings'];

/**
 * Initialize the hash router
 */
export function initRouter() {
  window.addEventListener('hashchange', handleHashChange);
  handleHashChange(); // Set initial view
}

function handleHashChange() {
  const hash = window.location.hash.slice(1) || 'dashboard';
  const view = VALID_VIEWS.includes(hash) ? hash : 'dashboard';
  navigateTo(view, false);
}

/**
 * Navigate to a view
 */
export function navigateTo(view, pushHash = true) {
  if (!VALID_VIEWS.includes(view)) return;
  currentView = view;

  if (pushHash) {
    window.location.hash = view;
  }

  // Update nav items
  document.querySelectorAll('.tab-btn').forEach(item => {
    item.classList.toggle('active', item.dataset.view === view);
  });

  // Update content
  document.querySelectorAll('.view-content').forEach(el => {
    el.classList.toggle('active', el.id === `view-${view}`);
  });

  // Re-trigger content animation
  const activeView = document.getElementById(`view-${view}`);
  if (activeView) {
    activeView.style.animation = 'none';
    activeView.offsetHeight; // force reflow
    activeView.style.animation = '';
  }

  // Notify listeners
  viewChangeCallbacks.forEach(cb => cb(view));
}

/**
 * Register a callback for view changes
 */
export function onViewChange(callback) {
  viewChangeCallbacks.push(callback);
}

/**
 * Get the current view
 */
export function getCurrentView() {
  return currentView;
}

// ============================================================
// TOAST NOTIFICATIONS
// ============================================================

const TOAST_ICONS = {
  success: '✓',
  error: '✕',
  info: 'ℹ',
  warning: '⚠'
};

/**
 * Show a toast notification
 * @param {string} message
 * @param {'success'|'error'|'info'|'warning'} type
 * @param {number} duration - ms
 */
export function showToast(message, type = 'info', duration = 3000) {
  const container = document.getElementById('toast-container');
  if (!container) return;

  const toast = document.createElement('div');
  toast.className = `toast toast--${type}`;
  toast.innerHTML = `
    <span class="toast__icon">${TOAST_ICONS[type]}</span>
    <span>${message}</span>
  `;
  container.appendChild(toast);

  setTimeout(() => {
    toast.classList.add('removing');
    toast.addEventListener('animationend', () => toast.remove());
  }, duration);
}

// ============================================================
// MODAL SYSTEM
// ============================================================

/**
 * Open a modal
 * @param {string} modalId
 */
export function openModal(modalId) {
  const overlay = document.getElementById(modalId);
  if (!overlay) return;
  overlay.classList.add('active');
  document.body.style.overflow = 'hidden';

  // Close on overlay click
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) closeModal(modalId);
  });

  // Close on Escape
  const escHandler = (e) => {
    if (e.key === 'Escape') {
      closeModal(modalId);
      document.removeEventListener('keydown', escHandler);
    }
  };
  document.addEventListener('keydown', escHandler);
}

/**
 * Close a modal
 * @param {string} modalId
 */
export function closeModal(modalId) {
  const overlay = document.getElementById(modalId);
  if (!overlay) return;
  overlay.classList.remove('active');
  document.body.style.overflow = '';
}

// ============================================================
// GREETING
// ============================================================

/**
 * Get a time-aware greeting
 */
export function getGreeting(displayName) {
  const hour = new Date().getHours();
  let greeting;
  if (hour < 12) greeting = 'Good morning';
  else if (hour < 17) greeting = 'Good afternoon';
  else greeting = 'Good evening';

  const firstName = displayName ? displayName.split(' ')[0] : '';
  return `${greeting}, <span>${firstName}</span> 👋`;
}

// ============================================================
// DOM HELPERS
// ============================================================

/**
 * Shorthand for getElementById
 */
export function $(id) {
  return document.getElementById(id);
}

/**
 * Render HTML into an element
 */
export function render(elementId, html) {
  const el = document.getElementById(elementId);
  if (el) el.innerHTML = html;
}

/**
 * Set sidebar user info
 */
export function setUserInfo(user) {
  const avatar = document.getElementById('user-avatar');
  const name = document.getElementById('user-name');
  const email = document.getElementById('user-email');

  if (avatar) avatar.src = user.photoURL || '';
  if (name) name.textContent = user.displayName || 'User';
  if (email) email.textContent = user.email || '';
}

/**
 * Show/hide app vs login screen
 */
export function showApp(show) {
  const login = document.getElementById('login-screen');
  const app = document.getElementById('app');

  if (login) login.classList.toggle('hidden', show);
  if (app) app.classList.toggle('active', show);
}

/**
 * Toggle mobile sidebar
 */
export function toggleSidebar() {
  const sidebar = document.querySelector('.sidebar');
  if (sidebar) sidebar.classList.toggle('open');
}

/**
 * Close mobile sidebar
 */
export function closeSidebar() {
  const sidebar = document.querySelector('.sidebar');
  if (sidebar) sidebar.classList.remove('open');
}

// ============================================================
// FORMATTING
// ============================================================

/**
 * Format a Firestore timestamp to a readable date
 */
export function formatDate(timestamp) {
  if (!timestamp) return '';
  const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });
}
