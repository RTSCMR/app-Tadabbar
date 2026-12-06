import { useColorScheme } from 'react-native';
import { useStore } from '@/data/store';
import { palettes, Palette, ThemeName } from './tokens';

export * from './tokens';

export function useThemeName(): ThemeName {
  const pref = useStore((s) => s.profile.theme);
  const system = useColorScheme();
  if (pref === 'system') return system === 'light' ? 'day' : 'night';
  return pref;
}

export function useTheme(): Palette {
  return palettes[useThemeName()];
}
