import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { themeMode$ } from '@ui/theme';
import ThemeToggle, { testIds } from './ThemeToggle';

describe('ThemeToggle', () => {
  beforeEach(() => {
    localStorage.clear();
    themeMode$.setState({ preference: null, systemMode: 'light' });
  });

  it('offers the other theme, and switches back and forth', async () => {
    expect.assertions(3);
    const user = userEvent.setup();
    render(<ThemeToggle />);
    const button = screen.getByTestId(testIds.button);

    expect(button).toHaveAccessibleName('Switch to dark theme');

    await user.click(button);
    expect(button).toHaveAccessibleName('Switch to light theme');

    await user.click(button);
    expect(button).toHaveAccessibleName('Switch to dark theme');
  });
});
