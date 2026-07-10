// ============================================================
// Habits View — CRUD, Check-ins, Streaks, Mini Heatmap
// ============================================================

import {
  addHabit,
  updateHabit,
  deleteHabit,
  toggleCheckin,
  onHabitsChanged,
  onTodayCheckinsChanged,
  onAllCheckinsChanged,
  calculateStreak,
  getHeatmapData,
  todayStr,
  dateStr,
  seedDefaultHabits,
  getDailyCounter,
  updateDailyCounter
} from './firestore.js';

import { render, showToast, openModal, closeModal } from './ui.js';

let habits = [];
let todayCheckins = [];
let allCheckins = [];
let unsubs = [];
let isSeeding = false;
let editingHabitId = null;

// Available emojis for habits
const HABIT_EMOJIS = [
  '💪', '🏃', '📚', '💧', '🧘', '🍎', '💤', '✍️',
  '🎸', '🎨', '🧹', '💊', '🚿', '🌅', '📱', '🧠',
  '🏋️', '🚴', '🧑‍💻', '🎯', '📝', '🥗', '🚶', '😊'
];

// Available colors
const HABIT_COLORS = [
  '#7c3aed', '#4f46e5', '#06b6d4', '#14b8a6',
  '#10b981', '#f59e0b', '#f43f5e', '#ec4899',
  '#3b82f6', '#8b5cf6', '#6366f1', '#0ea5e9'
];

/**
 * Initialize habits view listeners
 */
export function initHabits() {
  unsubs.forEach(u => u());
  unsubs = [];

  unsubs.push(onHabitsChanged(async h => {
    habits = h;
    if (habits.length === 0 && !isSeeding) {
      isSeeding = true;
      try {
        await seedDefaultHabits();
      } catch (e) {
        console.warn('Seed default habits warning:', e);
      }
    }
    window._urgeCount = await getDailyCounter(todayStr());
    renderHabits();
  }));

  unsubs.push(onTodayCheckinsChanged(c => {
    todayCheckins = c;
    renderHabits();
  }));

  unsubs.push(onAllCheckinsChanged(c => {
    allCheckins = c;
    renderHabits();
  }));

  // Bind modal events
  bindModalEvents();
}

/**
 * Destroy listeners
 */
export function destroyHabits() {
  unsubs.forEach(u => u());
  unsubs = [];
}

/**
 * Render the habits grid
 */
function renderHabits() {
  const container = document.getElementById('habits-list');
  if (!container) return;

  if (habits.length === 0) {
    container.innerHTML = `
      <div class="loading">Loading your ledger...</div>
    `;
    return;
  }

  const today = todayStr();
  const cards = habits.map(habit => {
    const isChecked = todayCheckins.some(c => c.habitId === habit.id);
    const streak = calculateStreak(habit.id, allCheckins);

    // Mini heatmap — last 14 days
    const miniHeatmap = buildMiniHeatmap(habit.id, 14);

    return `
      <div class="card ${isChecked ? 'completed' : ''}" data-habit-id="${habit.id}">
        <div class="icon">${habit.emoji}</div>
        <div class="info">
          <div class="title">${habit.name}</div>
          <div class="desc">${habit.frequency === 'daily' ? 'Every day' : 'Weekly'} &middot; 🔥 ${streak} streak</div>
        </div>
        <div style="display:flex; flex-direction:column; gap:4px; margin-right:8px;">
          <button style="background:transparent; border:none; cursor:pointer; font-size:12px; opacity:0.6;" onclick="window._editHabit('${habit.id}')">✏️</button>
          <button style="background:transparent; border:none; cursor:pointer; font-size:12px; opacity:0.6;" onclick="window._deleteHabit('${habit.id}')">🗑️</button>
        </div>
        <button class="stamp-btn ${isChecked ? 'done' : ''}" onclick="window._toggleCheckin('${habit.id}')" title="Check in">
          <span class="tick-mark">✓</span>
        </button>
      </div>
    `;
  }).join('');

  const count = window._urgeCount || 0;
  const tally = '|'.repeat(Math.min(count, 12));
  const urgeCardHtml = `
    <div class="card counter-card">
      <div class="icon" style="font-size:20px;">🎯</div>
      <div class="info">
        <div class="title">Urge Control</div>
        <div class="desc">Tap + each time you slip. Aim lower than yesterday.</div>
        <div class="tally-marks">${count > 0 ? tally : 'clean so far'}</div>
      </div>
      <div class="counter-controls">
        <button class="dec" aria-label="decrease" onclick="window._changeUrge(-1)">−</button>
        <div>
          <div class="counter-value">${count}</div>
          <span class="counter-target" style="display:block; text-align:center;">vs 4/day base</span>
        </div>
        <button class="inc" aria-label="increase" onclick="window._changeUrge(1)">+</button>
      </div>
    </div>
  `;

  container.innerHTML = cards + urgeCardHtml;
  
  // Also update total streak if we want to show total checkins instead of days kept
  const streakValueEl = document.getElementById('streakValue');
  if (streakValueEl) streakValueEl.textContent = allCheckins.length;
  
  // Update wax seal percentage for today
  const waxSeal = document.getElementById('waxSeal');
  if (waxSeal && habits.length > 0) {
    const pct = Math.round((todayCheckins.length / habits.length) * 100);
    waxSeal.textContent = pct + '%';
  }
}

