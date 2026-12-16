import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@/theme/theme-context';
import { radii, spacing } from '@/theme/tokens';

export type ListRowProps = {
  title: string;
  subtitle?: string;
  badge?: string;
  onPress?: () => void;
};

export function ListRow({ title, subtitle, badge, onPress }: ListRowProps) {
  const { colors } = useTheme();

  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      onPress={onPress}
      disabled={!onPress}
      style={({ pressed }) => [
        styles.row,
        { backgroundColor: colors.bgElevated, borderColor: colors.borderSubtle },
        pressed && { opacity: 0.7 },
      ]}
    >
      <View style={styles.textBlock}>
        <Text style={[styles.title, { color: colors.textPrimary }]} numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text style={[styles.subtitle, { color: colors.textSecondary }]} numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {badge ? (
        <View style={[styles.badge, { backgroundColor: colors.bgBase }]}>
          <Text style={[styles.badgeText, { color: colors.textSecondary }]}>{badge}</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 48,
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
    borderRadius: radii.m,
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[3],
  },
  textBlock: {
    flex: 1,
    gap: 2,
  },
  title: {
    fontSize: 16,
    lineHeight: 24,
  },
  subtitle: {
    fontSize: 13,
    lineHeight: 18,
  },
  badge: {
    borderRadius: radii.full,
    paddingHorizontal: spacing[2],
    paddingVertical: 2,
  },
  badgeText: {
    fontSize: 11,
    lineHeight: 14,
    fontWeight: '500',
  },
});
