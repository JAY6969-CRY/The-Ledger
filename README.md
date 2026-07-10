# The Ledger

The Ledger is a beautifully designed, vintage-themed daily habit and objective tracker. Built with a premium leather-book aesthetic, it helps you maintain discipline through daily reckoning and long-term goal tracking.

All data is securely synced in real-time via Google Firebase, allowing you to access your ledger across multiple devices.

## Features

- **The Ledger (Habits)**: Track daily check-ins for routines like sleep, study, and diet. Features a vintage stamp interface, streak calculations, and a wax seal completion indicator.
- **Urge Control**: A daily tally to help you manage negative impulses. An "urge" can be anything that frequently interrupts your discipline — anger, jealousy, procrastination, sugar cravings, or screen-time. Aim to keep the tally lower than your baseline.
- **Objectives (Goals)**: Track long-term pursuits (e.g., "Read 100 books") with circular progress rings, milestones, and dynamic deadlines.
- **Overview (Dashboard)**: Visualize your discipline with a weekly completion chart, a 90-day activity heatmap, and high-level statistics.
- **Responsive Design**: Flawlessly adapts to mobile screens, ensuring your ledger looks like a beautifully bound pocketbook on your phone.

## Codebase Structure

The project uses a lightweight, module-based Vanilla JavaScript architecture with no build step required.

```text
/
├── index.html            # Main application shell and UI layout
├── css/
│   └── styles.css        # The entire vintage design system (variables, modals, layout)
└── js/
    ├── app.js            # Main entry point; initializes auth and routing
    ├── ui.js             # Handles DOM manipulation, tabs, and toast notifications
    ├── auth.js           # Firebase Google Authentication logic
    ├── firestore.js      # Centralized database CRUD operations
    ├── dashboard.js      # Renders charts, heatmaps, and stats
    ├── habits.js         # Renders the daily ledger cards and urge control
    ├── goals.js          # Renders objective cards and progress rings
    └── firebase-config.js# Firebase project initialization keys
```

## Setup & Deployment

### 1. Firebase Configuration
To run your own instance of The Ledger, you must connect it to a Firebase project.
1. Create a project at [Firebase Console](https://console.firebase.google.com/).
2. Enable **Firestore Database** (Start in production mode).
3. Enable **Authentication** (Add Google as a sign-in provider).
4. Go to **Project Settings**, register a Web App, and copy your configuration object.
5. Replace the `firebaseConfig` object in `js/firebase-config.js` with your keys.

### 2. Firestore Security Rules
In your Firebase Console, navigate to Firestore -> Rules, and set the following rules to ensure users can only read/write their own personal ledger:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId}/{document=**} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
  }
}
```

### 3. Running Locally
Because this app uses ES Modules (`type="module"`), it must be served via a local HTTP server rather than opening the file directly in a browser.

If you have Python installed:
```bash
python -m http.server 3000
```
Then open `http://localhost:3000` in your browser.

## The Urge Control Philosophy
Discipline isn't just about what you *do*, but also what you *refrain from doing*. 
The Urge Control feature is designed to bring awareness to negative impulses. By forcing yourself to tap the "+" button every time you slip, you introduce friction to the habit loop. An "urge" can be customized to fit your personal struggles:
- Checking your phone compulsively
- Feelings of anger or jealousy
- Biting your nails
- Breaking a fast early

*Stamped honestly, kept privately.*
