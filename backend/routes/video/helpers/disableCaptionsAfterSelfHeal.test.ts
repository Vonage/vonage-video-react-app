import { describe, expect, it, vi } from 'vitest';
import disableCaptionsAfterSelfHeal from './disableCaptionsAfterSelfHeal';
import type { VideoClient } from '../video';

describe('disableCaptionsAfterSelfHeal', () => {
  it('disables captions using the given captionsId', async () => {
    const disableCaptions = vi.fn().mockResolvedValue(undefined);
    const videoClient = { video: { disableCaptions } } as unknown as VideoClient;

    await disableCaptionsAfterSelfHeal({
      sessionId: 'session-id',
      captionsId: 'captions-id-active',
      videoClient,
    });

    expect(disableCaptions).toHaveBeenCalledWith('captions-id-active');
  });

  it('retries a transient failure and succeeds without logging', async () => {
    const disableCaptions = vi
      .fn()
      .mockRejectedValueOnce(new Error('transient failure'))
      .mockResolvedValue(undefined);
    const videoClient = { video: { disableCaptions } } as unknown as VideoClient;
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);

    await disableCaptionsAfterSelfHeal({
      sessionId: 'session-id',
      captionsId: 'captions-id-active',
      videoClient,
    });

    expect(disableCaptions).toHaveBeenCalledTimes(2);
    expect(consoleErrorSpy).not.toHaveBeenCalled();

    consoleErrorSpy.mockRestore();
  });

  it('logs once retries are exhausted', async () => {
    const disableError = new Error('disableCaptions failed');
    const disableCaptions = vi.fn().mockRejectedValue(disableError);
    const videoClient = { video: { disableCaptions } } as unknown as VideoClient;
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);

    await disableCaptionsAfterSelfHeal({
      sessionId: 'session-id',
      captionsId: 'captions-id-active',
      videoClient,
    });

    expect(disableCaptions).toHaveBeenCalledTimes(3);
    expect(consoleErrorSpy).toHaveBeenCalledWith(
      '[Error] Failed to disable the self-healed captions session',
      expect.objectContaining({
        sessionId: 'session-id',
        captionsId: 'captions-id-active',
        error: disableError,
      })
    );

    consoleErrorSpy.mockRestore();
  });
});
