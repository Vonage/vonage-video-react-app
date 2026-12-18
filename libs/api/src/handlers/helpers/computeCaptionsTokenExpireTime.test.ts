import { describe, expect, it } from 'vitest';
import computeCaptionsTokenExpireTime from './computeCaptionsTokenExpireTime';

describe('computeCaptionsTokenExpireTime', () => {
  it('covers the requested maxDuration plus a margin', () => {
    const nowSeconds = Math.floor(Date.now() / 1000);

    const expireTime = computeCaptionsTokenExpireTime({ maxDuration: 1800 });

    expect(expireTime).toBeGreaterThanOrEqual(nowSeconds + 1800);
    expect(expireTime).toBeLessThan(nowSeconds + 1800 + 120);
  });

  it('falls back to the Vonage default maxDuration (4 hours) when none is given', () => {
    const nowSeconds = Math.floor(Date.now() / 1000);

    const expireTime = computeCaptionsTokenExpireTime(undefined);

    expect(expireTime).toBeGreaterThanOrEqual(nowSeconds + 14_400);
    expect(expireTime).toBeLessThan(nowSeconds + 14_400 + 120);
  });
});
