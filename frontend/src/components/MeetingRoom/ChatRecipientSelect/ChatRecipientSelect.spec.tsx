import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { Connection } from '@vonage/client-sdk-video';
import type { ChatRecipient } from '@app-types/chat';
import ChatRecipientSelect, { testIds } from './ChatRecipientSelect';

const alex: ChatRecipient = {
  connectionId: 'c1',
  name: 'Alex',
  connection: { connectionId: 'c1' } as Connection,
};

describe('ChatRecipientSelect', () => {
  it('switches between one person and everyone', async () => {
    expect.assertions(3);
    const user = userEvent.setup();
    const onRecipientChange = vi.fn();
    const props = { recipients: [alex], onRecipientChange };
    const { rerender } = render(<ChatRecipientSelect {...props} selectedRecipient={null} />);

    expect(screen.getByTestId(testIds.select)).toHaveDisplayValue('Everyone');

    await user.selectOptions(screen.getByTestId(testIds.select), 'Alex');
    expect(onRecipientChange).toHaveBeenLastCalledWith(alex);

    rerender(<ChatRecipientSelect {...props} selectedRecipient={alex} />);
    await user.selectOptions(screen.getByTestId(testIds.select), 'Everyone');
    expect(onRecipientChange).toHaveBeenLastCalledWith(null);
  });

  it('keeps showing a person who left, with a warning', () => {
    render(
      <ChatRecipientSelect recipients={[]} selectedRecipient={alex} onRecipientChange={vi.fn()} />
    );

    expect(screen.getByTestId(testIds.select)).toHaveDisplayValue('Alex');
    expect(screen.getByRole('alert')).toHaveTextContent('Alex left the meeting');
  });
});
