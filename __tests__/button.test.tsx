import { render } from '@testing-library/react-native';
import { Button } from '@/components/ui/button';
import { ThemeProvider } from '@/theme/theme-context';

function withTheme(ui: React.ReactElement) {
  return <ThemeProvider>{ui}</ThemeProvider>;
}

describe('Button', () => {
  it('renders its label', async () => {
    const { getByLabelText } = await render(withTheme(<Button label="Get started" onPress={() => {}} />));
    expect(getByLabelText('Get started')).toBeTruthy();
  });

  it('is disabled and marked busy while loading', async () => {
    const { getByLabelText } = await render(withTheme(<Button label="Save" onPress={() => {}} loading />));
    expect(getByLabelText('Save').props.accessibilityState).toEqual(
      expect.objectContaining({ disabled: true, busy: true }),
    );
  });

  it('reports disabled state while disabled', async () => {
    const { getByLabelText } = await render(withTheme(<Button label="Go" onPress={() => {}} disabled />));
    expect(getByLabelText('Go').props.accessibilityState).toEqual(
      expect.objectContaining({ disabled: true, busy: false }),
    );
  });
});
