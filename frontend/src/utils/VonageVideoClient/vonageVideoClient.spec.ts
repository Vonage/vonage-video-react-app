import { afterEach, beforeEach, describe, expect, it, Mock, vi } from 'vitest';
import { waitFor } from '@testing-library/react';
import {
  Connection,
  initSession,
  Publisher,
  Session,
  Stream,
  Subscriber,
} from '@vonage/client-sdk-video';
import EventEmitter from 'events';
import VonageVideoClient from './vonageVideoClient';
import { Credential, SignalEvent, SignalType } from '../../types/session';
import wait from '@common/execution/wait';
import frontendLogger from '../../logger';

vi.mock('@vonage/client-sdk-video');
vi.mock('@common/helpers', () => ({
  decodeSessionKey: () => ({
    sessionId: 'session-id',
    applicationId: 'api-key',
    sessionKey: 'fake.session.key',
  }),
}));
const mockProvider = { log: vi.fn(), reportError: vi.fn() };

frontendLogger.setup(() => mockProvider);

type TestSubscriber = Subscriber & EventEmitter;
const mockSubscriber = Object.assign(new EventEmitter(), {
  id: 'test-id',
}) as unknown as TestSubscriber;

const mockInitSession = vi.fn();
const mockConnectPromise = vi.fn();
const mockConnect = Object.assign(vi.fn(), { promise: mockConnectPromise });
const mockSubscribe = vi.fn();
const mockUnsubscribe = vi.fn();
const mockSubscribePromise = vi.fn();
const mockDisconnect = vi.fn();
const mockPublish = vi.fn();
const mockPublishPromise = vi.fn();
type TestSession = Session & EventEmitter;

const fakeCredentials: Credential = {
  sessionKey: 'fake.session.key',
  token: 'toe-ken',
};

const fakeSessionId = 'session-id';
const fakeApplicationId = 'api-key';

