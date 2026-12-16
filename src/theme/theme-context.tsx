import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { darkColors, lightColors, type SemanticColors } from './tokens';
import { resolveGlassTier, type GlassTier } from './capabilities';

export type Theme = {
  colors: SemanticColors;
  glassTier: GlassTier;
  isDark: boolean;
};

const defaultTheme: Theme = {
  colors: lightColors,
  glassTier: 'solid',
  isDark: false,
};

const ThemeContext = createContext<Theme>(defaultTheme);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const scheme = useColorScheme();
  const isDark = scheme === 'dark';
  const [glassTier, setGlassTier] = useState<GlassTier>('solid');

  useEffect(() => {
    let mounted = true;
    resolveGlassTier().then((tier) => {
      if (mounted) setGlassTier(tier);
    });
    return () => {
      mounted = false;
    };
  }, []);

  const value = useMemo<Theme>(
    () => ({ colors: isDark ? darkColors : lightColors, glassTier, isDark }),
    [isDark, glassTier],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): Theme {
  return useContext(ThemeContext);
}
