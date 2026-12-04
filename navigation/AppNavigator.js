import React, { useEffect, useRef } from 'react';
import { StyleSheet, View, Linking } from 'react-native';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../constants/colors';
import { parseShareUrl } from '../utils/shareRoutine';

const AppTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    background: COLORS.bg,
  },
};

import HomeScreen from '../screens/HomeScreen';
import RoutineScreen from '../screens/RoutineScreen';
import WorkoutScreen from '../screens/WorkoutScreen';
import CreateRoutineScreen from '../screens/CreateRoutineScreen';
import ProgressScreen from '../screens/ProgressScreen';
import WorkoutDetailScreen from '../screens/WorkoutDetailScreen';
import RoutineProgressDetailScreen from '../screens/RoutineProgressDetailScreen';
import ReceiveRoutineScreen from '../screens/ReceiveRoutineScreen';

const Stack = createNativeStackNavigator();
const Tabs = createBottomTabNavigator();

const HEADER_STYLE = {
  headerStyle: {
    backgroundColor: COLORS.bg,
  },
  headerBackground: () => <View style={styles.headerBackground} />,
  headerTintColor: COLORS.accent,
  headerTitleStyle: { fontWeight: '900', color: COLORS.text },
  headerShadowVisible: false,
  contentStyle: { backgroundColor: COLORS.bg },
};

export default function AppNavigator() {
  const navigationRef = useRef(null);
  const pendingRoutine = useRef(null);
  const navReady = useRef(false);

  const navigateToReceive = (routine) => {
    if (navReady.current && navigationRef.current) {
      navigationRef.current.navigate('ReceiveRoutine', { routine });
    } else {
      pendingRoutine.current = routine;
    }
  };

  const handleUrl = (url) => {
    const routine = parseShareUrl(url);
    if (routine) navigateToReceive(routine);
  };

  useEffect(() => {
    Linking.getInitialURL().then((url) => { if (url) handleUrl(url); });
    const sub = Linking.addEventListener('url', ({ url }) => handleUrl(url));
    return () => sub.remove();
  }, []);

  const onNavReady = () => {
    navReady.current = true;
    if (pendingRoutine.current) {
      navigationRef.current?.navigate('ReceiveRoutine', { routine: pendingRoutine.current });
      pendingRoutine.current = null;
    }
  };

  return (
    <NavigationContainer ref={navigationRef} theme={AppTheme} onReady={onNavReady}>
      <Stack.Navigator screenOptions={HEADER_STYLE}>
        <Stack.Screen
          name="MainTabs"
          component={MainTabs}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="Routine"
          component={RoutineScreen}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="Workout"
          component={WorkoutScreen}
          options={{ headerShown: false, gestureEnabled: false, animation: 'none' }}
        />
        <Stack.Screen
          name="CreateRoutine"
          component={CreateRoutineScreen}
          options={{ title: 'Nueva Rutina' }}
        />
        <Stack.Screen
          name="WorkoutDetail"
          component={WorkoutDetailScreen}
          options={{ headerShown: false }}
        />
        <Stack.Screen name="RoutineProgressDetail" component={RoutineProgressDetailScreen} options={{ headerShown: false }} />
        <Stack.Screen name="ReceiveRoutine" component={ReceiveRoutineScreen} options={{ headerShown: false }} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

function MainTabs() {
  return (
    <Tabs.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarStyle: {
          position: 'absolute',
          left: 16,
          right: 16,
          bottom: 16,
          height: 64,
          paddingBottom: 7,
          backgroundColor: COLORS.card,
          borderTopColor: COLORS.border,
          borderTopWidth: 1,
          borderRadius: 21,
          elevation: 12,
          shadowColor: '#000000',
          shadowOffset: { width: 0, height: 5 },
          shadowOpacity: 0.28,
          shadowRadius: 14,
        },
        tabBarActiveTintColor: COLORS.accent,
        tabBarInactiveTintColor: COLORS.textMuted,
        tabBarLabelStyle: { fontWeight: '800', fontSize: 11 },
        tabBarItemStyle: { marginHorizontal: 6 },
        tabBarIcon: ({ color, size }) => <Ionicons name={route.name === 'Inicio' ? 'home-outline' : 'bar-chart-outline'} color={color} size={size} />,
      })}
    >
      <Tabs.Screen name="Inicio" component={HomeScreen} />
      <Tabs.Screen name="Progreso" component={ProgressScreen} />
    </Tabs.Navigator>
  );
}

const styles = StyleSheet.create({
  headerBackground: {
    flex: 1,
    backgroundColor: COLORS.bg,
    borderBottomWidth: 2,
    borderBottomColor: 'rgba(14,165,233,0.35)',
  },
});
