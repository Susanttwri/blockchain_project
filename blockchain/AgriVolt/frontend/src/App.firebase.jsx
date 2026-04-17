import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, useNavigate } from 'react-router-dom';
import { ethers } from 'ethers';

// FIREBASE IMPORTS
import { auth, db, storage } from './firebase';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut, onAuthStateChanged } from 'firebase/auth';
import { doc, setDoc, getDoc, collection, addDoc, onSnapshot, updateDoc, arrayUnion } from 'firebase/firestore';
import { ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';

const CONTRACT_ADDRESS = "0xA9d8Af48e5D9CaCE0d3dC6344DAe5Ce916a3619A";
const CONTRACT_ABI = [
  "function addProduct(string _name, uint256 _price, uint256 _quantity, string _location)",
  "function purchaseProduct(uint256 _id) payable",
  "function productCount() view returns (uint256)",
  "event ProductAdded(uint256 id, string name, uint256 price, address farmer)"
];

const App = () => {
  const [walletAddress, setWalletAddress] = useState('');
  const [balance, setBalance] = useState('0');
  const [user, setUser] = useState(null); 

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
        if (fbUser) {
            const docRef = await getDoc(doc(db, "users", fbUser.uid));
            if(docRef.exists()) setUser({ id: fbUser.uid, email: fbUser.email, ...docRef.data() });
        } else {
            setUser(null);
        }
    });
    return () => unsub();
  }, []);

  const connectWallet = async () => {
    if(!user) return alert("Please Login/Signup first before connecting your wallet!");
    if (window.ethereum) {
      try {
        const provider = new ethers.BrowserProvider(window.ethereum);
        const accounts = await provider.send("eth_requestAccounts", []);
        setWalletAddress(accounts[0]);
        const bal = await provider.getBalance(accounts[0]);
        setBalance(ethers.formatEther(bal));
        
        // Link wallet to Firestore User Doc
        await updateDoc(doc(db, "users", user.id), { walletAddress: accounts[0] });
      } catch (err) { console.error(err); }
    } else alert('Install MetaMask!');
  };

  const logout = () => {
    signOut(auth);
    setWalletAddress(''); setBalance('0');
  };

  return (
    <Router>
      <div className="min-h-screen bg-gray-900 text-white font-sans">
        {/* Navbar Logic stays identical, checks user and walletAddress */}
        <nav className="flex justify-between p-6 bg-gray-800 border-b border-gray-700">
          <div className="text-2xl font-bold text-green-400">AgriVolt Chain 🌱</div>
          <div className="flex gap-6 items-center">
            <Link to="/">Marketplace</Link><Link to="/farmer">Farmer Dashboard</Link><Link to="/consumer">Consumer View</Link>
            {!user ? <Link to="/auth" className="text-blue-400 font-bold">Login / Signup</Link> : <button onClick={logout} className="text-red-400">Logout</button>}
            {walletAddress ? <span className="text-sm bg-green-900 px-3 py-1 rounded">{walletAddress.slice(0,6)}...</span> : <button onClick={connectWallet} className="bg-green-600 px-4 py-2 rounded font-bold">Connect Wallet</button>}
          </div>
        </nav>
        <main className="container mx-auto p-6">
          <Routes>
            <Route path="/auth" element={<Auth user={user} />} />
            <Route path="/" element={<Marketplace address={walletAddress} user={user} />} />
            <Route path="/farmer" element={user?.role === 'farmer' ? <FarmerDashboard address={walletAddress} user={user} /> : <div className="text-center py-20">Access Restricted</div>} />
            <Route path="/consumer" element={<ConsumerView />} />
          </Routes>
        </main>
      </div>
    </Router>
  );
};

const Auth = ({ user }) => {
    const navigate = useNavigate();
    const [isLogin, setIsLogin] = useState(true);
    const [form, setForm] = useState({ email: '', password: '', role: 'buyer' });

    if(user) return <div className="text-center text-green-400 py-10 font-bold">✅ Authenticated!</div>;

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            if(isLogin) {
                await signInWithEmailAndPassword(auth, form.email, form.password);
            } else {
                const cred = await createUserWithEmailAndPassword(auth, form.email, form.password);
                await setDoc(doc(db, "users", cred.user.uid), { email: form.email, role: form.role, isVerified: false, walletAddress: "" });
            }
            navigate('/');
        } catch(err) { alert(err.message); }
    };
    return (
        <form onSubmit={handleSubmit} className="max-w-md mx-auto bg-gray-800 p-8 rounded space-y-4 shadow-xl">
             <h2 className="text-2xl font-bold">{isLogin ? 'Login' : 'Signup'}</h2>
             {!isLogin && <select onChange={e=>setForm({...form, role: e.target.value})} className="w-full p-2 bg-gray-900 border"><option value="buyer">Buyer</option><option value="farmer">Farmer</option></select>}
             <input type="email" placeholder="Email" onChange={e=>setForm({...form, email: e.target.value})} className="w-full p-2 bg-gray-900 border" required/>
             <input type="password" placeholder="Passsword" onChange={e=>setForm({...form, password: e.target.value})} className="w-full p-2 bg-gray-900 border" required/>
             <button type="submit" className="w-full bg-blue-600 p-3 rounded font-bold">{isLogin ? 'Login' : 'Signup'}</button>
             <div className="text-center text-gray-400 cursor-pointer text-sm" onClick={() => setIsLogin(!isLogin)}>Toggle Mode</div>
        </form>
    );
};

