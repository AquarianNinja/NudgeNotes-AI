import { StyleSheet, View } from 'react-native';
import { StateMessage } from '@/components/ui/state-message';
import { useTheme } from '@/theme/theme-context';
import { spacing } from '@/theme/tokens';

export default function AccountScreen() {
  const { colors } = useTheme();
  return (
    <View style={[styles.container, { backgroundColor: colors.bgBase }]}>
      <StateMessage
        icon="◍"
        title="Signed out"
        message="Optional account and backup arrive with the development phase. Your data stays on this device."
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', padding: spacing[4] },
});
