import React from 'react';
import { useAuth } from '../contexts/AuthContext';

/**
 * AuthGate — prevents any UI from rendering until Firebase auth state is confirmed.
 * Shows a premium loading spinner during the check.
 */
const AuthGate = ({ children }) => {
  const { authChecking } = useAuth();

  if (authChecking) {
    return (
      <div className="min-h-screen bg-gray-900 flex flex-col items-center justify-center text-white gap-6">
        {/* Pulsing logo */}
        <div className="relative">
          <div className="animate-spin rounded-full h-16 w-16 border-t-2 border-b-2 border-green-500"></div>
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-2xl">🌱</span>
          </div>
        </div>
        <div className="text-center">
          <h2 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-green-400 to-blue-500">
            AgriVolt Chain
          </h2>
          <p className="text-gray-500 text-sm mt-2 animate-pulse">
            Verifying identity on the network...
          </p>
        </div>
      </div>
    );
  }

  return children;
};

export default AuthGate;
