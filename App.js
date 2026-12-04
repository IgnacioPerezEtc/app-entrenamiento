import React from 'react';
import { useEffect } from 'react';
import { Platform } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as NavigationBar from 'expo-navigation-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import AppNavigator from './navigation/AppNavigator';

export default function App() {
  useEffect(() => {
    if (Platform.OS !== 'android') {
      return undefined;
    }

    NavigationBar.setVisibilityAsync('hidden').catch(() => {});

    const subscription = NavigationBar.addVisibilityListener(({ visibility }) => {
      if (visibility !== 'hidden') {
        NavigationBar.setVisibilityAsync('hidden').catch(() => {});
      }
    });

    return () => {
      subscription.remove();
    };
  }, []);

  return (
    <SafeAreaProvider>
      <StatusBar hidden style="light" animated />
      <AppNavigator />
    </SafeAreaProvider>
  );
}
