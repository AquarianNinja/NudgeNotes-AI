import { useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput } from 'react-native';
import { BottomSheet } from '@/components/ui/bottom-sheet';
import { Button } from '@/components/ui/button';
import { useAppStore } from '@/data/mock/store';
import { useTheme } from '@/theme/theme-context';
import { spacing } from '@/theme/tokens';

export default function AccountScreen() {
  const { colors } = useTheme();
  const { signedIn, signIn } = useAppStore();
  const [deleteVisible, setDeleteVisible] = useState(false);
  const [confirmText, setConfirmText] = useState('');

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.bgBase }]} contentContainerStyle={styles.content}>
      <Text style={[styles.heading, { color: colors.textPrimary }]}>Account & backup</Text>
      {signedIn ? (
        <>
          <Text style={[styles.body, { color: colors.textSecondary }]}>
            Signed in. Transcripts and settings back up to your account; audio files stay on this
            device. Sample build: sign-in is simulated.
          </Text>
          <Button label="Delete account" variant="destructive" onPress={() => setDeleteVisible(true)} />
        </>
      ) : (
        <>
          <Text style={[styles.body, { color: colors.textSecondary }]}>
            An account is optional. Without one, everything stays on this device. With one,
            transcripts and settings back up for restore. Sample build: sign-in is simulated.
          </Text>
          <Button label="Sign in (sample)" onPress={signIn} />
        </>
      )}

      <BottomSheet visible={deleteVisible} title="Delete account" onClose={() => setDeleteVisible(false)}>
        <Text style={[styles.body, { color: colors.textSecondary }]}>
          This deletes your account, backup rows and auth identity. Device data stays on this phone.
          Type DELETE to confirm.
        </Text>
        <TextInput
          accessibilityLabel="Type DELETE to confirm"
          value={confirmText}
          onChangeText={setConfirmText}
          placeholder="DELETE"
          placeholderTextColor={colors.textDisabled}
          style={[styles.input, { borderColor: colors.borderSubtle, color: colors.textPrimary }]}
        />
        <Button
          label="Delete account"
          variant="destructive"
          disabled={confirmText !== 'DELETE'}
          onPress={() => setDeleteVisible(false)}
        />
      </BottomSheet>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: spacing[4], gap: spacing[3] },
  heading: { fontSize: 17, lineHeight: 22, fontWeight: '600' },
  body: { fontSize: 16, lineHeight: 24 },
  input: {
    minHeight: 48,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 12,
    paddingHorizontal: spacing[3],
    fontSize: 16,
  },
  row: { gap: spacing[2] },
});
