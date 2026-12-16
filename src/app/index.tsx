import { useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { Button } from '@/components/ui/button';
import { useTheme } from '@/theme/theme-context';
import { spacing } from '@/theme/tokens';

export default function OnboardingScreen() {
  const router = useRouter();
  const { colors } = useTheme();

  return (
    <View style={[styles.container, { backgroundColor: colors.bgBase }]}>
      <Text style={[styles.brand, { color: colors.textPrimary }]}>MinuteGlass</Text>
      <Text style={[styles.lede, { color: colors.textSecondary }]}>
        Meetings become transcripts you control. On your device, your engine, your key.
      </Text>
      <Text style={[styles.note, { color: colors.textSecondary }]}>
        Full onboarding and consent flow arrive with the screen build. Nothing records and nothing
        leaves your device in this build.
      </Text>
      <Button label="Get started" onPress={() => router.replace('/library')} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing[4],
    padding: spacing[5],
  },
  brand: {
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '600',
  },
  lede: {
    fontSize: 16,
    lineHeight: 24,
    textAlign: 'center',
    maxWidth: 300,
  },
  note: {
    fontSize: 13,
    lineHeight: 18,
    textAlign: 'center',
    maxWidth: 300,
  },
});
