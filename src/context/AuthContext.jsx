import React, { createContext, useContext, useState } from 'react';
import { initialUserData } from '../data/initialData';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState({
    ...initialUserData,
    email: 'trader@example.com',
    username: 'Trader',
    avatar_url: null
  });

  const updateUser = (updates) => {
    setUser(prev => ({ ...prev, ...updates }));
  };

  return (
    <AuthContext.Provider value={{
      user,
      isAuthenticated: true,
      isAdmin: true,
      isHubUser: false,
      loading: false,
      error: null,
      login: async () => ({ success: true }),
      logout: () => {},
      updateUser
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
