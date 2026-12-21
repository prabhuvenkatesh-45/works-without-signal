import React from 'react';
import { Pressable, StatusBar, StyleSheet, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { COLORS } from './src/constants/colors';
import { FONTS } from './src/constants/fonts';
import { useResponsiveLayout } from './src/hooks/useResponsiveLayout';
import { AddVisitScreen } from './src/screens/AddVisitScreen';
import { TodayVisitsScreen } from './src/screens/TodayVisitsScreen';

const Stack = createNativeStackNavigator();

function BackArrowButton({ onPress }) {
  return (
    <Pressable
      style={({ pressed }) => [styles.backBtn, pressed && styles.backBtnPressed]}
      onPress={onPress}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel="Go back">
      <View style={styles.chevronWrap} accessible={false}>
        <View style={styles.chevronTop} />
        <View style={styles.chevronBottom} />
      </View>
    </Pressable>
  );
}

function createAddVisitOptions({ navigation }) {
  return {
    title: 'Add Shop Visit',
    headerBackVisible: false,
    headerLeft: function AddVisitHeaderLeft() {
      return <BackArrowButton onPress={() => navigation.goBack()} />;
    },
  };
}

function AppNavigator() {
  const { typography } = useResponsiveLayout();

  return (
    <NavigationContainer>
      <Stack.Navigator
        initialRouteName="TodayVisits"
        screenOptions={{
          headerStyle: { backgroundColor: COLORS.surface },
          headerTintColor: COLORS.textPrimary,
          headerShadowVisible: false,
          headerTitleStyle: {
            fontFamily: FONTS.heading.bold,
            fontSize: typography.screenHeaderTitle,
          },
          contentStyle: { backgroundColor: COLORS.background },
        }}>
        <Stack.Screen
          name="TodayVisits"
          component={TodayVisitsScreen}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="AddVisit"
          component={AddVisitScreen}
          options={createAddVisitOptions}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />
      <AppNavigator />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  backBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: COLORS.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  backBtnPressed: {
    opacity: 0.72,
  },
  chevronWrap: {
    width: 10,
    height: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chevronTop: {
    width: 9,
    height: 2,
    borderRadius: 1,
    backgroundColor: COLORS.textPrimary,
    transform: [{ rotate: '-45deg' }, { translateY: -2 }],
  },
  chevronBottom: {
    width: 9,
    height: 2,
    borderRadius: 1,
    backgroundColor: COLORS.textPrimary,
    transform: [{ rotate: '45deg' }, { translateY: 2 }],
  },
});
