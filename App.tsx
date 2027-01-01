import React, { useEffect, useContext, useState, createContext } from 'react';
import {
  NavigationContainer,
  DefaultTheme,
  DarkTheme,
} from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import SplashScreen from 'react-native-splash-screen';

// Layouts
import Authlayout from './navigation/Authlayout';
import MainLayout from './navigation/Mainlayout';

// Contexts
import { ThemeProvider, ThemeContext } from './context/ThemeContext';
import { EventsProvider } from './context/Eventscontext';
import { MenuProvider } from './context/Menucontex';
import { ChoreProvider } from './context/ChoreContext';
import { MealProvider } from './context/MealContext';
import { BudgetProvider } from './context/BudgetContext';
import { FamilyProvider } from './context/FamilyContext';
import { UnreadProvider } from './context/UnreadContext';
import FamilyInvitations from './components/FamilyInvitations';
import { getAuthToken, setUnauthorizedHandler } from './services/api';
import { resolveMediaUrl } from './services/config';
import * as authService from './services/authService';

// 1. Simple Auth Context Setup
export const AuthContext = createContext<any>(null);

const mapUserToProfile = (user: authService.UserProfile) => ({
  ...user,
  name: user.name || `${user.firstname} ${user.surname}`.trim() || user.email,
  image: resolveMediaUrl(user.avatar_url),
});

const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);
  const [profile, setProfile] = useState<any>({
    name: '...',
    image: null,
  });

  const logout = async () => {
    await authService.logout();
    setIsAuthenticated(false);
    setProfile({ name: '...', image: null });
  };

  const refreshProfile = async () => {
    const user = await authService.getMe();
    setProfile(mapUserToProfile(user));
    return user;
  };

  useEffect(() => {
    setUnauthorizedHandler(() => {
      logout();
    });

    const restoreSession = async () => {
      try {
        const token = await getAuthToken();
        if (token) {
          await refreshProfile();
          setIsAuthenticated(true);
        }
      } catch {
        await authService.logout();
      } finally {
        setAuthLoading(false);
      }
    };

    restoreSession();
    return () => setUnauthorizedHandler(null);
  }, []);

  const login = async (email?: string, password?: string) => {
    if (email && password) {
      await authService.login(email, password);
      await refreshProfile();
    }
    setIsAuthenticated(true);
  };

  const updateProfile = (data: Record<string, any>) =>
    setProfile((prev: any) => ({ ...prev, ...data }));

  return (
    <AuthContext.Provider
      value={{
        isAuthenticated,
        authLoading,
        login,
        logout,
        profile,
        updateProfile,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

const RootStack = createNativeStackNavigator();

// Themes
const LightNavTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    background: '#FFFFFF',
    card: '#FFFFFF',
    text: '#0F172A',
    border: '#E2E8F9',
  },
};

const DarkNavTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: '#020617',
    card: '#020617',
    text: '#F8FAFC',
    border: '#1E293B',
  },
};

const AppNavigator = () => {
  const { theme, isDark } = useContext(ThemeContext);
  const { isAuthenticated, login } = useContext(AuthContext);

  return (
    <NavigationContainer theme={isDark ? DarkNavTheme : LightNavTheme}>
      <RootStack.Navigator
        id={undefined}
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: theme.background },
        }}
      >
        {isAuthenticated ? (
          // If logged in, only MainLayout is accessible
          <RootStack.Screen name="Main" component={MainLayout} />
        ) : (
          // If not logged in, only Authlayout is accessible
          <RootStack.Screen name="Auth">
            {props => <Authlayout {...props} onSignIn={login} />}
          </RootStack.Screen>
        )}
      </RootStack.Navigator>
    </NavigationContainer>
  );
};

const App: React.FC = () => {
  useEffect(() => {
    // Hide splash screen on mount
    SplashScreen.hide();
  }, []);

  return (
    <AuthProvider>
      <ThemeProvider>
        <FamilyProvider>
          <EventsProvider>
            <BudgetProvider>
              <MenuProvider>
                <MealProvider>
                  <ChoreProvider>
                    <UnreadProvider>
                      <AppNavigator />
                    </UnreadProvider>
                    <FamilyInvitations />
                  </ChoreProvider>
                </MealProvider>
              </MenuProvider>
            </BudgetProvider>
          </EventsProvider>
        </FamilyProvider>
      </ThemeProvider>
    </AuthProvider>
  );
};

export default App;
