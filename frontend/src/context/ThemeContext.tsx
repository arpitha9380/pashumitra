import React, { createContext, useContext } from 'react';

interface ThemeContextType {
  primaryColor: string;
}

const ThemeContext = createContext<ThemeContextType>({ primaryColor: '#15803D' });

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return (
    <ThemeContext.Provider value={{ primaryColor: '#15803D' }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => useContext(ThemeContext);
