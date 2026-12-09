import tryCatch from '@common/execution/tryCatch';
import type { SessionStorage } from '../../../storage/sessionStorage';
import type { VideoClient } from '../video';

type RestartCaptionsAfterServerRotationArgs = {
  sessionId: string;
  sessionService: SessionStorage;
  videoClient: VideoClient;
};

async function restartCaptionsAfterServerRotation({
  sessionId,
  sessionService,
  videoClient,
}: RestartCaptionsAfterServerRotationArgs): Promise<void> {
  const sessionKey = await sessionService.getSessionKeyBySessionId({ sessionId });

  if (!sessionKey) {
    console.error('[restartCaptionsAfterServerRotation] No sessionKey found', { sessionId });
    return;
  }

  const { error } = await tryCatch(() => videoClient.ensureCaptionsEnabled({ sessionKey }));

  if (error) {
    console.error('[Error] Failed to restart captions after server rotation', {
      sessionId,
      error,
    });
  }
}

export default restartCaptionsAfterServerRotation;
