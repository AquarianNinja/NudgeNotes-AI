import { StyleSheet, View } from 'react-native';
import { StateMessage } from '@/components/ui/state-message';
import { useTheme } from '@/theme/theme-context';
import { spacing } from '@/theme/tokens';

export default function RecordScreen() {
  const { colors } = useTheme();
  return (
    <View style={[styles.container, { backgroundColor: colors.bgBase }]}>
      <StateMessage
        icon="●"
        title="Capture module pending"
        message="Microphone capture arrives with the development phase. This build records nothing."
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', padding: spacing[4] },
});
