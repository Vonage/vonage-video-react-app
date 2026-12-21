import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import type { ChatRecipient } from '../types/chat';
import getChatRecipients from '../utils/getChatRecipients';
import useSessionContext from './useSessionContext';

const useChatRecipients = (): ChatRecipient[] => {
  const { t } = useTranslation();
  const { subscriberWrappers } = useSessionContext();
  const unknownName = t('user.unknown');

  return useMemo(
    () => getChatRecipients({ subscriberWrappers, unknownName }),
    [subscriberWrappers, unknownName]
  );
};

export default useChatRecipients;
