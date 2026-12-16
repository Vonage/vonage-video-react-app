import { hasMediaProcessorSupport as hasSdkMediaProcessorSupport } from '@vonage/client-sdk-video';
import { UAParser } from 'ua-parser-js';
import { isFirefox, isWebKit } from '@web/platform';

type MediaProcessorType = Parameters<typeof hasSdkMediaProcessorSupport>[0];

/**
 * Wraps the SDK `hasMediaProcessorSupport` to gate background effects and advanced noise suppression.
 * WebKit and non-desktop Firefox stay excluded although the SDK can report support on them.
 * Import this helper instead of the SDK export with the same name.
 * @param {MediaProcessorType} type - the media type to check ('audio' | 'video' | 'both').
 * @returns {boolean} whether the media processor is supported for the given type.
 */
const hasMediaProcessorSupport = (type: MediaProcessorType): boolean => {
  if (isWebKit()) return false;

  if (isFirefox() && (type !== 'video' || !isDesktop())) return false;

  return hasSdkMediaProcessorSupport(type);
};

function isDesktop(): boolean {
  return new UAParser(navigator.userAgent).getDevice().type === undefined;
}

export default hasMediaProcessorSupport;
