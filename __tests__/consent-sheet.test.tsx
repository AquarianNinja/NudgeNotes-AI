import { render, fireEvent } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ConsentSheet } from '@/components/ui/consent-sheet';
import { ThemeProvider } from '@/theme/theme-context';

const zeroMetrics = {
  frame: { x: 0, y: 0, width: 0, height: 0 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};

function withTheme(ui: React.ReactElement) {
  return (
    <SafeAreaProvider initialMetrics={zeroMetrics}>
      <ThemeProvider>{ui}</ThemeProvider>
    </SafeAreaProvider>
  );
}

describe('ConsentSheet', () => {
  it('names the vendor, purpose and retention defaults', async () => {
    const { getByText } = await render(
      withTheme(
        <ConsentSheet
          visible
          vendor="AssemblyAI"
          purpose="Transcribe this recording"
          retentionNote="Training on by default on the US endpoint."
          onGrant={() => {}}
          onDecline={() => {}}
        />,
      ),
    );
    expect(getByText(/Send this recording to/)).toBeTruthy();
    expect(getByText('AssemblyAI')).toBeTruthy();
    expect(getByText(/Purpose: Transcribe this recording/)).toBeTruthy();
    expect(getByText(/Training on by default on the US endpoint./)).toBeTruthy();
  });

  it('grants and declines through the two equal-prominence actions', async () => {
    const onGrant = jest.fn();
    const onDecline = jest.fn();
    const { getByLabelText } = await render(
      withTheme(
        <ConsentSheet
          visible
          vendor="AssemblyAI"
          purpose="Transcribe this recording"
          retentionNote="n/a"
          onGrant={onGrant}
          onDecline={onDecline}
        />,
      ),
    );
    fireEvent.press(getByLabelText('Grant'));
    fireEvent.press(getByLabelText('Decline'));
    expect(onGrant).toHaveBeenCalledTimes(1);
    expect(onDecline).toHaveBeenCalledTimes(1);
  });
});
