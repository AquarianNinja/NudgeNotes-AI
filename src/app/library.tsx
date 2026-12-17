import { Link, Stack } from 'expo-router';
import { useEffect } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { ListRow } from '@/components/ui/list-row';
import { StateMessage } from '@/components/ui/state-message';
import { useAppStore } from '@/data/mock/store';
import { useTheme } from '@/theme/theme-context';
import {  radii, shadows, spacing, typeScale } from '@/theme/tokens';

export default function LibraryScreen() {
  const { colors } = useTheme();
  const { meetings, loading, loadError, refresh, pendingRecordingId } = useAppStore();

  useEffect(() => {
    refresh();
  }, [refresh]);

  return (
    <View style={[styles.container, { backgroundColor: colors.bgBase }]}>
      <Stack.Screen options={{ title: 'MinuteGlass' }} />
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.textPrimary }]}>Meetings</Text>
        <View style={styles.headerActions}>
          <Link href="/gallery" asChild>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Open component gallery"
              hitSlop={12}
            >
              <Text style={{ color: colors.accentDefault }}>Gallery</Text>
            </Pressable>
          </Link>
          <Link href="/settings/privacy" asChild>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Open settings"
              hitSlop={12}
            >
              <Text style={{ color: colors.accentDefault }}>Settings</Text>
            </Pressable>
          </Link>
        </View>
      </View>

      {loadError ? (
        <StateMessage
          icon="⚠"
          title="Could not load meetings"
          message="Check the device storage and try again."
          error
          actionLabel="Retry"
          onAction={refresh}
        />
      ) : loading ? (
        <StateMessage icon="◌" title="Loading…" message="Fetching your meetings." />
      ) : meetings.length === 0 ? (
        <StateMessage
          icon="◷"
          title="No meetings yet"
          message="Tap the record button to capture your first meeting."
        />
      ) : (
        <FlatList
          data={meetings}
          keyExtractor={(meeting) => meeting.id}
          renderItem={({ item }) => (
            <Link href={`/meeting/${item.id}`} asChild>
              <ListRow
                title={item.title}
                subtitle={new Date(item.recordedAt).toLocaleString()}
                badge={
                  pendingRecordingId === item.id
                    ? 'Processing'
                    : item.transcript
                      ? item.transcript.speakerAttributed
                        ? 'Speakers'
                        : 'Plain text'
                      : 'Processing'
                }
              />
            </Link>
          )}
          contentContainerStyle={styles.list}
        />
      )}

      <View style={styles.fabRow}>
        <Link href="/import" asChild>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Import audio file"
            style={[styles.fabSmall, { backgroundColor: colors.bgElevated, borderColor: colors.borderSubtle }]}
          >
            <Text style={[styles.fabSmallIcon, { color: colors.textPrimary }]}>＋</Text>
          </Pressable>
        </Link>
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
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing[4],
    paddingTop: spacing[6],
    paddingBottom: spacing[3],
  },
  title: { ...typeScale.title, fontWeight: '600' },
  headerActions: { flexDirection: 'row', gap: spacing[4] },
  list: { padding: spacing[4], gap: spacing[2] },
  fabRow: {
    position: 'absolute',
    bottom: spacing[6],
    right: spacing[5],
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
  },
  fabSmall: {
    width: 48,
    height: 48,
    borderRadius: radii.full,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fabSmallIcon: { fontSize: 20, lineHeight: 24 },
  fab: {
    width: 64,
    height: 64,
    borderRadius: radii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fabIcon: { fontSize: 26, lineHeight: 30 },
});
