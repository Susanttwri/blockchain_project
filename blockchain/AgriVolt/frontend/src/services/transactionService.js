import { db } from '../firebase';
import { collection, addDoc, updateDoc, doc, arrayUnion } from 'firebase/firestore';

export const logPurchaseTransaction = async (productId, buyerWallet, txHash, newQuantity) => {
    // 1. Log to Transactions Collection
    await addDoc(collection(db, "transactions"), {
        productId,
        buyerWallet,
        txHash,
        timestamp: new Date().toISOString()
    });

    // 2. Update Product Inventory & Status
    const prodRef = doc(db, "products", productId);
    await updateDoc(prodRef, {
        quantity: newQuantity,
        stage: newQuantity <= 0 ? 'Sold Out' : 'Purchased & Packed',
        history: arrayUnion({ stage: 'Purchased & Packed', timestamp: new Date().toISOString(), by: buyerWallet, txHash })
    });
};
