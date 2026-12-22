import type { Connection } from '@vonage/client-sdk-video';

declare const ChatMessageIdBrand: unique symbol;

export type ChatMessageId = string & {
  readonly [ChatMessageIdBrand]: 'ChatMessageId';
};

export type ChatPrivacy =
  | { kind: 'sent'; recipientName: string }
  | { kind: 'received'; senderConnectionId: string };

export type ChatMessageType = {
  id: ChatMessageId;
  participantName: string;
  timestamp: number;
  message: string;
  privacy?: ChatPrivacy;
};

export type ChatRecipient = {
  connectionId: string;
  name: string;
  connection: Connection;
};

export type SelectedChatRecipient = Pick<ChatRecipient, 'connectionId' | 'name'>;
