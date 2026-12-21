import type { CropProfile } from '../config/crops';
import { METRICS } from '../config/metrics';
import { effectiveRange, type ThresholdOverrides } from '../config/thresholds';
import { STALE_AFTER_MS } from '../config/app';
import { METRIC_KEYS, type MetricKey, type Reading } from '../types';

export type MetricStatus = 'ok' | 'warn' | 'critical';
export type GreenhouseLevel = MetricStatus | 'offline';
export type Direction = 'low' | 'high';

const WARN_FRACTION = 0.1; // жёлтая зона: ±10% ширины диапазона от границы

/** Статус одной метрики: норма / рядом с границей / за пределами. */
export function evaluateMetric(
  metric: MetricKey,
  value: number,
  crop: CropProfile,
  overrides?: ThresholdOverrides,
): MetricStatus {
  const r = effectiveRange(metric, crop, overrides);
  if (!r) return 'ok';
  if (value >= r.min && value <= r.max) return 'ok';
  const margin = (r.max - r.min) * WARN_FRACTION;
  if (value >= r.min - margin && value <= r.max + margin) return 'warn';
  return 'critical';
}

export type GreenhouseStatus = {
  level: GreenhouseLevel;
  /** i18n-ключ сообщения для баннера. */
  messageKey: string;
  worstMetric?: MetricKey;
  worstDirection?: Direction;
  worstValue?: number;
  /** i18n-ключи рекомендаций (1-3). */
  actions: string[];
};

const ACTIONS: Record<MetricKey, Record<Direction, string>> = {
  temperature: { high: 'actions.ventilate', low: 'actions.heat' },
  soilMoisture: { low: 'actions.water', high: 'actions.pauseWatering' },
  ec: { high: 'actions.flushSoil', low: 'actions.fertilize' },
  ph: { high: 'actions.phHigh', low: 'actions.phLow' },
  airTemperature: { high: 'actions.ventilate', low: 'actions.heat' },
  airHumidity: { low: 'actions.mistAir', high: 'actions.ventilate' },
};

const SEVERITY: Record<MetricStatus, number> = { ok: 0, warn: 1, critical: 2 };

/** Общий статус теплицы — по худшей метрике; устаревшие данные = «Нет связи». */
export function evaluateGreenhouse(
  latest: Reading | undefined,
  crop: CropProfile,
  overrides?: ThresholdOverrides,
  now: number = Date.now(),
): GreenhouseStatus {
  if (!latest || now - Date.parse(latest.timestamp) > STALE_AFTER_MS) {
    return { level: 'offline', messageKey: 'status.msg.offline', actions: ['actions.checkConnection'] };
  }

  type Hit = { metric: MetricKey; status: MetricStatus; direction: Direction; value: number };
  const hits: Hit[] = [];
  for (const metric of METRIC_KEYS) {
    const value = latest[metric];
    if (value == null) continue;
    const r = effectiveRange(metric, crop, overrides);
    if (!r) continue;
    const status = evaluateMetric(metric, value, crop, overrides);
    if (status === 'ok') continue;
    hits.push({ metric, status, direction: value < r.min ? 'low' : 'high', value });
  }

  if (hits.length === 0) {
    return { level: 'ok', messageKey: 'status.msg.ok', actions: [] };
  }

  hits.sort((a, b) => SEVERITY[b.status] - SEVERITY[a.status]);
  const worst = hits[0];
  const actions: string[] = [];
  for (const h of hits) {
    const key = ACTIONS[h.metric][h.direction];
    if (!actions.includes(key)) actions.push(key);
    if (actions.length >= 3) break;
  }

  return {
    level: worst.status,
    messageKey: `status.msg.${worst.status}.${worst.direction}`,
    worstMetric: worst.metric,
    worstDirection: worst.direction,
    worstValue: worst.value,
    actions,
  };
}

/** Форматированное значение метрики по реестру. */
export function formatMetricValue(metric: MetricKey, value: number): string {
  return value.toFixed(METRICS[metric].decimals);
}
