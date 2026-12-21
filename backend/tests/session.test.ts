import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import closeServer from './helpers/closeServer';
import type { Mock } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { Server } from 'http';
import InMemorySessionStorage from '../storage/inMemorySessionStorage';
import mockVonageConfig from '../helpers/__mocks__/config';
import getSessionStorageService from '../sessionStorageService';
import { decodeSessionKey } from '@common/helpers';
import mockVonageVideoSdk, {
  DEFAULT_CAPTIONS_ID as validCaptionsId,
  DEFAULT_VALID_SESSION_ID as validSessionId,
} from './helpers/mockVonageVideoSdk';

const validSessionKey = jwt.sign(
  {
    sessionId:
      '1_MX5kMTI1YjFmMC1kY2IyLTQ3NDctYjlkYS1kODI5N2I4ZGE0OTd-fjE3NzU3OTYxNTgwMjd-ajhINStXdExUNlc0YlNodk9QSXVYUFdCfn5-',
    roomName: 'awesome-room-name',
  },
  process.env.SESSION_KEY_SECRET!
);

vi.doMock('../helpers/config', mockVonageConfig);

await mockVonageVideoSdk({
  validSessionId,
  videoOverrides: {
    getArchive: (archiveId: string) =>
      Promise.resolve({
        id: archiveId,
        status: 'started',
        sessionId: decodeSessionKey({ sessionKey: validSessionKey }).sessionId,
      }),
  },
});

const startServer = (await import('../server')).default;
const sessionService = getSessionStorageService();
type MockedVideoInstance = { startArchive: Mock; enableCaptions: Mock; disableCaptions: Mock };

const { Video: VideoMock } = (await import('@vonage/video')) as unknown as {
  Video: Mock<unknown[], MockedVideoInstance>;
};

/**
 * Capture the singleton Video instance created at module load time (in video.ts and session.ts).
 * Must be captured here — before any test runs — because clearMocks:true wipes mock.results
 * after each test, making it unreachable inside beforeAll or test bodies.
 * video.ts creates its VideoClient (and thus its Video instance) first, so index 0 is the one
 * used by the route handlers in video.ts.
 */
const singletonVideoInstance = getMockedVideoInstances()[0];

