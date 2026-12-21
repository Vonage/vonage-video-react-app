import { ReactElement, useState } from 'react';
import { useTranslation } from 'react-i18next';
import classNames from 'classnames';
import getInitials from '../../../utils/getInitials';
import getParticipantColor from '../../../utils/getParticipantColor';
import ChatMessage from '../ChatMessage';
import ChatInput from '../ChatInput';
import ChatRecipientSelect from '../ChatRecipientSelect';
import useSessionContext from '../../../hooks/useSessionContext';
import useChatRecipients from '../../../hooks/useChatRecipients';
import type { SelectedChatRecipient } from '../../../types/chat';
import RightPanelTitle from '../RightPanel/RightPanelTitle';
import List from '@mui/material/List';
import Box from '@mui/material/Box';

export type ChatProps = {
  handleClose: () => void;
  isOpen: boolean;
};

/**
 * Chat component
 * Renders a scrollable chat container
 * @param {ChatProps} props - props for this component
 *  @property {() => void} handleClose - close handler
 *  @property {boolean} isOpen - true if chat is open
 * @returns {ReactElement | false} - Chat component
 */
const Chat = ({ handleClose, isOpen }: ChatProps): ReactElement | false => {
  const { t } = useTranslation();
  const { messages } = useSessionContext();
  const recipients = useChatRecipients();
  const [selectedRecipient, setSelectedRecipient] = useState<SelectedChatRecipient | null>(null);
  const shouldShowRecipientSelect = recipients.length > 0 || selectedRecipient !== null;

  return (
    isOpen && (
      <>
        <RightPanelTitle title={t('chat.title')} handleClose={handleClose} />
        <Box
          className={classNames(
            'flex flex-col-reverse overflow-y-auto',
            shouldShowRecipientSelect ? 'h-[calc(100dvh-316px)]' : 'h-[calc(100dvh-240px)]'
          )}
        >
          <List>
            {messages.map((msg) => {
              const { privacy } = msg;

              return (
                <ChatMessage
                  key={msg.id}
                  name={msg.participantName}
                  message={msg.message}
                  initials={getInitials(msg.participantName)}
                  avatarColor={getParticipantColor(msg.participantName)}
                  timestamp={msg.timestamp}
                  privacy={privacy}
                  onReply={
                    privacy?.kind === 'received'
                      ? () =>
                          setSelectedRecipient({
                            connectionId: privacy.senderConnectionId,
                            name: msg.participantName,
                          })
                      : undefined
                  }
                />
              );
            })}
          </List>
        </Box>
        <Box className="absolute inset-x-0 bottom-0 flex flex-wrap">
          {shouldShowRecipientSelect && (
            <ChatRecipientSelect
              className="w-full px-4"
              recipients={recipients}
              selectedRecipient={selectedRecipient}
              onRecipientChange={setSelectedRecipient}
            />
          )}
          <ChatInput selectedRecipient={selectedRecipient} />
        </Box>
      </>
    )
  );
};

export default Chat;
