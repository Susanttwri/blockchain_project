import { db } from '../firebase';
import { doc, getDoc, setDoc, updateDoc } from 'firebase/firestore';

export const calculateStatus = (score) => {
    if (score < 50) return "unverified";
    if (score >= 50 && score < 80) return "partially_verified";
    return "verified";
};

export const fetchUserProfile = async (uid) => {
    try {
        const docRef = await getDoc(doc(db, "users", uid));
        if(docRef.exists()) return { id: uid, ...docRef.data() };
        return null;
    } catch (e) { console.error("Error fetching user profile", e); return null; }
};

export const updateUserScore = async (uid, currentScore, addedPoints) => {
    const newScore = Math.min(100, currentScore + addedPoints); // Max cap 100
    const newStatus = calculateStatus(newScore);
    await updateDoc(doc(db, "users", uid), {
        verificationScore: newScore,
        verificationStatus: newStatus
    });
    return { newScore, newStatus };
};
