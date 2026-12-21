import { runInNewContext } from 'node:vm';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { THEME_MODE_STORAGE_KEY } from '@ui/theme/themeMode';
import themeInitScript from '../../../public/assets/theme-init.js?raw';

const root = document.documentElement;

describe('theme-init.js', () => {
  beforeEach(() => {
    localStorage.clear();
    root.className = '';
    root.style.colorScheme = '';
  });

  it.each([
    { system: 'dark', stored: null, expected: 'dark' },
    { system: 'light', stored: null, expected: 'light' },
    { system: 'light', stored: 'dark', expected: 'dark' },
    { system: 'dark', stored: 'light', expected: 'light' },
  ])(
    'applies $expected when the system is $system and the choice is $stored',
    ({ system, stored, expected }) => {
      vi.spyOn(window, 'matchMedia').mockReturnValue({
        matches: system === 'dark',
      } as MediaQueryList);
      if (stored) localStorage.setItem(THEME_MODE_STORAGE_KEY, stored);

      runInNewContext(themeInitScript, { window, document, console });

      expect(root.style.colorScheme).toBe(expected);
      expect(root.classList.contains('dark')).toBe(expected === 'dark');
    }
  );
});
