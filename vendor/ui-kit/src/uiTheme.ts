import { useLayoutEffect } from 'react';
import './uiTheme.css';

export type UiTheme = 'blue' | 'red';
const themeKeys = {
  console: 'reon-iam:console:ui-theme',
  account: 'reon-iam:account:ui-theme',
};
type ThemeApp = keyof typeof themeKeys;

export function resolveUiTheme(theme?: string | null): UiTheme {
  return theme === 'red' ? 'red' : 'blue';
}

export function applyUiTheme(theme: UiTheme) {
  // Тему корня наследуют и окна, открытые через портал вне приложения.
  document.documentElement.dataset.uiTheme = theme;
  const color = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (color) color.content = theme === 'red' ? '#fff7f6' : '#edf7ff';
}

/** До ответа сервера используем цвет из этой вкладки только при перезагрузке страницы. */
export function restoreUiTheme(app: ThemeApp) {
  const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
  if (navigation?.type !== 'reload') return;
  try {
    const theme = sessionStorage.getItem(themeKeys[app]);
    if (theme === 'red' || theme === 'blue') applyUiTheme(theme);
  } catch {
    // Если хранилище недоступно, дождёмся настроек домена.
  }
}

/** null означает, что настройки ещё загружаются. Предпросмотр действует только на странице. */
export function useUiTheme(app: ThemeApp, saved: UiTheme | null, current = saved) {
  useLayoutEffect(() => {
    if (current) applyUiTheme(current);
  }, [current]);

  useLayoutEffect(() => {
    if (!saved) return;
    try {
      sessionStorage.setItem(themeKeys[app], saved);
    } catch {
      // Тема работает и при запрете записи в хранилище.
    }
  }, [app, saved]);
}
