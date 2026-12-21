import type { MetricKey, Reading } from '../types';

export type Trend = 'up' | 'down' | 'flat';

/** Порог изменения за час, ниже которого считаем тренд стабильным. */
const FLAT_EPS = 0.2;
const HOUR_MS = 60 * 60 * 1000;

/**
 * Тренд за последний час: сравниваем среднее первой и второй половины часа.
 * Меньше 4 точек — «стабильно» (недостаточно данных).
 */
export function hourlyTrend(readings: Reading[], metric: MetricKey, now: number = Date.now()): Trend {
  const since = now - HOUR_MS;
  const pts = readings
    .filter((r) => r[metric] != null && Date.parse(r.timestamp) >= since)
    .sort((a, b) => Date.parse(a.timestamp) - Date.parse(b.timestamp));
  if (pts.length < 4) return 'flat';

  const mid = since + HOUR_MS / 2;
  const first: number[] = [];
  const second: number[] = [];
  for (const r of pts) {
    const v = r[metric] as number;
    if (Date.parse(r.timestamp) < mid) first.push(v);
    else second.push(v);
  }
  if (first.length === 0 || second.length === 0) return 'flat';

  const avg = (xs: number[]) => xs.reduce((s, x) => s + x, 0) / xs.length;
  const diff = avg(second) - avg(first);
  if (Math.abs(diff) < FLAT_EPS) return 'flat';
  return diff > 0 ? 'up' : 'down';
}

/** Прореживание точек для графика (равномерный шаг, края сохраняются). */
export function downsample<T>(arr: T[], maxPoints: number): T[] {
  if (arr.length <= maxPoints) return arr;
  const step = (arr.length - 1) / (maxPoints - 1);
  const out: T[] = [];
  for (let i = 0; i < maxPoints; i++) out.push(arr[Math.round(i * step)]);
  return out;
}
