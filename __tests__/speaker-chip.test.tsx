import { render } from '@testing-library/react-native';
import { SpeakerChip } from '@/components/ui/speaker-chip';
import { ThemeProvider } from '@/theme/theme-context';

function withTheme(ui: React.ReactElement) {
  return <ThemeProvider>{ui}</ThemeProvider>;
}

describe('SpeakerChip', () => {
  it('shows initials so colour is never the only identifier', async () => {
    const { getByText } = await render(withTheme(<SpeakerChip label="Speaker 12" index={13} />));
    expect(getByText('S1 · Speaker 12')).toBeTruthy();
  });

  it('carries an accessibility label', async () => {
    const { getByLabelText } = await render(withTheme(<SpeakerChip label="Speaker 2" index={1} />));
    expect(getByLabelText('Speaker Speaker 2')).toBeTruthy();
  });
});
