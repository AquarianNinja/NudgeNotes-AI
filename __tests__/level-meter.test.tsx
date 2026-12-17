import { render } from '@testing-library/react-native';
import { LevelMeter } from '@/components/ui/level-meter';
import { ThemeProvider } from '@/theme/theme-context';

describe('LevelMeter', () => {
  it('is labelled for accessibility', async () => {
    const { getByLabelText } = await render(
      <ThemeProvider>
        <LevelMeter />
      </ThemeProvider>,
    );
    expect(getByLabelText('Input level meter')).toBeTruthy();
  });
});
