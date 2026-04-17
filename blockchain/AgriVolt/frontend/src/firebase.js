import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";
import { getAnalytics } from "firebase/analytics";

const firebaseConfig = {
  apiKey: "AIzaSyCPlpBD5DJA9j4_bkichMJesHRL4tcICgI",
  authDomain: "agrivolt-chain.firebaseapp.com",
  projectId: "agrivolt-chain",
  storageBucket: "agrivolt-chain.firebasestorage.app",
  messagingSenderId: "665162091094",
  appId: "1:665162091094:web:5e9e2dbdab1a61f40a89f7",
  measurementId: "G-KPBBCH57Y0"
};

const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);

export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);
export { analytics };
