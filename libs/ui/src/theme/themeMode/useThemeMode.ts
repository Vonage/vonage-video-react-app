import themeMode$, { selectThemeMode } from './themeMode$';

const useThemeMode = themeMode$.use.createSelectorHook(selectThemeMode);

export default useThemeMode;
