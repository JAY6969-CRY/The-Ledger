// ============================================================
// Goals View — CRUD, Progress Rings, Milestones
// ============================================================

import {
  addGoal,
  updateGoal,
  deleteGoal,
  updateGoalProgress,
  toggleMilestone,
  onGoalsChanged,
  daysRemaining
} from './firestore.js';
import { render, showToast, openModal, closeModal } from './ui.js';

let goals = [];
let unsubs = [];
let editingGoalId = null;

/**
 * Initialize goals view listeners
 */
export function initGoals() {
  unsubs.forEach(u => u());
  unsubs = [];

  unsubs.push(onGoalsChanged(g => {
    goals = g;
    renderGoals();
  }));

  bindGoalModalEvents();
}

/**
 * Destroy listeners
 */
export function destroyGoals() {
  unsubs.forEach(u => u());
  unsubs = [];
}

/**
 * Render goals grid
 */
function renderGoals() {
  const container = document.getElementById('goals-list');
  if (!container) return;

  if (goals.length === 0) {
    container.innerHTML = `
      <div class="loading">No objectives set. Add your first one.</div>
    `;
    return;
  }

  const cards = goals.map(goal => {
    const pct = goal.target > 0 ? Math.min(Math.round((goal.current / goal.target) * 100), 100) : 0;
    const days = daysRemaining(goal.deadline);
    const ringSize = 80;
    const strokeWidth = 6;
    const radius = (ringSize - strokeWidth) / 2;
    const circumference = 2 * Math.PI * radius;
    const offset = circumference - (pct / 100) * circumference;

    // Determine ring color based on progress
    let ringColor = '#7c3aed';
    if (pct >= 100) ringColor = '#10b981';
    else if (pct >= 60) ringColor = '#06b6d4';
    else if (pct >= 30) ringColor = '#f59e0b';

    // Milestones HTML
    let milestonesHtml = '';
    if (goal.milestones && goal.milestones.length > 0) {
      const items = goal.milestones.map((m, idx) => `
        <div style="display:flex; align-items:center; gap:6px; margin-top:4px; font-size:10px;">
          <button style="width:16px; height:16px; border:1px solid var(--brass); background:${m.done ? 'var(--stamp-green)' : 'transparent'}; color:var(--paper); border-radius:2px; font-size:10px; display:flex; align-items:center; justify-content:center; cursor:pointer;"
            onclick="window._toggleMilestone('${goal.id}', ${idx})"
          >${m.done ? '✓' : ''}</button>
          <span style="${m.done ? 'text-decoration:line-through; opacity:0.6;' : ''} color:var(--ink);">${m.text}</span>
        </div>
      `).join('');
      milestonesHtml = `<div style="margin-top:8px;">${items}</div>`;
    }

    return `
      <div class="card ${pct >= 100 ? 'completed' : ''}" data-goal-id="${goal.id}">
        <div class="icon" style="font-size:16px; font-weight:900;">${pct}%</div>
        <div class="info">
          <div class="title">${goal.title}</div>
          <div class="desc">
            ${goal.current} / ${goal.target} ${goal.unit}
            ${days !== null ? `&middot; ⏳ ${days > 0 ? days + ' days left' : days === 0 ? 'Due today' : Math.abs(days) + ' days overdue'}` : ''}
          </div>
          ${milestonesHtml}
        </div>
        <div style="display:flex; flex-direction:column; gap:4px; margin-right:8px;">
          <button style="background:transparent; border:none; cursor:pointer; font-size:12px; opacity:0.6;" onclick="window._editGoal('${goal.id}')">✏️</button>
          <button style="background:transparent; border:none; cursor:pointer; font-size:12px; opacity:0.6;" onclick="window._deleteGoal('${goal.id}')">🗑️</button>
        </div>
        <button class="stamp-btn" onclick="window._updateProgress('${goal.id}')" title="Update Progress">
          <span style="font-size:16px; font-weight:700; font-family:'Courier Prime'; color:inherit;">+</span>
        </button>
      </div>
    `;
  }).join('');

  container.innerHTML = cards;
}

/**
 * Bind goal modal events
 */
function bindGoalModalEvents() {
  const form = document.getElementById('goal-form');
  if (form) {
    form.addEventListener('submit', handleGoalSubmit);
  }

  // Add milestone button
  const addMilestoneBtn = document.getElementById('add-milestone-btn');
  if (addMilestoneBtn) {
    addMilestoneBtn.addEventListener('click', () => {
      const container = document.getElementById('milestones-container');
      if (!container) return;
      const idx = container.children.length;
      const div = document.createElement('div');
      div.className = 'flex gap-sm items-center';
      div.innerHTML = `
        <input type="text" class="form-input w-full milestone-input" placeholder="Milestone ${idx + 1}" />
        <button type="button" class="btn btn--ghost btn--icon" onclick="this.parentElement.remove()">✕</button>
      `;
      container.appendChild(div);
    });
  }
}

