import { initializeApp } from "firebase/app";
import { GoogleAuthProvider, getAuth } from "firebase/auth";

// Firebase (client) — dipakai untuk "Sign in with Google".
// Config ini memang data publik untuk web app; keamanan diatur lewat
// authorized domain & rules di Firebase Console.



const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "AIzaSyBOkENqIPy7KuXJ_3Omc1QdsRg9uVj1xL4",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "codelearn-c6d2a.firebaseapp.com",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "codelearn-c6d2a",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "codelearn-c6d2a.firebasestorage.app",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "612768566122",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "1:612768566122:web:ea9cbfa0a9a3f6b6737313",
};

const app = initializeApp(firebaseConfig);

export const firebaseAuth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
