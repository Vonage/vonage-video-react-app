import createGlobalState from 'react-global-state-hooks/createGlobalState';
import tryCatch from '@common/execution/tryCatch';
import isDarkMode from '../helpers/isDarkMode';
import { THEME_MODE_STORAGE_KEY } from './constants';
import getStoredThemeMode from './getStoredThemeMode';
import type { ThemeMode } from './ThemeMode';

export type ThemeModeState = {
  preference: ThemeMode | null;
  systemMode: ThemeMode;
};

const initialState: ThemeModeState = {
  preference: getStoredThemeMode(),
  systemMode: isDarkMode() ? 'dark' : 'light',
};

const themeMode$ = createGlobalState(initialState, {
  actions: {
    setSystemMode(systemMode: ThemeMode) {
      return ({ setState }) => {
        setState((state) => ({ ...state, systemMode }));
      };
    },
    toggle() {
      return ({ setState, getState }) => {
        const preference = selectThemeMode(getState()) === 'dark' ? 'light' : 'dark';

        tryCatch(() => localStorage.setItem(THEME_MODE_STORAGE_KEY, preference));
        setState((state) => ({ ...state, preference }));
      };
    },
  },
});

export function selectThemeMode({ preference, systemMode }: ThemeModeState): ThemeMode {
  return preference ?? systemMode;
}

export default themeMode$;
