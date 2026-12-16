import { render } from '@testing-library/react-native';
import { ModelCard } from '@/components/ui/model-card';
import { sampleEngines } from '@/data/mock/mock-meetings';
import { ThemeProvider } from '@/theme/theme-context';

function withTheme(ui: React.ReactElement) {
  return <ThemeProvider>{ui}</ThemeProvider>;
}

describe('ModelCard', () => {
  it('shows the lane, price and evidence chip', async () => {
    const { getByText } = await render(
      withTheme(
        <ModelCard
          {...sampleEngines[1]}
          priceLabel="USD 0.23 per audio hour, incl. speaker labels"
          priceDate="2026-12-14"
          evidenceChip="cpWER 24.22 (Tier C, vendor-run)"
        />,
      ),
    );
    expect(getByText('Cloud (BYOK)')).toBeTruthy();
    expect(getByText(/as of 2026-12-14/)).toBeTruthy();
    expect(getByText('cpWER 24.22 (Tier C, vendor-run)')).toBeTruthy();
  });

  it('never shows numeric ranks or Artificial Analysis data', async () => {
    const { queryByText } = await render(withTheme(<ModelCard {...sampleEngines[2]} />));
    expect(queryByText(/rank \d/i)).toBeNull();
    expect(queryByText(/no-AA/i)).toBeNull();
  });

  it('explains an unranked engine with its reason', async () => {
    const { getByText } = await render(withTheme(<ModelCard {...sampleEngines[2]} />));
    expect(getByText('Not ranked: no speaker labels on this route')).toBeTruthy();
  });
});
