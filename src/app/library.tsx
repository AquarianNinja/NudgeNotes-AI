import { Link, Stack } from 'expo-router';
import { useEffect, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { ListRow } from '@/components/ui/list-row';
import { StateMessage } from '@/components/ui/state-message';
import { mockMeetingsRepository } from '@/data/mock/mock-meetings';
import type { Meeting } from '@/data/types';
import { useTheme } from '@/theme/theme-context';
import { radii, shadows, spacing } from '@/theme/tokens';

export default function LibraryScreen() {
  const { colors } = useTheme();
  const [meetings, setMeetings] = useState<Meeting[] | null>(null);

  useEffect(() => {
    let mounted = true;
    mockMeetingsRepository.list().then((rows) => {
      if (mounted) setMeetings(rows);
    });
    return () => {
      mounted = false;
    };
  }, []);

  return (
    <View style={[styles.container, { backgroundColor: colors.bgBase }]}>
      <Stack.Screen options={{ title: 'MinuteGlass' }} />
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.textPrimary }]}>Meetings</Text>
        <View style={styles.headerActions}>
          <Link href="/gallery" asChild>
            <Pressable accessibilityRole="button" accessibilityLabel="Open component gallery">
              <Text style={{ color: colors.accentDefault }}>Gallery</Text>
            </Pressable>
          </Link>
          <Link href="/settings/privacy" asChild>
            <Pressable accessibilityRole="button" accessibilityLabel="Open settings">
              <Text style={{ color: colors.accentDefault }}>Settings</Text>
            </Pressable>
          </Link>
        </View>
      </View>

      {meetings && meetings.length === 0 ? (
        <StateMessage
          icon="◷"
          title="No meetings yet"
          message="Tap the record button to capture your first meeting."
        />
      ) : null}

      <FlatList
        data={meetings ?? []}
        keyExtractor={(meeting) => meeting.id}
        renderItem={({ item }) => (
          <ListRow
            title={item.title}
            subtitle={new Date(item.recordedAt).toLocaleString()}
            badge={item.transcript ? (item.transcript.speakerAttributed ? 'Speakers' : 'Plain text') : 'Processing'}
          />
        )}
        contentContainerStyle={styles.list}
      />

      <Link href="/record" asChild>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Start recording"
          style={[styles.fab, { backgroundColor: colors.accentDefault }, shadows.fab]}
        >
          <Text style={[styles.fabIcon, { color: colors.accentOnAccent }]}>◉</Text>
        </Pressable>
      </Link>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing[4],
    paddingTop: spacing[6],
    paddingBottom: spacing[3],
  },
  title: {
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '600',
  },
  headerActions: {
    flexDirection: 'row',
    gap: spacing[4],
  },
  list: {
    padding: spacing[4],
    gap: spacing[2],
  },
  fab: {
    position: 'absolute',
    bottom: spacing[6],
    right: spacing[5],
    width: 64,
    height: 64,
    borderRadius: radii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fabIcon: {
    fontSize: 26,
    lineHeight: 30,
  },
});
