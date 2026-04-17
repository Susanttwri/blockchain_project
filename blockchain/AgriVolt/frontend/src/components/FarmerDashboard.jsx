import React, { useState, useEffect } from 'react';
import { db } from '../firebase';
import { collection, addDoc, updateDoc, doc, onSnapshot, arrayUnion } from 'firebase/firestore';
import { ethers } from 'ethers';
import { fileToBase64, encryptData } from '../utils/encryption';
import { updateUserScore } from '../services/userService';
import { mergeOrAddProduct } from '../services/productService';
import { ProductCard } from './ProductCard'; 
import { DEMO_MODE } from '../utils/wallet';

const CONTRACT_ADDRESS = "0xA9d8Af48e5D9CaCE0d3dC6344DAe5Ce916a3619A";
const CONTRACT_ABI = [ "function addProduct(string _name, uint256 _price, uint256 _quantity, string _location)" ];

export const FarmerDashboard = ({ address, user, onVerify }) => {
  const [formData, setFormData] = useState({ name: '', price: '', quantity: '', location: '' });
  const [file, setFile] = useState(null);
  const [activeTab, setActiveTab] = useState('inventory'); 
  const [loading, setLoading] = useState(false);
  const [myStock, setMyStock] = useState([]);
  const [toast, setToast] = useState('');

  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(''), 4000); }

  useEffect(() => {
     if(!address && !user.id && !DEMO_MODE) { setMyStock([]); return; }
     const unsub = onSnapshot(collection(db, "products"), (snapshot) => {
         const matchingCrops = snapshot.docs
              .map(d => ({ id: d.id, ...d.data() }))
              .filter(p => p.farmerWallet && (
                  p.farmerWallet.toLowerCase() === (address || "").toLowerCase() || 
                  (DEMO_MODE && p.farmerWallet === user.id)
              ));
         setMyStock(matchingCrops);
     });
     return () => unsub();
  }, [address, user.id]);

  const updateDeliveryStatus = async (cropId, newStatus) => {
      try {
          const prodRef = doc(db, "products", cropId);
          await updateDoc(prodRef, {
             stage: newStatus,
             history: arrayUnion({ stage: newStatus, by: (address || user.id), timestamp: new Date().toISOString(), txHash: "0xStatusUpdate" })
          });
          showToast(`✅ Status updated to: ${newStatus}`);
      } catch (e) { showToast("❌ Error updating status."); }
  };

  const verifyIdentity = async () => {
      if(!file) return showToast("⚠️ Select a document first.");
      setLoading(true);
      try {
          const base64Data = await fileToBase64(file);
          const encryptedString = encryptData(base64Data);

          await addDoc(collection(db, "farmer_documents"), {
             userId: user.id || "anon", walletAddress: address || user.id, encryptedData: encryptedString, fileName: file.name, uploadedAt: new Date().toISOString(), verificationStatus: "pending"
          });

          const newStatusInfo = await updateUserScore(user.id, user.verificationScore || 30, 50);
          onVerify(newStatusInfo.newScore, newStatusInfo.newStatus);

          showToast("✅ File Uploaded & Encrypted. Verification Pending.");
      } catch(e) { console.error(e); showToast("❌ Encryption failure."); }
      setLoading(false);
  };

  const runDemoMint = async () => {
      showToast('⚠️ DEMO MODE ACTIVE: Simulating transaction...');
      await new Promise(r => setTimeout(r, 2000));
      const hash = "0xMint" + Math.floor(Math.random() * 999999);
      const result = await mergeOrAddProduct({
          name: formData.name || "Unknown Product", price: Number(formData.price) || 0, quantity: Number(formData.quantity) || 0, location: formData.location || "Unknown",
          farmerWallet: address || user?.id || "Unknown Wallet", farmerVerified: user?.verificationStatus === 'verified' || (user?.verificationScore || 0) >= 80,
          stage: 'Harvested', history: [{ stage: 'Harvested', by: address || user?.id || "System", txHash: hash, timestamp: new Date().toISOString() }]
      });
      showToast(`✅ Product ${result.action} successfully!`);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if(!formData.name || !formData.price || !formData.quantity || !formData.location) return showToast("⚠️ Fill all fields!");
    
    // ENFORCE WALLET OVERRIDE
    if(!address && !DEMO_MODE) {
        return showToast("⚠️ Connect your secure Wallet to list crops.");
    }

    setLoading(true);
    try {
      if(!window.ethereum || !address) {
          await runDemoMint();
      } else {
          // ENSURE THIS COMES FROM THE ACTUAL SELECTED PROVIDER SAVED IN LOCALSTORAGE
          const idx = localStorage.getItem('agrivolt_provider_idx');
          const extProviders = window.ethereum.providers ? window.ethereum.providers : [window.ethereum];
          const theProvider = extProviders[idx] || window.ethereum;

          const provider = new ethers.BrowserProvider(theProvider);
          const signer = await provider.getSigner();
          const contract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, signer);
          
          const priceWei = ethers.parseEther(formData.price.toString());
          const tx = await contract.addProduct(formData.name, priceWei, formData.quantity, formData.location);
          showToast("⏳ Transaction pending on the EVM Chain...");
          await tx.wait(); 

          const result = await mergeOrAddProduct({
              name: formData.name || "Unknown Product", price: Number(formData.price) || 0, quantity: Number(formData.quantity) || 0, location: formData.location || "Unknown",
              farmerWallet: address || user?.id || "Unknown Wallet", farmerVerified: user?.verificationStatus === 'verified' || (user?.verificationScore || 0) >= 80,
              stage: 'Harvested', history: [{ stage: 'Harvested', by: address || user?.id || "System", txHash: tx.hash, timestamp: new Date().toISOString() }]
          });
          showToast(`✅ Product ${result.action} on Firebase & Blockchain!`);
      }
      setFormData({name:'',price:'',quantity:'',location:''});
      setActiveTab('inventory');
    } catch(e) { 
        if(e.code === 4001) showToast("❌ Wallet rejection. Signature declined.");
        else { console.error(e); showToast("❌ Blockchain rejected transaction."); }
    }
    setLoading(false);
  };

  return (
    <div className="max-w-6xl mx-auto animate-[fadeIn_0.5s_ease-out] relative">
      {toast && <div className="fixed top-24 right-10 z-[150] bg-gray-900 border border-blue-500 text-white font-bold p-4 rounded-xl shadow-[0_0_20px_rgba(59,130,246,0.5)] transition-all flex items-center gap-3"><span className="text-xl">🔔</span> {toast}</div>}

      <div className="flex flex-wrap gap-4 mb-8 border-b border-gray-700/50 pb-2">
         <button onClick={()=>setActiveTab('inventory')} className={`px-6 py-3 rounded-t-xl font-bold uppercase transition-all flex items-center gap-2 ${activeTab==='inventory'?'bg-blue-600 text-white border-b-4 border-blue-400':'bg-gray-800 text-gray-500 hover:text-white'}`}>📦 My Products</button>
         <button onClick={()=>setActiveTab('mint')} className={`px-6 py-3 rounded-t-xl font-bold uppercase transition-all flex items-center gap-2 ${activeTab==='mint'?'bg-blue-600 text-white border-b-4 border-blue-400':'bg-gray-800 text-gray-500 hover:text-white'}`}>🌾 Add Crop</button>
         <button onClick={()=>setActiveTab('verify')} className={`px-6 py-3 rounded-t-xl font-bold uppercase transition-all flex items-center gap-2 ${activeTab==='verify'?'bg-green-600 text-white border-b-4 border-green-400':'bg-gray-800 text-gray-500 hover:text-white'}`}>🛡️ Profile & Verification</button>
      </div>

      {activeTab === 'verify' && (
      <div className="bg-gray-800 p-10 rounded-2xl border border-green-500/50">
          <h3 className="text-3xl font-black mb-2 text-white">Trust Layer KYC Verification</h3>
          <p className="text-gray-400 mb-8 max-w-xl">Current Verification Score: <strong className="text-green-500">{user.verificationScore || 30}/100</strong>. Status: <strong className="text-blue-400 uppercase">{user.verificationStatus || 'unverified'}</strong></p>
          <div className="bg-gray-900/50 p-6 rounded-xl border border-gray-700/50">
             {user.verificationScore >= 80 ? (
                 <div className="text-green-400 font-bold p-4 bg-green-500/10 border border-green-500/30 rounded">✅ MAXIMUM TRUST SCORE ATTAINED</div>
             ) : (
                 <div className="flex flex-col gap-6 w-full max-w-md">
                     <label className="border-2 border-dashed border-gray-600 rounded p-8 text-center cursor-pointer hover:border-yellow-500 transition-all">
                        <div className="font-bold text-gray-300">Select Document Image to Encrypt</div>
                        <input type="file" className="hidden" onChange={e => setFile(e.target.files[0])} />
                     </label>
                     {file && <div className="text-blue-400 text-sm font-mono tracking-widest bg-blue-900/10 p-2 rounded">Targeting: {file.name}</div>}
                     <button onClick={verifyIdentity} disabled={loading} className="bg-yellow-600 text-white font-black p-4 rounded-xl hover:bg-yellow-500 disabled:opacity-50 cursor-pointer">Upload & Verify</button>
                 </div>
             )}
          </div>
      </div>
      )}

      {activeTab === 'mint' && (
      <div className="bg-gray-800 p-10 rounded-2xl border border-blue-500/50 relative overflow-hidden">
        {(!address && !DEMO_MODE) && <div className="absolute inset-0 z-20 bg-black/80 backdrop-blur-sm p-4 flex flex-col items-center justify-center">
             <div className="text-6xl mb-4">🦊</div><h2 className="text-2xl font-bold text-red-400">Ledger Mapping Missing</h2>
             <p className="text-gray-400 mt-2 max-w-md text-center">Connect your secure Web3 wallet via the top navigation bar to inject crops onto the immutable chain.</p>
        </div>}

        <h2 className="text-3xl font-black mb-8 text-white">Add New Crop</h2>
        <form onSubmit={handleSubmit} className="space-y-6 max-w-2xl relative z-10">
          <input type="text" value={formData.name} onChange={e=>setFormData({...formData, name: e.target.value})} placeholder="Crop Name (e.g. Organic Wheat)" className="w-full bg-gray-900 border border-gray-700 p-4 rounded-xl text-white outline-none focus:border-blue-500" required disabled={!address && !DEMO_MODE}/>
          <div className="flex gap-6">
            <input type="number" step="0.01" value={formData.price} onChange={e=>setFormData({...formData, price: e.target.value})} placeholder="Price per Kg ($)" className="flex-1 bg-gray-900 border border-gray-700 font-mono text-green-400 p-4 rounded-xl outline-none focus:border-green-500" required disabled={!address && !DEMO_MODE}/>
            <input type="number" value={formData.quantity} onChange={e=>setFormData({...formData, quantity: e.target.value})} placeholder="Quantity (kg)" className="flex-1 bg-gray-900 border border-gray-700 font-mono text-blue-400 p-4 rounded-xl outline-none focus:border-blue-500" required disabled={!address && !DEMO_MODE}/>
          </div>
          <input type="text" value={formData.location} onChange={e=>setFormData({...formData, location: e.target.value})} placeholder="Farm Location" className="w-full bg-gray-900 border border-gray-700 p-4 rounded-xl text-white outline-none focus:border-blue-500" required disabled={!address && !DEMO_MODE}/>
          <button type="submit" disabled={loading || (!address && !DEMO_MODE)} className="w-full bg-blue-600 py-4 mt-6 rounded-xl font-black disabled:opacity-50 text-white hover:bg-blue-500 shadow-lg text-lg tracking-widest uppercase cursor-pointer">
            {loading ? "Processing..." : "Submit to Marketplace"}
          </button>
        </form>
      </div>
      )}

      {activeTab === 'inventory' && (
          <div className="space-y-6">
             {myStock.length === 0 ? (
                 <div className="bg-gray-800/50 p-16 text-center border border-gray-700 border-dashed rounded-3xl">
                     <p className="text-gray-400 text-lg font-bold">You haven't added any crops yet.</p>
                     <button onClick={()=>setActiveTab('mint')} className="mt-4 bg-blue-500/20 text-blue-400 border border-blue-500/50 px-6 py-2 rounded-full hover:bg-blue-500 hover:text-white transition-all cursor-pointer">Add Crop</button>
                 </div>
             ) : (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {myStock?.map(crop => (
                        <div key={crop.id} className="relative group">
                            <ProductCard crop={crop} isOwner={true} />
                            
                            <div className="absolute top-2 right-2 z-20 opacity-0 group-hover:opacity-100 transition-opacity bg-gray-900 p-2 rounded-lg border border-gray-600 shadow-lg">
                                <label className="text-xs font-bold text-gray-400 mb-1 block uppercase">Update Supply Chain Status</label>
                                <select 
                                   onChange={(e) => { if(e.target.value) updateDeliveryStatus(crop.id, e.target.value); }}
                                   defaultValue=""
                                   className="bg-gray-800 text-white text-sm border border-gray-600 rounded p-1 cursor-pointer outline-none"
                                >
                                   <option value="" disabled>Select Status...</option>
                                   <option value="Harvested">🌾 Harvested</option>
                                   <option value="Packed">📦 Packed</option>
                                   <option value="In Transit">🚚 In Transit</option>
                                   <option value="Delivered">✅ Delivered</option>
                                </select>
                            </div>
                        </div>
                    ))}
                </div>
             )}
          </div>
      )}
    </div>
  );
};
