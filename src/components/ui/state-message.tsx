import { StyleSheet, Text, View } from 'react-native';
import { Button } from './button';
import { useTheme } from '@/theme/theme-context';
import { spacing } from '@/theme/tokens';

export type StateMessageProps = {
  icon?: string;
  title: string;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
  error?: boolean;
};

export function StateMessage({
  icon = '◎',
  title,
  message,
  actionLabel,
  onAction,
  error = false,
}: StateMessageProps) {
  const { colors } = useTheme();

  return (
    <View style={styles.container} accessibilityRole="text">
      <Text style={[styles.icon, { color: error ? colors.feedbackError : colors.textSecondary }]}>
        {icon}
      </Text>
      <Text style={[styles.title, { color: colors.textPrimary }]}>{title}</Text>
      <Text style={[styles.message, { color: colors.textSecondary }]}>{message}</Text>
      {actionLabel && onAction ? (
        <Button label={actionLabel} onPress={onAction} variant={error ? 'secondary' : 'primary'} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    gap: spacing[3],
    padding: spacing[6],
  },
  icon: {
    fontSize: 32,
    lineHeight: 38,
  },
  title: {
    fontSize: 17,
    lineHeight: 22,
    fontWeight: '600',
    textAlign: 'center',
  },
  message: {
    fontSize: 16,
    lineHeight: 24,
    textAlign: 'center',
    maxWidth: 280,
  },
});
