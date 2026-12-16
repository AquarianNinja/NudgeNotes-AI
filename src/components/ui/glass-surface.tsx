import { BlurView } from 'expo-blur';
import { GlassView } from 'expo-glass-effect';
import { StyleSheet, View, type ViewProps } from 'react-native';
import { useTheme } from '@/theme/theme-context';

export function GlassSurface({ style, children, ...rest }: ViewProps) {
  const { colors, glassTier } = useTheme();

  if (glassTier === 'native') {
    return (
      <GlassView style={[styles.base, style]} glassEffectStyle="regular" {...rest}>
        {children}
      </GlassView>
    );
  }

  if (glassTier === 'blur') {
    return (
      <BlurView intensity={40} tint="systemMaterial" style={[styles.base, style]} {...rest}>
        {children}
      </BlurView>
    );
  }

  return (
    <View
      style={[
        styles.base,
        styles.solid,
        { backgroundColor: colors.bgElevated, borderColor: colors.borderSubtle },
        style,
      ]}
      {...rest}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    overflow: 'hidden',
    borderRadius: 20,
  },
  solid: {
    borderWidth: StyleSheet.hairlineWidth,
  },
});
