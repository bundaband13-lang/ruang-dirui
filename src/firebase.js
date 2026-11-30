import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyCfckej0uxaECfZePo1WAo6m3dHrIPqIsg",
  authDomain: "ruang-dirui.firebaseapp.com",
  projectId: "ruang-dirui",
  storageBucket: "ruang-dirui.firebasestorage.app",
  messagingSenderId: "712378677827",
  appId: "1:712378677827:web:9526cb5b103271821472f6",
  measurementId: "G-JVJF77XSZ4"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);