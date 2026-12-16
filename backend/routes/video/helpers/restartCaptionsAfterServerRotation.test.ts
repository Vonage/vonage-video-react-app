import { describe, expect, it, vi } from 'vitest';
import restartCaptionsAfterServerRotation from './restartCaptionsAfterServerRotation';
import type { SessionStorage } from '../../../storage/sessionStorage';
import type { VideoClient } from '../video';

describe('restartCaptionsAfterServerRotation', () => {
  it('restarts captions using the sessionKey stored for the session', async () => {
    const sessionService = {
      getSessionKeyBySessionId: vi.fn().mockResolvedValue('session-key'),
    } as unknown as SessionStorage;
    const videoClient = {
      ensureCaptionsEnabled: vi.fn().mockResolvedValue({ captionsId: null }),
    } as unknown as VideoClient;

    await restartCaptionsAfterServerRotation({
      sessionId: 'session-id',
      sessionService,
      videoClient,
    });

    expect(videoClient.ensureCaptionsEnabled).toHaveBeenCalledWith({ sessionKey: 'session-key' });
  });

  it('logs and does not call ensureCaptionsEnabled when there is no stored sessionKey', async () => {
    const sessionService = {
      getSessionKeyBySessionId: vi.fn().mockResolvedValue(null),
    } as unknown as SessionStorage;
    const videoClient = {
      ensureCaptionsEnabled: vi.fn(),
    } as unknown as VideoClient;
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);

    await restartCaptionsAfterServerRotation({
      sessionId: 'session-id',
      sessionService,
      videoClient,
    });

    expect(videoClient.ensureCaptionsEnabled).not.toHaveBeenCalled();
    expect(consoleErrorSpy).toHaveBeenCalledWith(
      '[restartCaptionsAfterServerRotation] No sessionKey found',
      { sessionId: 'session-id' }
    );

    consoleErrorSpy.mockRestore();
  });

  it('logs and resolves without throwing when ensureCaptionsEnabled fails', async () => {
    const sessionService = {
      getSessionKeyBySessionId: vi.fn().mockResolvedValue('session-key'),
    } as unknown as SessionStorage;
    const restartError = new Error('ensureCaptionsEnabled failed');
    const videoClient = {
      ensureCaptionsEnabled: vi.fn().mockRejectedValue(restartError),
    } as unknown as VideoClient;
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);

    await expect(
      restartCaptionsAfterServerRotation({ sessionId: 'session-id', sessionService, videoClient })
    ).resolves.toBeUndefined();

    expect(consoleErrorSpy).toHaveBeenCalledWith(
      '[Error] Failed to restart captions after server rotation',
      expect.objectContaining({ sessionId: 'session-id', error: restartError })
    );

    consoleErrorSpy.mockRestore();
  });
});
