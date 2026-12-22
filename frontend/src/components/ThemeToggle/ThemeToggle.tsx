import type { ComponentProps, ReactElement } from 'react';
import { useTranslation } from 'react-i18next';
import { twMerge } from 'tailwind-merge';
import VividIcon from '@ui/components/VividIcon';
import { themeMode$, useThemeMode } from '@ui/theme';

export const testIds = {
  button: 'theme-toggle',
} as const;

export type ThemeToggleProps = Omit<ComponentProps<'button'>, 'onClick' | 'type' | 'children'>;

const ThemeToggle = ({ className, ...props }: ThemeToggleProps): ReactElement => {
  const { t } = useTranslation();
  const isDark = useThemeMode() === 'dark';
  const label = isDark ? t('banner.themeSwitchToLight') : t('banner.themeSwitchToDark');

  return (
    <button
      type="button"
      data-testid={testIds.button}
      aria-label={label}
      title={label}
      className={twMerge(
        'flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-full hover:bg-vera-text-secondary/5',
        className
      )}
      onClick={() => themeMode$.actions.toggle()}
      {...props}
    >
      <VividIcon
        name={isDark ? 'light-mode-line' : 'dark-mode-line'}
        customSize={-3}
        style={{ color: 'var(--vera-text-secondary)' }}
      />
    </button>
  );
};

export default ThemeToggle;