/**
 * Handle goal form submit
 */
async function handleGoalSubmit(e) {
  e.preventDefault();

  const title = document.getElementById('goal-title').value.trim();
  if (!title) {
    showToast('Please enter a goal title', 'warning');
    return;
  }

  const milestoneInputs = document.querySelectorAll('.milestone-input');
  const milestones = [];
  milestoneInputs.forEach(input => {
    const text = input.value.trim();
    if (text) milestones.push({ text, done: false });
  });

  const data = {
    title,
    target: document.getElementById('goal-target').value || 100,
    current: document.getElementById('goal-current').value || 0,
    unit: document.getElementById('goal-unit').value.trim() || '',
    deadline: document.getElementById('goal-deadline').value || '',
    milestones
  };

  try {
    if (editingGoalId) {
      // Preserve existing milestone done states if editing
      const existingGoal = goals.find(g => g.id === editingGoalId);
      if (existingGoal && existingGoal.milestones) {
        data.milestones = milestones.map((m, i) => ({
          text: m.text,
          done: existingGoal.milestones[i]?.done || false
        }));
      }
      await updateGoal(editingGoalId, data);
      showToast('Goal updated!', 'success');
    } else {
      await addGoal(data);
      showToast('Goal added!', 'success');
    }
    closeModal('goal-modal');
    resetGoalForm();
  } catch (err) {
    console.error(err);
    showToast('Failed to save goal', 'error');
  }
}

/**
 * Reset goal form
 */
function resetGoalForm() {
  editingGoalId = null;
  const form = document.getElementById('goal-form');
  if (form) form.reset();
  const container = document.getElementById('milestones-container');
  if (container) container.innerHTML = '';
  const title = document.getElementById('goal-modal-title');
  if (title) title.textContent = 'Add New Goal';
}

// ---- Global handlers ----

window._deleteGoal = async (goalId) => {
  if (!confirm('Delete this goal?')) return;
  try {
    await deleteGoal(goalId);
    showToast('Goal deleted', 'info');
  } catch (err) {
    console.error(err);
    showToast('Failed to delete goal', 'error');
  }
};

window._editGoal = (goalId) => {
  const goal = goals.find(g => g.id === goalId);
  if (!goal) return;

  editingGoalId = goalId;
  const title = document.getElementById('goal-modal-title');
  if (title) title.textContent = 'Edit Goal';

  document.getElementById('goal-title').value = goal.title;
  document.getElementById('goal-target').value = goal.target;
  document.getElementById('goal-current').value = goal.current;
  document.getElementById('goal-unit').value = goal.unit || '';
  document.getElementById('goal-deadline').value = goal.deadline || '';

  // Rebuild milestones
  const container = document.getElementById('milestones-container');
  if (container) {
    container.innerHTML = '';
    if (goal.milestones) {
      goal.milestones.forEach((m, idx) => {
        const div = document.createElement('div');
        div.className = 'flex gap-sm items-center';
        div.innerHTML = `
          <input type="text" class="form-input w-full milestone-input" placeholder="Milestone ${idx + 1}" value="${m.text}" />
          <button type="button" class="btn btn--ghost btn--icon" onclick="this.parentElement.remove()">✕</button>
        `;
        container.appendChild(div);
      });
    }
  }

  openModal('goal-modal');
};

window._updateProgress = async (goalId) => {
  const goal = goals.find(g => g.id === goalId);
  if (!goal) return;

  const input = prompt(`Update progress for "${goal.title}" (Target: ${goal.target} ${goal.unit}):`, goal.current);
  if (input === null) return;

  const value = parseFloat(input);
  if (isNaN(value)) {
    showToast('Please enter a valid number', 'warning');
    return;
  }

  try {
    await updateGoalProgress(goalId, value);
    showToast('Progress updated!', 'success');
  } catch (err) {
    console.error(err);
    showToast('Failed to update progress', 'error');
  }
};

window._toggleMilestone = async (goalId, index) => {
  const goal = goals.find(g => g.id === goalId);
  if (!goal || !goal.milestones) return;

  try {
    await toggleMilestone(goalId, index, goal.milestones);
  } catch (err) {
    console.error(err);
    showToast('Failed to update milestone', 'error');
  }
};

window._openAddGoal = () => {
  resetGoalForm();
  openModal('goal-modal');
};