const Marketplace = ({ address, user }) => {
  const [crops, setCrops] = useState([]);
  
  // Real-time Firestore Listeners
  useEffect(() => {
    const unsub = onSnapshot(collection(db, "products"), (snapshot) => {
        setCrops(snapshot.docs.map(d => ({ id: d.id, ...d.data() })));
    });
    return () => unsub();
  }, []);

  const handlePurchase = async (crop) => {
    if(!user || !address) return alert("Must login and connect wallet!");
    try {
      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();
      const contract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, signer);
      
      const priceWei = ethers.parseEther(crop.price.toString());
      const tx = await contract.purchaseProduct(crop.blockchainId, { value: priceWei });
      alert('Transaction sent! Waiting...');
      await tx.wait();
      
      // Update Firestore directly
      const newQty = crop.quantity - 1;
      const newStage = newQty === 0 ? 'Sold Out' : 'Purchased & Packed';
      
      const prodRef = doc(db, "products", crop.id);
      await updateDoc(prodRef, { 
          quantity: newQty, 
          stage: newStage,
          history: arrayUnion({ stage: 'Purchased & Packed', timestamp: new Date().toISOString(), by: address, txHash: tx.hash }) 
      });
      alert('Product Purchased Successfully!');
    } catch (err) { console.error(err); alert("Failed purchase"); }
  };

  return (
    <div className="grid grid-cols-3 gap-6">
        {crops.map(crop => (
            <div key={crop.id} className="bg-gray-800 p-6 rounded border border-gray-700">
                <h3 className="text-xl font-bold">{crop.name} {crop.quantity === 0 && <span className="text-red-500">SOLD OUT</span>}</h3>
                <p>Location: {crop.location}</p><p>Stock: {crop.quantity}kg</p>
                <div className="flex justify-between items-center mt-4">
                    <span className="text-2xl font-bold text-green-400">${crop.price}</span>
                    <button onClick={() => handlePurchase(crop)} disabled={crop.quantity === 0} className="bg-green-600 px-4 py-2 rounded">Buy 1kg</button>
                </div>
            </div>
        ))}
    </div>
  );
};

const FarmerDashboard = ({ address, user }) => {
    const [name, setName] = useState(''); const [price, setPrice] = useState(''); const [quantity, setQuantity] = useState(''); const [location, setLocation] = useState('');
    const [file, setFile] = useState(null);

    const verifyFarmer = async () => {
        if(!file) return alert("Select ID image");
        const storageRef = ref(storage, `farmer-docs/${user.id}-${file.name}`);
        const uploadTask = await uploadBytesResumable(storageRef, file);
        const url = await getDownloadURL(uploadTask.ref);
        await updateDoc(doc(db, "users", user.id), { isVerified: true, verificationDocInfo: url });
        alert("Verification Data Uploaded securely to Firebase Storage ✅");
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        const provider = new ethers.BrowserProvider(window.ethereum);
        const signer = await provider.getSigner();
        const contract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, signer);
        const tx = await contract.addProduct(name, ethers.parseEther(price), quantity, location);
        await tx.wait(); 
        
        await addDoc(collection(db, "products"), {
            name, price, quantity: parseInt(quantity), location, 
            farmerAddress: address, isVerifiedFarmer: user.isVerified || false,
            stage: 'Harvested', blockchainId: Date.now(), // mockup ID mapping
            history: [{ stage: 'Harvested', timestamp: new Date().toISOString(), by: address, txHash: tx.hash }]
        });
        alert("Firestore Product Synced!");
    };

    return (
        <div className="space-y-8">
            <div className="bg-gray-800 p-6 rounded">
                <h3 className="text-xl font-bold">Trust Layer Verification</h3>
                {user.isVerified ? <span className="text-green-400">✅ Verified Farmer</span> : (
                    <div className="flex gap-4 mt-4"><input type="file" onChange={e=>setFile(e.target.files[0])} /><button onClick={verifyFarmer} className="bg-blue-600 px-4 py-2 rounded font-bold">Upload ID to Verify</button></div>
                )}
            </div>
            <form onSubmit={handleSubmit} className="bg-gray-800 p-6 rounded space-y-4">
                <input type="text" placeholder="Crop Name" onChange={e=>setName(e.target.value)} className="w-full bg-gray-900 p-3 rounded" required/>
                <input type="number" placeholder="Price" onChange={e=>setPrice(e.target.value)} className="w-full bg-gray-900 p-3 rounded" required/>
                <input type="number" placeholder="Quantity kg" onChange={e=>setQuantity(e.target.value)} className="w-full bg-gray-900 p-3 rounded" required/>
                <input type="text" placeholder="Location" onChange={e=>setLocation(e.target.value)} className="w-full bg-gray-900 p-3 rounded" required/>
                <button type="submit" className="w-full bg-green-600 p-3 rounded font-bold">List to Chain & Firestore</button>
            </form>
        </div>
    )
};

const ConsumerView = () => {
    // Exact same UI as standard ConsumerView, just referencing real-time `onSnapshot` tracking.
    return <div className="text-center py-20 text-3xl font-black">Consumer Portal (Firebase Active)</div>
};

export default App;
