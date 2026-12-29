import { Dispatch, ReactElement, SetStateAction } from 'react';
import { AxiosError } from 'axios';
import { useTranslation } from 'react-i18next';
import useSessionContext from '@hooks/useSessionContext';
import usePublisherContext from '@hooks/usePublisherContext';
import ToolbarButton from '../ToolbarButton';
import Tooltip from '@mui/material/Tooltip';
import VividIcon from '@ui/components/VividIcon';
import { runtime$ } from '@core/stores';

export const testIds = {
  button: 'captions-button',
} as const;

export type CaptionsState = {
  isUserCaptionsEnabled: boolean;
  setIsUserCaptionsEnabled: Dispatch<SetStateAction<boolean>>;
  setCaptionsErrorResponse: Dispatch<SetStateAction<string | null>>;
};

export type CaptionsButtonProps = {
  isOverflowButton?: boolean;
  handleClick?: () => void;
  captionsState: CaptionsState;
};

/**
 * CaptionsButton Component
 *
 * Displays a button and handles the captioning functionality.
 * @param {CaptionsButtonProps} props - the props for the component
 *  @property {boolean} isOverflowButton - (optional) whether the button is in the ToolbarOverflowMenu
 *  @property {(event?: MouseEvent | TouchEvent) => void} handleClick - (optional) click handler that closes the overflow menu in small viewports.
 *  @property {CaptionsState} captionsState - the state of the captions, including whether they are enabled and functions to set error messages
 * @returns {ReactElement} - The CaptionsButton component.
 */
const CaptionsButton = ({
  isOverflowButton = false,
  handleClick,
  captionsState,
}: CaptionsButtonProps): ReactElement => {
  const videoClient = runtime$.useVideoClient();
  const { t } = useTranslation();
  const { sessionKey, subscribeToCaptions } = useSessionContext();
  const { publishCaptions } = usePublisherContext();
  const { isUserCaptionsEnabled, setIsUserCaptionsEnabled, setCaptionsErrorResponse } =
    captionsState;
  const title = isUserCaptionsEnabled ? t('captions.disable') : t('captions.enable');

  const handleClose = () => {
    if (isOverflowButton && handleClick) {
      handleClick();
    }
  };

  const handleCaptionsErrorResponse = (message: string | null) => {
    setCaptionsErrorResponse(message || t('errors.unknown'));

    setIsUserCaptionsEnabled(false);
  };

  const setCaptionsEnabled = (isEnabled: boolean) => {
    publishCaptions(isEnabled);
    subscribeToCaptions(isEnabled);
    setIsUserCaptionsEnabled(isEnabled);
  };

  const handleCaptionsEnable = async () => {
    try {
      await videoClient.ensureCaptionsEnabled({ sessionKey: sessionKey! });

      setCaptionsEnabled(true);
    } catch (error) {
      if (error instanceof AxiosError) {
        // eslint-disable-next-line @typescript-eslint/no-unsafe-argument
        handleCaptionsErrorResponse(error.response?.data.message);
      }
    }
  };

  const handleCaptionsDisable = () => {
    try {
      setCaptionsEnabled(false);
    } catch (error) {
      if (error instanceof AxiosError) {
        // eslint-disable-next-line @typescript-eslint/no-unsafe-argument
        handleCaptionsErrorResponse(error.response?.data.message);
      }
    }
  };

  const handleCaptions = async (action: 'enable' | 'disable') => {
    if (action === 'enable') {
      await handleCaptionsEnable();
    } else if (action === 'disable') {
      handleCaptionsDisable();
    }
  };

  const handleActionClick = () => {
    void handleCaptions(isUserCaptionsEnabled ? 'disable' : 'enable');
    handleClose();
  };

  return (
    <Tooltip title={title} aria-label={t('captions.ariaLabel')}>
      <ToolbarButton
        onClick={handleActionClick}
        data-testid={testIds.button}
        icon={
          !isUserCaptionsEnabled ? (
            <VividIcon
              name="closed-captioning-solid"
              customSize={-5}
              className="text-vera-on-secondary-light"
            />
          ) : (
            <VividIcon
              name="closed-captioning-off-solid"
              customSize={-5}
              className="text-vera-error"
            />
          )
        }
        isOverflowButton={isOverflowButton}
      />
    </Tooltip>
  );
};
export default CaptionsButton;