describe.each([['InMemorySessionStorage', new InMemorySessionStorage()]])(
  '/session using %s',
  (_storageName, sessionStorage) => {
    let server: Server;
    const roomName = 'awesome-room-name';

    beforeAll(async () => {
      server = await startServer(0);
      await sessionStorage.setSession({
        roomName,
        sessionKey: validSessionKey,
        sessionId: validSessionId,
      });
    });

    afterAll(() => closeServer(server));

    describe('GET requests', () => {
      it('returns a 200 when creating a room', async () => {
        const res = await request(server).get(`/session/${roomName}`);
        expect(res.statusCode).toEqual(200);
      });
    });

    describe('POST requests', () => {
      describe('archiving', () => {
        it('stops archive without archiveId when stored in session (server rotation scenario)', async () => {
          // Setup: Store an archiveId in session storage
          await sessionService.setArchiveIds({
            sessionId: validSessionId,
            archiveIds: ['archive-id'],
          });

          // Call stopArchive through v2 endpoint without archiveId
          // Middleware should inject it from storage
          const res = await request(server)
            .post('/v2/stopArchive')
            .set('Content-Type', 'application/json')
            .send({ sessionKey: validSessionKey });

          expect(res.statusCode).toEqual(200);
          // The middleware successfully injected the archiveId and stopped the archive
          expect(res.body).toHaveProperty('result');
        });
      });

      describe('/v2 hooks', () => {
        beforeAll(async () => {
          await sessionService.setSession({
            roomName,
            sessionKey: validSessionKey,
            sessionId: validSessionId,
          });
        });

        it('stores session key via onSettled after createSession', async () => {
          const roomNameFromHook = 'hooks-on-settled-room';

          const response = await request(server)
            .post('/v2/createSession')
            .set('Content-Type', 'application/json')
            .send({ roomName: roomNameFromHook });

          const sessionKey = await sessionService.getSessionKeyByRoomName({
            roomName: roomNameFromHook,
          });

          expect(response.statusCode).toEqual(200);
          expect(sessionKey).toEqual(expect.any(String));
        });

        it.each([
          ['/v2/hooks/archive', 'Invalid archive hook payload'],
          ['/v2/hooks/captions', 'Invalid captions hook payload'],
          ['/v2/hooks/session', 'Invalid session hook payload'],
        ])(
          'answers %s with a 400 instead of crashing on a malformed payload',
          async (route, fallbackMessage) => {
            expect.assertions(4);

            // A malformed body fails the Zod schema. The handler is wrapped in httpHandler, so
            // the rejection reaches the error middleware instead of becoming an unhandled
            // rejection that kills the process and leaves the request hanging.
            const response = await request(server)
              .post(route)
              .set('Content-Type', 'application/json')
              .send({});

            expect(response.statusCode).toEqual(400);
            expect(response.body.message).toEqual(fallbackMessage);
            // The response goes through exportSafely(), so captured request internals must
            // not leak to clients.
            expect(response.body).not.toHaveProperty('configHeaders');
            expect(response.body).not.toHaveProperty('config');
          }
        );

        it('handles non-actionable and actionable captions events', async () => {
          await sessionService.setCaptionsId({
            sessionId: validSessionId,
            captionsId: 'captions-id-initial',
          });

          const ignoredResponse = await request(server)
            .post('/v2/hooks/captions')
            .set('Content-Type', 'application/json')
            .send(createCaptionsHookPayload({ status: 'transcribing' }));

          const captionsIdAfterIgnored = await sessionService.getCaptionsId({
            sessionId: validSessionId,
          });

          const startedResponse = await request(server)
            .post('/v2/hooks/captions')
            .set('Content-Type', 'application/json')
            .send(
              createCaptionsHookPayload({
                status: 'started',
                captionsId: 'captions-id-updated',
              })
            );

          const captionsIdAfterStarted = await sessionService.getCaptionsId({
            sessionId: validSessionId,
          });

          expect(ignoredResponse.statusCode).toEqual(200);
          expect(captionsIdAfterIgnored).toEqual('captions-id-initial');
          expect(startedResponse.statusCode).toEqual(200);
          expect(captionsIdAfterStarted).toEqual('captions-id-updated');
        });

        it('accepts captions events that omit stream', async () => {
          const { stream: _stream, ...payload } = createCaptionsHookPayload({
            captionsId: 'captions-id-from-vonage',
          });

          const response = await request(server)
            .post('/v2/hooks/captions')
            .set('Content-Type', 'application/json')
            .send(payload);

          const captionsId = await sessionService.getCaptionsId({ sessionId: validSessionId });

          expect(response.statusCode).toEqual(200);
          expect(captionsId).toEqual('captions-id-from-vonage');
        });

        it('logs only the received keys when a captions event is invalid', async () => {
          const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

          const response = await request(server)
            .post('/v2/hooks/captions')
            .set('Content-Type', 'application/json')
            .send({ sessionId: validSessionId, secretValue: 'do-not-log' });

          expect(response.statusCode).toEqual(400);
          expect(warnSpy).toHaveBeenCalledWith(
            '[hooks/captions] Invalid payload',
            expect.objectContaining({ receivedKeys: ['sessionId', 'secretValue'] })
          );
          expect(JSON.stringify(warnSpy.mock.calls)).not.toContain('do-not-log');

          warnSpy.mockRestore();
        });

        it('handles non-actionable, started, and stopped archive events', async () => {
          await sessionService.setArchiveIds({
            sessionId: validSessionId,
            archiveIds: ['archive-id-1', 'archive-id-2'],
          });

          const ignoredResponse = await request(server)
            .post('/v2/hooks/archive')
            .set('Content-Type', 'application/json')
            .send(createArchiveHookPayload({ status: 'paused', id: 'archive-id-paused' }));

          const archiveIdsAfterIgnored = await sessionService.getArchiveIds({
            sessionId: validSessionId,
          });

          const startedResponse = await request(server)
            .post('/v2/hooks/archive')
            .set('Content-Type', 'application/json')
            .send(createArchiveHookPayload({ status: 'started', id: 'archive-id-3' }));

          const archiveIdsAfterStarted = await sessionService.getArchiveIds({
            sessionId: validSessionId,
          });

          const stoppedResponse = await request(server)
            .post('/v2/hooks/archive')
            .set('Content-Type', 'application/json')
            .send(createArchiveHookPayload({ status: 'stopped', id: 'archive-id-2' }));

          const archiveIdsAfterStopped = await sessionService.getArchiveIds({
            sessionId: validSessionId,
          });

          expect(ignoredResponse.statusCode).toEqual(200);
          expect(archiveIdsAfterIgnored).toEqual(['archive-id-1', 'archive-id-2']);
          expect(startedResponse.statusCode).toEqual(200);
          expect(archiveIdsAfterStarted).toEqual(['archive-id-1', 'archive-id-2', 'archive-id-3']);
          expect(stoppedResponse.statusCode).toEqual(200);
          expect(archiveIdsAfterStopped).toEqual(['archive-id-1', 'archive-id-3']);
        });

        it('ignores non-destroyed session events and cleans up on sessionDestroyed', async () => {
          await sessionService.setCaptionsId({
            sessionId: validSessionId,
            captionsId: validCaptionsId,
          });

          await sessionService.setArchiveIds({
            sessionId: validSessionId,
            archiveIds: ['archive-id-1'],
          });

          const ignoredResponse = await request(server)
            .post('/v2/hooks/session')
            .set('Content-Type', 'application/json')
            .send(createSessionHookPayload({ event: 'sessionCreated' }));

          const captionsIdAfterIgnored = await sessionService.getCaptionsId({
            sessionId: validSessionId,
          });
          const archiveIdsAfterIgnored = await sessionService.getArchiveIds({
            sessionId: validSessionId,
          });

          const destroyedResponse = await request(server)
            .post('/v2/hooks/session')
            .set('Content-Type', 'application/json')
            .send(createSessionHookPayload({ event: 'sessionDestroyed' }));

          const captionsIdAfterDestroyed = await sessionService.getCaptionsId({
            sessionId: validSessionId,
          });
          const archiveIdsAfterDestroyed = await sessionService.getArchiveIds({
            sessionId: validSessionId,
          });

          expect(ignoredResponse.statusCode).toEqual(200);
          expect(captionsIdAfterIgnored).toEqual(validCaptionsId);
          expect(archiveIdsAfterIgnored).toEqual(['archive-id-1']);
          expect(destroyedResponse.statusCode).toEqual(200);
          expect(captionsIdAfterDestroyed).toBeNull();
          expect(archiveIdsAfterDestroyed).toEqual([]);
        });

        describe('server rotation archiving recovery', () => {
          beforeEach(async () => {
            await sessionService.setSession({
              roomName,
              sessionKey: validSessionKey,
              sessionId: validSessionId,
            });
          });

          it('/hooks/session with reason=serverRotation sets serverRotationPending flag', async () => {
            await sessionService.setCaptionsId({
              sessionId: validSessionId,
              captionsId: 'captions-id-preserved',
            });

            await sessionService.setArchiveIds({
              sessionId: validSessionId,
              archiveIds: ['archive-id-active'],
            });

            const response = await request(server)
              .post('/v2/hooks/session')
              .set('Content-Type', 'application/json')
              .send(
                createSessionHookPayload({ event: 'sessionDestroyed', reason: 'serverRotation' })
              );

            const serverRotationPending = await sessionService.getServerRotationPending({
              sessionId: validSessionId,
            });
            const captionsIdAfterRotation = await sessionService.getCaptionsId({
              sessionId: validSessionId,
            });
            const archiveIdsAfterRotation = await sessionService.getArchiveIds({
              sessionId: validSessionId,
            });

            expect(response.statusCode).toEqual(200);
            expect(serverRotationPending).toBe(1);
            expect(captionsIdAfterRotation).toEqual('captions-id-preserved');
            expect(archiveIdsAfterRotation).toEqual(['archive-id-active']);
          });

          it('/hooks/archive stopped with serverRotationPending=true triggers startArchive', async () => {
            singletonVideoInstance.startArchive.mockClear();

            await sessionService.setArchiveIds({
              sessionId: validSessionId,
              archiveIds: ['archive-id-active'],
            });

            await sessionService.setServerRotationPending({
              sessionId: validSessionId,
              pending: 1,
            });

            const response = await request(server)
              .post('/v2/hooks/archive')
              .set('Content-Type', 'application/json')
              .send(createArchiveHookPayload({ status: 'stopped', id: 'archive-id-active' }));

            const serverRotationPendingAfter = await sessionService.getServerRotationPending({
              sessionId: validSessionId,
            });

            expect(response.statusCode).toEqual(200);
            expect(serverRotationPendingAfter).toBe(0);
            expect(singletonVideoInstance.startArchive).toHaveBeenCalledTimes(1);
          });

          it('/hooks/archive stopped with name=transcription triggers startArchive with withTranscription=true', async () => {
            singletonVideoInstance.startArchive.mockClear();

            await sessionService.setArchiveIds({
              sessionId: validSessionId,
              archiveIds: ['transcription-archive-id'],
            });

            await sessionService.setServerRotationPending({
              sessionId: validSessionId,
              pending: 1,
            });

            const response = await request(server)
              .post('/v2/hooks/archive')
              .set('Content-Type', 'application/json')
              .send(
                createArchiveHookPayload({
                  status: 'stopped',
                  id: 'transcription-archive-id',
                  name: 'transcription',
                })
              );

            expect(response.statusCode).toEqual(200);
            expect(singletonVideoInstance.startArchive).toHaveBeenCalledTimes(1);
            expect(singletonVideoInstance.startArchive).toHaveBeenCalledWith(
              expect.any(String),
              expect.objectContaining({
                hasTranscription: true,
                name: 'transcription',
              })
            );
          });

          it('/hooks/archive stopped with name=transcription preserves withSummary=false chosen in /v2/startArchive', async () => {
            const { sessionId } = decodeSessionKey({ sessionKey: validSessionKey });
            await sessionService.setSession({ roomName, sessionKey: validSessionKey, sessionId });

            await request(server)
              .post('/v2/startArchive')
              .set('Content-Type', 'application/json')
              .send({ sessionKey: validSessionKey, withTranscription: true, withSummary: false })
              .expect(200);

            singletonVideoInstance.startArchive.mockClear();

            await sessionService.setArchiveIds({
              sessionId,
              archiveIds: ['transcription-archive-id'],
            });

            await sessionService.setServerRotationPending({
              sessionId,
              pending: 1,
            });

            const response = await request(server)
              .post('/v2/hooks/archive')
              .set('Content-Type', 'application/json')
              .send(
                createArchiveHookPayload({
                  sessionId,
                  status: 'stopped',
                  id: 'transcription-archive-id',
                  name: 'transcription',
                })
              );

            expect(response.statusCode).toEqual(200);
            expect(singletonVideoInstance.startArchive).toHaveBeenCalledTimes(1);
            expect(singletonVideoInstance.startArchive).toHaveBeenCalledWith(
              expect.any(String),
              expect.objectContaining({
                hasTranscription: true,
                name: 'transcription',
                transcriptionProperties: expect.objectContaining({
                  hasSummary: false,
                }),
              })
            );
          });

          it('/hooks/archive stopped without serverRotationPending does NOT trigger startArchive', async () => {
            singletonVideoInstance.startArchive.mockClear();

            await sessionService.setArchiveIds({
              sessionId: validSessionId,
              archiveIds: ['archive-id-active'],
            });

            const response = await request(server)
              .post('/v2/hooks/archive')
              .set('Content-Type', 'application/json')
              .send(createArchiveHookPayload({ status: 'stopped', id: 'archive-id-active' }));

            expect(response.statusCode).toEqual(200);
            expect(singletonVideoInstance.startArchive).not.toHaveBeenCalled();
          });
        });

        describe('server rotation captions recovery', () => {
          beforeEach(async () => {
            await sessionService.setSession({
              roomName,
              sessionKey: validSessionKey,
              sessionId: validSessionId,
            });
            await sessionService.setCaptionsRestartFlag({
              sessionId: validSessionId,
              captionsId: null,
            });
            singletonVideoInstance.enableCaptions.mockClear();
          });

          it('/hooks/session with reason=serverRotation sets captionsRestartFlag, preserves captionsId and does not disable captions', async () => {
            await sessionService.setCaptionsId({
              sessionId: validSessionId,
              captionsId: 'captions-id-active',
            });
            singletonVideoInstance.disableCaptions.mockClear();

            const response = await request(server)
              .post('/v2/hooks/session')
              .set('Content-Type', 'application/json')
              .send(
                createSessionHookPayload({ event: 'sessionDestroyed', reason: 'serverRotation' })
              );

            const captionsRestartFlag = await sessionService.getCaptionsRestartFlag({
              sessionId: validSessionId,
            });
            const captionsIdAfterRotation = await sessionService.getCaptionsId({
              sessionId: validSessionId,
            });

            expect(response.statusCode).toEqual(200);
            expect(captionsRestartFlag).toEqual('captions-id-active');
            expect(captionsIdAfterRotation).toEqual('captions-id-active');
            expect(singletonVideoInstance.disableCaptions).not.toHaveBeenCalled();
          });

          it('/hooks/session with reason other than serverRotation disables captions and clears captionsId', async () => {
            await sessionService.setCaptionsId({
              sessionId: validSessionId,
              captionsId: 'captions-id-active',
            });
            singletonVideoInstance.disableCaptions.mockClear();

            const response = await request(server)
              .post('/v2/hooks/session')
              .set('Content-Type', 'application/json')
              .send(createSessionHookPayload({ event: 'sessionDestroyed', reason: 'other' }));

            const captionsIdAfter = await sessionService.getCaptionsId({
              sessionId: validSessionId,
            });

            expect(response.statusCode).toEqual(200);
            expect(singletonVideoInstance.disableCaptions).toHaveBeenCalledWith(
              'captions-id-active'
            );
            expect(captionsIdAfter).toBeNull();
          });

          it('/hooks/session with reason other than serverRotation clears a leftover captionsRestartFlag', async () => {
            await sessionService.setCaptionsId({
              sessionId: validSessionId,
              captionsId: 'captions-id-active',
            });
            await sessionService.setCaptionsRestartFlag({
              sessionId: validSessionId,
              captionsId: 'captions-id-active',
            });

            const response = await request(server)
              .post('/v2/hooks/session')
              .set('Content-Type', 'application/json')
              .send(createSessionHookPayload({ event: 'sessionDestroyed', reason: 'other' }));

            const captionsRestartFlagAfter = await sessionService.getCaptionsRestartFlag({
              sessionId: validSessionId,
            });

            expect(response.statusCode).toEqual(200);
            expect(captionsRestartFlagAfter).toBeNull();
          });

          it('/hooks/session with reason=serverRotation and no captionsId sets no flag', async () => {
            await sessionService.setCaptionsId({ sessionId: validSessionId, captionsId: null });

            const response = await request(server)
              .post('/v2/hooks/session')
              .set('Content-Type', 'application/json')
              .send(
                createSessionHookPayload({ event: 'sessionDestroyed', reason: 'serverRotation' })
              );

            const captionsRestartFlag = await sessionService.getCaptionsRestartFlag({
              sessionId: validSessionId,
            });

            expect(response.statusCode).toEqual(200);
            expect(captionsRestartFlag).toBeNull();
          });

          it('matching sessionStatus stopped webhook restarts captions and clears the flag', async () => {
            await sessionService.setCaptionsId({
              sessionId: validSessionId,
              captionsId: 'captions-id-active',
            });
            await sessionService.setCaptionsRestartFlag({
              sessionId: validSessionId,
              captionsId: 'captions-id-active',
            });

            const response = await request(server)
              .post('/v2/hooks/captions')
              .set('Content-Type', 'application/json')
              .send(
                realSessionLevelStoppedPayload({
                  sessionId: validSessionId,
                  captionsId: 'captions-id-active',
                })
              );

            const captionsRestartFlag = await sessionService.getCaptionsRestartFlag({
              sessionId: validSessionId,
            });
            const captionsId = await sessionService.getCaptionsId({ sessionId: validSessionId });

            expect(response.statusCode).toEqual(200);
            expect(singletonVideoInstance.enableCaptions).toHaveBeenCalledTimes(1);
            expect(captionsRestartFlag).toBeNull();
            expect(captionsId).toBeNull();
          });

          it('captions self-healed by Vonage after a migration are disabled and then restarted for the active streams', async () => {
            await sessionService.setCaptionsId({
              sessionId: validSessionId,
              captionsId: 'captions-id-active',
            });
            singletonVideoInstance.disableCaptions.mockClear();
            singletonVideoInstance.enableCaptions.mockClear();

            const selfHealedResponse = await request(server)
              .post('/v2/hooks/captions')
              .set('Content-Type', 'application/json')
              .send(
                realSelfHealedAfterMigrationPayload({
                  sessionId: validSessionId,
                  captionsId: 'captions-id-active',
                })
              );

            expect(selfHealedResponse.statusCode).toEqual(200);
            expect(singletonVideoInstance.disableCaptions).toHaveBeenCalledWith(
              'captions-id-active'
            );
            expect(singletonVideoInstance.enableCaptions).not.toHaveBeenCalled();

            const restartResponse = await request(server)
              .post('/v2/hooks/captions')
              .set('Content-Type', 'application/json')
              .send(
                realSessionLevelStoppedPayload({
                  sessionId: validSessionId,
                  captionsId: 'captions-id-active',
                })
              );

            expect(restartResponse.statusCode).toEqual(200);
            expect(singletonVideoInstance.enableCaptions).toHaveBeenCalledTimes(1);
          });

          it('the same stopped webhook sent twice only restarts captions once', async () => {
            await sessionService.setCaptionsId({
              sessionId: validSessionId,
              captionsId: 'captions-id-active',
            });
            await sessionService.setCaptionsRestartFlag({
              sessionId: validSessionId,
              captionsId: 'captions-id-active',
            });

            const payload = createCaptionsHookPayload({
              event: 'sessionStatus',
              status: 'stopped',
              captionsId: 'captions-id-active',
            });

            await request(server)
              .post('/v2/hooks/captions')
              .set('Content-Type', 'application/json')
              .send(payload);
            const secondResponse = await request(server)
              .post('/v2/hooks/captions')
              .set('Content-Type', 'application/json')
              .send(payload);

            expect(secondResponse.statusCode).toEqual(200);
            expect(singletonVideoInstance.enableCaptions).toHaveBeenCalledTimes(1);
          });

          it('a stopped webhook without a flag does NOT restart captions', async () => {
            await sessionService.setCaptionsId({
              sessionId: validSessionId,
              captionsId: 'captions-id-active',
            });

            const response = await request(server)
              .post('/v2/hooks/captions')
              .set('Content-Type', 'application/json')
              .send(
                createCaptionsHookPayload({
                  event: 'sessionStatus',
                  status: 'stopped',
                  captionsId: 'captions-id-active',
                })
              );

            expect(response.statusCode).toEqual(200);
            expect(singletonVideoInstance.enableCaptions).not.toHaveBeenCalled();
          });

          it('a stopped webhook with a captionsId different from the flag does NOT restart captions', async () => {
            await sessionService.setCaptionsId({
              sessionId: validSessionId,
              captionsId: 'captions-id-active',
            });
            await sessionService.setCaptionsRestartFlag({
              sessionId: validSessionId,
              captionsId: 'captions-id-active',
            });

            const response = await request(server)
              .post('/v2/hooks/captions')
              .set('Content-Type', 'application/json')
              .send(
                createCaptionsHookPayload({
                  event: 'sessionStatus',
                  status: 'stopped',
                  captionsId: 'captions-id-unrelated',
                })
              );

            const captionsRestartFlagAfter = await sessionService.getCaptionsRestartFlag({
              sessionId: validSessionId,
            });

            expect(response.statusCode).toEqual(200);
            expect(singletonVideoInstance.enableCaptions).not.toHaveBeenCalled();
            expect(captionsRestartFlagAfter).toEqual('captions-id-active');
          });

          it('a stopped webhook with a captionsId different from the stored one leaves the stored id untouched', async () => {
            await sessionService.setCaptionsId({
              sessionId: validSessionId,
              captionsId: 'captions-id-stored',
            });

            const response = await request(server)
              .post('/v2/hooks/captions')
              .set('Content-Type', 'application/json')
              .send(
                createCaptionsHookPayload({
                  event: 'sessionStatus',
                  status: 'stopped',
                  captionsId: 'captions-id-unrelated',
                })
              );

            const captionsIdAfter = await sessionService.getCaptionsId({
              sessionId: validSessionId,
            });

            expect(response.statusCode).toEqual(200);
            expect(captionsIdAfter).toEqual('captions-id-stored');
          });

          it('a per-stream stopped webhook carrying the job captionsId does NOT clear the stored captionsId', async () => {
            await sessionService.setCaptionsId({
              sessionId: validSessionId,
              captionsId: 'captions-id-active',
            });

            const response = await request(server)
              .post('/v2/hooks/captions')
              .set('Content-Type', 'application/json')
              .send(
                realPerStreamStoppedPayload({
                  sessionId: validSessionId,
                  captionsId: 'captions-id-active',
                  streamId: 'stream-id-1',
                })
              );

            const captionsIdAfter = await sessionService.getCaptionsId({
              sessionId: validSessionId,
            });

            expect(response.statusCode).toEqual(200);
            expect(captionsIdAfter).toEqual('captions-id-active');
          });

          it('a per-stream failure while the session is still transcribing is a no-op', async () => {
            await sessionService.setCaptionsId({
              sessionId: validSessionId,
              captionsId: 'captions-id-active',
            });

            const response = await request(server)
              .post('/v2/hooks/captions')
              .set('Content-Type', 'application/json')
              .send(
                realPerStreamFailedWhileTranscribingPayload({
                  sessionId: validSessionId,
                  captionsId: 'captions-id-active',
                  streamId: 'stream-id-1',
                })
              );

            const captionsIdAfter = await sessionService.getCaptionsId({
              sessionId: validSessionId,
            });

            expect(response.statusCode).toEqual(200);
            expect(captionsIdAfter).toEqual('captions-id-active');
          });
        });
      });
    });
  }
);

