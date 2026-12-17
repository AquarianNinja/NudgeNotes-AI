import { useState } from 'react';
import { ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { BottomSheet } from '@/components/ui/bottom-sheet';
import { Button } from '@/components/ui/button';
import { StateMessage } from '@/components/ui/state-message';
import { useAppStore } from '@/data/mock/store';
import { useTheme } from '@/theme/theme-context';
import { spacing } from '@/theme/tokens';

export default function PrivacyScreen() {
  const { colors } = useTheme();
  const { localOnly, setLocalOnly, consents } = useAppStore();
  const [deleteVisible, setDeleteVisible] = useState(false);

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.bgBase }]} contentContainerStyle={styles.content}>
      <View style={styles.row}>
        <View style={styles.rowText}>
          <Text style={[styles.body, { color: colors.textPrimary }]}>Local-only mode</Text>
          <Text style={[styles.caption, { color: colors.textSecondary }]}>
            All cloud engines are removed and no outbound connection is possible, except a
            user-started engine download.
          </Text>
        </View>
        <Switch
          accessibilityLabel="Local-only mode"
          value={localOnly}
          onValueChange={setLocalOnly}
          trackColor={{ true: colors.accentDefault, false: colors.borderSubtle }}
        />
      </View>

      <Text style={[styles.heading, { color: colors.textPrimary }]}>Consent records</Text>
      {consents.length === 0 ? (
        <StateMessage icon="⛨" title="No consent records" message="Cloud transcription consent appears here per recording." />
      ) : (
        consents.map((record) => (
          <View key={`${record.meetingId}-${record.grantedAt}`} style={styles.record}>
            <Text style={[styles.body, { color: colors.textPrimary }]}>
              {record.vendor} · {record.purpose}
            </Text>
            <Text style={[styles.caption, { color: colors.textSecondary }]}>
              Granted {new Date(record.grantedAt).toLocaleString()} · {record.retentionNote}
            </Text>
          </View>
        ))
      )}

      <Button label="Delete all data" variant="destructive" onPress={() => setDeleteVisible(true)} />

      <BottomSheet visible={deleteVisible} title="Delete all data" onClose={() => setDeleteVisible(false)}>
        <Text style={[styles.body, { color: colors.textSecondary }]}>
          This removes every recording, transcript and consent record from this device. Account
          backups, if any, are deleted too. This cannot be undone.
        </Text>
        <Button label="Delete everything" variant="destructive" onPress={() => setDeleteVisible(false)} />
      </BottomSheet>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: spacing[4], gap: spacing[4] },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing[4] },
  rowText: { flex: 1, gap: spacing[1] },
  body: { fontSize: 16, lineHeight: 24 },
  caption: { fontSize: 13, lineHeight: 18 },
  heading: { fontSize: 17, lineHeight: 22, fontWeight: '600' },
  record: { gap: spacing[1] },
});
