import React, { useState, useEffect } from 'react';
import { db } from '../firebase';
import { collection, query, where, getDocs, onSnapshot } from 'firebase/firestore';
import { ProductCard } from './ProductCard';
import { logPurchaseTransaction } from '../services/transactionService';
import { ethers } from 'ethers';

// DEMO MODE CONFIGURATION: Set to true to never fail Hackathon demos if Metamask malfunctions.
const DEMO_MODE = true;

const fetchProductByBlockId = async (blockId) => { 
    if(!blockId) throw new Error("Missing ID");
    const q = query(collection(db, "products"), where("blockchainId", "==", parseInt(blockId)));
    const qs = await getDocs(q);
    if(qs.empty) throw new Error("Not Found");
    return qs.docs[0].data();
};

const CONTRACT_ADDRESS = "0xA9d8Af48e5D9CaCE0d3dC6344DAe5Ce916a3619A";
const CONTRACT_ABI = [
  "function purchaseProduct(uint256 _id) payable"
];

export const ConsumerDashboard = ({ address, user, setBalance }) => {
    const [id, setId] = useState(''); 
    const [productData, setProductData] = useState(null); 
    const [loading, setLoading] = useState(false); 
    const [crops, setCrops] = useState([]);
    const [activeTab, setActiveTab] = useState('marketplace'); 
    
    const [purchasingId, setPurchasingId] = useState(null);
    const [purchaseQty, setPurchaseQty] = useState(1);
    const [toast, setToast] = useState('');

    const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(''), 5000); }

    useEffect(() => { 
        const unsub = onSnapshot(collection(db, "products"), qs => setCrops(qs.docs.map(d => ({id: d.id, ...d.data()})))); 
        return ()=>unsub(); 
    },[]);

    const handleVerify = async (e) => {
        e.preventDefault(); 
        if(!id) return showToast("Please enter a valid Product ID.");
        setLoading(true); setProductData(null);
        try {
            const data = await fetchProductByBlockId(id);
            setProductData(data);
        } catch(err) { showToast('❌ Fetch Failed: Product not found in Registry.'); }
        setLoading(false);
    };

    const runDemoSimulation = async (crop, qtyN) => {
        showToast('⚠️ DEMO MODE ACTIVE: Simulating blockchain transaction...');
        const fakeTxHash = "0xDemoTx" + Math.floor(Math.random() * 999999999);
        await new Promise(r => setTimeout(r, 2000)); // Simulate mining
        await logPurchaseTransaction(crop.id, address || user.id, fakeTxHash, Number(crop.quantity) - qtyN);
        showToast(`✅ Demo Mode Transaction Successful! [Hash: ${fakeTxHash}]`);
    };

    const handlePurchase = async (crop, purchaseQtyRequested) => {
      if(!user) return showToast("⚠️ Login required to purchase.");
      if(!address && !DEMO_MODE) return showToast("⚠️ Connect MetaMask to proceed.");
      
      const qtyN = Number(purchaseQtyRequested);
      if(qtyN > Number(crop.quantity) || qtyN < 1) return showToast("⚠️ Invalid quantity selected.");
      
      setPurchasingId(crop.id);
      try {
        if (!window.ethereum || DEMO_MODE) {
            await runDemoSimulation(crop, qtyN);
        } else {
            const provider = new ethers.BrowserProvider(window.ethereum);
            const signer = await provider.getSigner();
            const contract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, signer);
            
            const priceWei = ethers.parseEther((Number(crop.price) * qtyN).toString());
            const tx = await contract.purchaseProduct(crop.blockchainId, { value: priceWei });
            showToast('⏳ Transaction pending on Blockchain...');
            await tx.wait();
            
            await logPurchaseTransaction(crop.id, address, tx.hash, Number(crop.quantity) - qtyN);
            
            const balInfo = await provider.getBalance(address);
            setBalance(ethers.formatEther(balInfo));
            showToast('✅ Product Purchased Successfully!');
        }
      } catch (err) { 
          console.error(err); 
          if(DEMO_MODE) {
              await runDemoSimulation(crop, qtyN);
          } else {
              showToast("❌ Transaction failed or rejected.");
          }
      }
      setPurchasingId(null);
    };

    return (
      <div className="max-w-6xl mx-auto animate-[fadeIn_0.5s_ease-out] relative">
        {toast && <div className="fixed top-24 right-10 z-50 bg-gray-900 border border-blue-500 text-white font-bold p-4 rounded-xl shadow-[0_0_20px_rgba(59,130,246,0.5)] transition-all flex items-center gap-3"><span className="text-xl">🔔</span> {toast}</div>}
        
        {/* Nav Menu */}
        <div className="flex flex-wrap gap-4 mb-8 border-b border-gray-700/50 pb-2">
           <button onClick={()=>setActiveTab('marketplace')} className={`px-6 py-3 rounded-t-xl font-bold uppercase transition-all flex items-center gap-2 ${activeTab==='marketplace'?'bg-blue-600 text-white border-b-4 border-blue-400':'bg-gray-800 text-gray-500 hover:text-white'}`}>🛒 Marketplace</button>
           <button onClick={()=>setActiveTab('verify')} className={`px-6 py-3 rounded-t-xl font-bold uppercase transition-all flex items-center gap-2 ${activeTab==='verify'?'bg-green-600 text-white border-b-4 border-green-400':'bg-gray-800 text-gray-500 hover:text-white'}`}>🔍 QR Verify</button>
        </div>

        {activeTab === 'verify' && (
        <div className="bg-gray-800/80 p-8 md:p-12 rounded-3xl border border-green-500/30 text-center relative overflow-hidden shadow-[0_0_40px_rgba(59,130,246,0.15)] animate-[fadeIn_0.3s_ease]">
          <div className="absolute -top-32 -right-32 w-80 h-80 bg-green-500/10 rounded-full blur-[60px]" />
          <h2 className="text-4xl font-black mb-4 text-green-400">QR Product Verification 🛡️</h2>
          <p className="text-gray-400 mb-8 max-w-2xl mx-auto">Verify agricultural products securely. Track its complete journey directly to the Farmer.</p>
          <form className="flex gap-4 max-w-xl mx-auto justify-center relative z-10" onSubmit={handleVerify}>
             <input className="bg-gray-900 border border-gray-700 w-full rounded-xl p-4 text-white hover:border-green-500 focus:outline-none" placeholder="Enter Product ID..." value={id} onChange={e=>setId(e.target.value)} />
             <button className="bg-gradient-to-r from-green-600 to-emerald-600 px-8 py-4 rounded-xl font-bold shadow-lg text-white" disabled={loading}>{loading?'Loading...':'Verify'}</button>
          </form>
          
          {productData && (
              <div className="mt-12 text-left bg-gray-900/50 p-8 rounded-2xl border border-green-500/20 backdrop-blur">
                  <div className="text-green-400 font-mono text-sm mb-2 uppercase tracking-wide">Product ID: #{productData.blockchainId}</div>
                  <h3 className="text-4xl font-black text-white flex items-center gap-3 mb-4 flex-wrap">
                     {productData.name}
                     {productData.farmerVerified ? <span className="text-sm font-bold bg-green-500/20 text-green-400 border border-green-500/50 px-3 py-1 rounded-full whitespace-nowrap">✅ Verified Farmer</span> : <span className="text-sm font-bold bg-red-500/20 text-red-400 border border-red-500/50 px-3 py-1 rounded-full whitespace-nowrap">🚨 Non-Verified Farmer</span>}
                  </h3>
                  <div className="flex flex-wrap gap-4 mb-6">
                     <span className="text-gray-400 bg-gray-800 px-3 py-1 rounded border border-gray-700"><span className="text-xs uppercase font-bold text-gray-500 mr-2">Location</span>{productData.location}</span>
                     <span className="text-green-400 bg-green-900/20 px-3 py-1 rounded border border-green-800/50 font-bold"><span className="text-xs uppercase font-bold text-green-600 mr-2">Price</span>${productData.price}/kg</span>
                     <span className="text-blue-400 bg-blue-900/20 px-3 py-1 rounded border border-blue-800/50 font-bold"><span className="text-xs uppercase font-bold text-blue-600 mr-2">Quantity</span>{productData.quantity}kg</span>
                  </div>

                  {productData.history && productData.history.map((h, i) => (
                      <div key={i} className="bg-black/40 p-5 border-l-4 border-blue-500 rounded my-2 relative">
                          <strong className="text-white text-lg uppercase tracking-wide">{h.stage}</strong> <span className="text-gray-500 text-sm font-mono absolute top-5 right-5">{new Date(h.timestamp).toLocaleString()}</span>
                          <div className="text-xs text-blue-300 font-mono mt-2 break-all p-2 bg-blue-900/10 rounded border border-blue-500/10"><strong className="text-blue-500 block uppercase mb-1">By (Wallet)</strong> {h.by}</div>
                          {h.txHash && <div className="text-xs text-green-400 font-mono break-all mt-2 p-2 bg-green-900/10 rounded border border-green-500/10"><strong className="text-green-500 block uppercase mb-1">Transaction Hash</strong> {h.txHash}</div>}
                      </div>
                  ))}
              </div>
          )}
        </div>
        )}

        {activeTab === 'marketplace' && (
        <div className="animate-[fadeIn_0.3s_ease]">
          <h3 className="text-3xl font-black border-l-4 border-blue-500 pl-4 mb-6 text-white uppercase tracking-widest flex justify-between items-center group">
             Marketplace 🚜
             <span className="text-sm font-bold text-blue-400 opacity-50 bg-blue-500/10 border border-blue-500/30 px-3 py-1 rounded-full group-hover:opacity-100 transition-opacity">Live Updates</span>
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {crops?.map(crop => (
               <ProductCard 
                  key={crop.id} 
                  crop={crop} 
                  isOwner={false}
                  purchasingId={purchasingId} 
                  purchaseQty={purchasingId === crop.id ? purchaseQty : 1}
                  setPurchaseQty={setPurchaseQty}
                  handlePurchase={handlePurchase} 
               />
            ))}
            {crops.length === 0 && (
                <div className="col-span-3 py-20 bg-gray-800/50 border-2 border-dashed border-gray-700 rounded-3xl text-center">
                   <div className="text-5xl mb-4 opacity-50">🌱</div>
                   <h3 className="text-2xl font-bold text-gray-400">Marketplace Empty</h3>
                   <p className="text-gray-500 mt-2">No crops are currently available.</p>
                </div>
            )}
          </div>
        </div>
        )}
      </div>
    )
};
