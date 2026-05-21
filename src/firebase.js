// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyAzplbqLVoR7IqhBPGTsA4GnQvE95eHoOo",
  authDomain: "kohli-a99f4.firebaseapp.com",
  projectId: "kohli-a99f4",
  storageBucket: "kohli-a99f4.firebasestorage.app",
  messagingSenderId: "654546623663",
  appId: "1:654546623663:web:c3bd58922efb723f00c85a",
  measurementId: "G-9ZND17QDPK"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize and export Firebase services
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);
export default app;
