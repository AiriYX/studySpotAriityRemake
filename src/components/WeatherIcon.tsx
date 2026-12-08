import { Cloud, CloudRain, Moon, Snowflake, Sun } from 'lucide-react';
import type { WeatherKind } from '../lib/weather';

const ICONS = { clear: Sun, cloudy: Cloud, rain: CloudRain, snow: Snowflake };

type Props = { kind: WeatherKind; size?: number; isNight?: boolean };

export function WeatherIcon({ kind, size = 17, isNight }: Props) {
  const Icon = isNight && kind === 'clear' ? Moon : ICONS[kind];
  return <Icon className={`sky-${kind}`} size={size} aria-hidden="true" />;
}
