import tryCatch from '@common/execution/tryCatch';
import type { VideoClient } from '../video';

type SendCaptionsRestartFailedSignalArgs = {
  sessionId: string;
  videoClient: VideoClient;
};

/**
 * Notifies all participants that the backend could not restart captions after a server
 * rotation, so the frontend can correct the captions button state instead of showing captions
 * as on when they are not running.
 */
async function sendCaptionsRestartFailedSignal({
  sessionId,
  videoClient,
}: SendCaptionsRestartFailedSignalArgs): Promise<void> {
  const { error } = await tryCatch(() =>
    videoClient.video.sendSignal(
      { type: 'captions', data: JSON.stringify({ event: 'restartFailed' }) },
      sessionId
    )
  );

  if (error) {
    console.error('[Error] Failed to send captions restart failed signal', { sessionId, error });
  }
}

export default sendCaptionsRestartFailedSignal;
