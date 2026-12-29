import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import EventEmitter from 'events';
import useCaptionsRestartFailedNotice from './useCaptionsRestartFailedNotice';
import type VonageVideoClient from '@utils/VonageVideoClient';

const mockT = vi.fn((key: string) => key);
vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: mockT }),
}));

describe('useCaptionsRestartFailedNotice', () => {
  const setIsUserCaptionsEnabled = vi.fn();
  const setCaptionsErrorResponse = vi.fn();
  const publishCaptions = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('turns off captions and shows the restart-failed notice when the user had captions on', () => {
    const subscribeToCaptions = vi.fn();
    const fakeVonageVideoClient = Object.assign(new EventEmitter(), { subscribeToCaptions });

    renderHook(() =>
      useCaptionsRestartFailedNotice({
        vonageVideoClient: fakeVonageVideoClient as unknown as VonageVideoClient,
        publishCaptions,
        isUserCaptionsEnabled: true,
        setIsUserCaptionsEnabled,
        setCaptionsErrorResponse,
      })
    );

    act(() => {
      fakeVonageVideoClient.emit('signal:captions', {
        type: 'signal:captions',
        data: JSON.stringify({ event: 'restartFailed' }),
        from: null,
      });
    });

    expect(setIsUserCaptionsEnabled).toHaveBeenCalledWith(false);
    expect(setCaptionsErrorResponse).toHaveBeenCalledWith('captions.restartFailed');
    expect(subscribeToCaptions).toHaveBeenCalledWith(false);
    expect(publishCaptions).toHaveBeenCalledWith(false);
  });

  it('ignores a restart-failed notice for a user who never turned captions on', () => {
    const fakeVonageVideoClient = new EventEmitter();

    renderHook(() =>
      useCaptionsRestartFailedNotice({
        vonageVideoClient: fakeVonageVideoClient as unknown as VonageVideoClient,
        publishCaptions,
        isUserCaptionsEnabled: false,
        setIsUserCaptionsEnabled,
        setCaptionsErrorResponse,
      })
    );

    act(() => {
      fakeVonageVideoClient.emit('signal:captions', {
        type: 'signal:captions',
        data: JSON.stringify({ event: 'restartFailed' }),
        from: null,
      });
    });

    expect(setIsUserCaptionsEnabled).not.toHaveBeenCalled();
    expect(setCaptionsErrorResponse).not.toHaveBeenCalled();
  });

  it('keeps a single signal listener across re-renders triggered by isUserCaptionsEnabled changing', () => {
    const fakeVonageVideoClient = new EventEmitter();

    const { rerender } = renderHook(
      ({ isUserCaptionsEnabled }) =>
        useCaptionsRestartFailedNotice({
          vonageVideoClient: fakeVonageVideoClient as unknown as VonageVideoClient,
          publishCaptions,
          isUserCaptionsEnabled,
          setIsUserCaptionsEnabled,
          setCaptionsErrorResponse,
        }),
      { initialProps: { isUserCaptionsEnabled: true } }
    );

    rerender({ isUserCaptionsEnabled: false });
    rerender({ isUserCaptionsEnabled: true });

    expect(fakeVonageVideoClient.listenerCount('signal:captions')).toBe(1);
  });
});
