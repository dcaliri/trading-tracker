import React, { useEffect, useState } from 'react';
import Constants from 'expo-constants';
import { AppRegistry, Text, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';

import LockScreen from './src/screens/LockScreen';
import DashboardScreen from './src/screens/DashboardScreen';
import OpenPositionsScreen from './src/screens/OpenPositionsScreen';
import TradesScreen from './src/screens/TradesScreen';
import GoalsScreen from './src/screens/GoalsScreen';

if (Constants.expoConfig) {
  (globalThis as any).expoConfig = Constants.expoConfig;
}

const Tab = createBottomTabNavigator();

function TabBarIcon({ name, color }: { name: string; color: string }) {
  return (
    <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: color, opacity: 0.2 }} />
  );
}

export default function App() {
  const [unlocked, setUnlocked] = useState(false);

  useEffect(() => {
    if (Constants.expoConfig) {
      (globalThis as any).expoConfig = Constants.expoConfig;
    }
  }, []);

  if (!unlocked) {
    return <LockScreen onUnlock={() => setUnlocked(true)} />;
  }

  return (
    <NavigationContainer>
      <Tab.Navigator
        screenOptions={({ route }) => ({
          headerShown: false,
          tabBarStyle: { backgroundColor: '#ffffff', borderTopColor: '#e2e8f0' },
          tabBarActiveTintColor: '#2563eb',
          tabBarInactiveTintColor: '#64748b',
          tabBarLabel: ({ color }) => (
            <Text style={{ color, fontSize: 12, fontWeight: '700' }}>
              {route.name}
            </Text>
          ),
          tabBarIcon: ({ color }) => <TabBarIcon name={route.name} color={color} />,
        })}
      >
        <Tab.Screen name="Dashboard" component={DashboardScreen} />
        <Tab.Screen name="Open Positions" component={OpenPositionsScreen} />
        <Tab.Screen name="Trades" component={TradesScreen} />
        <Tab.Screen name="Goals" component={GoalsScreen} />
      </Tab.Navigator>
    </NavigationContainer>
  );
}

AppRegistry.registerComponent('main', () => App);
