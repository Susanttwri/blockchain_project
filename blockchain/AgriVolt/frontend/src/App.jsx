import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, Navigate, useNavigate, Outlet, useOutletContext } from 'react-router-dom';

// AUTH
import { useAuth } from './contexts/AuthContext';
import AuthGate from './components/AuthGate';
import ProtectedRoute from './components/ProtectedRoute';

// PAGES
import LoginPage from './pages/LoginPage';
import SignupPage from './pages/SignupPage';

// SERVICES & UTILS
import { connectWalletService, getAvailableProviders, DEMO_MODE } from './utils/wallet';
import { updateDoc, doc } from 'firebase/firestore';
import { db } from './firebase';

// COMPONENTS
import { FarmerDashboard } from './components/FarmerDashboard';
import { ConsumerDashboard } from './components/ConsumerDashboard';
import { ValidatorPanel } from './components/ValidatorPanel';

/**
 * RootRedirect — handles "/" by redirecting based on auth status and role
 */
const RootRedirect = () => {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  
  switch (user.role) {
    case 'farmer': return <Navigate to="/farmer-dashboard" replace />;
    case 'consumer': 
    case 'buyer': return <Navigate to="/consumer-dashboard" replace />;
    case 'validator': 
    case 'verifier': return <Navigate to="/validator" replace />;
    default: return <Navigate to="/login" replace />;
  }
};

/**
 * AppLayout — authenticated layout with nav + wallet. Renders child routes via <Outlet />.
 */
