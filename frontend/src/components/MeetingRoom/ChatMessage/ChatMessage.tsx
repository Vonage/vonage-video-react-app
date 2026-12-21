import { ReactElement } from 'react';
import { useTranslation } from 'react-i18next';
import VividIcon from '@ui/components/VividIcon';
import type { ChatPrivacy } from '../../../types/chat';
import { getFormattedTime } from '../../../utils/dateTime';
import FormattedMessageBody from '../FormattedMessageBody';
import ListItem from '@mui/material/ListItem';
import ListItemText from '@mui/material/ListItemText';
import Avatar from '@mui/material/Avatar';
import Typography from '@mui/material/Typography';
import { testIds } from './testIds';

export { testIds } from './testIds';

export type ChatMessageProps = {
  avatarColor: string;
  initials: string;
  message: string;
  name: string;
  timestamp: number;
  privacy?: ChatPrivacy;
  onReply?: () => void;
};
/**
 * ChatMessage component
 *
 * Renders an MUI ListItem with a chat message.
 * For each message, it renders an Avatar with initials, the sender name, a formatted time, and the message.
 * @param {ChatMessageProps} props - props for the component
 *  @property {string} avatarColor - color for avatar
 *  @property {string} initials - initials for avatar
 *  @property {string} message - chat message contents
 *  @property {string} name - sender name
 *  @property {number} timestamp - message timestamp
 *  @property {ChatPrivacy} [privacy] - set when only the sender and one recipient can see the message
 *  @property {() => void} [onReply] - reply to a received private message
 * @returns {ReactElement} the ChatMessage Component
 */
const ChatMessage = ({
  avatarColor,
  initials,
  message,
  name,
  timestamp,
  privacy,
  onReply,
}: ChatMessageProps): ReactElement => {
  const { t, i18n } = useTranslation();

  return (
    <ListItem alignItems="flex-start" data-testid={testIds.message}>
      <Avatar
        sx={{
          bgcolor: avatarColor,
          marginTop: '4px',
          width: '32px',
          height: '32px',
          fontSize: '14px',
        }}
      >
        {initials}
      </Avatar>
      <ListItemText
        sx={{ marginLeft: '12px', marginTop: 0 }}
        primary={
          <>
            <Typography
              component="span"
              variant="body2"
              className="text-vera-text-secondary"
              sx={{ display: 'inline' }}
              data-testid={testIds.participantName}
            >
              {name}
            </Typography>
            <Typography
              component="span"
              variant="body2"
              className="text-vera-text-secondary"
              sx={{ paddingLeft: '8px', display: 'inline' }}
              data-testid={testIds.timestamp}
            >
              {getFormattedTime(i18n.language, timestamp)}
            </Typography>
            {privacy && (
              <span className="flex items-center gap-2 font-vera-plain text-vera-caption text-vera-primary">
                <VividIcon name="lock-line" customSize={-6} />
                <span data-testid={testIds.privacy}>
                  {privacy.kind === 'sent'
                    ? t('chat.private.sentTo', { name: privacy.recipientName })
                    : t('chat.private.received')}
                </span>
                {privacy.kind === 'received' && (
                  <button
                    type="button"
                    onClick={onReply}
                    data-testid={testIds.replyButton}
                    className="cursor-pointer underline"
                  >
                    {t('chat.private.reply')}
                  </button>
                )}
              </span>
            )}
          </>
        }
        secondary={
          <Typography
            variant="body2"
            component="span"
            className="text-vera-text-secondary"
            sx={{ overflowWrap: 'break-word' }}
            data-testid={testIds.content}
          >
            <FormattedMessageBody message={message} />
          </Typography>
        }
      />
    </ListItem>
  );
};

export default ChatMessage;
