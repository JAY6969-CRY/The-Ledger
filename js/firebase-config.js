// ============================================================
// Firebase Configuration
// Replace the placeholder values below with your Firebase project config
// ============================================================

import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.0.0/firebase-app.js';
import { getAuth } from 'https://www.gstatic.com/firebasejs/11.0.0/firebase-auth.js';
import { getFirestore } from 'https://www.gstatic.com/firebasejs/11.0.0/firebase-firestore.js';

const firebaseConfig = {
  apiKey: "AIzaSyDBs5X-BGBDDKc8jh5_4MeS9cHXdkqsHaA",
  authDomain: "tracker123-9dab2.firebaseapp.com",
  projectId: "tracker123-9dab2",
  storageBucket: "tracker123-9dab2.firebasestorage.app",
  messagingSenderId: "802050749802",
  appId: "1:802050749802:web:c7af8e0e67565297ba2113"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Export services
export const auth = getAuth(app);
export const db = getFirestore(app);
export default app;
