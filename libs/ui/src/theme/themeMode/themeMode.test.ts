import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import useSynchronizeThemeAndMedia from '../hooks/useSynchronizeThemeAndMedia';
import { THEME_MODE_STORAGE_KEY } from './constants';
import getStoredThemeMode from './getStoredThemeMode';
import themeMode$ from './themeMode$';

const root = document.documentElement;

describe('themeMode$', () => {
  beforeEach(() => {
    localStorage.clear();
    root.className = '';
    themeMode$.setState({ preference: null, systemMode: 'light' });
  });

  it('applies the chosen theme to the page and keeps it when the system theme changes', () => {
    const system = mockSystemTheme('light');
    renderHook(() => useSynchronizeThemeAndMedia());

    system.change('dark');
    expect(root).toHaveClass('dark', 'vera-dark-mode');

    themeMode$.actions.toggle();
    expect(root).not.toHaveClass('dark');
    expect(root.style.colorScheme).toBe('light');
    expect(getStoredThemeMode()).toBe('light');

    system.change('light');
    themeMode$.actions.toggle();
    system.change('dark');
    system.change('light');
    expect(root).toHaveClass('dark', 'vera-dark-mode');
    expect(getStoredThemeMode()).toBe('dark');
  });

  it('ignores a stored value it does not recognize', () => {
    localStorage.setItem(THEME_MODE_STORAGE_KEY, 'purple');

    expect(getStoredThemeMode()).toBeNull();
  });

  it('still switches the theme when storage is blocked', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(throwBlocked);
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(throwBlocked);

    themeMode$.actions.toggle();

    expect(getStoredThemeMode()).toBeNull();
    expect(themeMode$.getState().preference).toBe('dark');
  });
});

function throwBlocked(): never {
  throw new Error('blocked');
}

function mockSystemTheme(initial: 'light' | 'dark') {
  let current = initial;
  const listeners = new Set<() => void>();

  vi.spyOn(window, 'matchMedia').mockImplementation(
    () =>
      ({
        matches: current === 'dark',
        addEventListener: (_event: string, listener: () => void) => listeners.add(listener),
      }) as unknown as MediaQueryList
  );

  return {
    change(next: 'light' | 'dark') {
      current = next;
      listeners.forEach((listener) => listener());
    },
  };
}
