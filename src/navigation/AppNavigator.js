import React, { useContext, useEffect, useRef } from 'react';
import { createNavigationContainerRef, DefaultTheme, NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useWindowDimensions } from 'react-native';
import { Feather } from '@expo/vector-icons';
import * as Notifications from 'expo-notifications';
import { logger } from '../utils/logger';

import { colors } from '../theme/colors';
import { UserContext } from '../context/UserContext';
import { Screen, LoadingState } from '../components';

import LoginScreen from '../screens/LoginScreen';
import RegisterScreen from '../screens/RegisterScreen';
import DietaryPreferencesScreen from '../screens/DietaryPreferencesScreen';
import AllergiesScreen from '../screens/AllergiesScreen';
import HomeScreen from '../screens/HomeScreen';
import PlanScreen from '../screens/PlanScreen';
import FavoritesScreen from '../screens/FavoritesScreen';
import ProfileScreen from '../screens/ProfileScreen';
import RecipeDetailScreen from '../screens/RecipeDetailScreen';
import HistoryScreen from '../screens/HistoryScreen';
import PreparationRecordScreen from '../screens/PreparationRecordScreen';
import SettingsScreen from '../screens/SettingsScreen';
import DiagnosticsScreen from '../screens/DiagnosticsScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();
export const navigationRef = createNavigationContainerRef();
const navigationTheme = {
    ...DefaultTheme,
    colors: { ...DefaultTheme.colors, background: colors.background },
};

const TABS = [
    { name: 'HomeTab', component: HomeScreen, label: 'Inicio', icon: 'home' },
    { name: 'PlanTab', component: PlanScreen, label: 'Plan', icon: 'calendar' },
    { name: 'FavoritesTab', component: FavoritesScreen, label: 'Favoritos', icon: 'heart' },
    { name: 'ProfileTab', component: ProfileScreen, label: 'Perfil', icon: 'user' },
];

function MainTabs() {
    const { width } = useWindowDimensions();
    const wideLayout = width >= 700;
    return (
        <Tab.Navigator
            screenOptions={{
                headerShown: false,
                tabBarStyle: {
                    backgroundColor: colors.background,
                    borderTopColor: colors.border,
                    height: 60,
                    paddingBottom: 8,
                    paddingTop: 6,
                    ...(wideLayout ? { width: '100%', maxWidth: 680, alignSelf: 'center' } : {}),
                },
                tabBarActiveTintColor: colors.primary,
                tabBarInactiveTintColor: colors.text,
                tabBarLabelStyle: { fontSize: 10, fontWeight: '700' },
            }}
        >
            {TABS.map((tab) => (
                <Tab.Screen
                    key={tab.name}
                    name={tab.name}
                    component={tab.component}
                    options={{
                        tabBarLabel: tab.label,
                        tabBarIcon: ({ color }) => <Feather name={tab.icon} size={20} color={color} />,
                    }}
                />
            ))}
        </Tab.Navigator>
    );
}

export default function AppNavigator() {
    const { isHydrated, userEmail } = useContext(UserContext);
    const checkedInitialResponse = useRef(false);
    const handledResponseIds = useRef(new Set());

    useEffect(() => {
        if (!isHydrated) return undefined;
        const shouldCheckInitialResponse = !checkedInitialResponse.current;
        checkedInitialResponse.current = true;
        if (!userEmail) return undefined;

        const handleNotificationResponse = (response) => {
            if (!userEmail || !navigationRef.isReady()) return;
            const identifier = response?.notification?.request?.identifier;
            if (identifier && handledResponseIds.current.has(identifier)) return;
            if (identifier) handledResponseIds.current.add(identifier);

            const data = response?.notification?.request?.content?.data || {};
            const recipeId = typeof data.recipeId === 'string' ? data.recipeId : '';
            if (recipeId) navigationRef.navigate('RecipeDetail', { recipeId });
            else navigationRef.navigate('MainTabs', { screen: 'PlanTab' });
            void Notifications.clearLastNotificationResponseAsync().catch((error) => {
                logger.warn('navegacion', 'No se pudo limpiar la respuesta de notificación abierta.', error);
            });
        };

        const subscription = Notifications.addNotificationResponseReceivedListener(handleNotificationResponse);
        if (shouldCheckInitialResponse) {
            Notifications.getLastNotificationResponseAsync()
                .then((response) => { if (response) handleNotificationResponse(response); })
                .catch((error) => logger.warn('navegacion', 'No se pudo leer la notificación inicial.', error));
        }
        return () => subscription.remove();
    }, [isHydrated, userEmail]);

    // Mientras se lee la sesión guardada en el celular, mostramos una pantalla de carga
    if (!isHydrated) {
        return (
            <Screen style={{ justifyContent: 'center' }}>
                <LoadingState message="Cargando tu cuenta..." />
            </Screen>
        );
    }

    // Con sesión guardada se entra directo a la app; sin sesión, al Login
    return (
        <NavigationContainer ref={navigationRef} theme={navigationTheme}>
            <Stack.Navigator initialRouteName={userEmail ? 'MainTabs' : 'Login'} screenOptions={{ headerShown: false }}>
                <Stack.Screen name="Login" component={LoginScreen} />
                <Stack.Screen name="Register" component={RegisterScreen} />
                <Stack.Screen name="DietaryPreferences" component={DietaryPreferencesScreen} />
                <Stack.Screen name="Allergies" component={AllergiesScreen} />
                <Stack.Screen name="MainTabs" component={MainTabs} />
                <Stack.Screen name="RecipeDetail" component={RecipeDetailScreen} />
                <Stack.Screen name="History" component={HistoryScreen} />
                <Stack.Screen name="PreparationRecord" component={PreparationRecordScreen} />
                <Stack.Screen name="Settings" component={SettingsScreen} />
                <Stack.Screen name="Diagnostics" component={DiagnosticsScreen} />
            </Stack.Navigator>
        </NavigationContainer>
    );
}
