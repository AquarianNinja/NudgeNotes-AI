import { useEffect, useState } from 'react';
import { AccessibilityInfo, StyleSheet, View } from 'react-native';
import { useTheme } from '@/theme/theme-context';
import { spacing } from '@/theme/tokens';

const BAR_COUNT = 7;

export function LevelMeter() {
  const { colors } = useTheme();
  const [levels, setLevels] = useState<number[]>(() => Array.from({ length: BAR_COUNT }, () => 0.3));
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion);
  }, []);

  useEffect(() => {
    if (reduceMotion) return;
    const timer = setInterval(() => {
      setLevels(Array.from({ length: BAR_COUNT }, (_, i) => 0.2 + Math.abs(Math.sin(Date.now() / 300 + i)) * 0.7));
    }, 200);
    return () => clearInterval(timer);
  }, [reduceMotion]);

  return (
    <View
      accessibilityLabel="Input level meter"
      accessibilityValue={{ text: reduceMotion ? 'Input level active' : 'Input level animating' }}
      style={styles.row}
    >
      {levels.map((level, index) => (
        <View
          key={index}
          style={[
            styles.bar,
            {
              height: reduceMotion ? 8 : 8 + level * 28,
              backgroundColor: colors.recordActive,
              opacity: 0.4 + (level ?? 0.3) * 0.6,
            },
          ]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing[1],
    height: 40,
  },
  bar: {
    width: 6,
    borderRadius: 3,
  },
});
