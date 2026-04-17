import { db } from '../firebase';
import { collection, query, where, getDocs, updateDoc, doc, addDoc } from 'firebase/firestore';

export const mergeOrAddProduct = async (productData) => {
    try {
        const q = query(collection(db, "products"),
            where("name", "==", productData.name),
            where("price", "==", productData.price.toString()),
            where("location", "==", productData.location),
            where("farmerWallet", "==", productData.farmerWallet)
        );
        const snapshot = await getDocs(q);
        
        if (!snapshot.empty) {
            // MERGE: Document already exists
            const existingDoc = snapshot.docs[0];
            const newQuantity = Number(existingDoc.data().quantity) + Number(productData.quantity);
            const ref = doc(db, "products", existingDoc.id);
            await updateDoc(ref, { quantity: newQuantity, stage: 'Harvested' });
            return { action: 'merged', id: existingDoc.id };
        } else {
            // NEW DOC
            const newDocRef = await addDoc(collection(db, "products"), {
                ...productData,
                quantity: Number(productData.quantity),
                blockchainId: Date.now(),
                createdAt: new Date().toISOString()
            });
            return { action: 'created', id: newDocRef.id };
        }
    } catch (error) {
        console.error("Merge error:", error);
        throw error;
    }
};
