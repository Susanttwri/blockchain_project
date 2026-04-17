import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

/**
 * ProtectedRoute — guards routes behind authentication and optional role checks.
 * 
 * @param {string[]} allowedRoles - Array of roles allowed to access this route.
 *   e.g. ['farmer'] or ['consumer', 'buyer']
 * @param {React.ReactNode} children - The protected page component.
 */
const ProtectedRoute = ({ allowedRoles, children }) => {
  const { user, authChecking } = useAuth();
  const location = useLocation();

  // Should never hit this if AuthGate is wrapping, but safety net
  if (authChecking) return null;

  // Not logged in → send to login with redirect-back info
  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname, message: 'Please log in to continue.' }} replace />;
  }

  // Role mismatch → send to login with message
  if (allowedRoles && allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
    return (
      <Navigate 
        to="/login" 
        state={{ 
          from: location.pathname, 
          message: `⚠️ Access denied. Your account role "${user.role}" does not have permission to access this area.` 
        }} 
        replace 
      />
    );
  }

  return children;
};

export default ProtectedRoute;
