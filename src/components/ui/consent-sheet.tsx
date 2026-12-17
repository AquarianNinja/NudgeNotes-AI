import { StyleSheet, Text, View } from 'react-native';
import { Button } from './button';
import { BottomSheet } from './bottom-sheet';
import { useTheme } from '@/theme/theme-context';
import { spacing } from '@/theme/tokens';

export type ConsentSheetProps = {
  visible: boolean;
  vendor: string;
  purpose: string;
  retentionNote: string;
  onGrant: () => void;
  onDecline: () => void;
};

export function ConsentSheet({ visible, vendor, purpose, retentionNote, onGrant, onDecline }: ConsentSheetProps) {
  const { colors } = useTheme();

  return (
    <BottomSheet visible={visible} title="Consent" onClose={onDecline}>
      <Text style={[styles.body, { color: colors.textPrimary }]}>
        Send this recording to <Text style={styles.strong}>{vendor}</Text>?
      </Text>
      <Text style={[styles.body, { color: colors.textSecondary }]}>Purpose: {purpose}</Text>
      <Text style={[styles.body, { color: colors.textSecondary }]}>What {vendor} does with audio under your plan: {retentionNote}</Text>
      <Text style={[styles.body, { color: colors.textSecondary }]}>
        Audio and transcripts leave your device only for recordings where you grant consent. You can
        review consent records in Privacy & data.
      </Text>
      <View style={styles.actions}>
        <Button label="Grant" onPress={onGrant} style={styles.action} />
        <Button label="Decline" onPress={onDecline} variant="secondary" style={styles.action} />
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  body: {
    fontSize: 16,
    lineHeight: 24,
  },
  strong: {
    fontWeight: '600',
  },
  actions: {
    flexDirection: 'row',
    gap: spacing[2],
    marginTop: spacing[2],
  },
  action: {
    flex: 1,
  },
});
