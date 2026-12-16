import { StyleSheet, View } from 'react-native';
import { StateMessage } from '@/components/ui/state-message';
import { useTheme } from '@/theme/theme-context';
import { spacing } from '@/theme/tokens';

export default function PrivacyScreen() {
  const { colors } = useTheme();
  return (
    <View style={[styles.container, { backgroundColor: colors.bgBase }]}>
      <StateMessage
        icon="⛨"
        title="Privacy & data"
        message="Local-only mode, consent records and deletion arrive with the development phase."
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', padding: spacing[4] },
});
