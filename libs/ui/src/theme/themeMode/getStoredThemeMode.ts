import tryCatch from '@common/execution/tryCatch';
import { THEME_MODE_STORAGE_KEY } from './constants';
import type { ThemeMode } from './ThemeMode';

const getStoredThemeMode = (): ThemeMode | null => {
  const { result: stored } = tryCatch(() => localStorage.getItem(THEME_MODE_STORAGE_KEY));

  return stored === 'light' || stored === 'dark' ? stored : null;
};

export default getStoredThemeMode;
