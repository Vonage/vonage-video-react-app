import tryCatch from '@common/execution/tryCatch';
import type { VideoClient } from '../video';

type SendCaptionsRestartedSignalArgs = {
  sessionId: string;
  videoClient: VideoClient;
};

/**
 * Notifies all participants that the backend successfully restarted captions after a server
 * rotation, so each client can resubscribe to its own captions without waiting for the browser
 * to notice its hidden subscriber died.
 */
async function sendCaptionsRestartedSignal({
  sessionId,
  videoClient,
}: SendCaptionsRestartedSignalArgs): Promise<void> {
  const { error } = await tryCatch(() =>
    videoClient.video.sendSignal(
      { type: 'captions', data: JSON.stringify({ event: 'restarted' }) },
      sessionId
    )
  );

  if (error) {
    console.error('[Error] Failed to send captions restarted signal', { sessionId, error });
  }
}

export default sendCaptionsRestartedSignal;
