import { useEffect, useEffectEvent } from 'react';
import { useTranslation } from 'react-i18next';
import type VonageVideoClient from '@utils/VonageVideoClient';
import type { SignalEvent } from '@app-types/session';
import tryCatch from '@common/execution/tryCatch';
import type { CaptionsState } from '../CaptionsButton';

export type CaptionsRestartFailedNoticeArgs = CaptionsState & {
  vonageVideoClient: VonageVideoClient | null;
  publishCaptions: (isEnabled: boolean) => void;
};

const useCaptionsRestartFailedNotice = ({
  vonageVideoClient,
  publishCaptions,
  isUserCaptionsEnabled,
  setIsUserCaptionsEnabled,
  setCaptionsErrorResponse,
}: CaptionsRestartFailedNoticeArgs): void => {
  const { t } = useTranslation();

  const handleCaptionsSignal = useEffectEvent(({ data, from }: SignalEvent) => {
    if (from) return;

    const { result: payload } = tryCatch(() => JSON.parse(data ?? '') as { event?: string });

    if (payload?.event !== 'restartFailed' || !isUserCaptionsEnabled) return;

    publishCaptions(false);
    void vonageVideoClient?.subscribeToCaptions(false);
    setIsUserCaptionsEnabled(false);
    setCaptionsErrorResponse(t('captions.restartFailed'));
  });

  useEffect(() => {
    if (!vonageVideoClient) return undefined;

    vonageVideoClient.on('signal:captions', handleCaptionsSignal);

    return () => {
      vonageVideoClient.off('signal:captions', handleCaptionsSignal);
    };
  }, [vonageVideoClient]);
};

export default useCaptionsRestartFailedNotice;