function getMockedVideoInstances(): MockedVideoInstance[] {
  return VideoMock.mock.results
    .filter((result) => result.type === 'return')
    .map((result) => result.value);
}

/**
 * Payload shape captured from a real Vonage session-level "stopped" captions webhook during
 * manual server rotation testing (ngrok), with only sessionId/captionsId parameterized.
 */
function realSessionLevelStoppedPayload({
  sessionId,
  captionsId,
}: {
  sessionId: string;
  captionsId: string;
}) {
  return {
    captionsId,
    reason: 'Session migration in progress.',
    sessionId,
    event: 'sessionStatus',
    status: 'stopped',
    provider: 'aws-transcribe',
    languageCode: 'en-US',
    targetLanguageCode: 'en-US',
    projectId: '21cac582-688a-406e-8ab6-91bcbe6a0491',
    createdAt: 1797371306,
    updatedAt: 1797371420,
    group: 'captions',
  };
}

/**
 * Payload shape captured from a real Vonage session-level "started" captions webhook, sent when
 * Vonage restarts the captions job itself after a server rotation, keeping the same captionsId.
 */
function realSelfHealedAfterMigrationPayload({
  sessionId,
  captionsId,
}: {
  sessionId: string;
  captionsId: string;
}) {
  return {
    captionsId,
    reason: 'Session restarted due to session migration',
    sessionId,
    event: 'sessionStatus',
    status: 'started',
    provider: 'aws-transcribe',
    languageCode: 'en-US',
    targetLanguageCode: 'en-US',
    projectId: '21cac582-688a-406e-8ab6-91bcbe6a0491',
    createdAt: 1797371306,
    updatedAt: 1797371420,
    group: 'captions',
  };
}

