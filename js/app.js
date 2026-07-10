// ============================================================
// App Entry Point — Auth State → UI Routing
// ============================================================

import { signInWithGoogle, signOutUser, onAuthStateChanged } from './auth.js';
import { initRouter, navigateTo, showApp, setUserInfo, getGreeting, showToast, openModal, closeModal, toggleSidebar, closeSidebar } from './ui.js';
import { initDashboard, destroyDashboard } from './dashboard.js';
import { initHabits, destroyHabits } from './habits.js';
import { initGoals, destroyGoals } from './goals.js';

// ---- Auth State Listener ----
onAuthStateChanged((user) => {
  if (user) {
    // User signed in
    showApp(true);
    setUserInfo(user);
    updateGreeting(user);
    initRouter();
    initAllViews();
  } else {
    // User signed out
    showApp(false);
    destroyAllViews();
  }
});

function updateGreeting(user) {
  const el = document.getElementById('greeting');
  if (el) el.innerHTML = getGreeting(user.displayName);
}

function initAllViews() {
  initDashboard();
  initHabits();
  initGoals();
}

function destroyAllViews() {
  destroyDashboard();
  destroyHabits();
  destroyGoals();
}

// ---- Bind Global Events ----

// Google Sign-In button
document.getElementById('btn-google-signin')?.addEventListener('click', async () => {
  const btn = document.getElementById('btn-google-signin');
  btn.disabled = true;
  btn.innerHTML = `
    <div class="spinner" style="width:20px;height:20px;border-width:2px;"></div>
    <span>Signing in...</span>
  `;
  try {
    await signInWithGoogle();
  } catch (err) {
    showToast('Sign-in failed. Please try again.', 'error');
  }
  btn.disabled = false;
  btn.innerHTML = `
    <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
      <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4"/>
      <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
      <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
      <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
    </svg>
    <span>Continue with Google</span>
  `;
});

// Sign-Out button
document.getElementById('btn-logout')?.addEventListener('click', async () => {
  try {
    await signOutUser();
    showToast('Signed out', 'info');
  } catch {
    showToast('Failed to sign out', 'error');
  }
});

// Tab nav items
document.querySelectorAll('.tab-btn').forEach(item => {
  item.addEventListener('click', (e) => {
    e.preventDefault();
    const view = item.dataset.view;
    if (view) {
      navigateTo(view);
    }
  });
});

// Mobile menu toggle
document.getElementById('btn-menu')?.addEventListener('click', toggleSidebar);

// Add Habit button
document.getElementById('btn-add-habit')?.addEventListener('click', () => {
  window._openAddHabit?.();
});

// Add Goal button
document.getElementById('btn-add-goal')?.addEventListener('click', () => {
  window._openAddGoal?.();
});

// Modal close buttons
document.querySelectorAll('[data-close-modal]').forEach(btn => {
  btn.addEventListener('click', () => {
    const modalId = btn.dataset.closeModal;
    if (modalId) closeModal(modalId);
  });
});

console.log('🚀 Habit Tracker initialized');
