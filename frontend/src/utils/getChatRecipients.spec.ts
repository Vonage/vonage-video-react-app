import { describe, expect, it } from 'vitest';
import type { SubscriberWrapper } from '../types/session';
import getChatRecipients from './getChatRecipients';

describe('getChatRecipients', () => {
  it('lists each person once, without screen shares or people whose stream is gone', () => {
    const recipients = getChatRecipients({
      subscriberWrappers: [
        makeSubscriberWrapper({ connectionId: 'c1', name: 'Alex' }),
        makeSubscriberWrapper({ connectionId: 'c1', name: 'Alex' }),
        makeSubscriberWrapper({ connectionId: 'c2', name: "Sam's screen", isScreenshare: true }),
        makeSubscriberWrapper({ connectionId: 'c3', name: '' }),
        { isScreenshare: false, subscriber: {} } as SubscriberWrapper,
        { isScreenshare: false, subscriber: { stream: {} } } as SubscriberWrapper,
      ],
      unknownName: 'Unknown',
    });

    expect(recipients).toEqual([
      { connectionId: 'c1', name: 'Alex', connection: { connectionId: 'c1' } },
      { connectionId: 'c3', name: 'Unknown', connection: { connectionId: 'c3' } },
    ]);
  });
});

function makeSubscriberWrapper({
  connectionId,
  name,
  isScreenshare = false,
}: {
  connectionId: string;
  name: string;
  isScreenshare?: boolean;
}): SubscriberWrapper {
  return {
    isScreenshare,
    subscriber: { stream: { name, connection: { connectionId } } },
  } as unknown as SubscriberWrapper;
}
