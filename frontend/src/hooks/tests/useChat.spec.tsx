import { act, renderHook as renderHookBase } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Connection } from '@vonage/client-sdk-video';
import useChat from '../useChat';
import { notifications$ } from '@core/stores';
import { makeTestProvider, ProviderOptions, providers } from '@test/providers';

const mockSignal = vi.fn();

describe('useChat', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSignal.mockResolvedValue(undefined);
  });

  it('onChatMessage should parse message and update messages state', () => {
    const { result } = renderHook(() => useChat({ signal: mockSignal }));

    act(() => {
      result.current.onChatMessage('{"participantName":"Remote User","text":"Hello!"}');
    });

    expect(result.current.messages[0]).toMatchObject({
      participantName: 'Remote User',
      message: 'Hello!',
      timestamp: expect.any(Number),
    });
  });

  it('onChatMessage should assign a unique id to each message', () => {
    const { result } = renderHook(() => useChat({ signal: mockSignal }));

    act(() => {
      result.current.onChatMessage('{"participantName":"Remote User","text":"Hello!"}');
      result.current.onChatMessage('{"participantName":"Remote User","text":"Hello again!"}');
    });

    expect(result.current.messages[0].id).toBeTruthy();
    expect(result.current.messages[0].id).not.toBe(result.current.messages[1].id);
  });

  it('onChatMessage should fall back to getRandomValues when randomUUID is unavailable', () => {
    const originalRandomUUID = crypto.randomUUID;
    // @ts-expect-error simulating a runtime without crypto.randomUUID
    crypto.randomUUID = undefined;

    try {
      const { result } = renderHook(() => useChat({ signal: mockSignal }));

      act(() => {
        result.current.onChatMessage('{"participantName":"Remote User","text":"Hello!"}');
      });

      expect(result.current.messages[0].id).toBeTruthy();
    } finally {
      crypto.randomUUID = originalRandomUUID;
    }
  });

  it('onChatMessage should use the unknown user label when the participant name is missing', () => {
    const { result } = renderHook(() => useChat({ signal: mockSignal }));

    act(() => {
      result.current.onChatMessage('{"text":"Hello!"}');
    });

    expect(result.current.messages[0]).toMatchObject({
      participantName: 'unknown user',
      message: 'Hello!',
    });
  });

  it('onChatMessage should ignore empty or invalid data', () => {
    const { result } = renderHook(() => useChat({ signal: mockSignal }));

    act(() => {
      result.current.onChatMessage('');
      result.current.onChatMessage('invalid JSON');
    });

    expect(result.current.messages).toHaveLength(0);
  });

  it('sendChatMessage should send message via signal with retryAfterReconnect enabled', async () => {
    expect.assertions(1);
    const { result } = renderHook(() => useChat({ signal: mockSignal }), {
      userContext: {
        value: {
          defaultSettings: {
            name: 'Local User',
          },
        },
      },
    });

    await act(async () => {
      await result.current.sendChatMessage('Hello there!');
    });

    expect(mockSignal).toHaveBeenCalledWith({
      type: 'chat',
      data: '{"participantName":"Local User","text":"Hello there!"}',
      retryAfterReconnect: true,
    });
  });

  it('sends a private message only to the chosen connection and keeps a copy for the sender', async () => {
    expect.assertions(3);
    const { result } = renderHook(() => useChat({ signal: mockSignal }), {
      userContext: { value: { defaultSettings: { name: 'Local User' } } },
    });
    const connection = { connectionId: 'connection-alex' } as Connection;

    await act(async () => {
      await result.current.sendChatMessage('Just for you', {
        connectionId: 'connection-alex',
        name: 'Alex',
        connection,
      });
    });

    expect(mockSignal).toHaveBeenCalledWith({
      type: 'chat',
      data: '{"participantName":"Local User","text":"Just for you","isPrivate":true}',
      to: connection,
      retryAfterReconnect: true,
    });
    expect(result.current.messages).toHaveLength(1);
    expect(result.current.messages[0]).toMatchObject({
      participantName: 'Local User',
      message: 'Just for you',
      privacy: { kind: 'sent', recipientName: 'Alex' },
    });
  });

  it('does not add a copy of a message to everyone, as it comes back as a signal', async () => {
    expect.assertions(1);
    const { result } = renderHook(() => useChat({ signal: mockSignal }));

    await act(async () => {
      await result.current.sendChatMessage('Hello everyone');
    });

    expect(result.current.messages).toHaveLength(0);
  });

  it('does not keep a copy of a private message that failed to send', async () => {
    expect.assertions(1);
    mockSignal.mockRejectedValueOnce(new Error('signal failed'));
    const { result } = renderHook(() => useChat({ signal: mockSignal }));

    await act(async () => {
      await result.current
        .sendChatMessage('Just for you', {
          connectionId: 'connection-alex',
          name: 'Alex',
          connection: { connectionId: 'connection-alex' } as Connection,
        })
        .catch(() => {});
    });

    expect(result.current.messages).toHaveLength(0);
  });

  it('marks a received private message with the connection to answer it on', () => {
    const { result } = renderHook(() => useChat({ signal: mockSignal }));

    act(() => {
      result.current.onChatMessage(
        '{"participantName":"Alex","text":"Psst","isPrivate":true}',
        'connection-alex'
      );
    });

    expect(result.current.messages[0]).toMatchObject({
      participantName: 'Alex',
      message: 'Psst',
      privacy: { kind: 'received', senderConnectionId: 'connection-alex' },
    });
  });

  it('shows a message as public when it is not marked private or has no sender to answer', () => {
    const { result } = renderHook(() => useChat({ signal: mockSignal }));

    act(() => {
      result.current.onChatMessage('{"participantName":"Alex","text":"Hi all"}', 'connection-alex');
      result.current.onChatMessage('{"participantName":"Sam","text":"Hi","isPrivate":true}');
      result.current.onChatMessage(
        '{"participantName":"Kim","text":"Hi","isPrivate":"yes"}',
        'connection-kim'
      );
    });

    expect(result.current.messages.map(({ privacy }) => privacy)).toEqual([
      undefined,
      undefined,
      undefined,
    ]);
  });

  it('sendChatMessage should do nothing when signal is unavailable', () => {
    const { result } = renderHook(() => useChat({ signal: undefined }));

    expect(() => result.current.sendChatMessage('Hello there!')).not.toThrow();
  });

  it('pushes a visible error notification and rethrows when the signal rejects', async () => {
    expect.assertions(2);
    mockSignal.mockRejectedValueOnce(new Error('signal failed'));
    const pushSpy = vi.spyOn(notifications$.actions, 'push');

    const { result } = renderHook(() => useChat({ signal: mockSignal }));

    await act(async () => {
      await expect(result.current.sendChatMessage('Hello there!')).rejects.toThrow('signal failed');
    });

    expect(pushSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'warning',
        message: "Your message couldn't be sent. Please check your network and try again.",
      })
    );
  });
});

type RenderOptions = {
  userContext?: ProviderOptions['UserContext'];
};

function renderHook<Result, Props>(
  render: (initialProps: Props) => Result,
  { userContext }: RenderOptions = {}
) {
  const { wrapper, ...context } = makeTestProvider([providers.user], {
    userContext,
  });

  return {
    ...context,
    ...renderHookBase(render, { wrapper }),
  };
}
