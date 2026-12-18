import { VideoClient } from '../routes/video';
import getSessionStorageService from '../sessionStorageService';
import blockCallsForArgs from './blockCallsForArgs';
import { isValidRoomName } from '@common/assertions';
import { makeBadRequestErrorHandler } from '@api-lib/errors';
import verifySessionKeySignature from '../routes/video/helpers/verifySessionKeySignature';
import resignSessionKey from '../routes/video/helpers/resignSessionKey';
import isLegacySessionKeyAllowed from '../routes/video/helpers/isLegacySessionKeyAllowed';
import type { RequestWithTokenAuth } from '../middleware/authMiddleware/authMiddleware';

const sessionService = getSessionStorageService();

type GetOrCreateSessionKeyFromRoomNameArgs = {
  roomName: string;
  videoClient: VideoClient;
  user: RequestWithTokenAuth['user'];
};

const getOrCreateSessionKeyOncePerRoomName = blockCallsForArgs(
  async (roomName: string, { videoClient, user }: GetOrCreateSessionKeyFromRoomNameArgs) => {
    const storedSessionKey = await sessionService.getSessionKeyByRoomName({ roomName });

    if (storedSessionKey) {
      const storedSessionKeySignature = verifySessionKeySignature({
        sessionKey: storedSessionKey,
        videoClient,
      });
      const isStoredSessionKeyLegacy = storedSessionKeySignature.signature === 'legacy';
      const shouldResignStoredSessionKey =
        isStoredSessionKeyLegacy && isLegacySessionKeyAllowed({ user });

      const isStoredSessionKeyUnusable =
        storedSessionKeySignature.signature === 'unverifiable' || isStoredSessionKeyLegacy;

      if (shouldResignStoredSessionKey) {
        const sessionKey = resignSessionKey({
          claims: storedSessionKeySignature.claims,
          videoClient,
        });
        const { sessionId } = videoClient.decodeSessionKey({ sessionKey });

        await sessionService.setSession({ roomName, sessionKey, sessionId });

        return sessionKey;
      }

      if (!isStoredSessionKeyUnusable) return storedSessionKey;
    }

    if (!isValidRoomName(roomName)) {
      throw makeBadRequestErrorHandler(`Invalid room name: ${roomName}.`)(null);
    }

    const session = await videoClient.createSession({ roomName });

    if (storedSessionKey) {
      const { sessionKey, sessionId } = session;
      await sessionService.setSession({ roomName, sessionKey, sessionId });
      return sessionKey;
    }

    const sessionKey = await sessionService.claimSessionKeyForRoomName({
      roomName,
      sessionKey: session.sessionKey,
    });
    const { sessionId } = videoClient.decodeSessionKey({ sessionKey });

    await sessionService.setSession({ sessionKey, sessionId });

    return sessionKey;
  }
);

export default (args: GetOrCreateSessionKeyFromRoomNameArgs) => {
  return getOrCreateSessionKeyOncePerRoomName(args.roomName, args);
};
