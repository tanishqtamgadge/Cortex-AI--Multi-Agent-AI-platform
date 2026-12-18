// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider} from "firebase/auth";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// Project: multiagent-fd66e (matches VITE_FIREBASE_API_KEY)
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: "multiagent-fd66e.firebaseapp.com",
  projectId: "multiagent-fd66e",
  storageBucket: "multiagent-fd66e.firebasestorage.app",
  messagingSenderId: "364740289029",
  appId: "1:364740289029:web:010106b75eabed9171326c",
  measurementId: "G-ZEPNH1DP2H"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig)
export const auth=getAuth(app)
export const googleProvider=new GoogleAuthProvider()