import { Router } from 'express';
import { createVideoHandler, VideoAction } from '@api-lib';
import { createSession, startArchive, enableCaptions, joinSession } from './constants';
import { httpHandler } from '@node/routing';
import type { Request, Response } from 'express';
import { makeBadRequestErrorHandler, makeInternalErrorHandler } from '@api-lib/errors';
import SessionHookPayloadSchema from './schemas/SessionHookPayload.schema';
import CaptionsHookPayloadSchema from './schemas/CaptionsHookPayload.schema';
import ArchiveHookPayloadSchema from './schemas/ArchiveHookPayload.schema';
import { VideoSessionDetails } from '@common/types';
import { RECORDING_ARCHIVE_NAME, TRANSCRIPTION_ARCHIVE_NAME } from '@common/constants';
import { assertResult } from '@api-lib/executions';
import {
  restartArchivingAfterServerRotation,
  restartCaptionsAfterServerRotation,
  disableCaptionsAfterSelfHeal,
} from './helpers';
import getSessionStorageService from '../../sessionStorageService';
import { CaptionsStatus } from './types';
import type { VideoRouteContext } from './types/VideoRouteContext';
import type { RequestWithTokenAuth } from '../../middleware/authMiddleware/authMiddleware';
import loadConfig from '../../helpers/config';

const videoRouter = Router();

const sessionService = getSessionStorageService();

const config = loadConfig();

if (config.provider !== 'vonage') {
  throw new Error('The video routes require VIDEO_SERVICE_PROVIDER to be vonage');
}

export const videoHandler = createVideoHandler<VideoRouteContext, object>({
  createContext: ({ req, res }) => ({
    req: req as RequestWithTokenAuth,
    res,
  }),
  auth: {
    authType: 'jwt',
    applicationId: config.applicationId,
    privateKey: config.privateKey,
  },
  videoParams: {
    videoHost: config.videoHost,
  },
  sessionSigning: { secret: config.sessionKeySecret },

  /**
   * Adds the default values for the different video methods.
   *
   * @example
   * createSession:
   * - mediaMode: 'routed'
   *
   * startArchive:
   * - resolution: '1280x720'
   * - layout: { type: 'bestFit' }
   *
   * enableCaptions:
   * - languageCode: 'en-US'
   */
  handlersConfig: {
    createSession,
    joinSession,
    startArchive,
    enableCaptions,
  },
});

export const { makeVideoClient$ } = videoHandler.router$;

const videoClient = makeVideoClient$();

type ArchiveType = typeof RECORDING_ARCHIVE_NAME | typeof TRANSCRIPTION_ARCHIVE_NAME;

/**
 * Middleware to inject archiveId when not provided in stopArchive calls.
 * This handles server rotation scenarios where the frontend has a stale archiveId.
 *
 * When archiveType is provided (RECORDING_ARCHIVE_NAME | TRANSCRIPTION_ARCHIVE_NAME), we search
 * for the running archive with matching name and use its current ID. This is the preferred
 * approach as it always gets the fresh ID even after server rotation.
 */
videoHandler.use$('stopArchive', async ({ input, next, videoClient }) => {
  let { archiveId } = input as {
    sessionKey: string;
    archiveId?: string;
    archiveType?: ArchiveType;
  };
  const { sessionKey, archiveType } = input as {
    sessionKey: string;
    archiveType?: ArchiveType;
  };

  if (archiveType && sessionKey && !archiveId) {
    const { decodeSessionKey } = await import('@common/helpers');
    const { sessionId } = decodeSessionKey({ sessionKey });

    const archivesResponse = await videoClient.video.searchArchives({ sessionId });
    const matchingArchive = archivesResponse.items.find(
      (archive) => archive.name === archiveType && ['started', 'paused'].includes(archive.status)
    );

    if (matchingArchive) {
      archiveId = matchingArchive.id;
      (input as { archiveId: string }).archiveId = archiveId;
    }
  }

  if (!archiveId && sessionKey && !archiveType) {
    const { decodeSessionKey } = await import('@common/helpers');
    const { sessionId } = decodeSessionKey({ sessionKey });

    const archiveIds = await sessionService.getArchiveIds({ sessionId });

    if (archiveIds.length > 0) {
      archiveId = archiveIds[0];
      (input as { archiveId: string }).archiveId = archiveId;
    }
  }

  return next();
});

