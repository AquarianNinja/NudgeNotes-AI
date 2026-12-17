import { useRouter } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Button } from '@/components/ui/button';
import { ModelCard } from '@/components/ui/model-card';
import { useAppStore } from '@/data/mock/store';
import { useTheme } from '@/theme/theme-context';
import {  spacing, typeScale } from '@/theme/tokens';

export default function EnginePickerScreen() {
  const { colors } = useTheme();
  const { engines, localOnly, keyStatus } = useAppStore();
  const router = useRouter();

  const visibleEngines = localOnly ? engines.filter((engine) => engine.lane === 'on-device') : engines;

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.bgBase }]} contentContainerStyle={styles.content}>
      {localOnly ? (
        <Text style={[styles.notice, { color: colors.textSecondary }]}>
          Local-only mode is on: cloud engines are hidden. No outbound connection is possible.
        </Text>
      ) : null}
      {visibleEngines.map((engine) => {
        const cloudBlocked = engine.lane === 'cloud' && (keyStatus !== 'stored' || localOnly);
        return (
          <View key={engine.id}>
            <ModelCard {...engine} band={engine.band} bandReason={engine.bandReason} />
            {cloudBlocked && !localOnly ? (
              <Text style={[styles.notice, { color: colors.textSecondary }]}>
                Cloud engines need a stored API key and consent. Add a key in Settings ▸ API keys.
              </Text>
            ) : null}
          </View>
        );
      })}
      <Button label="Done" onPress={() => router.dismiss()} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: spacing[4], gap: spacing[3] },
  notice: { ...typeScale.caption },
});
