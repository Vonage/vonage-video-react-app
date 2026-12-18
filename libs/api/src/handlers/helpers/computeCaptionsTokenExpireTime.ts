import type { CaptionOptions } from '@vonage/video';

const DEFAULT_CAPTIONS_MAX_DURATION_SECONDS = 14_400;
const CAPTIONS_TOKEN_EXPIRY_MARGIN_SECONDS = 60;

/**
 * The token must stay valid for the full captions session, not just the first connect,
 * so it's sized to captionOptions.maxDuration instead of the generic 30s default.
 */
function computeCaptionsTokenExpireTime(captionOptions: CaptionOptions | undefined): number {
  const maxDurationSeconds = captionOptions?.maxDuration ?? DEFAULT_CAPTIONS_MAX_DURATION_SECONDS;

  return Math.floor(Date.now() / 1000) + maxDurationSeconds + CAPTIONS_TOKEN_EXPIRY_MARGIN_SECONDS;
}

export default computeCaptionsTokenExpireTime;
