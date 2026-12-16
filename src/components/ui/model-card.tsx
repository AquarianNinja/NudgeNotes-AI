import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@/theme/theme-context';
import { radii, spacing } from '@/theme/tokens';

export type ModelCardProps = {
  name: string;
  provider: string;
  lane: 'on-device' | 'cloud';
  sizeLabel?: string;
  languages?: string;
  priceLabel: string;
  priceDate?: string;
  band: 'Faster' | 'Similar' | 'Slower' | 'Not ranked';
  bandReason?: string;
  evidenceChip: string;
  selected?: boolean;
  onSelect?: () => void;
};

export function ModelCard({
  name,
  provider,
  lane,
  sizeLabel,
  languages,
  priceLabel,
  priceDate,
  band,
  bandReason,
  evidenceChip,
  selected = false,
  onSelect,
}: ModelCardProps) {
  const { colors } = useTheme();

  return (
    <View
      accessibilityRole={onSelect ? 'button' : 'text'}
      accessibilityLabel={`${name} by ${provider}, ${lane}, ${band}`}
      onTouchEnd={onSelect}
      style={[
        styles.card,
        {
          backgroundColor: colors.bgElevated,
          borderColor: selected ? colors.accentDefault : colors.borderSubtle,
          borderWidth: selected ? 2 : StyleSheet.hairlineWidth,
        },
      ]}
    >
      <View style={styles.headerRow}>
        <Text style={[styles.name, { color: colors.textPrimary }]}>
          {name} <Text style={{ color: colors.textSecondary }}>· {provider}</Text>
        </Text>
        <Text style={[styles.laneChip, { color: colors.accentDefault }]}>
          {lane === 'on-device' ? 'On this device' : 'Cloud (BYOK)'}
        </Text>
      </View>

      <View style={styles.factRow}>
        {sizeLabel ? <Text style={[styles.fact, { color: colors.textSecondary }]}>Size: {sizeLabel}</Text> : null}
        {languages ? <Text style={[styles.fact, { color: colors.textSecondary }]}>Languages: {languages}</Text> : null}
        <Text style={[styles.fact, { color: colors.textSecondary }]}>
          {priceLabel}
          {priceDate ? ` (as of ${priceDate})` : ''}
        </Text>
      </View>

      <View style={styles.factRow}>
        <Text style={[styles.band, { color: colors.textPrimary }]}>
          {band === 'Not ranked' ? `Not ranked${bandReason ? `: ${bandReason}` : ''}` : `${band} than the group`}
        </Text>
        <Text style={[styles.evidence, { color: colors.textSecondary }]}>{evidenceChip}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radii.m,
    padding: spacing[4],
    gap: spacing[2],
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing[2],
  },
  name: {
    fontSize: 17,
    lineHeight: 22,
    fontWeight: '600',
    flexShrink: 1,
  },
  laneChip: {
    fontSize: 11,
    lineHeight: 14,
    fontWeight: '500',
  },
  factRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing[3],
  },
  fact: {
    fontSize: 13,
    lineHeight: 18,
  },
  band: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '500',
  },
  evidence: {
    fontSize: 13,
    lineHeight: 18,
  },
});
