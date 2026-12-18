import tryCatch from '@common/execution/tryCatch';
import idempotentCallbackWithRetry from '@common/execution/idempotentCallbackWithRetry';
import type { VideoClient } from '../video';

type DisableCaptionsAfterSelfHealArgs = {
  sessionId: string;
  captionsId: string;
  videoClient: VideoClient;
};

/**
 * If this still fails after retries, no "stopped" webhook follows, so the restart below never
 * fires. Known limitation, tracked in VIDSOL-1788.
 */
async function disableCaptionsAfterSelfHeal({
  sessionId,
  captionsId,
  videoClient,
}: DisableCaptionsAfterSelfHealArgs): Promise<void> {
  const { error } = await tryCatch(() =>
    idempotentCallbackWithRetry(() => videoClient.video.disableCaptions(captionsId), {
      retries: 2,
      delayMs: 200,
    })
  );

  if (!error) return;

  console.error('[Error] Failed to disable the self-healed captions session', {
    sessionId,
    captionsId,
    error,
  });
}

export default disableCaptionsAfterSelfHeal;