/**
 * Payload shape captured from a real Vonage per-stream "stopped" captions webhook during manual
 * testing, sent when a single participant's stream stops while the captions job otherwise
 * keeps running for the rest of the session.
 */
function realPerStreamStoppedPayload({
  sessionId,
  captionsId,
  streamId,
}: {
  sessionId: string;
  captionsId: string;
  streamId: string;
}) {
  return {
    captionsId,
    reason: 'Stopped captioning stream.',
    sessionId,
    languageCode: 'en-US',
    duration: 114,
    createdAt: 1797371306,
    provider: 'aws-transcribe',
    stream: { streamId, streamStatus: 'stopped' },
    event: 'streamStatus',
    projectId: '21cac582-688a-406e-8ab6-91bcbe6a0491',
    targetLanguageCode: 'en-US',
    status: 'stopped',
    updatedAt: 1797371420,
    group: 'captions',
  };
}

/**
 * Payload shape captured from a real Vonage webhook sent when a single stream fails to be
 * captioned while the session's top-level status is still "transcribing" for the other streams.
 */
function realPerStreamFailedWhileTranscribingPayload({
  sessionId,
  captionsId,
  streamId,
}: {
  sessionId: string;
  captionsId: string;
  streamId: string;
}) {
  return {
    captionsId,
    reason: 'failed to caption the audio stream',
    sessionId,
    languageCode: 'en-US',
    duration: 182,
    createdAt: 1797437085,
    provider: 'aws-transcribe',
    stream: { streamId, streamStatus: 'failed' },
    event: 'streamStatus',
    projectId: '21cac582-688a-406e-8ab6-91bcbe6a0491',
    targetLanguageCode: 'en-US',
    status: 'transcribing',
    updatedAt: 1797437268,
    group: 'captions',
  };
}

function createCaptionsHookPayload(overrides: Partial<Record<string, unknown>> = {}) {
  return {
    captionsId: 'caption-id-1',
    projectId: 'project-id-1',
    sessionId: validSessionId,
    status: 'started',
    createdAt: Date.now(),
    updatedAt: Date.now(),
    provider: 'aws-transcribe',
    languageCode: 'en-US',
    stream: {
      streamId: 'stream-id-1',
      streamStatus: 'started',
    },
    group: 'captions',
    ...overrides,
  };
}

function createArchiveHookPayload(overrides: Partial<Record<string, unknown>> = {}) {
  return {
    id: 'archive-id-1',
    event: 'archive',
    sessionId: validSessionId,
    status: 'started',
    createdAt: Date.now(),
    duration: 0,
    partnerId: 'partner-id-1',
    size: 0,
    url: null,
    reason: 'none',
    ...overrides,
  };
}

function createSessionHookPayload(overrides: Partial<Record<string, unknown>> = {}) {
  return {
    sessionId: validSessionId,
    event: 'sessionDestroyed',
    ...overrides,
  };
}
