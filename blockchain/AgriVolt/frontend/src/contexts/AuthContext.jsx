import React, { createContext, useContext, useState, useEffect } from 'react';
import { auth, db } from '../firebase';
import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signOut as firebaseSignOut, 
  onAuthStateChanged 
} from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';
import { fetchUserProfile } from '../services/userService';

const AuthContext = createContext(null);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [authChecking, setAuthChecking] = useState(true);

  // Core auth state listener — single source of truth
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      if (fbUser) {
        try {
          const profile = await fetchUserProfile(fbUser.uid);
          if (profile) {
            setUser({ id: fbUser.uid, email: fbUser.email, ...profile });
          } else {
            // User exists in Auth but not in Firestore — treat as logged out
            setUser(null);
          }
        } catch (err) {
          console.error('Error fetching user profile:', err);
          setUser(null);
        }
      } else {
        setUser(null);
      }
      setAuthChecking(false);
    });
    return () => unsub();
  }, []);

  const login = async (email, password) => {
    const cred = await signInWithEmailAndPassword(auth, email, password);
    const profile = await fetchUserProfile(cred.user.uid);
    if (profile) {
      const fullUser = { id: cred.user.uid, email: cred.user.email, ...profile };
      setUser(fullUser);
      return fullUser;
    }
    throw new Error('User profile not found. Please contact support.');
  };

  const signup = async (email, password, role) => {
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    const newProfile = {
      email,
      role,
      verificationStatus: 'unverified',
      verificationScore: 30,
      walletAddress: '',
      createdAt: new Date().toISOString(),
    };
    await setDoc(doc(db, 'users', cred.user.uid), newProfile);
    const fullUser = { id: cred.user.uid, ...newProfile };
    setUser(fullUser);
    return fullUser;
  };

  const logout = async () => {
    await firebaseSignOut(auth);
    setUser(null);
    // Clear all app-specific localStorage
    localStorage.removeItem('agrivolt_provider_idx');
    localStorage.removeItem('agrivolt_wallet');
    localStorage.removeItem('agrivolt_user');
  };

  const updateUser = (updates) => {
    setUser(prev => prev ? { ...prev, ...updates } : null);
  };

  /**
   * Returns the correct dashboard path for a given user role.
   */
  const getDashboardPath = (role) => {
    switch (role) {
      case 'farmer': return '/farmer-dashboard';
      case 'consumer': 
      case 'buyer': return '/consumer-dashboard';
      case 'validator': 
      case 'verifier': return '/validator';
      default: return '/login';
    }
  };

  const value = {
    user,
    authChecking,
    login,
    signup,
    logout,
    updateUser,
    getDashboardPath,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export default AuthContext;
