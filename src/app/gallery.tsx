import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Button } from '@/components/ui/button';
import { GlassSurface } from '@/components/ui/glass-surface';
import { ListRow } from '@/components/ui/list-row';
import { ModelCard } from '@/components/ui/model-card';
import { SpeakerChip } from '@/components/ui/speaker-chip';
import { StateMessage } from '@/components/ui/state-message';
import { sampleEngines } from '@/data/mock/mock-meetings';
import { useTheme } from '@/theme/theme-context';
import {  spacing, typeScale } from '@/theme/tokens';

export default function GalleryScreen() {
  const { colors, glassTier } = useTheme();

  if (!__DEV__) {
    return (
      <View style={[styles.container, { backgroundColor: colors.bgBase }]}>
        <StateMessage icon="◆" title="Not available" message="The gallery exists only in development builds." />
      </View>
    );
  }

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.bgBase }]} contentContainerStyle={styles.content}>
      <Text style={[styles.section, { color: colors.textPrimary }]}>Glass tier: {glassTier}</Text>

      <GlassSurface style={styles.glass}>
        <Text style={{ color: colors.textPrimary }}>GlassSurface — chrome only</Text>
      </GlassSurface>

      <Text style={[styles.section, { color: colors.textPrimary }]}>Buttons</Text>
      <View style={styles.row}>
        <Button label="Primary" onPress={() => {}} />
        <Button label="Secondary" onPress={() => {}} variant="secondary" />
        <Button label="Ghost" onPress={() => {}} variant="ghost" />
      </View>
      <View style={styles.row}>
        <Button label="Loading" onPress={() => {}} loading />
        <Button label="Disabled" onPress={() => {}} disabled />
        <Button label="Destructive" onPress={() => {}} variant="destructive" />
      </View>

      <Text style={[styles.section, { color: colors.textPrimary }]}>List rows</Text>
      <View style={styles.stack}>
        <ListRow title="Quarterly planning sync" subtitle="Dec 15, 2026, 10:00" badge="Speakers" />
        <ListRow title="Vendor call" subtitle="Dec 14, 2026, 15:30" badge="Plain text" />
        <ListRow title="Design critique" subtitle="Dec 12, 2026, 09:00" badge="Processing" />
      </View>

      <Text style={[styles.section, { color: colors.textPrimary }]}>Speaker chips</Text>
      <View style={styles.row}>
        <SpeakerChip label="Speaker 1" index={0} />
        <SpeakerChip label="Speaker 2" index={1} />
        <SpeakerChip label="Speaker 7" index={6} />
      </View>

      <Text style={[styles.section, { color: colors.textPrimary }]}>Model cards</Text>
      <View style={styles.stack}>
        {sampleEngines.map((engine) => (
          <ModelCard key={engine.id} {...engine} onSelect={() => {}} />
        ))}
      </View>

      <Text style={[styles.section, { color: colors.textPrimary }]}>States</Text>
      <StateMessage icon="◷" title="Empty state" message="No meetings yet." actionLabel="Action" onAction={() => {}} />
      <StateMessage icon="⚠" title="Error state" message="Something went wrong." error actionLabel="Retry" onAction={() => {}} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: spacing[4], gap: spacing[4] },
  section: { ...typeScale.heading, fontWeight: '600' },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing[2], alignItems: 'center' },
  stack: { gap: spacing[2] },
  glass: { padding: spacing[4] },
});
