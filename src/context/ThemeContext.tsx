
import React, { createContext, useContext, useEffect, useState } from 'react';

// STRICTLY LIGHT MODE - Removed Dark Mode Option per user request
type Theme = 'light';

interface ThemeContextType {
  theme: Theme;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Always force light
  const theme: Theme = 'light';

  useEffect(() => {
    // Force remove 'dark' class from html element if it exists
    const root = window.document.documentElement;
    root.classList.remove('dark');
    // Clear legacy local storage
    localStorage.removeItem('luxe-theme');
  }, []);

  const toggleTheme = () => {
    // No-op: Dark mode is disabled
    console.log("Dark mode is disabled.");
  };

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};
