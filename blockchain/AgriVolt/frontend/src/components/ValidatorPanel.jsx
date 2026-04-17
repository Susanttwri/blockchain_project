import React, { useState, useEffect } from 'react';
import { db } from '../firebase';
import { collection, query, where, getDocs, doc, updateDoc } from 'firebase/firestore';
import { decryptData } from '../utils/encryption';
import { updateUserScore } from '../services/userService';

// Secure Admin Panel for verifying KYC records
export const ValidatorPanel = ({ user }) => {
    const [docs, setDocs] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchPendingDocs();
    }, []);

    const fetchPendingDocs = async () => {
        setLoading(true);
        try {
            const q = query(collection(db, "farmer_documents"), where("verificationStatus", "==", "pending"));
            const qs = await getDocs(q);
            setDocs(qs.docs.map(d => ({ docId: d.id, ...d.data() })));
        } catch(e) { console.error(e); }
        setLoading(false);
    };

    const handleAction = async (docItem, approved) => {
        try {
            const docRef = doc(db, "farmer_documents", docItem.docId);
            await updateDoc(docRef, { verificationStatus: approved ? "approved" : "rejected" });

            if (approved) {
                const userRef = await getDocs(query(collection(db, "users"), where("walletAddress", "==", docItem.walletAddress)));
                if (!userRef.empty) {
                    const matchedUser = userRef.docs[0];
                    const currentScore = matchedUser.data().verificationScore || 0;
                    await updateUserScore(matchedUser.id, currentScore, 20);
                }
            }
            fetchPendingDocs();
        } catch (e) { alert("Action Failed"); }
    };

    if (user?.role !== 'validator' && user?.role !== 'admin' && user?.role !== 'verifier') {
        return <div className="text-center py-20 text-red-500 font-bold text-2xl">Access Denied: Verifier Only.</div>;
    }

    return (
        <div className="max-w-6xl mx-auto space-y-8 animate-[fadeIn_0.5s_ease-out]">
            <h2 className="text-4xl font-black mb-8 text-white text-center">🔐 Verifier Panel</h2>
            <p className="text-center text-gray-400 mb-8 max-w-2xl mx-auto">Verify farmer identities manually to build trust on the platform.</p>
            {loading ? <div className="text-center text-blue-500 animate-pulse">Loading Documents...</div> : (
                <div className="grid gap-6">
                    {docs.length === 0 ? <p className="text-center text-gray-500 mt-10 text-xl font-bold border border-gray-700 border-dashed rounded-xl py-20">All submissions evaluated.</p> : docs.map(d => {
                        let decryptedString;
                        try { decryptedString = decryptData(d.encryptedData); } catch(e) { decryptedString = "CRITICAL: ENCRYPTION MALFORMED"; }

                        return (
                        <div key={d.docId} className="bg-gray-800 p-8 rounded-2xl shadow-xl border border-blue-500/20 grid grid-cols-1 md:grid-cols-2 gap-8 items-center, text-white">
                            <div>
                                <h4 className="text-xl font-bold text-white mb-2">Farmer Submission</h4>
                                <ul className="space-y-2 text-gray-400 text-sm font-mono">
                                    <li><strong className="text-blue-300">File Name:</strong> {d.fileName}</li>
                                    <li><strong className="text-blue-300">Uploaded At:</strong> {new Date(d.uploadedAt).toLocaleString()}</li>
                                    <li><strong className="text-blue-300">Wallet:</strong> {d.walletAddress}</li>
                                </ul>
                            </div>
                            <div className="space-y-4">
                                <div className="bg-black/50 p-4 rounded-xl border border-gray-700">
                                    <p className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-2 border-b border-gray-700 pb-1">Encrypted Payload Data</p>
                                    <div className="max-h-32 overflow-y-auto font-mono text-xs text-green-400 break-all">{decryptedString.slice(0, 300)}...<span className="text-blue-500 ml-2">(Raw Data)</span></div>
                                </div>
                                <div className="flex gap-4 w-full">
                                    <button onClick={() => handleAction(d, true)} className="flex-1 bg-green-600 hover:bg-green-500 font-bold p-3 rounded-xl shadow-lg text-white">Approve</button>
                                    <button onClick={() => handleAction(d, false)} className="flex-1 bg-red-600/20 text-red-400 border border-red-500 font-bold p-3 rounded-xl hover:bg-red-600 hover:text-white">Reject</button>
                                </div>
                            </div>
                        </div>
                    )})}
                </div>
            )}
        </div>
    );
};
