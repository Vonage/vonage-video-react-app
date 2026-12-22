import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import ChatMessage from './ChatMessage';
import { testIds } from './testIds';

const baseProps = {
  avatarColor: '#000000',
  initials: 'AL',
  message: 'Hello',
  name: 'Alex',
  timestamp: 1726587657728,
};

describe('ChatMessage', () => {
  it('tells the sender who a private message went to, without a reply button', () => {
    render(<ChatMessage {...baseProps} privacy={{ kind: 'sent', recipientName: 'Sam' }} />);

    expect(screen.getByTestId(testIds.privacy)).toHaveTextContent('Private to Sam');
    expect(screen.queryByTestId(testIds.replyButton)).not.toBeInTheDocument();
  });

  it('marks a received private message and lets the recipient reply', () => {
    const onReply = vi.fn();
    render(
      <ChatMessage
        {...baseProps}
        privacy={{ kind: 'received', senderConnectionId: 'c1' }}
        onReply={onReply}
      />
    );

    fireEvent.click(screen.getByTestId(testIds.replyButton));

    expect(screen.getByTestId(testIds.privacy)).toHaveTextContent('Private message');
    expect(onReply).toHaveBeenCalledTimes(1);
  });
});
