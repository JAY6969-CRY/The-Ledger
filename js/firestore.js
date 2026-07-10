// ============================================================
// Firestore CRUD Module
// Data model:
//   users/{uid}/habits/{habitId}   → { name, emoji, color, frequency, createdAt }
//   users/{uid}/checkins/{docId}   → { habitId, date, completedAt }
//   users/{uid}/goals/{goalId}     → { title, target, current, unit, deadline, milestones[], createdAt }
// ============================================================

import { db } from './firebase-config.js';
import { getCurrentUser } from './auth.js';
import {
  collection,
  doc,
  addDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  getDoc,
  getDocs,
  query,
  where,
  orderBy,
  onSnapshot,
  serverTimestamp,
  Timestamp
} from 'https://www.gstatic.com/firebasejs/11.0.0/firebase-firestore.js';

// ---- Helpers ----
function uid() {
  const user = getCurrentUser();
  if (!user) throw new Error('Not authenticated');
  return user.uid;
}

function habitsCol() { return collection(db, 'users', uid(), 'habits'); }
function checkinsCol() { return collection(db, 'users', uid(), 'checkins'); }
function goalsCol() { return collection(db, 'users', uid(), 'goals'); }
function countersCol() { return collection(db, 'users', uid(), 'counters'); }

/**
 * Get today's date string in YYYY-MM-DD format
 */
export function todayStr() {
  return new Date().toISOString().slice(0, 10);
}

/**
 * Format a date object to YYYY-MM-DD
 */
export function dateStr(date) {
  return date.toISOString().slice(0, 10);
}

// ============================================================
// HABITS & COUNTERS
// ============================================================

export async function seedDefaultHabits() {
  const CHECK_ITEMS = [
    { name:'Sleep 11 → 7',  emoji:'🌙', frequency:'daily', color:'#4a2f20' },
    { name:'DSA Practice',  emoji:'📐', frequency:'daily', color:'#4a2f20' },
    { name:'Clean Meals',   emoji:'🥗', frequency:'daily', color:'#4a2f20' },
    { name:'Water & Salts', emoji:'💧', frequency:'daily', color:'#4a2f20' },
    { name:'Sun & Movement',emoji:'☀️', frequency:'daily', color:'#4a2f20' },
    { name:'Phone Out of Bathroom',emoji:'📵', frequency:'daily', color:'#4a2f20' }
  ];
  for (const item of CHECK_ITEMS) {
    await addHabit(item);
  }
}

export async function getDailyCounter(date) {
  const ref = doc(db, 'users', uid(), 'counters', date);
  const snap = await getDoc(ref);
  if (snap.exists()) {
    return snap.data().urgeCount || 0;
  }
  return 0;
}

export async function updateDailyCounter(date, delta) {
  const ref = doc(db, 'users', uid(), 'counters', date);
  const current = await getDailyCounter(date);
  const next = Math.max(0, current + delta);
  await setDoc(ref, { urgeCount: next }, { merge: true });
  return next;
}

/**
 * Add a new habit
 */
export async function addHabit({ name, emoji, color, frequency = 'daily' }) {
  const ref = await addDoc(habitsCol(), {
    name,
    emoji: emoji || '✅',
    color: color || '#7c3aed',
    frequency,
    createdAt: serverTimestamp()
  });
  return ref.id;
}

/**
 * Update an existing habit
 */
export async function updateHabit(habitId, data) {
  const ref = doc(db, 'users', uid(), 'habits', habitId);
  await updateDoc(ref, data);
}

/**
 * Delete a habit and its check-ins
 */
export async function deleteHabit(habitId) {
  // Delete habit document
  const ref = doc(db, 'users', uid(), 'habits', habitId);
  await deleteDoc(ref);

  // Delete associated check-ins
  const q = query(checkinsCol(), where('habitId', '==', habitId));
  const snap = await getDocs(q);
  const deletes = snap.docs.map(d => deleteDoc(d.ref));
  await Promise.all(deletes);
}

/**
 * Listen to habits in real-time
 * @param {Function} callback - Called with array of habit objects
 * @returns {Function} Unsubscribe
 */
export function onHabitsChanged(callback) {
  const q = query(habitsCol(), orderBy('createdAt', 'asc'));
  return onSnapshot(q, (snap) => {
    const habits = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    callback(habits);
  });
}

/**
 * Get all habits once
 */
export async function getHabits() {
  const q = query(habitsCol(), orderBy('createdAt', 'asc'));
  const snap = await getDocs(q);
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}

// ============================================================
// CHECK-INS
// ============================================================

/**
 * Toggle a check-in for a habit on a given date
 * @returns {boolean} New checked state
 */
export async function toggleCheckin(habitId, date = todayStr()) {
  const docId = `${habitId}_${date}`;
  const ref = doc(db, 'users', uid(), 'checkins', docId);
  const existing = await getDoc(ref);

  if (existing.exists()) {
    await deleteDoc(ref);
    return false;
  } else {
    await setDoc(ref, {
      habitId,
      date,
      completedAt: serverTimestamp()
    });
    return true;
  }
}

