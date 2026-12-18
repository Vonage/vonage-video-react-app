import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { hasMediaProcessorSupport as hasSdkMediaProcessorSupport } from '@vonage/client-sdk-video';
import hasMediaProcessorSupport from './hasMediaProcessorSupport';

vi.mock('@vonage/client-sdk-video');

const originalUserAgent = navigator.userAgent;
const CHROME_UA =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36';
const FIREFOX_DESKTOP_UA =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:148.0) Gecko/20100101 Firefox/148.0';
const FIREFOX_MOBILE_UA = 'Mozilla/5.0 (Android 14; Mobile; rv:148.0) Gecko/148.0 Firefox/148.0';
const FIREFOX_TABLET_UA = 'Mozilla/5.0 (Android 14; Tablet; rv:148.0) Gecko/148.0 Firefox/148.0';
const SAFARI_UA =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15';

describe('hasMediaProcessorSupport', () => {
  beforeEach(() => {
    vi.mocked(hasSdkMediaProcessorSupport).mockReturnValue(true);
  });

  afterEach(() => {
    setUserAgent(originalUserAgent);
  });

  it('delegates to the SDK on Chrome', () => {
    setUserAgent(CHROME_UA);

    expect(hasMediaProcessorSupport('video')).toBe(true);
    expect(hasMediaProcessorSupport('audio')).toBe(true);

    vi.mocked(hasSdkMediaProcessorSupport).mockReturnValue(false);

    expect(hasMediaProcessorSupport('video')).toBe(false);
  });

  it('allows only video effects on desktop Firefox, following the SDK result', () => {
    setUserAgent(FIREFOX_DESKTOP_UA);

    expect(hasMediaProcessorSupport('video')).toBe(true);
    expect(hasMediaProcessorSupport('audio')).toBe(false);
    expect(hasMediaProcessorSupport('both')).toBe(false);

    vi.mocked(hasSdkMediaProcessorSupport).mockReturnValue(false);

    expect(hasMediaProcessorSupport('video')).toBe(false);
  });

  it.each([
    ['mobile', FIREFOX_MOBILE_UA],
    ['tablet', FIREFOX_TABLET_UA],
  ])('returns false on %s Firefox even when the SDK reports support', (_device, userAgent) => {
    setUserAgent(userAgent);

    expect(hasMediaProcessorSupport('video')).toBe(false);
  });

  it('returns false for every type on Safari even when the SDK reports support', () => {
    setUserAgent(SAFARI_UA);

    expect(hasMediaProcessorSupport('video')).toBe(false);
    expect(hasMediaProcessorSupport('audio')).toBe(false);
    expect(hasMediaProcessorSupport('both')).toBe(false);
  });
});

function setUserAgent(userAgent: string) {
  Object.defineProperty(navigator, 'userAgent', { configurable: true, value: userAgent });
}
