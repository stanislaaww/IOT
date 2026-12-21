import type { CropProfile } from '../config/crops';
import { effectiveRange, type ThresholdOverrides } from '../config/thresholds';
import { METRIC_KEYS, type MetricKey, type Reading } from '../types';
import type { Direction } from './status';

export type ZoneState = 'in' | 'out';
export type WatchState = Partial<Record<MetricKey, ZoneState>>;

export type NewEvent = {
  timestamp: string;
  metric: MetricKey;
  kind: 'out' | 'back';
  value: number;
  direction?: Direction;
};

/** Гистерезис: выход из нормы сразу, возврат — только после 5% ширины диапазона внутрь. */
const HYSTERESIS_FRACTION = 0.05;

/**
 * Обрабатывает одно измерение и возвращает новое состояние наблюдателя и
 * события пересечения порога (не чаще, чем реальное пересечение).
 */
export function processReading(
  prev: WatchState,
  reading: Reading,
  crop: CropProfile,
  overrides?: ThresholdOverrides,
): { next: WatchState; events: NewEvent[] } {
  const next: WatchState = { ...prev };
  const events: NewEvent[] = [];

  for (const metric of METRIC_KEYS) {
    const value = reading[metric];
    if (value == null) continue;
    const r = effectiveRange(metric, crop, overrides);
    if (!r) continue;

    const h = (r.max - r.min) * HYSTERESIS_FRACTION;
    const isOut = value < r.min || value > r.max;
    const isSafelyIn = value >= r.min + h && value <= r.max - h;
    const cur = prev[metric];

    if (cur === 'out') {
      if (isSafelyIn) {
        next[metric] = 'in';
        events.push({ timestamp: reading.timestamp, metric, kind: 'back', value });
      }
      // В полосе гистерезиса остаёмся «out» — без мигания.
    } else {
      if (isOut) {
        next[metric] = 'out';
        events.push({
          timestamp: reading.timestamp,
          metric,
          kind: 'out',
          value,
          direction: value < r.min ? 'low' : 'high',
        });
      } else {
        next[metric] = 'in';
      }
    }
  }

  return { next, events };
}
