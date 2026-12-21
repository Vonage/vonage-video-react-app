import type { ChatRecipient } from '../types/chat';
import type { SubscriberWrapper } from '../types/session';

const getChatRecipients = ({
  subscriberWrappers,
  unknownName,
}: {
  subscriberWrappers: SubscriberWrapper[];
  unknownName: string;
}): ChatRecipient[] => {
  const recipients = new Map<string, ChatRecipient>();

  subscriberWrappers.forEach(({ subscriber, isScreenshare }) => {
    const { stream } = subscriber;

    if (isScreenshare || !stream?.connection) return;

    const { connection, name } = stream;
    const { connectionId } = connection;

    recipients.set(connectionId, { connectionId, name: name || unknownName, connection });
  });

  return [...recipients.values()];
};

export default getChatRecipients;
