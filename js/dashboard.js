// ============================================================
// Dashboard View — Overview, Charts, Heatmap
// ============================================================

import {
  onHabitsChanged,
  onAllCheckinsChanged,
  onGoalsChanged,
  calculateStreak,
  getHeatmapData,
  getWeeklyData,
  todayStr
} from './firestore.js';
import { render } from './ui.js';

let habits = [];
let allCheckins = [];
let goals = [];
let unsubs = [];

/**
 * Initialize dashboard listeners
 */
export function initDashboard() {
  // Clean up previous listeners
  unsubs.forEach(u => u());
  unsubs = [];

  unsubs.push(onHabitsChanged(h => {
    habits = h;
    renderDashboard();
  }));

  unsubs.push(onAllCheckinsChanged(c => {
    allCheckins = c;
    renderDashboard();
  }));

  unsubs.push(onGoalsChanged(g => {
    goals = g;
    renderDashboard();
  }));
}

/**
 * Destroy dashboard listeners
 */
export function destroyDashboard() {
  unsubs.forEach(u => u());
  unsubs = [];
}

/**
 * Render the full dashboard
 */
function renderDashboard() {
  renderStats();
  renderWeeklyChart();
  renderHeatmap();
  renderGoalsSummary();
}

// ---- Stat Cards ----
function renderStats() {
  const today = todayStr();
  const todayCheckins = allCheckins.filter(c => c.date === today);
  const completionPct = habits.length > 0
    ? Math.round((todayCheckins.length / habits.length) * 100)
    : 0;

  let bestStreak = 0;
  habits.forEach(h => {
    const s = calculateStreak(h.id, allCheckins);
    if (s > bestStreak) bestStreak = s;
  });

  const goalsOnTrack = goals.filter(g => {
    if (g.target <= 0) return true;
    return (g.current / g.target) >= 0.3;
  }).length;

  const html = `
    <div class="dash-card">
      <div class="dash-card__label">Active Entries</div>
      <div class="dash-card__value dash-card__value--brass">${habits.length}</div>
    </div>
    <div class="dash-card">
      <div class="dash-card__label">Today's Status</div>
      <div class="dash-card__value dash-card__value--green">${completionPct}%</div>
    </div>
    <div class="dash-card">
      <div class="dash-card__label">Best Streak</div>
      <div class="dash-card__value dash-card__value--red">${bestStreak}</div>
    </div>
    <div class="dash-card">
      <div class="dash-card__label">Goals Tracked</div>
      <div class="dash-card__value dash-card__value--brass">${goalsOnTrack}/${goals.length}</div>
    </div>
  `;
  render('dashboard-stats', html);
}

// ---- Weekly Chart (DOM) ----
function renderWeeklyChart() {
  const container = document.getElementById('weekly-chart-container');
  if (!container) return;

  const weeklyData = getWeeklyData(allCheckins, habits.length);

  const barsHtml = weeklyData.map(d => {
    const height = d.rate > 0 ? d.rate : 2; 
    const isToday = d.date === todayStr();
    return `
      <div class="week-bar">
        <div class="week-bar__pct">${d.rate > 0 ? d.rate + '%' : ''}</div>
        <div class="week-bar__fill ${isToday ? 'week-bar__fill--today' : ''}" style="height:${height}%"></div>
        <div class="week-bar__label" style="${isToday ? 'font-weight:700; color:var(--ink)' : ''}">${d.day}</div>
      </div>
    `;
  }).join('');

  container.innerHTML = `
    <div class="chart-section__title">Weekly Overview</div>
    <div class="weekly-bars">${barsHtml}</div>
  `;
}

// ---- Heatmap ----
function renderHeatmap() {
  const container = document.getElementById('heatmap-container');
  if (!container) return;

  const heatData = getHeatmapData(allCheckins, 91);
  const maxCount = Math.max(...heatData.map(d => d.count), 1);

  function getLevel(count) {
    if (count === 0) return '';
    const ratio = count / maxCount;
    if (ratio <= 0.25) return 'heatmap-cell--l1';
    if (ratio <= 0.5) return 'heatmap-cell--l2';
    if (ratio <= 0.75) return 'heatmap-cell--l3';
    return 'heatmap-cell--l4';
  }

  const cells = heatData.map(d =>
    `<div class="heatmap-cell ${getLevel(d.count)}" title="${d.date}: ${d.count} completed"></div>`
  ).join('');

  container.innerHTML = `
    <div class="chart-section__title">Activity Map (90 Days)</div>
    <div class="heatmap-section">
      <div class="heatmap-grid">${cells}</div>
    </div>
    <div class="heatmap-legend">
      <span>Less</span>
      <div class="heatmap-cell"></div>
      <div class="heatmap-cell heatmap-cell--l1"></div>
      <div class="heatmap-cell heatmap-cell--l2"></div>
      <div class="heatmap-cell heatmap-cell--l3"></div>
      <div class="heatmap-cell heatmap-cell--l4"></div>
      <span>More</span>
    </div>
  `;
}

function renderGoalsSummary() {}
