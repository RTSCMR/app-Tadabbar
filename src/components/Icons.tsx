import Svg, { Circle, Path } from 'react-native-svg';

type P = { color: string; size?: number };
const base = (size: number, color: string) => ({
  width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: color,
  strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const,
});

export const IconToday = ({ color, size = 22 }: P) => (
  <Svg {...base(size, color)}><Path d="M12 3v2M5.6 5.6l1.4 1.4M3 12h2M19 12h2M17 7l1.4-1.4" /><Path d="M8 15a4 4 0 1 1 8 0" /><Path d="M4 19h16" /></Svg>
);
export const IconChallenges = ({ color, size = 22 }: P) => (
  <Svg {...base(size, color)}><Path d="M8 4h8v5a4 4 0 0 1-8 0V4z" /><Path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4" /><Path d="M12 13v4M9 20h6" /></Svg>
);
export const IconLibrary = ({ color, size = 22 }: P) => (
  <Svg {...base(size, color)}><Path d="M5 4h3v16H5zM10 4h3v16h-3z" /><Path d="M15.5 5.2l2.8-.8 3.2 15-2.8.8z" /></Svg>
);
export const IconMe = ({ color, size = 22 }: P) => (
  <Svg {...base(size, color)}><Circle cx="12" cy="8.5" r="3.5" /><Path d="M5 20a7 7 0 0 1 14 0" /></Svg>
);
export const IconBack = ({ color, size = 22 }: P) => (
  <Svg {...base(size, color)}><Path d="M9 6l6 6-6 6" /></Svg>
);
export const IconClose = ({ color, size = 22 }: P) => (
  <Svg {...base(size, color)}><Path d="M6 6l12 12M18 6L6 18" /></Svg>
);
export const IconCheck = ({ color, size = 16 }: P) => (
  <Svg {...base(size, color)} strokeWidth={3}><Path d="M5 12.5l4.5 4.5L19 7.5" /></Svg>
);
export const IconPlus = ({ color, size = 20 }: P) => (
  <Svg {...base(size, color)}><Path d="M12 5v14M5 12h14" /></Svg>
);
export const IconMinus = ({ color, size = 20 }: P) => (
  <Svg {...base(size, color)}><Path d="M5 12h14" /></Svg>
);
export const IconCamera = ({ color, size = 20 }: P) => (
  <Svg {...base(size, color)}><Path d="M4 8h3.5L9 5.5h6L16.5 8H20a1 1 0 0 1 1 1v9.5a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z" /><Circle cx="12" cy="13.5" r="3.5" /></Svg>
);
export const IconPhoto = ({ color, size = 20 }: P) => (
  <Svg {...base(size, color)}><Path d="M4 4.5h16a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-13a1 1 0 0 1 1-1z" /><Circle cx="8.5" cy="9.5" r="1.5" /><Path d="M4 18l5-4.5 3 2.5 4-4.5 5 5" /></Svg>
);
/** Points toward the end of the row (left in RTL): "open this". */
export const IconChevron = ({ color, size = 18 }: P) => (
  <Svg {...base(size, color)}><Path d="M15 6l-6 6 6 6" /></Svg>
);
export const IconMore = ({ color, size = 18 }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}><Circle cx="5" cy="12" r="1.8" /><Circle cx="12" cy="12" r="1.8" /><Circle cx="19" cy="12" r="1.8" /></Svg>
);
export const IconStar = ({ color, size = 38, filled }: P & { filled?: boolean }) => (
  <Svg {...base(size, color)} fill={filled ? color : 'none'}><Path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9-4.3-4.1 5.9-.8z" /></Svg>
);
