import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createDrawerNavigator } from '@react-navigation/drawer';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { NavigationContainer, DefaultTheme, DarkTheme } from '@react-navigation/native';
import { ActivityIndicator, View } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

import LoginScreen from '../screens/LoginScreen';
import ChatListScreen from '../screens/ChatListScreen';
import ChatScreen from '../screens/ChatScreen';
import CallsScreen from '../screens/CallsScreen';
import ProfileScreen from '../screens/ProfileScreen';
import EditProfileScreen from '../screens/EditProfileScreen';
import CustomDrawerContent from './CustomDrawerContent';

import { useAuth } from '../context/AuthContext';
import { useTheme } from '../theme/Theme';

const Stack = createNativeStackNavigator();
const Drawer = createDrawerNavigator();
const Tab = createBottomTabNavigator();

const TabNavigator = () => {
    const { colors } = useTheme();
    return (
        <Tab.Navigator
            screenOptions={({ route }) => ({
                headerShown: false,
                tabBarIcon: ({ color, size }) => {
                    let iconName = '';
                    if (route.name === 'Chats') iconName = 'message-text';
                    else if (route.name === 'Calls') iconName = 'phone';
                    return <Icon name={iconName} size={size} color={color} />;
                },
                tabBarActiveTintColor: colors.primary,
                tabBarInactiveTintColor: colors.textSecondary,
                tabBarStyle: { backgroundColor: colors.background, borderTopColor: colors.border },
            })}
        >
            <Tab.Screen name="Chats" component={ChatListScreen} />
            <Tab.Screen name="Calls" component={CallsScreen} />
        </Tab.Navigator>
    );
};

const DrawerNavigator = () => {
    const { colors } = useTheme();
    return (
        <Drawer.Navigator
            drawerContent={(props) => <CustomDrawerContent {...props} />}
            screenOptions={{
                headerStyle: { backgroundColor: colors.headerBackground },
                headerTintColor: colors.text,
                drawerActiveTintColor: colors.primary,
                drawerInactiveTintColor: colors.textSecondary,
                drawerStyle: { backgroundColor: colors.background },
            }}
        >
            <Drawer.Screen 
                name="Home" 
                component={TabNavigator} 
                options={{ 
                    title: 'Messages',
                    drawerIcon: ({ color, size }) => <Icon name="home" size={size} color={color} />
                }} 
            />
            <Drawer.Screen 
                name="Profile" 
                component={ProfileScreen} 
                options={{ 
                    drawerIcon: ({ color, size }) => <Icon name="account" size={size} color={color} />
                }}
            />
        </Drawer.Navigator>
    );
};

const AppNavigator = () => {
  const { user, isLoading } = useAuth();
  const { colors, isDark } = useTheme();

  const NavigationTheme = {
      ...(isDark ? DarkTheme : DefaultTheme),
      colors: {
          ...(isDark ? DarkTheme.colors : DefaultTheme.colors),
          background: colors.background,
          card: colors.headerBackground,
          text: colors.text,
          border: colors.border,
      }
  };

  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background }}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <NavigationContainer theme={NavigationTheme}>
      <Stack.Navigator
        screenOptions={{
             headerStyle: { backgroundColor: colors.headerBackground },
             headerTintColor: colors.text,
             headerTitleStyle: { fontWeight: 'bold' },
        }}
      >
        {!user ? (
          <Stack.Screen 
            name="Login" 
            component={LoginScreen} 
            options={{ headerShown: false }} 
          />
        ) : (
          <>
            <Stack.Screen 
              name="Main" 
              component={DrawerNavigator} 
              options={{ headerShown: false }}
            />
            <Stack.Screen 
              name="Chat" 
              component={ChatScreen}
            />
            <Stack.Screen 
              name="EditProfile" 
              component={EditProfileScreen}
              options={{ title: 'Edit Profile' }}
            />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
};

export default AppNavigator;
