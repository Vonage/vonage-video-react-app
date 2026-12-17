import tryCatch from '@common/execution/tryCatch';
import idempotentCallbackWithRetry from '@common/execution/idempotentCallbackWithRetry';
import type { VideoClient } from '../video';

type DisableCaptionsAfterSelfHealArgs = {
  sessionId: string;
  captionsId: string;
  videoClient: VideoClient;
};

/**
 * Disables the captions session Vonage self-healed after a server rotation, retrying transient
 * failures the same way the restart's ensureCaptionsEnabled call does. If it still fails after
 * retries, the broken self-healed session keeps running with no "stopped" webhook to trigger a
 * clean restart; that persistent-failure case is a known limitation (VIDSOL-1788), same as a
 * persistent ensureCaptionsEnabled failure.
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