/**
 * Middleware for storing the sessionKey per SessionId.
 */
videoHandler.onSettled$(async ({ videoAction, error, result }) => {
  const isCreatingOrJoiningSession =
    !error &&
    [VideoAction.createSession, VideoAction.createSessionAndJoin, VideoAction.joinSession].includes(
      videoAction
    );

  if (!isCreatingOrJoiningSession) return;

  const { sessionId, sessionKey } = result as VideoSessionDetails;

  await sessionService.setSession({ sessionId, sessionKey });
});

/**
 * Middleware for storing archiveId immediately after starting archive.
 * This ensures stopArchive middleware can find it without waiting for webhook.
 */
videoHandler.onSettled$(async ({ videoAction, error, result }) => {
  if (error) return;
  if (videoAction !== VideoAction.startArchive) return;

  const archive = result as { id: string; sessionId: string };
  const existingArchiveIds = await sessionService.getArchiveIds({ sessionId: archive.sessionId });
  const archiveIds = [...new Set([...existingArchiveIds, archive.id])];

  await sessionService.setArchiveIds({
    sessionId: archive.sessionId,
    archiveIds,
  });
});

videoHandler.use$('startArchive', async ({ input, assertInput, next }) => {
  const { sessionKey, withTranscription, withSummary } = assertInput(input);

  if (!withTranscription) return next();

  const { decodeSessionKey } = await import('@common/helpers');
  const { sessionId } = decodeSessionKey({ sessionKey });

  await sessionService.setTranscriptionWithSummary({
    sessionId,
    withSummary: withSummary !== false,
  });

  return next();
});

/**
 * Listen to captions enabled/disabled events
 */
videoRouter.post(
  '/hooks/captions',
  httpHandler(async (req: Request, res: Response) => {
    const { sessionId, captionsId, status, event, reason } = assertResult(() => {
      const parsedPayload = CaptionsHookPayloadSchema.safeParse(req.body);

      if (parsedPayload.success) return parsedPayload.data;

      console.warn('[hooks/captions] Invalid payload', {
        receivedKeys: Object.keys((req.body ?? {}) as Record<string, unknown>),
        issues: parsedPayload.error.issues.map(
          ({ path, message }) => `${path.join('.')}: ${message}`
        ),
      });

      throw parsedPayload.error;
    }, makeBadRequestErrorHandler('Invalid captions hook payload'));

    const terminalStatuses: CaptionsStatus[] = ['started', 'stopped', 'failed'];
    const shouldProcessCaptionsEvent = terminalStatuses.includes(status);

    if (!shouldProcessCaptionsEvent) return res.status(200).send();

    await assertResult(async () => {
      const storedCaptionsId = await sessionService.getCaptionsId({ sessionId });
      const captionsRestartFlag = await sessionService.getCaptionsRestartFlag({ sessionId });

      if (status === 'started') {
        await sessionService.setCaptionsId({ sessionId, captionsId });
      } else if (event === 'sessionStatus' && captionsId === storedCaptionsId) {
        await sessionService.setCaptionsId({ sessionId, captionsId: null });
      }

      // Vonage restarts the captions session by itself on a server rotation, but it does not
      // resume transcription for the streams recreated by the rotation. Disabling it here forces
      // a genuine "stopped" webhook, which the restart trigger below turns into a clean re-enable.
      const isSelfHealedAfterServerRotation =
        event === 'sessionStatus' &&
        status === 'started' &&
        (reason ?? '').toLowerCase().includes('session migration');

      if (isSelfHealedAfterServerRotation) {
        await sessionService.setCaptionsRestartFlag({ sessionId, captionsId });
        await disableCaptionsAfterSelfHeal({ sessionId, captionsId, videoClient });
        return;
      }

      const isMatchingRestartTrigger =
        event === 'sessionStatus' && status === 'stopped' && captionsId === captionsRestartFlag;

      if (!isMatchingRestartTrigger) return;

      await sessionService.setCaptionsRestartFlag({ sessionId, captionsId: null });
      await restartCaptionsAfterServerRotation({ sessionId, sessionService, videoClient });
    }, makeInternalErrorHandler('Failed to process captions event'));

    return res.status(200).send();
  })
);