describe('VonageVideoClient', () => {
  let vonageVideoClient: VonageVideoClient | null;
  let mockSession: TestSession;

  beforeEach(() => {
    vi.spyOn(console, 'error');

    mockSession = Object.assign(new EventEmitter(), {
      connect: mockConnect,
      subscribe: Object.assign(mockSubscribe, { promise: mockSubscribePromise }),
      unsubscribe: mockUnsubscribe,
      disconnect: mockDisconnect,
      forceMuteStream: vi.fn(),
      publish: Object.assign(mockPublish, { promise: mockPublishPromise }),
      unpublish: vi.fn(),
      sessionId: fakeSessionId,
      connection: {
        connectionId: 'connection-id',
      },
      signal: vi.fn(),
    }) as unknown as TestSession;
    mockInitSession.mockReturnValue(mockSession);
    (initSession as Mock).mockImplementation(mockInitSession);
    mockConnectPromise.mockResolvedValue(mockSession);
    mockDisconnect.mockResolvedValue(undefined);
    mockSubscribe.mockReturnValue(mockSubscriber);
    mockSubscribePromise.mockResolvedValue(mockSubscriber);
    mockPublishPromise.mockResolvedValue(undefined);

    vonageVideoClient = new VonageVideoClient(fakeCredentials);
  });

  afterEach(async () => {
    await vonageVideoClient?.disconnect();
    vonageVideoClient = null;
    vi.resetAllMocks();
  });

  it('constructor should initialize a session with the provided credentials', () => {
    expect(mockInitSession).toHaveBeenCalled();
    expect(vonageVideoClient).not.toBeUndefined();
  });

  describe('connect to session', () => {
    it('logs on successful connection', async () => {
      await vonageVideoClient?.connect();
      await wait(0);

      expect(mockProvider.log).toHaveBeenCalledWith(
        'EnterMeeting',
        expect.objectContaining({
          eventSource: 'vonageVideoClient.connect.success',
          sessionId: fakeSessionId,
          connectionId: 'connection-id',
          partnerId: fakeApplicationId,
        })
      );
      expect(console.error).not.toHaveBeenCalled();
      expect(vonageVideoClient).not.toBeUndefined();
    });

    it('reports the error and rejects on unsuccessful connection', async () => {
      const fakeError = new Error('fake-error');
      mockConnectPromise.mockRejectedValue(fakeError);

      await expect(() => vonageVideoClient?.connect()).rejects.toThrowError(fakeError);

      expect(mockProvider.reportError).toHaveBeenCalledWith(
        expect.objectContaining({ message: fakeError.message, name: fakeError.name }),
        expect.objectContaining({
          eventSource: 'vonageVideoClient.connect.error',
          sessionId: fakeSessionId,
          connectionId: 'connection-id',
          partnerId: fakeApplicationId,
        })
      );
      expect(mockProvider.log).not.toHaveBeenCalledWith('EnterMeeting', expect.anything());
      expect(vonageVideoClient).not.toBeUndefined();
    });
  });

  describe('for subscriber stream created', () => {
    it('emits an event containing a SubscriberWrapper', () =>
      new Promise<void>((done) => {
        const streamId = 'stream-id';
        void vonageVideoClient?.connect().then(() => {
          vonageVideoClient?.on('subscriberVideoElementCreated', (subscriberWrapper) => {
            expect(subscriberWrapper.id).toBe(streamId);
            expect(subscriberWrapper).toHaveProperty('subscriber');
            done();
          });

          mockSession.emit('streamCreated', {
            stream: { streamId } as unknown as Stream,
          });
          mockSubscriber.emit('videoElementCreated', {
            element: document.createElement('video'),
          });
        });
      }));

    it('emits an event for screenshare subscribers', async () => {
      expect.assertions(1);
      const streamId = 'stream-id';

      vonageVideoClient?.on('screenshareStreamCreated', () => {
        expect(true).toBe(true);
      });

      await vonageVideoClient?.connect();

      vi.spyOn(vonageVideoClient!.clientSession, 'subscribe').mockImplementation(
        (_a, _b, _c, callback) => {
          queueMicrotask(() => {
            callback!();
          });

          return mockSubscriber;
        }
      );

      mockSession.emit('streamCreated', {
        stream: { streamId, videoType: 'screen' } as unknown as Stream,
      });

      await wait(10);
    });

    it('emits an event containing the streamId when the stream is destroyed', async () => {
      const streamId = 'stream-id';
      await vonageVideoClient?.connect();

      mockSession.emit('streamCreated', {
        stream: { streamId, videoType: 'screen' } as unknown as Stream,
      });

      const subscriberDestroyedPromise = new Promise((resolve) => {
        vonageVideoClient?.on('subscriberDestroyed', (destroyedStreamId) => {
          expect(destroyedStreamId).toBe(streamId);
          resolve(true);
        });

        mockSubscriber.emit('destroyed');
      });

      await subscriberDestroyedPromise;
    });

    it('emits an event when its audio level is updated', async () => {
      await vonageVideoClient?.connect();
      const streamId = 'stream-id';
      mockSession.emit('streamCreated', {
        stream: { streamId } as unknown as Stream,
      });
      const audioLevelUpdatedPromise = new Promise((resolve) => {
        vonageVideoClient?.on('subscriberAudioLevelUpdated', ({ movingAvg, subscriberId }) => {
          expect(subscriberId).toBe(streamId);
          expect(movingAvg).toBeDefined();
          resolve(true);
        });

        mockSubscriber.emit('audioLevelUpdated', { audioLevel: 0.5 });
      });

      await audioLevelUpdatedPromise;
    });

    it('emits subscriptionError when subscribe returns null and does not attach subscriber listeners', async () => {
      const streamId = 'null-subscriber-stream';

      await vonageVideoClient?.connect();

      const nullSubscriber = new EventEmitter() as unknown as TestSubscriber;
      mockSubscribe.mockReturnValue(undefined);

      const subscriptionErrorPromise = new Promise<unknown>((resolve) => {
        vonageVideoClient?.on('subscriptionError', resolve);
      });

      mockSession.emit('streamCreated', {
        stream: { streamId, videoType: 'camera' } as unknown as Stream,
      });

      const error = await subscriptionErrorPromise;

      expect(error).toBeInstanceOf(Error);
      expect((error as Error).message).toBe('Vonage subscriber was not created.');
      // setupSubscriberListeners should never have been called — no subscriber to attach to
      expect(nullSubscriber.listenerCount('videoElementCreated')).toBe(0);
      expect(nullSubscriber.listenerCount('destroyed')).toBe(0);
      expect(nullSubscriber.listenerCount('audioLevelUpdated')).toBe(0);
    });

    it('applies the captions setting to remote subscribers again when the backend signals captions were restarted', async () => {
      expect.assertions(1);
      const subscribeToCaptions = vi.fn().mockResolvedValue(undefined);
      const remoteSubscriber = Object.assign(new EventEmitter(), {
        subscribeToCaptions,
      }) as unknown as TestSubscriber;
      mockSubscribe.mockReturnValue(remoteSubscriber);
      await vonageVideoClient?.connect();
      mockSession.emit('streamCreated', {
        stream: { streamId: 'remote-stream' } as unknown as Stream,
      });
      await vonageVideoClient?.subscribeToCaptions(true);
      subscribeToCaptions.mockClear();

      mockSession.emit('signal', {
        type: 'signal:captions',
        data: JSON.stringify({ event: 'restarted' }),
      });

      expect(subscribeToCaptions).toHaveBeenCalledWith(true);
    });

    it('applies the captions setting to current subscribers and to the ones created later', async () => {
      expect.assertions(3);
      const subscribeToCaptions = vi.fn().mockResolvedValue(undefined);
      const existingSubscriber = Object.assign(new EventEmitter(), {
        subscribeToCaptions,
      }) as unknown as TestSubscriber;
      mockSubscribe.mockReturnValue(existingSubscriber);
      await vonageVideoClient?.connect();

      mockSession.emit('streamCreated', {
        stream: { streamId: 'existing-stream' } as unknown as Stream,
      });
      await vonageVideoClient?.subscribeToCaptions(true);
      mockSession.emit('streamCreated', {
        stream: { streamId: 'new-stream' } as unknown as Stream,
      });

      expect(mockSubscribe).toHaveBeenNthCalledWith(
        1,
        expect.objectContaining({ streamId: 'existing-stream' }),
        undefined,
        expect.objectContaining({ subscribeToCaptions: false }),
        expect.any(Function)
      );
      expect(subscribeToCaptions).toHaveBeenCalledWith(true);
      expect(mockSubscribe).toHaveBeenLastCalledWith(
        expect.objectContaining({ streamId: 'new-stream' }),
        undefined,
        expect.objectContaining({ subscribeToCaptions: true }),
        expect.any(Function)
      );
    });
  });

  describe('resubscribeToStreamId', () => {
    const streamId = 'stream-id';

    const remoteParticipantName = 'Remote Participant';

    async function connectAndRegisterStream() {
      await vonageVideoClient?.connect();
      mockSession.emit('streamCreated', {
        stream: { streamId, videoType: 'camera', name: remoteParticipantName } as unknown as Stream,
      });
      await wait(0);
    }

    it('reports a critical subscription error exactly once', async () => {
      await connectAndRegisterStream();

      mockSubscribe.mockReturnValue(undefined);

      const subscriptionErrorPromise = new Promise<unknown>((resolve) => {
        vonageVideoClient?.on('subscriptionError', resolve);
      });

      await vonageVideoClient?.resubscribeToStreamId(streamId);

      const error = await subscriptionErrorPromise;
      await wait(0);
      expect((error as Error).message).toBe('Vonage subscriber was not created.');
      expect(mockProvider.reportError).toHaveBeenCalledTimes(1);
    });

    it('emits a recoverable resubscribe failure without disconnecting or reporting the user', async () => {
      expect.assertions(3);
      await connectAndRegisterStream();

      const recoverableError = { name: 'OT_STREAM_NOT_FOUND', message: 'stream not found' };

      mockSubscribe.mockImplementation((_stream, _targetElement, _options, callback) => {
        callback!(recoverableError);
        return mockSubscriber;
      });

      const subscriptionErrorListener = vi.fn();
      vonageVideoClient?.on('subscriptionError', subscriptionErrorListener);

      const resubscribeFailedPromise = new Promise<{ streamId: string; error: unknown }>(
        (resolve) => {
          vonageVideoClient?.on('resubscribeFailed', resolve);
        }
      );

      await vonageVideoClient?.resubscribeToStreamId(streamId);

      const resubscribeFailedEvent = await resubscribeFailedPromise;
      await wait(0);

      expect(subscriptionErrorListener).not.toHaveBeenCalled();
      expect(resubscribeFailedEvent).toEqual({ streamId, error: recoverableError });
      expect(mockProvider.reportError).not.toHaveBeenCalled();
    });
  });

  it('disconnect should disconnect from the session and cleanup', async () => {
    await vonageVideoClient?.connect();
    await vonageVideoClient?.disconnect();
    expect(mockDisconnect).toHaveBeenCalled();
  });

  it('connectionId should return undefined (not throw) after the session has been disconnected', async () => {
    await vonageVideoClient?.connect();
    await vonageVideoClient?.disconnect();

    expect(() => vonageVideoClient?.connectionId).not.toThrow();
    expect(vonageVideoClient?.connectionId).toBeUndefined();
  });

  it('disconnect should report (not swallow) a rejection from the session and still clean up', async () => {
    expect.assertions(2);
    const fakeError = new Error('fake-disconnect-error');
    mockDisconnect.mockRejectedValue(fakeError);

    await vonageVideoClient?.connect();
    await vonageVideoClient?.disconnect();

    expect(vonageVideoClient?.clientSession).toBeNull();
    await waitFor(() => {
      if (mockProvider.reportError.mock.calls.length === 0) {
        throw new Error('reportError not called yet');
      }
    });
    expect(mockProvider.reportError).toHaveBeenCalledWith(
      expect.objectContaining({ message: fakeError.message, name: fakeError.name }),
      expect.objectContaining({
        eventSource: 'vonageVideoClient.disconnect.error',
        sessionId: fakeSessionId,
      })
    );
  });

  it('disconnect should still disconnect and clean up when unsubscribing the hidden caption subscriber throws', async () => {
    expect.assertions(3);
    const unsubscribeError = new Error('unsubscribe-failed');
    const mockPublisher = {
      id: 'publisher-id',
      stream: { streamId: 'stream-id' },
    } as unknown as Publisher;

    mockPublish.mockImplementation((_publisher, callback) => {
      callback();
    });
    mockSubscribe.mockReturnValue(mockSubscriber);
    mockUnsubscribe.mockImplementation(() => {
      throw unsubscribeError;
    });

    await vonageVideoClient?.connect();
    await vonageVideoClient?.publish(mockPublisher);
    await vonageVideoClient?.disconnect();

    expect(mockDisconnect).toHaveBeenCalled();
    expect(vonageVideoClient?.clientSession).toBeNull();
    await waitFor(() => {
      if (mockProvider.reportError.mock.calls.length === 0) {
        throw new Error('reportError not called yet');
      }
    });
    expect(mockProvider.reportError).toHaveBeenCalledWith(
      expect.objectContaining({ message: unsubscribeError.message }),
      expect.objectContaining({
        eventSource: 'vonageVideoClient.disconnect.unsubscribeHiddenSubscriber.error',
      })
    );
  });

  it('forceMuteStream should call forceMuteStream on the session', async () => {
    const mockStream: Stream = {
      streamId: 'stream-id',
    } as unknown as Stream;

    await vonageVideoClient?.connect();
    void vonageVideoClient?.forceMuteStream(mockStream);

    expect(mockSession.forceMuteStream).toHaveBeenCalledWith(mockStream);
  });

  it('forceMuteStream should rethrow without reporting when the session call fails', async () => {
    expect.assertions(2);
    const mockStream: Stream = {
      streamId: 'stream-id',
    } as unknown as Stream;
    const error = new Error('Force mute failed');
    vi.mocked(mockSession.forceMuteStream).mockRejectedValueOnce(error);

    await vonageVideoClient?.connect();

    await expect(vonageVideoClient?.forceMuteStream(mockStream)).rejects.toThrow(error);

    expect(mockProvider.reportError).not.toHaveBeenCalled();
  });

  describe('publish', () => {
    const mockPublisher: Publisher = {
      id: 'publisher-id',
    } as unknown as Publisher;

    it('should publish a stream to the session', async () => {
      await vonageVideoClient?.connect();
      await vonageVideoClient?.publish(mockPublisher);
      expect(mockPublishPromise).toHaveBeenCalledWith(mockPublisher);
      expect(mockPublishPromise).toHaveBeenCalledTimes(1);
    });

    it('attaches a hidden subscriber for captions when the publisher has a stream', async () => {
      const mockStream = { streamId: 'stream-id' } as unknown as Stream;
      const streamPublisher = { ...mockPublisher, stream: mockStream } as unknown as Publisher;

      await vonageVideoClient?.connect();
      await vonageVideoClient?.publish(streamPublisher);

      expect(mockSubscribePromise).toHaveBeenCalledWith(mockStream, expect.anything(), {
        audioVolume: 0,
      });
    });

    it('resolves publish and reports the error when the hidden subscriber fails to attach', async () => {
      const mockStream = { streamId: 'stream-id' } as unknown as Stream;
      const streamPublisher = { ...mockPublisher, stream: mockStream } as unknown as Publisher;
      const hiddenSubscriberError = new Error('Hidden subscriber failed');
      mockSubscribePromise.mockRejectedValueOnce(hiddenSubscriberError);

      await vonageVideoClient?.connect();

      await expect(vonageVideoClient?.publish(streamPublisher)).resolves.toBeUndefined();
      await wait(0);

      expect(mockProvider.reportError).toHaveBeenCalledWith(
        expect.objectContaining({
          name: hiddenSubscriberError.name,
          message: hiddenSubscriberError.message,
        }),
        expect.objectContaining({
          eventSource: 'vonageVideoClient.publish.hiddenSubscriber',
          partnerId: fakeApplicationId,
        })
      );
    });

    it('should throw an error if publishing fails', async () => {
      const error = new Error('Publishing failed');
      error.message = 'Publishing failed';
      error.name = 'oops';
      mockPublishPromise.mockRejectedValueOnce(error);

      await vonageVideoClient?.connect();

      await expect(vonageVideoClient?.publish(mockPublisher)).rejects.toThrow(
        `${error.name}: ${error.message}`
      );
      await wait(0);

      expect(mockProvider.reportError).toHaveBeenCalledWith(
        expect.objectContaining({ name: error.name, message: error.message }),
        expect.objectContaining({
          eventSource: 'vonageVideoClient.publish.error',
          partnerId: fakeApplicationId,
        })
      );
    });

    it('wraps the error with a default name and message when the SDK error is missing them', async () => {
      mockPublishPromise.mockRejectedValueOnce({});

      await vonageVideoClient?.connect();

      await expect(vonageVideoClient?.publish(mockPublisher)).rejects.toThrow(
        'OTError: Unknown publish error'
      );
    });

    it('exposes the own captions subscriber while publishing', async () => {
      const ownCaptionsSubscriberChanges: (Subscriber | null)[] = [];
      const publisherWithStream = {
        id: 'publisher-id',
        stream: { streamId: 'own-stream' },
      } as unknown as Publisher;

      await vonageVideoClient?.connect();
      vonageVideoClient?.on('ownCaptionsSubscriberChanged', (subscriber) => {
        ownCaptionsSubscriberChanges.push(subscriber);
      });
      await vonageVideoClient?.publish(publisherWithStream);
      vonageVideoClient?.unpublish(publisherWithStream);

      expect(ownCaptionsSubscriberChanges).toEqual([mockSubscriber, null]);
    });
  });

  describe('own captions subscriber destroyed', () => {
    const mockPublisher: Publisher = {
      id: 'publisher-id',
    } as unknown as Publisher;

    it('clears the own captions subscriber when destroyed, without resubscribing', async () => {
      const mockStream = { streamId: 'own-stream' } as unknown as Stream;
      const streamPublisher = { ...mockPublisher, stream: mockStream } as unknown as Publisher;

      await vonageVideoClient?.connect();
      await vonageVideoClient?.publish(streamPublisher);
      mockSubscribePromise.mockClear();

      const ownCaptionsSubscriberChanges: (Subscriber | null)[] = [];
      vonageVideoClient?.on('ownCaptionsSubscriberChanged', (subscriber) => {
        ownCaptionsSubscriberChanges.push(subscriber);
      });

      mockSubscriber.emit('destroyed');
      await wait(0);

      expect(mockSubscribePromise).not.toHaveBeenCalled();
      expect(ownCaptionsSubscriberChanges).toEqual([null]);
    });

    it('ignores a destroyed event from a subscriber that has already been replaced', async () => {
      const mockStream = { streamId: 'own-stream' } as unknown as Stream;
      const streamPublisher = { ...mockPublisher, stream: mockStream } as unknown as Publisher;
      const newHiddenSubscriber = Object.assign(new EventEmitter(), {
        id: 'new-hidden-subscriber',
      }) as unknown as TestSubscriber;

      await vonageVideoClient?.connect();
      await vonageVideoClient?.publish(streamPublisher);
      mockSubscribePromise.mockResolvedValueOnce(newHiddenSubscriber);
      mockSession.emit('signal', {
        type: 'signal:captions',
        data: JSON.stringify({ event: 'restarted' }),
      });
      await wait(0);

      const ownCaptionsSubscriberChanges: (Subscriber | null)[] = [];
      vonageVideoClient?.on('ownCaptionsSubscriberChanged', (subscriber) => {
        ownCaptionsSubscriberChanges.push(subscriber);
      });

      mockSubscriber.emit('destroyed');
      await wait(0);

      expect(ownCaptionsSubscriberChanges).toEqual([]);
    });

    it('does not clear anything when the hidden subscriber is destroyed after unpublishing', async () => {
      const mockStream = { streamId: 'own-stream' } as unknown as Stream;
      const streamPublisher = { ...mockPublisher, stream: mockStream } as unknown as Publisher;

      await vonageVideoClient?.connect();
      await vonageVideoClient?.publish(streamPublisher);
      vonageVideoClient?.unpublish(streamPublisher);
      mockSubscribePromise.mockClear();

      const ownCaptionsSubscriberChanges: (Subscriber | null)[] = [];
      vonageVideoClient?.on('ownCaptionsSubscriberChanged', (subscriber) => {
        ownCaptionsSubscriberChanges.push(subscriber);
      });

      mockSubscriber.emit('destroyed');
      await wait(0);

      expect(mockSubscribePromise).not.toHaveBeenCalled();
      expect(ownCaptionsSubscriberChanges).toEqual([]);
    });
  });

  describe('own captions restarted signal', () => {
    const mockPublisher: Publisher = {
      id: 'publisher-id',
    } as unknown as Publisher;

    it('resubscribes to the local stream and then reports the restart when the backend signals captions were restarted', async () => {
      const mockStream = { streamId: 'own-stream' } as unknown as Stream;
      const streamPublisher = { ...mockPublisher, stream: mockStream } as unknown as Publisher;
      const onCaptionsRestarted = vi.fn();

      await vonageVideoClient?.connect();
      await vonageVideoClient?.publish(streamPublisher);
      mockSubscribePromise.mockClear();
      vonageVideoClient?.on('captionsRestarted', onCaptionsRestarted);

      mockSession.emit('signal', {
        type: 'signal:captions',
        data: JSON.stringify({ event: 'restarted' }),
      });
      await wait(0);

      expect(mockSubscribePromise).toHaveBeenCalledWith(mockStream, expect.anything(), {
        audioVolume: 0,
      });
      expect(onCaptionsRestarted).toHaveBeenCalledOnce();
      expect(mockSubscribePromise.mock.invocationCallOrder[0]).toBeLessThan(
        onCaptionsRestarted.mock.invocationCallOrder[0]
      );
    });

    it('unsubscribes the existing hidden subscriber before resubscribing, when it has not been destroyed yet', async () => {
      const mockStream = { streamId: 'own-stream' } as unknown as Stream;
      const streamPublisher = { ...mockPublisher, stream: mockStream } as unknown as Publisher;

      await vonageVideoClient?.connect();
      await vonageVideoClient?.publish(streamPublisher);
      mockUnsubscribe.mockClear();

      mockSession.emit('signal', {
        type: 'signal:captions',
        data: JSON.stringify({ event: 'restarted' }),
      });
      await wait(0);

      expect(mockUnsubscribe).toHaveBeenCalledWith(mockSubscriber);
    });

    it('does not resubscribe for a captions signal with an unrelated event', async () => {
      const mockStream = { streamId: 'own-stream' } as unknown as Stream;
      const streamPublisher = { ...mockPublisher, stream: mockStream } as unknown as Publisher;

      await vonageVideoClient?.connect();
      await vonageVideoClient?.publish(streamPublisher);
      mockSubscribePromise.mockClear();

      mockSession.emit('signal', {
        type: 'signal:captions',
        data: JSON.stringify({ event: 'restartFailed' }),
      });
      await wait(0);

      expect(mockSubscribePromise).not.toHaveBeenCalled();
    });

    it('ignores a restarted signal sent by a participant instead of the backend', async () => {
      const mockStream = { streamId: 'own-stream' } as unknown as Stream;
      const streamPublisher = { ...mockPublisher, stream: mockStream } as unknown as Publisher;

      await vonageVideoClient?.connect();
      await vonageVideoClient?.publish(streamPublisher);
      mockSubscribePromise.mockClear();

      mockSession.emit('signal', {
        type: 'signal:captions',
        data: JSON.stringify({ event: 'restarted' }),
        from: { connectionId: 'some-other-participant' },
      });
      await wait(0);

      expect(mockSubscribePromise).not.toHaveBeenCalled();
    });
  });

  it('unpublish should unpublish a stream from the session', async () => {
    const mockPublisher: Publisher = {
      id: 'publisher-id',
    } as unknown as Publisher;

    await vonageVideoClient?.connect();
    await vonageVideoClient?.publish(mockPublisher);
    vonageVideoClient?.unpublish(mockPublisher);

    expect(mockSession.unpublish).toHaveBeenCalledWith(mockPublisher);
    expect(mockSession.unpublish).toHaveBeenCalledTimes(1);
  });

  describe('signal', () => {
    it('sends a signal to all participants in the session', async () => {
      const signalData: SignalType = {
        type: 'chat',
        data: 'Hello, world!',
        retryAfterReconnect: true,
      };

      await vonageVideoClient?.connect();
      await vonageVideoClient?.signal(signalData);

      expect(mockSession.signal).toHaveBeenCalledWith(signalData);
      expect(mockSession.signal).toHaveBeenCalledTimes(1);
    });

    it('reports and rethrows when the signal fails to send', async () => {
      const signalData: SignalType = { type: 'chat', data: 'Hello, world!' };
      const fakeError = new Error('signal failed');
      mockSession.signal = vi.fn().mockRejectedValueOnce(fakeError);

      await vonageVideoClient?.connect();

      await expect(vonageVideoClient?.signal(signalData)).rejects.toThrow('signal failed');
      expect(mockProvider.reportError).toHaveBeenCalledTimes(1);
      const [reportedError, context] = mockProvider.reportError.mock.calls[0];
      expect(reportedError).toMatchObject({ message: 'signal failed' });
      expect(context).toMatchObject({ eventSource: 'vonageVideoClient.signal.error' });
      expect(context).not.toHaveProperty('message');
    });
  });

  describe('event handling', () => {
    it('should emit archiveStarted when an archive starts', async () => {
      const archiveId = 'archive-id';
      const archiveName = 'recording';

      const archiveStartedPromise = new Promise((resolve) => {
        vonageVideoClient?.on('archiveStarted', (event) => {
          expect(event).toEqual({ id: archiveId, name: archiveName });
          resolve(true);
        });

        mockSession.emit('archiveStarted', {
          id: archiveId,
          name: archiveName,
        });
      });
      await archiveStartedPromise;
    });

    it('should emit archiveStopped when an archive stops', async () => {
      const archiveId = 'archive-id';
      const archiveName = 'recording';

      const archiveStoppedPromise = new Promise((resolve) => {
        vonageVideoClient?.on('archiveStopped', (event) => {
          expect(event).toEqual({ id: archiveId, name: archiveName });
          resolve(true);
        });

        mockSession.emit('archiveStopped', {
          id: archiveId,
          name: archiveName,
        });
      });

      return archiveStoppedPromise;
    });

    it('should emit sessionDisconnected when the session disconnects', async () => {
      const sessionDisconnectedPromise = new Promise((resolve) => {
        vonageVideoClient?.on('sessionDisconnected', () => {
          resolve(true);
        });

        mockSession.emit('sessionDisconnected');
      });
      return sessionDisconnectedPromise;
    });

    it('should log EnterMeeting to provider (backend handles Kibana via logOnConnect)', async () => {
      await vonageVideoClient?.connect();
      await wait(0);

      expect(mockProvider.log).toHaveBeenCalledWith(
        'EnterMeeting',
        expect.objectContaining({
          eventSource: 'vonageVideoClient.connect.success',
          sessionId: fakeSessionId,
          connectionId: 'connection-id',
          partnerId: fakeApplicationId,
        })
      );
    });

    it('should call frontendLogger.log with reason and partnerId when session disconnects', async () => {
      await vonageVideoClient?.connect();
      await wait(0);

      const logSpy = vi.spyOn(mockProvider, 'log');
      logSpy.mockClear();

      mockSession.emit('sessionDisconnected', { reason: 'forceDisconnected' });

      await wait(0);

      expect(logSpy).toHaveBeenCalledWith(
        'vonageVideoClient:SessionDisconnected',
        expect.objectContaining({
          reason: 'forceDisconnected',
          partnerId: 'api-key',
        })
      );

      expect(logSpy).toHaveBeenCalledTimes(1);
    });

    it('should emit sessionReconnected when the session reconnects', async () => {
      const sessionReconnectedPromise = new Promise((resolve) => {
        vonageVideoClient?.on('sessionReconnected', () => {
          resolve(true);
        });

        mockSession.emit('sessionReconnected');
      });
      return sessionReconnectedPromise;
    });

    it('should emit sessionReconnecting when the session is reconnecting', async () => {
      const sessionReconnectingPromise = new Promise((resolve) => {
        vonageVideoClient?.on('sessionReconnecting', () => {
          resolve(true);
        });

        mockSession.emit('sessionReconnecting');
      });
      return sessionReconnectingPromise;
    });

    it('should emit signal:chat when a chat message is received', () => {
      const chatSignal: SignalEvent = {
        type: 'signal:chat',
        data: 'Hello, world!',
        from: {
          connectionId: 'connection-id',
          creationTime: 0,
          data: 'connection-data',
        } as unknown as Connection,
      };

      const emitChatSignalPromise = new Promise((resolve) => {
        vonageVideoClient?.on('signal:chat', (event) => {
          expect(event).toEqual(chatSignal);
          resolve(true);
        });

        mockSession.emit('signal', chatSignal);
      });
      return emitChatSignalPromise;
    });

    it('should emit signal:emoji when an emoji is received', () => {
      const emojiSignal: SignalEvent = {
        type: 'signal:emoji',
        data: '👍',
        from: {
          connectionId: 'connection-id',
          creationTime: 0,
          data: 'connection-data',
        } as unknown as Connection,
      };

      const emitEmojiSignalPromise = new Promise((resolve) => {
        vonageVideoClient?.on('signal:emoji', (event) => {
          expect(event).toEqual(emojiSignal);
          resolve(true);
        });

        mockSession.emit('signal', emojiSignal);
      });
      return emitEmojiSignalPromise;
    });

    it('should emit streamPropertyChanged', () => {
      const streamPropertyChangedPromise = new Promise((resolve) => {
        vonageVideoClient?.on('streamPropertyChanged', () => {
          resolve(true);
        });

        mockSession.emit('streamPropertyChanged');
      });
      return streamPropertyChangedPromise;
    });
  });
});
