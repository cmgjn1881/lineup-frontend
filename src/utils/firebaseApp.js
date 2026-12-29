// Remote Config(firebaseConfig.js)와 Analytics(firebaseAnalytics.js)가 함께 쓰는 Firebase 앱
import { initializeApp } from 'firebase/app';

export const app = initializeApp({
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID,
});
