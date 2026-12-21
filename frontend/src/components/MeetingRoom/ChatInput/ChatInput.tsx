import { KeyboardEvent, ReactElement, useState } from 'react';
import { useTranslation } from 'react-i18next';
import useSessionContext from '../../../hooks/useSessionContext';
import useChatRecipients from '../../../hooks/useChatRecipients';
import type { SelectedChatRecipient } from '../../../types/chat';
import IconButton from '@mui/material/IconButton';
import InputAdornment from '@mui/material/InputAdornment';
import TextField from '@mui/material/TextField';
import VividIcon from '@ui/components/VividIcon';
import { testIds } from './testIds';

export { testIds } from './testIds';

export type ChatInputProps = {
  selectedRecipient: SelectedChatRecipient | null;
};

/**
 * ChatInput component
 *
 * Renders a text input with a send button
 * and sends message via signaling on send.
 * @param {ChatInputProps} props - props for the component
 *  @property {SelectedChatRecipient | null} selectedRecipient - the only person to send to, or null for everyone
 * @returns {ReactElement} - ChatInput component
 */
const ChatInput = ({ selectedRecipient }: ChatInputProps): ReactElement => {
  const { t } = useTranslation();
  const [text, setText] = useState('');
  const [isComposing, setIsComposing] = useState(false);
  const { sendChatMessage } = useSessionContext();
  const recipients = useChatRecipients();
  const activeRecipient = recipients.find(
    ({ connectionId }) => connectionId === selectedRecipient?.connectionId
  );
  const hasRecipientLeft = selectedRecipient !== null && !activeRecipient;
  const isSendDisabled = text === '' || hasRecipientLeft;

  const handleSendMessage = async () => {
    // Ensure composition has ended before sending the message
    if (isComposing) {
      return;
    }
    if (hasRecipientLeft) {
      return;
    }
    const trimmedText = text.trim();
    if (!trimmedText.length) {
      return;
    }

    await sendChatMessage(trimmedText, activeRecipient)
      .then(() => setText(''))
      .catch(() => {});
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    // If enter press then send message unless shift also pressed to allow for multiline messages
    if (e.key === 'Enter' && !e.shiftKey && !isComposing) {
      e.preventDefault();
      void handleSendMessage();
    }
  };

  const handleCompositionStart = () => {
    setIsComposing(true);
  };

  const handleCompositionEnd = () => {
    setIsComposing(false);
  };

  return (
    <TextField
      name="Solid"
      multiline
      variant="standard"
      placeholder={
        selectedRecipient
          ? t('chat.input.placeholderPrivate', { name: selectedRecipient.name })
          : t('chat.input.placeholder')
      }
      onKeyDown={handleKeyDown}
      onChange={(e) => setText(e.target.value)}
      onCompositionStart={handleCompositionStart}
      onCompositionEnd={handleCompositionEnd}
      value={text}
      maxRows={5}
      fullWidth
      className="bg-vera-background"
      sx={{
        margin: '16px',
        minHeight: '48px',
        borderRadius: '20px',
        flexDirection: 'row',
        '&.MuiTextField-root': {
          paddingLeft: '24px',
        },
      }}
      slotProps={{
        input: {
          endAdornment: (
            <InputAdornment position="end">
              <IconButton sx={{ height: '40px' }} onClick={handleSendMessage}>
                <VividIcon
                  name="message-sent-solid"
                  customSize={-5}
                  style={{ color: isSendDisabled ? 'var(--vera-disabled)' : 'var(--vera-primary)' }}
                  data-testid={testIds.sendIcon}
                />
              </IconButton>
            </InputAdornment>
          ),
          disableUnderline: true,
        },
      }}
    />
  );
};

export default ChatInput;
