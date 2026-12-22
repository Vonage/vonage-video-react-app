import type { ComponentProps, ReactElement } from 'react';
import { useTranslation } from 'react-i18next';
import { twMerge } from 'tailwind-merge';
import VividIcon from '@ui/components/VividIcon';
import { installPrompt$ } from '../../stores/installPrompt';

export const testIds = {
  button: 'install-web-app',
} as const;

export type InstallWebAppButtonProps = Omit<ComponentProps<'button'>, 'children' | 'onClick'>;

const InstallWebAppButton = ({ className, ...props }: InstallWebAppButtonProps): ReactElement => {
  const { t } = useTranslation();
  const label = t('banner.installWebApp');

  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      data-testid={testIds.button}
      className={twMerge(
        'flex cursor-pointer items-center gap-2 rounded-vera-medium px-2 py-1.5 font-vera-plain text-vera-body-base text-vera-text-secondary hover:bg-vera-background focus-visible:outline-2 focus-visible:outline-vera-primary',
        className
      )}
      onClick={() => void installPrompt$.actions.install()}
      {...props}
    >
      <VividIcon name="download-line" customSize={-5} />
      <span className="max-sm:hidden">{label}</span>
    </button>
  );
};

export default InstallWebAppButton;
