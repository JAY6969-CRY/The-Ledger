// ============================================================
// Authentication Module — Google Sign-In
// ============================================================

import { auth } from './firebase-config.js';
import {
  GoogleAuthProvider,
  signInWithPopup,
  signOut as fbSignOut,
  onAuthStateChanged as fbOnAuthStateChanged
} from 'https://www.gstatic.com/firebasejs/11.0.0/firebase-auth.js';

const provider = new GoogleAuthProvider();

/**
 * Sign in with Google popup
 * @returns {Promise<import('firebase/auth').UserCredential>}
 */
export async function signInWithGoogle() {
  try {
    const result = await signInWithPopup(auth, provider);
    return result.user;
  } catch (error) {
    if (error.code === 'auth/popup-closed-by-user') {
      console.log('Sign-in popup closed by user');
      return null;
    }
    console.error('Sign-in error:', error);
    throw error;
  }
}

/**
 * Sign out the current user
 */
export async function signOutUser() {
  try {
    await fbSignOut(auth);
  } catch (error) {
    console.error('Sign-out error:', error);
    throw error;
  }
}

/**
 * Listen for auth state changes
 * @param {Function} callback - Called with (user) on state change
 * @returns {Function} Unsubscribe function
 */
export function onAuthStateChanged(callback) {
  return fbOnAuthStateChanged(auth, callback);
}

/**
 * Get the currently signed-in user (or null)
 * @returns {import('firebase/auth').User|null}
 */
export function getCurrentUser() {
  return auth.currentUser;
}
