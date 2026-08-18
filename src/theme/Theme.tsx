import React, { createContext, useContext, useState, useEffect } from 'react';
import { useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const Colors = {
  light: {
    background: '#ffffff',
    backgroundSecondary: '#f5f5f5',
    text: '#000000',
    textSecondary: '#888888',
    border: '#eeeeee',
    primary: '#007AFF',
    bubbleSelf: '#007AFF',
    bubbleOther: '#E5E5EA',
    bubbleTextSelf: '#ffffff',
    bubbleTextOther: '#000000',
    inputBackground: '#f0f0f0',
    inputBorder: '#cccccc',
    statusTick: '#999999',
    headerBackground: '#ffffff',
  },
  dark: {
    background: '#000000',
    backgroundSecondary: '#1c1c1e',
    text: '#ffffff',
    textSecondary: '#8e8e93',
    border: '#2c2c2e',
    primary: '#0A84FF',
    bubbleSelf: '#0A84FF',
    bubbleOther: '#262628',
    bubbleTextSelf: '#ffffff',
    bubbleTextOther: '#ffffff',
    inputBackground: '#1c1c1e',
    inputBorder: '#3a3a3c',
    statusTick: '#8e8e93',
    headerBackground: '#000000',
  },
};

type ThemeType = 'light' | 'dark';

interface ThemeContextType {
  theme: ThemeType;
  colors: typeof Colors.light;
  isDark: boolean;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const systemScheme = useColorScheme();
  const [theme, setTheme] = useState<ThemeType>(systemScheme === 'dark' ? 'dark' : 'light');

  useEffect(() => {
    loadTheme();
  }, []);

  const loadTheme = async () => {
    try {
      const savedTheme = await AsyncStorage.getItem('theme');
      if (savedTheme === 'light' || savedTheme === 'dark') {
        setTheme(savedTheme);
      }
    } catch (e) {
      console.log('Failed to load theme');
    }
  };

  const toggleTheme = async () => {
    const newTheme = theme === 'light' ? 'dark' : 'light';
    setTheme(newTheme);
    await AsyncStorage.setItem('theme', newTheme);
  };

  const isDark = theme === 'dark';
  const colors = isDark ? Colors.dark : Colors.light;

  return (
    <ThemeContext.Provider value={{ theme, colors, isDark, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};
