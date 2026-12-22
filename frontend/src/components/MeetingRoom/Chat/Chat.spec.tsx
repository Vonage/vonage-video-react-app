import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render as renderBase, screen, within } from '@testing-library/react';
import type { SubscriberWrapper } from '../../../types/session';
import { ReactElement } from 'react';
import Chat from './Chat';
import type { ChatMessageType, ChatMessageId } from '@app-types/chat';
import { makeTestProvider, providers, ProviderOptions } from '@test/providers';
import { SessionContextType } from '../../../Context/SessionProvider/session';

const testMessages: ChatMessageType[] = [
  {
    id: 'message-1' as ChatMessageId,
    participantName: 'User One',
    timestamp: 1726587657728,
    message: 'Hello all',
  },
  {
    id: 'message-2' as ChatMessageId,
    participantName: 'User Two',
    timestamp: 1726587657729,
    message: 'Good morning',
  },
  {
    id: 'message-3' as ChatMessageId,
    participantName: 'User Three',
    timestamp: 1726587657730,
    message: 'Hi',
  },
  {
    id: 'message-4' as ChatMessageId,
    participantName: 'User Four',
    timestamp: 1726587657731,
    message: 'Sup',
  },
];

describe('Chat', () => {
  afterEach(() => {
    cleanup();
  });

  it('should display messages', () => {
    render(<Chat handleClose={() => {}} isOpen />, {
      sessionContext: {
        __interceptor: (context: SessionContextType) => {
          if (context) {
            context.messages = testMessages;
          }
        },
      },
    });

    const chatMessages = screen.getAllByTestId('chat-message');
    expect(chatMessages.length).toBe(4);

    expect(within(chatMessages[0]).getByTestId('chat-msg-participant-name').textContent).toEqual(
      'User One'
    );
    expect(within(chatMessages[0]).getByTestId('chat-msg-timestamp').textContent).toEqual(
      '11:40 AM'
    );
    expect(chatMessages[0].textContent).toMatch('Hello all');
  });

  it('addresses the next message to the sender when replying to a private message', () => {
    expect.assertions(3);
    const privateMessage: ChatMessageType = {
      id: 'message-private' as ChatMessageId,
      participantName: 'Alex',
      timestamp: 1726587657728,
      message: 'Psst',
      privacy: { kind: 'received', senderConnectionId: 'c1' },
    };
    render(<Chat handleClose={() => {}} isOpen />, {
      sessionContext: {
        __interceptor: (context: SessionContextType) => {
          if (context) {
            context.messages = [privateMessage];
            context.subscriberWrappers = [
              {
                isScreenshare: false,
                subscriber: { stream: { name: 'Alex', connection: { connectionId: 'c1' } } },
              } as unknown as SubscriberWrapper,
            ];
          }
        },
      },
    });

    expect(screen.getByPlaceholderText('Send a message')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Reply' }));

    expect(screen.getByPlaceholderText('Private message to Alex')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('renders messages that share a timestamp without duplicate React keys', () => {
    const sameTimestampMessages: ChatMessageType[] = [
      {
        id: 'message-a' as ChatMessageId,
        participantName: 'User One',
        timestamp: 1726587657728,
        message: 'first',
      },
      {
        id: 'message-b' as ChatMessageId,
        participantName: 'User Two',
        timestamp: 1726587657728,
        message: 'second',
      },
    ];

    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    try {
      render(<Chat handleClose={() => {}} isOpen />, {
        sessionContext: {
          __interceptor: (context: SessionContextType) => {
            if (context) {
              context.messages = sameTimestampMessages;
            }
          },
        },
      });

      expect(screen.getAllByTestId('chat-message')).toHaveLength(2);
      expect(errorSpy).not.toHaveBeenCalled();
    } finally {
      errorSpy.mockRestore();
    }
  });
});

type RenderOptions = {
  sessionContext?: ProviderOptions['SessionContext'];
  userContext?: ProviderOptions['UserContext'];
};

function render(ui: ReactElement, { sessionContext, userContext }: RenderOptions = {}) {
  const { wrapper, ...context } = makeTestProvider(
    [providers.user, providers.session, providers.runtime],
    {
      sessionContext,
      userContext,
      runtimeContext: undefined,
    }
  );

  return {
    ...context,
    ...renderBase(ui, { wrapper }),
  };
}
