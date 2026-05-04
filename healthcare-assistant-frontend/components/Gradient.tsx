import { View, StyleSheet, ViewStyle, StyleProp } from 'react-native';

type GradientProps = {
  colors: string[];
  style?: StyleProp<ViewStyle>;
  children?: React.ReactNode;
  direction?: 'vertical' | 'diagonal';
};

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  const v = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  const n = parseInt(v, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function mix(a: string, b: string, t: number): string {
  const [r1, g1, b1] = hexToRgb(a);
  const [r2, g2, b2] = hexToRgb(b);
  const r = Math.round(r1 + (r2 - r1) * t);
  const g = Math.round(g1 + (g2 - g1) * t);
  const bl = Math.round(b1 + (b2 - b1) * t);
  return `rgb(${r}, ${g}, ${bl})`;
}

/**
 * Fake linear gradient built from stacked color bands. No native deps required.
 * Looks smooth at ~12 bands for short/mid heights common in UI.
 */
export function Gradient({ colors, style, children, direction = 'vertical' }: GradientProps) {
  const steps = 12;
  const bands: string[] = [];
  for (let i = 0; i < steps; i++) {
    const pos = i / (steps - 1);
    const segment = pos * (colors.length - 1);
    const idx = Math.floor(segment);
    const t = segment - idx;
    const a = colors[idx];
    const b = colors[Math.min(idx + 1, colors.length - 1)];
    bands.push(mix(a, b, t));
  }

  return (
    <View style={[styles.wrap, style]}>
      <View style={StyleSheet.absoluteFill}>
        {bands.map((c, i) => (
          <View
            key={i}
            style={{
              flex: 1,
              backgroundColor: c,
              transform: direction === 'diagonal' ? [{ skewY: '-4deg' }] : undefined,
            }}
          />
        ))}
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { overflow: 'hidden' },
});
