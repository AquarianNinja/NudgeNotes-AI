import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { LevelMeter } from '@/components/ui/level-meter';
import { BottomSheet } from '@/components/ui/bottom-sheet';
import { Button } from '@/components/ui/button';
import { useAppStore } from '@/data/mock/store';
import { useTheme } from '@/theme/theme-context';
import { spacing } from '@/theme/tokens';

type Phase = 'idle' | 'recording' | 'paused';

function formatDuration(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export default function RecordScreen() {
  const { colors } = useTheme();
  const { keepRecording, discardRecording } = useAppStore();
  const [phase, setPhase] = useState<Phase>('idle');
  const [seconds, setSeconds] = useState(0);
  const [showKeepDiscard, setShowKeepDiscard] = useState(false);

  useEffect(() => {
    if (phase !== 'recording') return;
    const timer = setInterval(() => setSeconds((value) => value + 1), 1000);
    return () => clearInterval(timer);
  }, [phase]);

  const stop = () => {
    setPhase('idle');
    setShowKeepDiscard(true);
  };

  const keep = () => {
    setShowKeepDiscard(false);
    keepRecording(`Recording ${formatDuration(seconds)}`);
    setSeconds(0);
  };

  const discard = () => {
    setShowKeepDiscard(false);
    discardRecording();
    setSeconds(0);
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.bgBase }]}>
      <Text style={[styles.indicator, { color: colors.recordActive }]} accessibilityLiveRegion="polite">
        {phase === 'recording' ? '● Recording' : phase === 'paused' ? '❙❙ Paused' : ''}
      </Text>
      <Text style={[styles.timer, { color: colors.textPrimary }]} accessibilityLabel={`Elapsed ${formatDuration(seconds)}`}>
        {formatDuration(seconds)}
      </Text>
      <LevelMeter />

      <View style={styles.controls}>
        {phase === 'recording' ? (
          <Button
            label="Pause"
            variant="secondary"
            onPress={() => setPhase('paused')}
            style={styles.control}
          />
        ) : phase === 'paused' ? (
          <Button label="Resume" onPress={() => setPhase('recording')} style={styles.control} />
        ) : null}
        {phase !== 'idle' ? (
          <Button label="Stop" variant="destructive" onPress={stop} style={styles.control} />
        ) : (
          <Button label="Record" onPress={() => setPhase('recording')} style={styles.control} />
        )}
      </View>

      <Text style={[styles.note, { color: colors.textSecondary }]}>
        Sample build: audio is simulated. The real capture module arrives with the development phase.
      </Text>

      <BottomSheet visible={showKeepDiscard} title="Keep or discard">
        <Text style={[styles.sheetBody, { color: colors.textSecondary }]}>
          Keep the recording, or delete it now. Discarded recordings are removed immediately.
        </Text>
        <Button label="Keep" onPress={keep} />
        <Button label="Discard" variant="destructive" onPress={discard} />
      </BottomSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing[5],
    padding: spacing[5],
  },
  indicator: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '600',
    minHeight: 20,
  },
  timer: {
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  controls: {
    flexDirection: 'row',
    gap: spacing[2],
    marginTop: spacing[3],
  },
  control: {
    minWidth: 120,
  },
  note: {
    fontSize: 13,
    lineHeight: 18,
    textAlign: 'center',
  },
  sheetBody: {
    fontSize: 16,
    lineHeight: 24,
  },
});