const AppLayout = () => {
  const { user, logout, updateUser } = useAuth();
  const navigate = useNavigate();
  const [walletAddress, setWalletAddress] = useState('');
  const [balance, setBalance] = useState('0');
  const [showWalletModal, setShowWalletModal] = useState(false);
  const [availableProviders, setAvailableProviders] = useState([]);
  const [toast, setToast] = useState('');

  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(''), 5000); };

  const syncWalletToDB = async (uid, address) => {
    try { await updateDoc(doc(db, "users", uid), { walletAddress: address }); } catch(err) {/* ignore */}
  };

  const reconnectWallet = async (storedIndex) => {
    try {
      const providers = getAvailableProviders();
      if (providers[storedIndex]) {
        const { account, balance: bal } = await connectWalletService(providers[storedIndex].provider);
        setWalletAddress(account);
        setBalance(bal);
      }
    } catch (e) {
      console.error("Auto reconnect failed", e);
      localStorage.removeItem('agrivolt_provider_idx');
    }
  };

  useEffect(() => {
    if (user) {
      const storedIdx = localStorage.getItem('agrivolt_provider_idx');
      if (storedIdx !== null) {
        reconnectWallet(parseInt(storedIdx, 10));
      } else if (DEMO_MODE && user.walletAddress) {
        setWalletAddress(user.walletAddress);
        setBalance("10.0");
      }
    }
  }, [user]);

  const openWalletSelection = () => {
    if (!user) return showToast("⚠️ Login required.");
    const providers = getAvailableProviders();
    setAvailableProviders(providers);
    if (providers.length === 0 && !DEMO_MODE) return showToast("⚠️ No Web3 Wallet Detected.");
    setShowWalletModal(true);
  };

  const selectAndConnectWallet = async (providerObj, index) => {
    setShowWalletModal(false);
    try {
      const { account, balance: bal } = await connectWalletService(providerObj);
      setWalletAddress(account);
      setBalance(bal);
      localStorage.setItem('agrivolt_provider_idx', index.toString());
      if (user && user.id) await syncWalletToDB(user.id, account);
      showToast("✅ Wallet connected securely.");
    } catch (err) {
      showToast(err.message || "❌ Wallet Connection Failed");
    }
  };

  const handleLogout = async () => {
    await logout();
    setWalletAddress('');
    setBalance('0');
    navigate('/login', { replace: true });
  };

  // Redirect to login if not authenticated
  if (!user) return <Navigate to="/login" replace />;

  return (
    <div className="min-h-screen bg-gray-900 text-white font-sans relative">
      {toast && (
        <div className="fixed top-24 left-1/2 -translate-x-1/2 z-[200] bg-gray-900 border border-blue-500 text-white font-bold p-4 rounded-xl shadow-[0_0_20px_rgba(59,130,246,0.5)] transition-all">
          {toast}
        </div>
      )}

      <nav className="flex items-center justify-between p-6 bg-gray-800 border-b border-gray-700 shadow-lg sticky top-0 z-50">
        <Link to="/" className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-green-400 to-blue-500">
          AgriVolt Chain 🌱
        </Link>
        <div className="flex gap-6 items-center flex-wrap">
          {user?.role === 'farmer' && (
            <Link to="/farmer-dashboard" className="text-green-400 font-bold border-b-2 border-green-500 hover:text-green-300">🌾 Farmer Dashboard</Link>
          )}
          {(user?.role === 'consumer' || user?.role === 'buyer') && (
            <Link to="/consumer-dashboard" className="text-blue-400 font-bold border-b-2 border-blue-500 hover:text-blue-300">🛒 Marketplace & QR</Link>
          )}
          {(user?.role === 'validator' || user?.role === 'verifier') && (
            <Link to="/validator" className="text-yellow-400 font-bold border-b-2 border-yellow-500 hover:text-yellow-300">🔐 Verifier Node</Link>
          )}

          {walletAddress ? (
            <div className="flex items-center gap-3">
              <div className="bg-gray-800 px-4 py-2 rounded-full border border-green-500/50 flex flex-col md:flex-row items-center gap-3 shadow-[0_0_10px_rgba(34,197,94,0.1)]">
                <span className="text-xs text-green-400 font-bold uppercase tracking-wider hidden md:block">Connected:</span>
                <span className="text-sm bg-gray-900 px-3 py-1.5 rounded-full text-gray-300 font-mono font-bold border border-gray-700">
                  {walletAddress.slice(0, 6)}...{walletAddress.slice(-4)}
                </span>
              </div>
              <button onClick={handleLogout} className="bg-red-500/10 text-red-400 border border-red-500/50 hover:bg-red-500 hover:text-white px-5 py-2 rounded-full text-sm font-bold transition-all cursor-pointer">Disconnect</button>
            </div>
          ) : (
            <div className="flex gap-3 items-center">
              <button onClick={openWalletSelection} className="bg-gradient-to-r from-green-500 to-emerald-600 px-6 py-2 rounded-lg font-bold hover:opacity-90 shadow-[0_0_15px_rgba(34,197,94,0.3)] flex items-center gap-2 cursor-pointer">
                <span className="text-xl">🦊</span> Connect Wallet
              </button>
              <button onClick={handleLogout} className="text-red-400 text-sm ml-2 hover:underline cursor-pointer">Logout</button>
            </div>
          )}
        </div>
      </nav>

      <main className="container mx-auto p-6">
        <Outlet context={{ walletAddress, balance, setBalance }} />
      </main>

      {showWalletModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-[fadeIn_0.2s_ease-out]">
          <div className="bg-gray-900 border border-blue-500/50 p-8 rounded-2xl shadow-[0_0_40px_rgba(59,130,246,0.2)] max-w-sm w-full relative">
            <button onClick={() => setShowWalletModal(false)} className="absolute top-4 right-4 text-gray-400 hover:text-white text-xl cursor-pointer">✕</button>
            <h2 className="text-2xl font-black text-white mb-6 text-center">Select Provider</h2>
            <div className="flex flex-col gap-4">
              {availableProviders.map((prov, i) => (
                <button key={i} onClick={() => selectAndConnectWallet(prov.provider, i)} className="bg-gray-800 border border-gray-700 hover:border-blue-500 hover:bg-gray-700 text-white font-bold p-4 rounded-xl flex items-center justify-between transition-all cursor-pointer">
                  <span>{prov.name}</span>
                  <span className="text-xl">🦊</span>
                </button>
              ))}
              {availableProviders.length === 0 && DEMO_MODE && (
                <button onClick={() => selectAndConnectWallet(null, 99)} className="bg-purple-900/50 border border-purple-500 hover:bg-purple-800 text-white font-bold p-4 rounded-xl flex items-center justify-between transition-all cursor-pointer">
                  <span>Demo Simulation Wallet</span>
                  <span className="text-xl">🧪</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

/* ─── Dashboard wrappers that read wallet context from AppLayout ─── */
const FarmerDashboardPage = () => {
  const { user, updateUser } = useAuth();
  const { walletAddress } = useOutletContext() || {};
  return (
    <FarmerDashboard 
      address={walletAddress} 
      user={user} 
      onVerify={(score, status) => updateUser({ verificationScore: score, verificationStatus: status })} 
    />
  );
};

const ConsumerDashboardPage = () => {
  const { user } = useAuth();
  const { walletAddress, setBalance } = useOutletContext() || {};
  return <ConsumerDashboard address={walletAddress} user={user} setBalance={setBalance} />;
};

const ValidatorPanelPage = () => {
  const { user } = useAuth();
  return <ValidatorPanel user={user} />;
};

/* ─── App Root ─── */
export const App = () => {
  return (
    <Router>
      <AuthGate>
        <Routes>
          {/* Public Routes */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/signup" element={<SignupPage />} />
          <Route path="/auth" element={<Navigate to="/login" replace />} />
          
          {/* Smart root redirect */}
          <Route path="/" element={<RootRedirect />} />

          {/* Protected Routes — inside AppLayout (nav + wallet) */}
          <Route element={<AppLayout />}>
            <Route path="/farmer-dashboard" element={
              <ProtectedRoute allowedRoles={['farmer']}>
                <FarmerDashboardPage />
              </ProtectedRoute>
            } />
            <Route path="/consumer-dashboard" element={
              <ProtectedRoute allowedRoles={['consumer', 'buyer']}>
                <ConsumerDashboardPage />
              </ProtectedRoute>
            } />
            <Route path="/validator" element={
              <ProtectedRoute allowedRoles={['validator', 'verifier']}>
                <ValidatorPanelPage />
              </ProtectedRoute>
            } />
          </Route>

          {/* Catch-all → login */}
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </AuthGate>
    </Router>
  );
};

export default App;
