import { DarkTheme, DefaultTheme, Stack, SplashScreen, ThemeProvider as NavigationThemeProvider } from 'expo-router';
import { useEffect } from 'react';
import { ThemeProvider as AppThemeProvider, useTheme } from '@/theme/theme-context';
import { AppStoreProvider } from '@/data/mock/store';

SplashScreen.preventAutoHideAsync();

function toNavigationTheme(isDark: boolean, colors: ReturnType<typeof useTheme>['colors']) {
  const base = isDark ? DarkTheme : DefaultTheme;
  return {
    ...base,
    colors: {
      ...base.colors,
      background: colors.bgBase,
      card: colors.bgElevated,
      text: colors.textPrimary,
      primary: colors.accentDefault,
      border: colors.borderSubtle,
    },
  };
}

function Shell() {
  const { colors, isDark } = useTheme();

  useEffect(() => {
    SplashScreen.hideAsync();
  }, []);

  return (
    <NavigationThemeProvider value={toNavigationTheme(isDark, colors)}>
      <Stack>
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="library" options={{ headerShown: false }} />
        <Stack.Screen name="record" options={{ presentation: 'modal', title: 'Recording' }} />
        <Stack.Screen name="import" options={{ presentation: 'modal', title: 'Import audio' }} />
        <Stack.Screen name="engine" options={{ presentation: 'modal', title: 'Choose engine' }} />
        <Stack.Screen name="meeting/[id]" options={{ title: 'Meeting' }} />
        <Stack.Screen name="gallery" options={{ title: 'Component gallery' }} />
        <Stack.Screen name="settings/keys" options={{ title: 'API keys' }} />
        <Stack.Screen name="settings/privacy" options={{ title: 'Privacy & data' }} />
        <Stack.Screen name="settings/account" options={{ title: 'Account & backup' }} />
      </Stack>
    </NavigationThemeProvider>
  );
}

export default function RootLayout() {
  return (
    <AppThemeProvider>
      <AppStoreProvider>
        <Shell />
      </AppStoreProvider>
    </AppThemeProvider>
  );
}
