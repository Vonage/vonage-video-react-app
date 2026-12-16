import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';
import { act, render } from '@testing-library/react';
import { Subscriber } from '@vonage/client-sdk-video';
import EventEmitter from 'events';
import advancedSettings$ from '@Context/AdvancedSettings';
import { SessionContextType } from '../../../../Context/SessionProvider/session';
import useSessionContext from '../../../../hooks/useSessionContext';
import CaptionsBox from './CaptionsBox';
import { SubscriberWrapper } from '../../../../types/session';

vi.mock('../../../../hooks/useSessionContext');

const mockUseSessionContext = useSessionContext as Mock<[], SessionContextType>;

describe('CaptionsBox', () => {
  let sessionContext: SessionContextType;

  const createSubscriberWrapper = (id: string): SubscriberWrapper => {
    const mockSubscriber = {
      id,
      on: vi.fn(),
      off: vi.fn(),
      videoWidth: () => 1280,
      videoHeight: () => 720,
      subscribeToVideo: () => {},
      getCaptionsTranslationLanguage: () => null,
      setCaptionsTranslationLanguage: vi.fn().mockResolvedValue(undefined),
      stream: {
        streamId: id,
      },
    } as unknown as Subscriber;
    return {
      id,
      element: document.createElement('video'),
      isScreenshare: false,
      isPinned: false,
      subscriber: mockSubscriber,
    };
  };

  beforeEach(() => {
    sessionContext = {
      subscriberWrappers: [
        createSubscriberWrapper('subscriber-1'),
        createSubscriberWrapper('subscriber-2'),
      ],
    } as unknown as SessionContextType;
    mockUseSessionContext.mockReturnValue(sessionContext as unknown as SessionContextType);
  });

  it('renders the captions box correctly', () => {
    sessionContext.connected = true;
    const { getByTestId } = render(<CaptionsBox />);
    expect(getByTestId('captions-box')).toBeInTheDocument();
  });

  it('renders only remote captions when there is no own captions subscriber', () => {
    const remoteSubscriber = Object.assign(new EventEmitter(), {
      getCaptionsTranslationLanguage: () => null,
      setCaptionsTranslationLanguage: vi.fn().mockResolvedValue(undefined),
      stream: { streamId: 'remote-1', name: 'Remote User' },
    }) as unknown as Subscriber & EventEmitter;

    sessionContext.ownCaptionsSubscriber = null;
    sessionContext.subscriberWrappers = [
      {
        id: 'remote-1',
        element: document.createElement('video'),
        isScreenshare: false,
        isPinned: false,
        subscriber: remoteSubscriber,
      },
    ];

    const { getByText } = render(<CaptionsBox />);

    act(() => {
      remoteSubscriber.emit('captionReceived', {
        streamId: 'remote-1',
        caption: 'Hello from remote',
        isFinal: true,
      });
    });

    expect(getByText('Hello from remote')).toBeInTheDocument();
  });

  it('keys captions by the wrapper id when subscriber.id is missing', () => {
    const wrapperWithoutSubscriberId = createSubscriberWrapper('wrapper-stable-id');
    wrapperWithoutSubscriberId.subscriber = {
      ...wrapperWithoutSubscriberId.subscriber,
      id: undefined,
    } as Subscriber;
    sessionContext.subscriberWrappers = [wrapperWithoutSubscriberId];
    sessionContext.connected = true;

    const { getByTestId } = render(<CaptionsBox />);
    expect(getByTestId('captions-box')).toBeInTheDocument();
  });

  it('translates and renders own captions through the own captions subscriber', () => {
    const ownCaptionsSubscriber = Object.assign(new EventEmitter(), {
      getCaptionsTranslationLanguage: () => null,
      setCaptionsTranslationLanguage: vi.fn().mockResolvedValue(undefined),
    }) as unknown as Subscriber & EventEmitter;
    sessionContext.subscriberWrappers = [];
    sessionContext.ownCaptionsSubscriber = ownCaptionsSubscriber;
    advancedSettings$.actions.setCaptionsTranslationLanguage('es-ES');

    const { getByText } = render(<CaptionsBox />);
    act(() => {
      ownCaptionsSubscriber.emit('captionReceived', {
        streamId: 'own-stream',
        caption: 'Hola a todos',
        isFinal: true,
      });
    });

    expect(ownCaptionsSubscriber.setCaptionsTranslationLanguage).toHaveBeenCalledWith('es-ES');
    expect(getByText('Hola a todos')).toBeInTheDocument();

    advancedSettings$.actions.setCaptionsTranslationLanguage(null);
  });
});
