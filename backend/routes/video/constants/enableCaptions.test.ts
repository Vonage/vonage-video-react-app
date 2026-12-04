import { expect, it } from 'vitest';
import enableCaptions from './enableCaptions';

it('enables captions with the 4 hour Live Captions maximum duration', () => {
  const { addDefaults } = enableCaptions;
  const defaults =
    typeof addDefaults === 'function' ? addDefaults({ sessionKey: 'session-key' }) : addDefaults;

  expect(defaults?.captionOptions?.maxDuration).toBe(14_400);
});