/**
 * Get check-ins for a date range
 */
export async function getCheckins(startDate, endDate) {
  const q = query(
    checkinsCol(),
    where('date', '>=', startDate),
    where('date', '<=', endDate)
  );
  const snap = await getDocs(q);
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}

/**
 * Get today's check-ins
 */
export async function getTodayCheckins() {
  const today = todayStr();
  return getCheckins(today, today);
}

/**
 * Listen to check-ins for today in real-time
 */
export function onTodayCheckinsChanged(callback) {
  const today = todayStr();
  const q = query(
    checkinsCol(),
    where('date', '==', today)
  );
  return onSnapshot(q, (snap) => {
    const checkins = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    callback(checkins);
  });
}

/**
 * Listen to all check-ins in real-time (for heatmap / streaks)
 */
export function onAllCheckinsChanged(callback) {
  return onSnapshot(checkinsCol(), (snap) => {
    const checkins = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    callback(checkins);
  });
}

/**
 * Calculate streak for a habit
 * @param {string} habitId
 * @param {Array} allCheckins - All check-in documents
 * @returns {number} Current streak count
 */
export function calculateStreak(habitId, allCheckins) {
  const habitCheckins = allCheckins
    .filter(c => c.habitId === habitId)
    .map(c => c.date)
    .sort()
    .reverse(); // most recent first

  if (habitCheckins.length === 0) return 0;

  let streak = 0;
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  let checkDate = new Date(today);

  // Check if today is completed; if not, start from yesterday
  const todayString = todayStr();
  if (!habitCheckins.includes(todayString)) {
    checkDate.setDate(checkDate.getDate() - 1);
  }

  while (true) {
    const ds = dateStr(checkDate);
    if (habitCheckins.includes(ds)) {
      streak++;
      checkDate.setDate(checkDate.getDate() - 1);
    } else {
      break;
    }
  }

  return streak;
}

/**
 * Get completion data for the last N days (for heatmap)
 */
export function getHeatmapData(allCheckins, days = 90) {
  const data = [];
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const ds = dateStr(d);
    const count = allCheckins.filter(c => c.date === ds).length;
    data.push({ date: ds, count, dayOfWeek: d.getDay() });
  }
  return data;
}

/**
 * Get weekly completion rates (last 7 days)
 */
export function getWeeklyData(allCheckins, totalHabits) {
  const data = [];
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  for (let i = 6; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const ds = dateStr(d);
    const completed = allCheckins.filter(c => c.date === ds).length;
    const rate = totalHabits > 0 ? Math.round((completed / totalHabits) * 100) : 0;
    data.push({
      day: dayNames[d.getDay()],
      date: ds,
      completed,
      total: totalHabits,
      rate
    });
  }
  return data;
}

// ============================================================
// GOALS
// ============================================================

/**
 * Add a new goal
 */
export async function addGoal({ title, target, current = 0, unit = '', deadline = '', milestones = [] }) {
  const ref = await addDoc(goalsCol(), {
    title,
    target: Number(target),
    current: Number(current),
    unit,
    deadline,
    milestones: milestones.map(m => ({
      text: m.text || m,
      done: m.done || false
    })),
    createdAt: serverTimestamp()
  });
  return ref.id;
}

/**
 * Update a goal
 */
export async function updateGoal(goalId, data) {
  const ref = doc(db, 'users', uid(), 'goals', goalId);
  if (data.target !== undefined) data.target = Number(data.target);
  if (data.current !== undefined) data.current = Number(data.current);
  await updateDoc(ref, data);
}

/**
 * Delete a goal
 */
export async function deleteGoal(goalId) {
  const ref = doc(db, 'users', uid(), 'goals', goalId);
  await deleteDoc(ref);
}

/**
 * Update goal progress
 */
export async function updateGoalProgress(goalId, newCurrent) {
  await updateGoal(goalId, { current: Number(newCurrent) });
}

/**
 * Toggle a milestone's done state
 */
export async function toggleMilestone(goalId, milestoneIndex, milestones) {
  const updated = [...milestones];
  updated[milestoneIndex] = {
    ...updated[milestoneIndex],
    done: !updated[milestoneIndex].done
  };
  await updateGoal(goalId, { milestones: updated });
}

/**
 * Listen to goals in real-time
 * @param {Function} callback
 * @returns {Function} Unsubscribe
 */
export function onGoalsChanged(callback) {
  const q = query(goalsCol(), orderBy('createdAt', 'asc'));
  return onSnapshot(q, (snap) => {
    const goals = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    callback(goals);
  });
}

/**
 * Get all goals once
 */
export async function getGoals() {
  const q = query(goalsCol(), orderBy('createdAt', 'asc'));
  const snap = await getDocs(q);
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}

/**
 * Calculate days remaining until deadline
 */
export function daysRemaining(deadline) {
  if (!deadline) return null;
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const end = new Date(deadline);
  end.setHours(0, 0, 0, 0);
  const diff = Math.ceil((end - now) / (1000 * 60 * 60 * 24));
  return diff;
}
