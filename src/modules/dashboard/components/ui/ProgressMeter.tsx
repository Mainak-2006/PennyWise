import { View } from 'react-native';

const COLORS = {
  light: {
    default: '#173F35',
    warning: '#C0392B',
    success: '#1B7A4B',
    track: '#EEF3EF',
  },
  dark: {
    default: '#34D399',
    warning: '#F87171',
    success: '#6EE7B7',
    track: 'rgba(255, 255, 255, 0.18)',
  },
} as const;

export type ProgressTone = 'default' | 'warning' | 'success';

export function ProgressMeter({
  percent,
  tone = 'default',
  surface = 'light',
  className = 'h-2',
}: {
  percent: number;
  tone?: ProgressTone;
  surface?: keyof typeof COLORS;
  className?: string;
}) {
  const clamped = Math.max(0, Math.min(100, percent));
  const palette = COLORS[surface];

  return (
    <View
      style={{ backgroundColor: palette.track }}
      className={`overflow-hidden rounded-full ${className}`}>
      <View
        style={{ width: `${clamped}%`, backgroundColor: palette[tone] }}
        className="h-full rounded-full"
      />
    </View>
  );
}
