import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Home, Users, BarChart3, Receipt } from 'lucide-react-native';

// Screens
import DashboardScreen from '../screens/DashboardScreen';
import MembersScreen from '../screens/MembersScreen';
import MemberDetailScreen from '../screens/MemberDetailScreen';
import AddMemberScreen from '../screens/AddMemberScreen';
import StatisticsScreen from '../screens/StatisticsScreen';
import FeeStructureScreen from '../screens/FeeStructureScreen';
import MigrationScreen from '../screens/MigrationScreen';
import DataCheckScreen from '../screens/DataCheckScreen';

import { COLORS } from '../theme/colors';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const MainTabs = () => {
  return (
    <Tab.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: COLORS.surface },
        headerTintColor: COLORS.accent,
        headerTitleStyle: { fontWeight: 'bold' },
        tabBarStyle: { backgroundColor: COLORS.surface, borderTopColor: COLORS.border },
        tabBarActiveTintColor: COLORS.accent,
        tabBarInactiveTintColor: COLORS.textSecondary,
      }}
    >
      <Tab.Screen 
        name="Dashboard" 
        component={DashboardScreen} 
        options={{
          tabBarIcon: ({ color, size }) => <Home color={color} size={size} />
        }}
      />
      <Tab.Screen 
        name="Members" 
        component={MembersScreen} 
        options={{
          tabBarIcon: ({ color, size }) => <Users color={color} size={size} />
        }}
      />
      <Tab.Screen 
        name="Stats" 
        component={StatisticsScreen} 
        options={{
          tabBarIcon: ({ color, size }) => <BarChart3 color={color} size={size} />
        }}
      />
      <Tab.Screen 
        name="Fees" 
        component={FeeStructureScreen} 
        options={{
          tabBarIcon: ({ color, size }) => <Receipt color={color} size={size} />
        }}
      />
    </Tab.Navigator>
  );
};

export default function AppNavigator() {
  return (
    <NavigationContainer>
      <Stack.Navigator
        screenOptions={{
          headerStyle: { backgroundColor: COLORS.surface },
          headerTintColor: COLORS.accent,
          contentStyle: { backgroundColor: COLORS.background },
        }}
      >
        <Stack.Screen 
          name="MainTabs" 
          component={MainTabs} 
          options={{ headerShown: false }} 
        />
        <Stack.Screen 
          name="MemberDetail" 
          component={MemberDetailScreen} 
          options={{ title: 'Member Details' }} 
        />
        <Stack.Screen 
          name="AddMember" 
          component={AddMemberScreen} 
          options={{ title: 'Add Member' }} 
        />
        <Stack.Screen name="Migration" component={MigrationScreen} options={{ title: 'Fix Old Dates' }} />
        <Stack.Screen name="DataCheck" component={DataCheckScreen} options={{ title: 'Data Health Check' }} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
