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
      <Text style={[styles.lede, { color: colors.textPrimary }]}>
        Meetings become transcripts you control.
      </Text>
      <View style={styles.points}>
        <Text style={[styles.point, { color: colors.textSecondary }]}>
          ◈ On-device: transcribe without any network. Audio never leaves your phone.
        </Text>
        <Text style={[styles.point, { color: colors.textSecondary }]}>
          ◈ Cloud: faster, speaker-labelled transcripts — only for recordings where you grant consent.
        </Text>
        <Text style={[styles.point, { color: colors.textSecondary }]}>
          ◈ Your engine, your key: choose the transcription engine and bring your own API key. Keys stay in your device credential store.
        </Text>
      </View>
      <Text style={[styles.note, { color: colors.textSecondary }]}>
        Recording starts only after you allow microphone access. Nothing records and nothing leaves
        your device in this sample build.
      </Text>
      <Button label="Get started" onPress={() => router.replace('/library')} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    gap: spacing[4],
    padding: spacing[5],
  },
  brand: { fontSize: 28, lineHeight: 34, fontWeight: '600' },
  lede: { fontSize: 17, lineHeight: 22, fontWeight: '600' },
  points: { gap: spacing[3] },
  point: { fontSize: 16, lineHeight: 24 },
  note: { fontSize: 13, lineHeight: 18 },
});
