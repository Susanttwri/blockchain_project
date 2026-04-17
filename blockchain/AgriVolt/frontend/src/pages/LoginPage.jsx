import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

const LoginPage = () => {
  const { user, login, getDashboardPath } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // If already logged in, redirect to dashboard
  useEffect(() => {
    if (user) {
      navigate(getDashboardPath(user.role), { replace: true });
    }
  }, [user, navigate, getDashboardPath]);

  // Show redirect message if coming from a protected route
  const redirectMessage = location.state?.message || '';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const loggedInUser = await login(email, password);
      const destination = location.state?.from || getDashboardPath(loggedInUser.role);
      navigate(destination, { replace: true });
    } catch (err) {
      setError(err.message || 'Login failed. Please check your credentials.');
    }
    setLoading(false);
  };

  // Don't render form if already authenticated (prevents flash)
  if (user) return null;

  return (
    <div className="min-h-screen bg-gray-900 flex items-center justify-center p-4">
      <div className="max-w-md w-full">
        {/* Brand Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-black bg-clip-text text-transparent bg-gradient-to-r from-green-400 to-blue-500 mb-2">
            AgriVolt Chain 🌱
          </h1>
          <p className="text-gray-500 text-sm">Blockchain-Powered Agricultural Supply Chain</p>
        </div>

        {/* Alert Messages */}
        {redirectMessage && (
          <div className="bg-yellow-500/10 border border-yellow-500/50 text-yellow-400 p-4 rounded-xl mb-6 text-sm font-medium text-center animate-[fadeIn_0.3s_ease-out]">
            {redirectMessage}
          </div>
        )}
        {error && (
          <div className="bg-red-500/10 border border-red-500/50 text-red-400 p-4 rounded-xl mb-6 text-sm font-medium text-center animate-[fadeIn_0.3s_ease-out]">
            {error}
          </div>
        )}

        {/* Login Card */}
        <div className="bg-gray-800 p-8 rounded-2xl border border-gray-700 shadow-2xl animate-[fadeIn_0.3s_ease-out]">
          <h2 className="text-3xl font-black text-center mb-8 text-white">Login to Network ⚡</h2>
          
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-gray-400 mb-2 text-sm font-medium">Email Address</label>
              <input 
                id="login-email"
                type="email" 
                placeholder="you@example.com" 
                value={email}
                onChange={(e) => setEmail(e.target.value)} 
                className="w-full bg-gray-900 border border-gray-700 rounded-lg p-3 text-white focus:outline-none focus:border-blue-500 transition-colors" 
                required 
                autoFocus
              />
            </div>
            <div>
              <label className="block text-gray-400 mb-2 text-sm font-medium">Password</label>
              <input 
                id="login-password"
                type="password" 
                placeholder="••••••••" 
                value={password}
                onChange={(e) => setPassword(e.target.value)} 
                className="w-full bg-gray-900 border border-gray-700 rounded-lg p-3 text-white focus:outline-none focus:border-blue-500 transition-colors" 
                required 
              />
            </div>
            <button 
              id="login-submit"
              type="submit" 
              disabled={loading} 
              className="w-full bg-gradient-to-r from-blue-500 to-indigo-600 text-white py-4 rounded-xl font-bold text-lg hover:shadow-[0_0_20px_rgba(59,130,246,0.5)] transition-all disabled:opacity-50 cursor-pointer"
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <span className="animate-spin rounded-full h-5 w-5 border-t-2 border-white"></span>
                  Authenticating...
                </span>
              ) : 'Secure Login'}
            </button>
          </form>

          <div className="text-center mt-6">
            <Link to="/signup" className="text-gray-400 hover:text-white transition-colors">
              New user? <span className="text-blue-400 font-bold">Create Account</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
