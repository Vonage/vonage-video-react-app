import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import Banner from '../Banner';
import { installPrompt$, listenForInstallPrompt } from '../../stores/installPrompt';
import { testIds } from '.';

const offerInstall = () => {
  const event = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), {
    prompt: vi.fn().mockResolvedValue(undefined),
  });
  act(() => {
    window.dispatchEvent(event);
  });

  return event;
};

const renderBanner = () =>
  render(
    <MemoryRouter>
      <Banner />
    </MemoryRouter>
  );

describe('InstallWebAppButton', () => {
  beforeAll(listenForInstallPrompt);

  afterEach(() => {
    act(() => installPrompt$.actions.clear());
  });

  it('is only in the banner once the browser offers installing', () => {
    renderBanner();
    expect(screen.queryByTestId(testIds.button)).not.toBeInTheDocument();

    const event = offerInstall();

    expect(screen.getByRole('button', { name: 'Install Web App' })).toBeInTheDocument();
    expect(event.defaultPrevented).toBe(true);
  });

  it('is kept for a banner that is shown after the browser offered it', () => {
    offerInstall();

    const { unmount } = renderBanner();
    unmount();
    renderBanner();

    expect(screen.getByTestId(testIds.button)).toBeInTheDocument();
  });

  it('opens the browser prompt once and goes away', async () => {
    expect.assertions(2);
    const event = offerInstall();
    renderBanner();

    await userEvent.click(screen.getByTestId(testIds.button));

    expect(event.prompt).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId(testIds.button)).not.toBeInTheDocument();
  });

  it('goes away when the app is installed from the browser menu', () => {
    offerInstall();
    renderBanner();

    act(() => {
      window.dispatchEvent(new Event('appinstalled'));
    });

    expect(screen.queryByTestId(testIds.button)).not.toBeInTheDocument();
  });
});
