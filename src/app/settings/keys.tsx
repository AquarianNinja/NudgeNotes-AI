import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { Button } from '@/components/ui/button';
import { useAppStore } from '@/data/mock/store';
import { useTheme } from '@/theme/theme-context';
import { radii, spacing } from '@/theme/tokens';

export default function KeysScreen() {
  const { colors } = useTheme();
  const { keyStatus, keyFingerprint, validateKey, deleteKey } = useAppStore();
  const [draft, setDraft] = useState('');

  return (
    <View style={[styles.container, { backgroundColor: colors.bgBase }]}>
      <Text style={[styles.heading, { color: colors.textPrimary }]}>API key</Text>
      {keyStatus === 'stored' ? (
        <>
          <Text style={[styles.body, { color: colors.textSecondary }]}>
            Stored key fingerprint: {keyFingerprint}. The full key lives in your device credential
            store and never leaves this device except to the vendor.
          </Text>
          <Button label="Delete stored key" variant="destructive" onPress={deleteKey} />
        </>
      ) : (
        <>
          <Text style={[styles.body, { color: colors.textSecondary }]}>
            Paste your vendor API key. It is validated once and stored in the device credential store,
            excluded from backups.
          </Text>
          <TextInput
            accessibilityLabel="Vendor API key"
            value={draft}
            onChangeText={setDraft}
            secureTextEntry
            placeholder="Paste API key"
            placeholderTextColor={colors.textDisabled}
            style={[styles.input, { borderColor: colors.borderSubtle, color: colors.textPrimary }]}
          />
          {keyStatus === 'invalid' ? (
            <Text style={[styles.error, { color: colors.feedbackError }]} accessibilityLiveRegion="assertive">
              The vendor rejected this key. Check the key and your plan.
            </Text>
          ) : null}
          <Button
            label={keyStatus === 'validating' ? 'Validating…' : 'Validate and store'}
            loading={keyStatus === 'validating'}
            onPress={async () => {
              await validateKey(draft);
              setDraft('');
            }}
          />
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, gap: spacing[3], padding: spacing[4] },
  heading: { fontSize: 17, lineHeight: 22, fontWeight: '600' },
  body: { fontSize: 16, lineHeight: 24 },
  input: {
    minHeight: 48,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radii.m,
    paddingHorizontal: spacing[3],
    fontSize: 16,
  },
  error: { fontSize: 16, lineHeight: 24 },
});
