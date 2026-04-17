import React, { useState } from 'react';

export const ProductCard = ({ crop, isOwner, purchasingId, purchaseQty, setPurchaseQty, handlePurchase, address, demoMode }) => {
    const [showModal, setShowModal] = useState(false);
    
    // Debug log to check missing fields
    console.log("ProductCard rendering crop:", crop);
    
    if (!crop) return null;

    const trustLevel = crop?.farmerVerified ? (
        <span className="text-green-400 text-sm flex items-center gap-1 border border-green-500/30 bg-green-500/10 px-2 rounded-full font-bold" title="Verified Farmer">✅ Verified Farmer</span>
    ) : (
        <span className="text-red-400 text-sm flex items-center gap-1 border border-red-500/30 bg-red-500/10 px-2 rounded-full font-bold" title="Not Verified">🚨 Non-Verified Farmer</span>
    );

    const isBuyDisabled = (!address && !demoMode) || purchasingId === crop.id;

    const copyToClipboard = (text) => {
        navigator.clipboard.writeText(text);
        alert("Receiver wallet copied!");
    };

    const confirmPurchase = () => {
        setShowModal(false);
        handlePurchase(crop, purchaseQty);
    };

    const handleBuyClick = () => {
        if (isBuyDisabled) {
             alert("⚠️ Please connect your wallet to continue.");
             return;
        }
        setShowModal(true);
    };

    return (
        <>
        <div className={`bg-gray-800 p-6 rounded-xl border ${isOwner ? 'border-blue-500/50 shadow-[0_0_15px_rgba(59,130,246,0.2)]' : 'border-gray-700 hover:border-green-500'} transition-all shadow-xl group cursor-pointer relative overflow-hidden flex flex-col`}>
            {crop.quantity <= 0 && <div className="absolute inset-0 bg-black/70 flex items-center justify-center font-bold text-red-500 text-3xl rotate-[-15deg] uppercase tracking-widest z-10 backdrop-blur-sm border border-red-500/30">SOLD OUT</div>}
            
            <div className="flex justify-between items-start mb-2 relative z-0">
               <h3 className="text-xl font-semibold text-white">{crop?.name || "Unknown Product"}</h3>
               {isOwner && <span className="bg-blue-600 text-xs px-2 py-1 rounded font-bold uppercase tracking-wider">MY PRODUCT</span>}
               {!isOwner && trustLevel}
            </div>
            
            <p className="text-gray-400 mb-1">Farmer: <span className="text-blue-300 font-mono text-xs cursor-pointer hover:underline" onClick={() => copyToClipboard(crop?.farmerWallet || "")} title="Copy Address">{crop?.farmerWallet ? `${crop.farmerWallet.slice(0,6)}...${crop.farmerWallet.slice(-4)}` : "No Wallet"}</span></p>
            <p className="text-gray-400 mb-1">Location: {crop?.location || "Unknown"}</p>
            <p className="text-green-300 font-bold mb-4">Stock: {crop?.quantity || 0} kg</p>
            
            <div className="flex flex-col gap-3 mt-auto border-t border-gray-700/50 pt-4 relative z-0">
              <span className="text-3xl font-black text-green-400">${crop?.price || 0}<span className="text-lg font-medium text-gray-500">/kg</span></span>
              
              {!isOwner && crop.quantity > 0 && (
                <div className="flex gap-2 mt-2">
                   <input type="number" min="1" max={crop.quantity} disabled={purchasingId === crop.id} value={purchaseQty} onChange={e => setPurchaseQty(e.target.value)} className="w-20 bg-gray-900 border border-gray-600 rounded p-2 text-center text-sm font-bold text-white focus:border-green-500 focus:outline-none" />
                   <button 
                       disabled={isBuyDisabled} 
                       onClick={(e) => { e.stopPropagation(); handleBuyClick(); }} 
                       className={`flex-1 px-4 py-2 rounded-lg font-bold shadow-lg transition-transform active:scale-95 text-white border ${isBuyDisabled ? 'bg-gray-600 border-gray-500 opacity-50 cursor-not-allowed' : 'bg-gradient-to-r from-green-600 to-emerald-600 border-green-500/50 hover:opacity-80 cursor-pointer'}`}
                   >
                     {purchasingId === crop.id ? 'Loading...' : 'Buy Now'}
                   </button>
                </div>
              )}
              {isOwner && <span className="text-center font-bold text-blue-400 py-2 border border-blue-500/30 rounded-lg bg-blue-500/10 mt-2">Your Listing</span>}
            </div>
        </div>

        {/* SECURE PURCHASE CONFIRMATION MODAL */}
        {showModal && (
            <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-[fadeIn_0.2s_ease-out]">
                <div className="bg-gray-900 border border-blue-500/50 p-8 rounded-2xl shadow-[0_0_40px_rgba(59,130,246,0.2)] max-w-md w-full relative">
                    <button onClick={() => setShowModal(false)} className="absolute top-4 right-4 text-gray-400 hover:text-white text-xl">✕</button>
                    <h2 className="text-3xl font-black text-white mb-6">Confirm Purchase</h2>
                    
                    <div className="space-y-4 mb-8">
                        <div className="flex justify-between items-center border-b border-gray-700 pb-3">
                            <span className="text-gray-400">Product</span>
                            <span className="font-bold text-white tracking-wide">{crop?.name || "Unknown Product"}</span>
                        </div>
                        <div className="flex justify-between items-center border-b border-gray-700 pb-3">
                            <span className="text-gray-400">Order Quantity</span>
                            <span className="font-bold text-blue-400">{purchaseQty} kg</span>
                        </div>
                        <div className="flex justify-between items-center border-b border-gray-700 pb-3">
                            <span className="text-gray-400">Total Price</span>
                            <span className="font-black text-green-400 text-2xl">${(Number(crop?.price || 0) * Number(purchaseQty)).toFixed(2)}</span>
                        </div>
                        <div className="bg-black/40 p-4 rounded-xl border border-gray-800 mt-4">
                            <span className="text-gray-500 text-xs uppercase font-bold tracking-widest block mb-2">Receiver Wallet (Farmer Destination)</span>
                            <div className="flex items-center gap-2">
                                <span className="font-mono text-xs text-blue-300 break-all">{crop?.farmerWallet || "No Wallet"}</span>
                                <button onClick={() => copyToClipboard(crop?.farmerWallet || "")} className="bg-blue-600/20 hover:bg-blue-600/40 text-blue-400 p-2 rounded cursor-pointer transition-colors" title="Copy Address">📋</button>
                            </div>
                        </div>
                    </div>

                    <button onClick={confirmPurchase} className="w-full bg-gradient-to-r from-green-600 to-emerald-600 text-white font-black text-xl py-4 rounded-xl hover:shadow-[0_0_20px_rgba(34,197,94,0.4)] transition-all transform active:scale-95 cursor-pointer">
                        Sign & Execute Transaction
                    </button>
                </div>
            </div>
        )}
        </>
    );
};
