// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";

import { getFirestore } from "firebase/firestore"; // Para la Base de Datos
import { getAuth } from "firebase/auth";           // Para el Login
import { getStorage } from "firebase/storage";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyCjL118mVG0CIvlStU3pWfI-fVwpDOWnls",
  authDomain: "pidedirecto-app.firebaseapp.com",
  projectId: "pidedirecto-app",
  storageBucket: "pidedirecto-app.firebasestorage.app",
  messagingSenderId: "964506049284",
  appId: "1:964506049284:web:92dddd574dd280fa8a8e51",
  measurementId: "G-GW66Q7B5E9"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);

const db = getFirestore(app);
const auth = getAuth(app);

const storage = getStorage(app);

export { db, auth, storage };