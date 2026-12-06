import { StyleSheet, View } from 'react-native';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import { useThemeName } from '@/theme';

/** The "reading lamp" glow from the top corner, plus a cool wash at the bottom. */
export function Backdrop({ forceNight = false }: { forceNight?: boolean }) {
  const name = forceNight ? 'night' : useThemeName();
  const warm = name === 'night' ? '#FFB860' : '#F5A524';
  const cool = name === 'night' ? '#8CC8E6' : '#1F6488';
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Svg width="100%" height="100%" preserveAspectRatio="none">
        <Defs>
          <RadialGradient id="lamp" cx="100%" cy="0%" rx="120%" ry="70%" fx="100%" fy="0%" gradientUnits="objectBoundingBox">
            <Stop offset="0" stopColor={warm} stopOpacity={0.17} />
            <Stop offset="0.38" stopColor={warm} stopOpacity={0.05} />
            <Stop offset="0.66" stopColor={warm} stopOpacity={0} />
          </RadialGradient>
          <RadialGradient id="cool" cx="0%" cy="100%" rx="90%" ry="50%" fx="0%" fy="100%" gradientUnits="objectBoundingBox">
            <Stop offset="0" stopColor={cool} stopOpacity={0.07} />
            <Stop offset="0.7" stopColor={cool} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#lamp)" />
        <Rect width="100%" height="100%" fill="url(#cool)" />
      </Svg>
    </View>
  );
}

/** A round glow, used behind the logo and the session timer. */
export function Glow({ size, top, opacity = 0.2 }: { size: number; top: number; opacity?: number }) {
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]}>
      <Svg width={size} height={size} style={{ position: 'absolute', top, left: '50%', marginLeft: -size / 2 }}>
        <Defs>
          <RadialGradient id="g" cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor="#FFB23F" stopOpacity={opacity} />
            <Stop offset="0.38" stopColor="#FFB23F" stopOpacity={opacity * 0.3} />
            <Stop offset="0.68" stopColor="#FFB23F" stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect width={size} height={size} fill="url(#g)" />
      </Svg>
    </View>
  );
}
