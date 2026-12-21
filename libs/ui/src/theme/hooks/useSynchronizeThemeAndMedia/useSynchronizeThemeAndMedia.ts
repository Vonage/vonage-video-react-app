import isDarkMode from '../../helpers/isDarkMode';
import themeMode$, { selectThemeMode } from '../../themeMode/themeMode$';
import type { ThemeMode } from '../../themeMode/ThemeMode';
import useMountEffect from '@web/hooks/useMountEffect';

const VERA_DARK_MODE_CLASSES = ['vera-dark-mode', 'dark'];

const useSynchronizeThemeAndMedia = () => {
  useMountEffect(() => {
    const isMatchMediaSupported = !!globalThis.matchMedia;

    if (!isMatchMediaSupported) {
      return;
    }

    const setDocumentMode = (mode: ThemeMode) => {
      const { documentElement } = globalThis.document;

      documentElement.style.colorScheme = mode;

      if (mode === 'dark') {
        documentElement.classList.add(...VERA_DARK_MODE_CLASSES);
        return;
      }

      documentElement.classList.remove(...VERA_DARK_MODE_CLASSES);
    };

    const synchronizeSystemMode = () => {
      themeMode$.actions.setSystemMode(isDarkMode() ? 'dark' : 'light');
    };

    const subscribeToMediaChanges = () => {
      const abort = new AbortController();
      const media = globalThis.matchMedia('(prefers-color-scheme: dark)');

      media.addEventListener('change', synchronizeSystemMode, abort);

      return () => abort.abort();
    };

    synchronizeSystemMode();

    const unsubscribeFromThemeMode = themeMode$.subscribe(selectThemeMode, setDocumentMode);
    const unsubscribeFromMediaChanges = subscribeToMediaChanges();

    return () => {
      unsubscribeFromThemeMode();
      unsubscribeFromMediaChanges();
    };
  });
};

export default useSynchronizeThemeAndMedia;
