import { describe, expect, it, vi } from 'vitest';
import restartCaptionsAfterServerRotation from './restartCaptionsAfterServerRotation';
import type { SessionStorage } from '../../../storage/sessionStorage';
import type { VideoClient } from '../video';

describe('restartCaptionsAfterServerRotation', () => {
  it('restarts captions using the sessionKey stored for the session and signals the restart', async () => {
    const sessionService = {
      getSessionKeyBySessionId: vi.fn().mockResolvedValue('session-key'),
    } as unknown as SessionStorage;
    const sendSignal = vi.fn().mockResolvedValue(undefined);
    const videoClient = {
      ensureCaptionsEnabled: vi.fn().mockResolvedValue({ captionsId: null }),
      video: { sendSignal },
    } as unknown as VideoClient;

    await restartCaptionsAfterServerRotation({
      sessionId: 'session-id',
      sessionService,
      videoClient,
    });

    expect(videoClient.ensureCaptionsEnabled).toHaveBeenCalledWith({ sessionKey: 'session-key' });
    expect(sendSignal).toHaveBeenCalledWith(
      { type: 'captions', data: JSON.stringify({ event: 'restarted' }) },
      'session-id'
    );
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

  it('retries ensureCaptionsEnabled and signals the restart once it succeeds', async () => {
    const sessionService = {
      getSessionKeyBySessionId: vi.fn().mockResolvedValue('session-key'),
    } as unknown as SessionStorage;
    const ensureCaptionsEnabled = vi
      .fn()
      .mockRejectedValueOnce(new Error('transient failure'))
      .mockResolvedValue({ captionsId: null });
    const sendSignal = vi.fn().mockResolvedValue(undefined);
    const videoClient = {
      ensureCaptionsEnabled,
      video: { sendSignal },
    } as unknown as VideoClient;

    await restartCaptionsAfterServerRotation({
      sessionId: 'session-id',
      sessionService,
      videoClient,
    });

    expect(ensureCaptionsEnabled).toHaveBeenCalledTimes(2);
    expect(sendSignal).toHaveBeenCalledWith(
      { type: 'captions', data: JSON.stringify({ event: 'restarted' }) },
      'session-id'
    );
  });

  it('logs and sends a failure signal once retries are exhausted', async () => {
    const sessionService = {
      getSessionKeyBySessionId: vi.fn().mockResolvedValue('session-key'),
    } as unknown as SessionStorage;
    const restartError = new Error('ensureCaptionsEnabled failed');
    const ensureCaptionsEnabled = vi.fn().mockRejectedValue(restartError);
    const sendSignal = vi.fn().mockResolvedValue(undefined);
    const videoClient = {
      ensureCaptionsEnabled,
      video: { sendSignal },
    } as unknown as VideoClient;
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);

    await expect(
      restartCaptionsAfterServerRotation({ sessionId: 'session-id', sessionService, videoClient })
    ).resolves.toBeUndefined();

    expect(ensureCaptionsEnabled).toHaveBeenCalledTimes(3);
    expect(consoleErrorSpy).toHaveBeenCalledWith(
      '[Error] Failed to restart captions after server rotation',
      expect.objectContaining({ sessionId: 'session-id', error: restartError })
    );
    expect(sendSignal).toHaveBeenCalledWith(
      { type: 'captions', data: JSON.stringify({ event: 'restartFailed' }) },
      'session-id'
    );

    consoleErrorSpy.mockRestore();
  });
});
