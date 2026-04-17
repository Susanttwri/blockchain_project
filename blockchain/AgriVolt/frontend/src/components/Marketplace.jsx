import React, { useState, useEffect } from 'react';
import { db } from '../firebase';
import { collection, onSnapshot } from 'firebase/firestore';
import { logPurchaseTransaction } from '../services/transactionService';
import { ProductCard } from './ProductCard';
import { ethers } from 'ethers';

const CONTRACT_ADDRESS = "0xA9d8Af48e5D9CaCE0d3dC6344DAe5Ce916a3619A";
const CONTRACT_ABI = [
  "function purchaseProduct(uint256 _id) payable"
];

export const Marketplace = ({ address, user }) => {
    const [crops, setCrops] = useState([]);
    const [purchasingId, setPurchasingId] = useState(null);
    const [purchaseQty, setPurchaseQty] = useState(1);
    
    useEffect(() => {
      const unsub = onSnapshot(collection(db, "products"), (snapshot) => {
          setCrops(snapshot.docs.map(d => ({ id: d.id, ...d.data() })));
      });
      return () => unsub();
    }, []);
  
    const handlePurchase = async (crop, purchaseQtyRequested) => {
      if(!user) return alert("Login to purchase products.");
      if(!address) return alert("Connect MetaMask to proceed.");
      
      const qtyN = Number(purchaseQtyRequested);
      if(qtyN > Number(crop.quantity) || qtyN < 1) return alert("Invalid quantity selected.");
      
      setPurchasingId(crop.id);
      try {
        const provider = new ethers.BrowserProvider(window.ethereum);
        const signer = await provider.getSigner();
        const contract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, signer);
        
        const priceWei = ethers.parseEther((Number(crop.price) * qtyN).toString());
        const tx = await contract.purchaseProduct(crop.blockchainId, { value: priceWei });
        alert('Transaction pending on blockchain...');
        await tx.wait();
        
        // Use abstracted Service
        await logPurchaseTransaction(crop.id, address, tx.hash, Number(crop.quantity) - qtyN);
        
        alert('Product Purchased Successfully on Chain! 🎉 Inventory auto-updated.');
      } catch (err) { console.error(err); alert("Rejected or Network Error."); }
      setPurchasingId(null);
    };
  
    return (
      <div className="animate-[fadeIn_0.5s_ease-out]">
        <h2 className="text-3xl font-bold mb-8">Crop Marketplace 🛒</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {crops.map(crop => (
             <ProductCard 
                key={crop.id} 
                crop={crop} 
                isOwner={address && crop.farmerWallet && address.toLowerCase() === crop.farmerWallet.toLowerCase()} 
                purchasingId={purchasingId} 
                purchaseQty={purchasingId === crop.id ? purchaseQty : 1}
                setPurchaseQty={setPurchaseQty}
                handlePurchase={handlePurchase} 
             />
          ))}
          {crops.length === 0 && <p className="text-gray-500 col-span-3 text-center py-10">No verified crops active on the network right now.</p>}
        </div>
      </div>
    );
};
