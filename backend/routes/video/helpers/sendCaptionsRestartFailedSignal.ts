import tryCatch from '@common/execution/tryCatch';
import type { VideoClient } from '../video';

type SendCaptionsRestartFailedSignalArgs = {
  sessionId: string;
  videoClient: VideoClient;
};

/**
 * Lets the frontend correct the captions button state instead of showing captions as on.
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
