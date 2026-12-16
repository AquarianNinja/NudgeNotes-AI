import { StyleSheet, Text } from 'react-native';
import { useTheme } from '@/theme/theme-context';
import { speakerPalette, radii, spacing } from '@/theme/tokens';

export type SpeakerChipProps = {
  label: string;
  index: number;
};

export function SpeakerChip({ label, index }: SpeakerChipProps) {
  const { colors } = useTheme();
  const color = speakerPalette[index % speakerPalette.length];
  const initials = label
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? '')
    .join('');

  return (
    <Text
      accessibilityLabel={`Speaker ${label}`}
      style={[
        styles.chip,
        { color, borderColor: colors.borderSubtle, backgroundColor: colors.bgElevated },
      ]}
    >
      {initials} · {label}
    </Text>
  );
}

const styles = StyleSheet.create({
  chip: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '500',
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radii.full,
    paddingHorizontal: spacing[2],
    paddingVertical: 2,
    overflow: 'hidden',
    alignSelf: 'flex-start',
  },
});