/**
 * Build a mini heatmap HTML for a single habit
 */
function buildMiniHeatmap(habitId, days) {
  const habitCheckins = allCheckins.filter(c => c.habitId === habitId);
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  let cells = '';
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const ds = dateStr(d);
    const done = habitCheckins.some(c => c.date === ds);
    cells += `<div class="heatmap-cell ${done ? 'heatmap-cell--l4' : ''}" title="${ds}"></div>`;
  }
  return cells;
}

/**
 * Bind modal form events
 */
function bindModalEvents() {
  // Emoji picker
  const emojiGrid = document.getElementById('habit-emoji-grid');
  if (emojiGrid) {
    emojiGrid.innerHTML = HABIT_EMOJIS.map(e =>
      `<button class="emoji-option" data-emoji="${e}">${e}</button>`
    ).join('');

    emojiGrid.addEventListener('click', (ev) => {
      const btn = ev.target.closest('.emoji-option');
      if (!btn) return;
      emojiGrid.querySelectorAll('.emoji-option').forEach(b => b.classList.remove('selected'));
      btn.classList.add('selected');
    });
  }

  // Color picker
  const colorGrid = document.getElementById('habit-color-grid');
  if (colorGrid) {
    colorGrid.innerHTML = HABIT_COLORS.map(c =>
      `<button class="color-option" data-color="${c}" style="background:${c}"></button>`
    ).join('');

    colorGrid.addEventListener('click', (ev) => {
      const btn = ev.target.closest('.color-option');
      if (!btn) return;
      colorGrid.querySelectorAll('.color-option').forEach(b => b.classList.remove('selected'));
      btn.classList.add('selected');
    });
  }

  // Form submit
  const form = document.getElementById('habit-form');
  if (form) {
    form.addEventListener('submit', handleHabitSubmit);
  }
}

/**
 * Urge Control Global Handler
 */
window._changeUrge = async function(delta) {
  try {
    const next = await updateDailyCounter(todayStr(), delta);
    window._urgeCount = next;
    renderHabits();
  } catch (err) {
    console.error(err);
    showToast('Failed to update counter', 'error');
  }
};

/**
 * Toggle check-in globally accessible
 */
async function handleHabitSubmit(e) {
  e.preventDefault();

  const name = document.getElementById('habit-name').value.trim();
  if (!name) {
    showToast('Please enter a habit name', 'warning');
    return;
  }

  const selectedEmoji = document.querySelector('#habit-emoji-grid .emoji-option.selected');
  const selectedColor = document.querySelector('#habit-color-grid .color-option.selected');

  const data = {
    name,
    emoji: selectedEmoji ? selectedEmoji.dataset.emoji : '✅',
    color: selectedColor ? selectedColor.dataset.color : '#7c3aed',
    frequency: document.getElementById('habit-frequency').value || 'daily'
  };

  try {
    if (editingHabitId) {
      await updateHabit(editingHabitId, data);
      showToast('Habit updated!', 'success');
    } else {
      await addHabit(data);
      showToast('Habit added!', 'success');
    }
    closeModal('habit-modal');
    resetHabitForm();
  } catch (err) {
    console.error(err);
    showToast('Failed to save habit', 'error');
  }
}

/**
 * Reset the habit form
 */
function resetHabitForm() {
  editingHabitId = null;
  const form = document.getElementById('habit-form');
  if (form) form.reset();
  document.querySelectorAll('#habit-emoji-grid .emoji-option').forEach(b => b.classList.remove('selected'));
  document.querySelectorAll('#habit-color-grid .color-option').forEach(b => b.classList.remove('selected'));
  const title = document.getElementById('habit-modal-title');
  if (title) title.textContent = 'Add New Habit';
}

// ---- Global handlers (called from onclick in HTML) ----

window._toggleCheckin = async (habitId) => {
  try {
    const checked = await toggleCheckin(habitId);
    showToast(checked ? 'Checked in! 🎉' : 'Check-in undone', checked ? 'success' : 'info');
  } catch (err) {
    console.error(err);
    showToast('Failed to check in', 'error');
  }
};

window._deleteHabit = async (habitId) => {
  if (!confirm('Delete this habit and all its check-ins?')) return;
  try {
    await deleteHabit(habitId);
    showToast('Habit deleted', 'info');
  } catch (err) {
    console.error(err);
    showToast('Failed to delete habit', 'error');
  }
};

window._editHabit = (habitId) => {
  const habit = habits.find(h => h.id === habitId);
  if (!habit) return;

  editingHabitId = habitId;
  const title = document.getElementById('habit-modal-title');
  if (title) title.textContent = 'Edit Habit';

  document.getElementById('habit-name').value = habit.name;
  document.getElementById('habit-frequency').value = habit.frequency || 'daily';

  // Select emoji
  document.querySelectorAll('#habit-emoji-grid .emoji-option').forEach(b => {
    b.classList.toggle('selected', b.dataset.emoji === habit.emoji);
  });

  // Select color
  document.querySelectorAll('#habit-color-grid .color-option').forEach(b => {
    b.classList.toggle('selected', b.dataset.color === habit.color);
  });

  openModal('habit-modal');
};

window._openAddHabit = () => {
  resetHabitForm();
  openModal('habit-modal');
};
