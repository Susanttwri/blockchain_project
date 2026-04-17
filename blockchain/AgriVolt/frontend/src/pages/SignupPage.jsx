import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

const SignupPage = () => {
  const { user, signup, getDashboardPath } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('consumer');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // If already logged in, redirect to dashboard
  useEffect(() => {
    if (user) {
      navigate(getDashboardPath(user.role), { replace: true });
    }
  }, [user, navigate, getDashboardPath]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const newUser = await signup(email, password, role);
      navigate(getDashboardPath(newUser.role), { replace: true });
    } catch (err) {
      setError(err.message || 'Signup failed. Please try again.');
    }
    setLoading(false);
  };

  if (user) return null;

  return (
    <div className="min-h-screen bg-gray-900 flex items-center justify-center p-4">
      <div className="max-w-md w-full">
        {/* Brand Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-black bg-clip-text text-transparent bg-gradient-to-r from-green-400 to-blue-500 mb-2">
            AgriVolt Chain 🌱
          </h1>
          <p className="text-gray-500 text-sm">Join the decentralized agricultural network</p>
        </div>

        {error && (
          <div className="bg-red-500/10 border border-red-500/50 text-red-400 p-4 rounded-xl mb-6 text-sm font-medium text-center animate-[fadeIn_0.3s_ease-out]">
            {error}
          </div>
        )}

        {/* Signup Card */}
        <div className="bg-gray-800 p-8 rounded-2xl border border-gray-700 shadow-2xl animate-[fadeIn_0.3s_ease-out]">
          <h2 className="text-3xl font-black text-center mb-8 text-white">Create Account ✨</h2>
          
          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Role Selection */}
            <div>
              <label className="block text-gray-400 mb-2 text-sm font-medium">
                Select Role <span className="text-red-500">*</span>
              </label>
              <select 
                id="signup-role"
                value={role} 
                onChange={(e) => setRole(e.target.value)} 
                className="w-full bg-gray-900 border border-gray-700 rounded-lg p-3 text-white focus:outline-none focus:border-blue-500 uppercase tracking-wider font-bold transition-colors" 
                required
              >
                <option value="consumer">🛒 Consumer / Buyer</option>
                <option value="farmer">🌾 Farmer</option>
                <option value="verifier">🔐 Verifier</option>
              </select>
            </div>

            <div>
              <label className="block text-gray-400 mb-2 text-sm font-medium">Email Address</label>
              <input 
                id="signup-email"
                type="email" 
                placeholder="you@example.com" 
                value={email}
                onChange={(e) => setEmail(e.target.value)} 
                className="w-full bg-gray-900 border border-gray-700 rounded-lg p-3 text-white focus:outline-none focus:border-blue-500 transition-colors" 
                required 
              />
            </div>

            <div>
              <label className="block text-gray-400 mb-2 text-sm font-medium">Password</label>
              <input 
                id="signup-password"
                type="password" 
                placeholder="Min 6 characters" 
                value={password}
                onChange={(e) => setPassword(e.target.value)} 
                className="w-full bg-gray-900 border border-gray-700 rounded-lg p-3 text-white focus:outline-none focus:border-blue-500 transition-colors" 
                required 
                minLength={6}
              />
            </div>

            <button 
              id="signup-submit"
              type="submit" 
              disabled={loading} 
              className="w-full bg-gradient-to-r from-green-500 to-emerald-600 text-white py-4 rounded-xl font-bold text-lg hover:shadow-[0_0_20px_rgba(34,197,94,0.5)] transition-all disabled:opacity-50 cursor-pointer"
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <span className="animate-spin rounded-full h-5 w-5 border-t-2 border-white"></span>
                  Creating Identity...
                </span>
              ) : 'Create Identity'}
            </button>
          </form>

          <div className="text-center mt-6">
            <Link to="/login" className="text-gray-400 hover:text-white transition-colors">
              Already registered? <span className="text-blue-400 font-bold">Login</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SignupPage;
