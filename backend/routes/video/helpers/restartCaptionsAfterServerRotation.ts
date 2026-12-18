import tryCatch from '@common/execution/tryCatch';
import idempotentCallbackWithRetry from '@common/execution/idempotentCallbackWithRetry';
import type { SessionStorage } from '../../../storage/sessionStorage';
import type { VideoClient } from '../video';
import sendCaptionsRestartFailedSignal from './sendCaptionsRestartFailedSignal';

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

  const { error } = await tryCatch(() =>
    idempotentCallbackWithRetry(() => videoClient.ensureCaptionsEnabled({ sessionKey }), {
      retries: 2,
      delayMs: 200,
    })
  );

  if (!error) return;

  console.error('[Error] Failed to restart captions after server rotation', {
    sessionId,
    error,
  });

  await sendCaptionsRestartFailedSignal({ sessionId, videoClient });
}

export default restartCaptionsAfterServerRotation;
