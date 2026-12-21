import { ArrowDown, ArrowUp, Minus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { METRICS } from '../config/metrics';
import type { Range } from '../config/crops';
import type { MetricStatus } from '../logic/status';
import type { Trend } from '../logic/trends';
import type { MetricKey } from '../types';

const STATUS_TEXT: Record<MetricStatus, string> = {
  ok: 'text-brand-700 dark:text-brand-300',
  warn: 'text-amber-700 dark:text-amber-400',
  critical: 'text-red-700 dark:text-red-400',
};
const STATUS_BADGE: Record<MetricStatus, string> = {
  ok: 'bg-brand-100 text-brand-800 dark:bg-brand-900 dark:text-brand-100',
  warn: 'bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-100',
  critical: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-100',
};
const TREND_ICON = { up: ArrowUp, down: ArrowDown, flat: Minus } as const;

function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}

export function MetricCard({
  metric,
  value,
  status,
  trend,
  range,
}: {
  metric: MetricKey;
  value: number;
  status: MetricStatus;
  trend: Trend;
  range?: Range;
}) {
  const { t } = useTranslation();
  const cfg = METRICS[metric];
  const span = cfg.scaleMax - cfg.scaleMin;
  const pos = clamp(((value - cfg.scaleMin) / span) * 100, 0, 100);
  const zoneStart = range ? clamp(((range.min - cfg.scaleMin) / span) * 100, 0, 100) : 0;
  const zoneWidth = range ? clamp(((range.max - range.min) / span) * 100, 0, 100 - zoneStart) : 0;
  const TrendIcon = TREND_ICON[trend];

  return (
    <article className="rounded-card bg-white p-4 shadow-sm dark:bg-stone-900">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <cfg.Icon className={`h-6 w-6 shrink-0 ${STATUS_TEXT[status]}`} aria-hidden="true" />
          <h3 className="text-sm font-medium text-stone-600 dark:text-stone-300 truncate">
            {t(cfg.labelKey)}
          </h3>
        </div>
        <span
          className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold ${STATUS_BADGE[status]}`}
        >
          {t(`level.${status}`)}
        </span>
      </div>

      <div className="mt-2 flex items-baseline gap-2">
        <span className={`value-fade text-4xl font-bold tabular-nums ${STATUS_TEXT[status]}`}>
          {value.toFixed(cfg.decimals)}
        </span>
        {cfg.unit && <span className="text-lg text-stone-500 dark:text-stone-400">{cfg.unit}</span>}
        <span className="ml-auto flex items-center gap-1 text-sm text-stone-500 dark:text-stone-400">
          <TrendIcon className="h-4 w-4" aria-hidden="true" />
          <span>{t(`dash.trend.${trend}`)}</span>
        </span>
      </div>

      {/* Мини-шкала с зоной нормы */}
      <div className="mt-3">
        <div className="relative h-2 rounded-full bg-stone-200 dark:bg-stone-700">
          {range && (
            <div
              className="absolute inset-y-0 rounded-full bg-brand-400/70"
              style={{ left: `${zoneStart}%`, width: `${zoneWidth}%` }}
            />
          )}
          <div
            className="absolute top-1/2 h-4 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-stone-900 dark:bg-white"
            style={{ left: `${pos}%` }}
          />
        </div>
        <p className="mt-1.5 text-xs text-stone-500 dark:text-stone-400">
          {range
            ? t('dash.norm', { min: range.min, max: range.max, unit: cfg.unit })
            : t('dash.noNorm')}
        </p>
      </div>
    </article>
  );
}
