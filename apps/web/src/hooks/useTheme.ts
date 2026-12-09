'use client';

import { useTheme as useThemeContext } from '@/providers/ThemeProvider';
import type { Theme } from '@/providers/ThemeProvider';

/**
 * Hook to access the current theme and toggle functions.
 * Must be used within a ThemeProvider.
 */
export function useTheme() {
  return useThemeContext();
}

export type { Theme };