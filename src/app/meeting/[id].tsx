import { Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SpeakerChip } from '@/components/ui/speaker-chip';
import { StateMessage } from '@/components/ui/state-message';
import { mockMeetingsRepository } from '@/data/mock/mock-meetings';
import type { Meeting } from '@/data/types';
import { useTheme } from '@/theme/theme-context';
import { spacing } from '@/theme/tokens';

export default function MeetingDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors } = useTheme();
  const [meeting, setMeeting] = useState<Meeting | null | 'loading'>('loading');

  useEffect(() => {
    let mounted = true;
    mockMeetingsRepository.get(id).then((row) => {
      if (mounted) setMeeting(row);
    });
    return () => {
      mounted = false;
    };
  }, [id]);

  if (meeting === 'loading' || meeting === null) {
    return (
      <View style={[styles.container, { backgroundColor: colors.bgBase }]}>
        <StateMessage
          icon="◌"
          title={meeting === 'loading' ? 'Loading…' : 'Meeting not found'}
          message={meeting === 'loading' ? 'Fetching the meeting.' : 'The link may be stale.'}
        />
      </View>
    );
  }

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.bgBase }]} contentContainerStyle={styles.content}>
      <Stack.Screen options={{ title: meeting.title }} />
      {meeting.transcript === null ? (
        <StateMessage
          icon="◷"
          title="Processing"
          message="The transcript is not ready yet."
        />
      ) : (
        <>
          {!meeting.transcript.speakerAttributed ? (
            <Text style={[styles.honesty, { color: colors.textSecondary }]}>
              No speaker labels — the cloud lane adds them.
            </Text>
          ) : null}
          {meeting.transcript.segments.map((segment) => (
            <View key={segment.id} style={styles.segment}>
              {meeting.transcript?.speakerAttributed ? (
                <SpeakerChip label={speakerLabel(segment.speakerId)} index={Number(segment.speakerId.slice(3)) || 0} />
              ) : null}
              <Text style={[styles.timestamp, { color: colors.textSecondary }]}>
                {formatTime(segment.startMs)}
              </Text>
              <Text style={[styles.text, { color: colors.textPrimary }]}>{segment.text}</Text>
            </View>
          ))}
        </>
      )}
    </ScrollView>
  );
}

function speakerLabel(speakerId: string): string {
  return speakerId === 'sp-0' ? 'Unknown' : `Speaker ${Number(speakerId.slice(3))}`;
}

function formatTime(ms: number): string {
  const totalSeconds = Math.floor(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: spacing[4], gap: spacing[3] },
  honesty: { fontSize: 13, lineHeight: 18 },
  segment: { gap: 2 },
  timestamp: { fontSize: 13, lineHeight: 18 },
  text: { fontSize: 16, lineHeight: 24 },
});
