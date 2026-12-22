import type { ComponentProps, ReactElement } from 'react';
import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { twMerge } from 'tailwind-merge';
import { SelectField } from '@ui/components';
import type { ChatRecipient, SelectedChatRecipient } from '@app-types/chat';

export const testIds = {
  select: 'chat-recipient-select',
} as const;

export type ChatRecipientSelectProps = Omit<ComponentProps<'div'>, 'children'> & {
  recipients: ChatRecipient[];
  selectedRecipient: SelectedChatRecipient | null;
  onRecipientChange: (recipient: SelectedChatRecipient | null) => void;
};

const EVERYONE = '';

const ChatRecipientSelect = ({
  recipients,
  selectedRecipient,
  onRecipientChange,
  className,
  ...props
}: ChatRecipientSelectProps): ReactElement => {
  const { t } = useTranslation();
  const selectId = useId();

  const hasRecipientLeft =
    selectedRecipient !== null &&
    !recipients.some(({ connectionId }) => connectionId === selectedRecipient.connectionId);

  const people = hasRecipientLeft ? [...recipients, selectedRecipient] : recipients;

  const handleChange = (connectionId: string) => {
    onRecipientChange(people.find((person) => person.connectionId === connectionId) ?? null);
  };

  return (
    <div className={twMerge('flex flex-col gap-1 text-left', className)} {...props}>
      <SelectField
        id={selectId}
        data-testid={testIds.select}
        label={t('chat.recipient.label')}
        value={selectedRecipient?.connectionId ?? EVERYONE}
        options={[
          { value: EVERYONE, label: t('chat.recipient.everyone') },
          ...people.map(({ connectionId, name }) => ({ value: connectionId, label: name })),
        ]}
        onChange={handleChange}
      />
      {hasRecipientLeft && (
        <p role="alert" className="font-vera-plain text-vera-caption text-vera-error">
          {t('chat.recipient.left', { name: selectedRecipient.name })}
        </p>
      )}
    </div>
  );
};

export default ChatRecipientSelect;
