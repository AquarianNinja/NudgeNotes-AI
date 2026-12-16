import { StyleSheet, View } from 'react-native';
import { StateMessage } from '@/components/ui/state-message';
import { useTheme } from '@/theme/theme-context';
import { spacing } from '@/theme/tokens';

export default function KeysScreen() {
  const { colors } = useTheme();
  return (
    <View style={[styles.container, { backgroundColor: colors.bgBase }]}>
      <StateMessage
        icon="⚿"
        title="No API key stored"
        message="Bring-your-own-key arrives with the development phase. Keys will live in your device credential store only."
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', padding: spacing[4] },
});
