// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getStorage } from "firebase/storage";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyDOza5yo349theaOUji4jKpiAuQ-sple4k",
  authDomain: "gmc-compliance-eab78.firebaseapp.com",
  projectId: "gmc-compliance-eab78",
  storageBucket: "gmc-compliance-eab78.firebasestorage.app",
  messagingSenderId: "880168562652",
  appId: "1:880168562652:web:455a651b3dbf6e404da919",
  measurementId: "G-NE11N9JRE0",
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const storage = getStorage(app);
