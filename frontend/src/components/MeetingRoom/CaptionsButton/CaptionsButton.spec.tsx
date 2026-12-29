import { describe, expect, it, vi, beforeEach, Mock } from 'vitest';
import { render as renderBase, screen, act, waitFor } from '@testing-library/react';
import { Subscriber } from '@vonage/client-sdk-video';
import { ReactElement } from 'react';
import { SessionContextType } from '@Context/SessionProvider/session';
import useSessionContext from '@hooks/useSessionContext';
import usePublisherContext from '@hooks/usePublisherContext';
import { SubscriberWrapper } from '@app-types/session';
import { makeTestProvider, providers } from '@test/providers';
import CaptionsButton, { CaptionsState, testIds } from './CaptionsButton';
import type { VideoClient } from '@core/services';

vi.mock('@hooks/useSessionContext');
vi.mock('@hooks/usePublisherContext');

const mockVideoClient: VideoClient = {
  ensureCaptionsEnabled: vi.fn(),
  disableCaptions: vi.fn(),
} as unknown as VideoClient;

const mockUseSessionContext = useSessionContext as Mock<[], SessionContextType>;

describe('CaptionsButton', () => {
  const mockHandleCloseMenu = vi.fn();
  const mockSetIsUserCaptionsEnabled = vi.fn();
  const mockSetCaptionsErrorResponse = vi.fn();
  const mockSubscribeToCaptions = vi.fn();
  const mockPublishCaptions = vi.fn();

  const mockCaptionsState = {
    isUserCaptionsEnabled: false,
    setIsUserCaptionsEnabled: mockSetIsUserCaptionsEnabled,
    setCaptionsErrorResponse: mockSetCaptionsErrorResponse,
  } as CaptionsState;
  const mockedSessionKey = 'test-session-key';
  let sessionContext: SessionContextType;

  const createSubscriberWrapper = (id: string): SubscriberWrapper => {
    const mockSubscriber = {
      id,
      on: vi.fn(),
      off: vi.fn(),
      videoWidth: () => 1280,
      videoHeight: () => 720,
      subscribeToVideo: () => {},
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
    vi.clearAllMocks();
    (mockVideoClient.ensureCaptionsEnabled as Mock).mockResolvedValue({ captionsId: '1-2-3-4' });
    (mockVideoClient.disableCaptions as Mock).mockResolvedValue({});
    sessionContext = {
      subscriberWrappers: [createSubscriberWrapper('subscriber-1')],
      sessionKey: mockedSessionKey,
      connected: true,
      subscribeToCaptions: mockSubscribeToCaptions,
    } as unknown as SessionContextType;
    mockUseSessionContext.mockReturnValue(sessionContext as unknown as SessionContextType);
    vi.mocked(usePublisherContext).mockReturnValue({
      publishCaptions: mockPublishCaptions,
    } as unknown as ReturnType<typeof usePublisherContext>);
  });

  it('renders the button correctly', () => {
    render(
      <CaptionsButton
        handleClick={mockHandleCloseMenu}
        captionsState={{ ...mockCaptionsState, isUserCaptionsEnabled: true }}
      />
    );
    expect(screen.getByTestId(testIds.button)).toBeInTheDocument();
  });

  it('turns the captions on when button is pressed', async () => {
    render(<CaptionsButton handleClick={mockHandleCloseMenu} captionsState={mockCaptionsState} />);

    act(() => screen.getByTestId(testIds.button).click());

    await waitFor(() => {
      expect(mockVideoClient.ensureCaptionsEnabled).toHaveBeenCalledWith({
        sessionKey: mockedSessionKey,
      });
      expect(mockPublishCaptions).toHaveBeenCalledWith(true);
      expect(mockSubscribeToCaptions).toHaveBeenCalledWith(true);
    });
  });
  it('stops publishing and receiving captions when the button is pressed while they are on', () => {
    render(
      <CaptionsButton
        handleClick={mockHandleCloseMenu}
        captionsState={{ ...mockCaptionsState, isUserCaptionsEnabled: true }}
      />
    );
    act(() => screen.getByTestId(testIds.button).click());

    expect(mockPublishCaptions).toHaveBeenCalledWith(false);
    expect(mockSubscribeToCaptions).toHaveBeenCalledWith(false);
    expect(mockSetIsUserCaptionsEnabled).toHaveBeenCalledWith(false);
  });
});

function render(ui: ReactElement) {
  const { wrapper, ...context } = makeTestProvider([providers.runtime], {
    runtimeContext: { videoClient: mockVideoClient },
  });

  return {
    ...context,
    ...renderBase(ui, { wrapper }),
  };
}