/**
 * Listen to archive started/stopped events and restart recording after server rotation.
 */
videoRouter.post(
  '/hooks/archive',
  httpHandler(async (req: Request, res: Response) => {
    const {
      sessionId,
      id: archiveId,
      status,
      name: archiveName,
    } = assertResult(
      () => ArchiveHookPayloadSchema.parse(req.body),
      makeBadRequestErrorHandler('Invalid archive hook payload')
    );

    const shouldProcessArchiveEvent = status === 'started' || status === 'stopped';

    if (!shouldProcessArchiveEvent) return res.status(200).send();

    await assertResult(async () => {
      const existingArchiveIds = await sessionService.getArchiveIds({ sessionId });

      if (status === 'started') {
        const archiveIds = [...new Set([...existingArchiveIds, archiveId])];

        return sessionService.setArchiveIds({
          sessionId,
          archiveIds,
        });
      }

      const archiveIds = existingArchiveIds.filter((id) => id !== archiveId);

      await sessionService.setArchiveIds({ sessionId, archiveIds });

      await restartArchivingAfterServerRotation({
        sessionId,
        archiveName,
        sessionService,
        videoClient,
      });
    }, makeInternalErrorHandler('Failed to process archive event'));

    return res.status(200).send();
  })
);

/**
 * Listen to session destroyed events to cleanup our state and stop any active archives or captions related to the session.
 * This hook is essential to avoid unnecessary costs and to clean up our state when sessions are destroyed.
 */
videoRouter.post(
  '/hooks/session',
  httpHandler(async (req: Request, res: Response) => {
    const { sessionId, event, reason } = assertResult(
      () => SessionHookPayloadSchema.parse(req.body),
      makeBadRequestErrorHandler('Invalid session hook payload')
    );

    const shouldProcessSessionEvent = event === 'sessionDestroyed';

    if (!shouldProcessSessionEvent) return res.status(200).send();

    const isServerRotation = reason === 'serverRotation';
    const captionsId = await sessionService.getCaptionsId({ sessionId });
    const archiveIds = await sessionService.getArchiveIds({ sessionId });

    if (isServerRotation) {
      // Mark this session as pending migration restart so the next archive stopped
      // event knows to restart archiving automatically.
      await sessionService.setServerRotationPending({
        sessionId,
        pending: archiveIds.length,
      });

      if (captionsId) {
        await sessionService.setCaptionsRestartFlag({ sessionId, captionsId });
      }
    }

    // On a server rotation the archives must be left alone: Vonage stops them itself and we
    // want them to restart. For any other reason all pending archives are stopped.
    const pendingArchiveStops = (() => {
      if (isServerRotation) return [];

      return archiveIds.map((archiveId) => videoClient.video.stopArchive(archiveId));
    })();

    await Promise.allSettled([
      isServerRotation || !captionsId
        ? Promise.resolve()
        : videoClient.video.disableCaptions(captionsId),
      ...pendingArchiveStops,
    ]);

    if (!isServerRotation) {
      await sessionService.setCaptionsId({ sessionId, captionsId: null });
      await sessionService.setArchiveIds({ sessionId, archiveIds: [] });
    }

    return res.status(200).send();
  })
);

// #endregion ------------------------------------------------------------------------

videoRouter.use(videoHandler);

export type VideoClient = ReturnType<typeof makeVideoClient$>;

export default videoRouter;
