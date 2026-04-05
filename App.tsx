import React from 'react';
import { StatusBar } from 'react-native';
import { BluetoothProvider } from './src/context/BluetoothContext';
import { WifiGroupProvider } from './src/context/WifiGroupContext';
import { ThemeProvider, useTheme } from './src/context/ThemeContext';
import AppNavigator from './src/navigation/AppNavigator';

function AppContent(): React.JSX.Element {
  const { isDark, theme } = useTheme();

  return (
    <>
      <StatusBar
        barStyle={isDark ? 'light-content' : 'dark-content'}
        backgroundColor={theme.background}
      />
      <AppNavigator />
    </>
  );
}

export default function App(): React.JSX.Element {
  return (
    <ThemeProvider>
      <BluetoothProvider>
        <WifiGroupProvider>
          <AppContent />
        </WifiGroupProvider>
      </BluetoothProvider>
    </ThemeProvider>
  );
}

