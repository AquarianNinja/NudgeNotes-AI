import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button } from '@/components/ui/button';
import { StateMessage } from '@/components/ui/state-message';
import { useAppStore } from '@/data/mock/store';
import { useTheme } from '@/theme/theme-context';
import { spacing } from '@/theme/tokens';

type Phase = 'choose' | 'unsupported' | 'queued';

export default function ImportScreen() {
  const { colors } = useTheme();
  const { keepRecording } = useAppStore();
  const [phase, setPhase] = useState<Phase>('choose');
  const router = useRouter();

  return (
    <View style={[styles.container, { backgroundColor: colors.bgBase }]}>
      {phase === 'choose' ? (
        <>
          <StateMessage
            icon="⇪"
            title="Import audio"
            message="Supported: m4a, mp3 and wav. The file is transcribed with the engine you choose."
          />
          <Button
            label="Choose file (sample)"
            onPress={() => {
              keepRecording('Imported meeting');
              setPhase('queued');
            }}
          />
          <Button label="Show unsupported-file error" variant="ghost" onPress={() => setPhase('unsupported')} />
        </>
      ) : phase === 'unsupported' ? (
        <StateMessage
          icon="⚠"
          title="Unsupported file"
          message="m4a, mp3 and wav are supported."
          error
          actionLabel="Choose another file"
          onAction={() => setPhase('choose')}
        />
      ) : (
        <StateMessage
          icon="◷"
          title="Queued"
          message="The imported file is queued for transcription."
          actionLabel="Back to meetings"
          onAction={() => router.dismiss()}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', gap: spacing[3], padding: spacing[4] },
});
