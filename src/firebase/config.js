// src/firebase/config.js
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

const firebaseConfig = {
  apiKey: "AIzaSyCr6pSac7RCfOYu4eCyfBZDWeDAxAiCrzA",
  authDomain: "game-recharge-store.firebaseapp.com",
  projectId: "game-recharge-store",
 storageBucket: "game-recharge-store.firebasestorage.app",
  messagingSenderId: "515781944019",
  appId: "1:515781944019:web:6569fcc90eb407fcebea26",
  measurementId: "G-XCKQ5E2FZQ"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);
export default app;