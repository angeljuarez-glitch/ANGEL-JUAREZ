
import React, { createContext, useContext } from 'react';

// Simplified AuthContext for Local Mode (No-op)
interface AuthContextType {
  user: any | null;
  loading: boolean;
  signInWithGoogle: () => Promise<any | undefined>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return (
    <AuthContext.Provider value={{ user: null, loading: false, signInWithGoogle: async () => {}, logout: async () => {} }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  // Return dummy hook to prevent crashes if still imported
  return { user: null, loading: false, signInWithGoogle: async () => {}, logout: async () => {} };
};
