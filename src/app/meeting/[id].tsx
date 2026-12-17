import { Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { BottomSheet } from '@/components/ui/bottom-sheet';
import { Button } from '@/components/ui/button';
import { SpeakerChip } from '@/components/ui/speaker-chip';
import { StateMessage } from '@/components/ui/state-message';
import { useAppStore } from '@/data/mock/store';
import type { Meeting } from '@/data/types';
import { useTheme } from '@/theme/theme-context';
import { spacing } from '@/theme/tokens';

function formatTime(ms: number): string {
  const totalSeconds = Math.floor(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

function speakerLabel(speakerId: string): string {
  return speakerId === 'sp-0' ? 'Unknown' : `Speaker ${Number(speakerId.slice(3))}`;
}

export default function MeetingDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors } = useTheme();
  const { meetings } = useAppStore();
  const [exportVisible, setExportVisible] = useState(false);
  const meeting: Meeting | null = meetings.find((row) => row.id === id) ?? null;
  const transcript = meeting ? meeting.transcript : null;

  return (
    <View style={[styles.container, { backgroundColor: colors.bgBase }]}>
      <Stack.Screen options={{ title: meeting ? meeting.title : 'Meeting' }} />
      {meeting === null ? (
        <StateMessage icon="◌" title="Meeting not found" message="The link may be stale." />
      ) : transcript === null ? (
        <StateMessage
          icon="◷"
          title="Processing"
          message="The transcript is not ready yet."
          error
        />
      ) : (
        <>
          <ScrollView contentContainerStyle={styles.content}>
            {!transcript.speakerAttributed ? (
              <Text
                style={[styles.honesty, { color: colors.textSecondary }]}
                accessibilityLiveRegion="polite"
              >
                No speaker labels — the cloud lane adds them.
              </Text>
            ) : null}
            {transcript.segments.map((segment) => (
              <View key={segment.id} style={styles.segment}>
                {transcript.speakerAttributed ? (
                  <SpeakerChip
                    label={speakerLabel(segment.speakerId)}
                    index={Number(segment.speakerId.slice(3)) || 0}
                  />
                ) : null}
                <Text style={[styles.timestamp, { color: colors.textSecondary }]}>
                  {formatTime(segment.startMs)}
                </Text>
                <Text style={[styles.text, { color: colors.textPrimary }]}>{segment.text}</Text>
              </View>
            ))}
          </ScrollView>
          <View style={styles.actions}>
            <Button label="Export" onPress={() => setExportVisible(true)} style={styles.action} />
            <Button label="Change engine" variant="secondary" onPress={() => setExportVisible(false)} style={styles.action} />
          </View>
          <BottomSheet visible={exportVisible} title="Export" onClose={() => setExportVisible(false)}>
            <Text style={[styles.sheetBody, { color: colors.textSecondary }]}>
              Exports a clean plain-text transcript with speaker turns and timestamps.
            </Text>
            <Button label="Export as plain text" onPress={() => setExportVisible(false)} />
          </BottomSheet>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: spacing[4], gap: spacing[3] },
  honesty: { fontSize: 13, lineHeight: 18 },
  segment: { gap: 2 },
  timestamp: { fontSize: 13, lineHeight: 18 },
  text: { fontSize: 16, lineHeight: 24 },
  actions: { flexDirection: 'row', gap: spacing[2], padding: spacing[4] },
  action: { flex: 1 },
  sheetBody: { fontSize: 16, lineHeight: 24 },
});
