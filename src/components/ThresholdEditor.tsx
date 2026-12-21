import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { METRICS } from '../config/metrics';
import type { CropProfile } from '../config/crops';
import { useSettings } from '../store/settings';
import type { MetricKey } from '../types';

/** Редактор порога одной метрики: «как у культуры» или свои min/max. */
export function ThresholdEditor({ metric, crop }: { metric: MetricKey; crop: CropProfile }) {
  const { t } = useTranslation();
  const thresholds = useSettings((s) => s.thresholds);
  const setThreshold = useSettings((s) => s.setThreshold);
  const cfg = METRICS[metric];
  const custom = thresholds[metric];
  const base = custom ?? crop.ranges[metric];

  const [min, setMin] = useState(base ? String(base.min) : '');
  const [max, setMax] = useState(base ? String(base.max) : '');
  useEffect(() => {
    setMin(base ? String(base.min) : '');
    setMax(base ? String(base.max) : '');
  }, [base?.min, base?.max]); // eslint-disable-line react-hooks/exhaustive-deps

  const apply = () => {
    const mn = Number(min);
    const mx = Number(max);
    if (Number.isFinite(mn) && Number.isFinite(mx) && mn < mx) {
      setThreshold(metric, { min: mn, max: mx });
    }
  };

  return (
    <div className="rounded-xl border border-stone-200 p-3 dark:border-stone-700">
      <div className="flex items-center gap-2">
        <cfg.Icon className="h-4 w-4 text-brand-600" aria-hidden="true" />
        <span className="text-sm font-medium">{t(cfg.labelKey)}</span>
      </div>
      <div className="mt-2 flex items-center gap-2">
        <label className="sr-only">{t('alerts.min')}</label>
        <input
          type="number"
          inputMode="decimal"
          value={min}
          disabled={!custom}
          onChange={(e) => setMin(e.target.value)}
          onBlur={apply}
          placeholder={t('alerts.min')}
          className="min-h-touch w-20 rounded-lg border border-stone-300 bg-transparent px-2 text-center tabular-nums disabled:opacity-50 dark:border-stone-600"
        />
        <span aria-hidden="true">–</span>
        <label className="sr-only">{t('alerts.max')}</label>
        <input
          type="number"
          inputMode="decimal"
          value={max}
          disabled={!custom}
          onChange={(e) => setMax(e.target.value)}
          onBlur={apply}
          placeholder={t('alerts.max')}
          className="min-h-touch w-20 rounded-lg border border-stone-300 bg-transparent px-2 text-center tabular-nums disabled:opacity-50 dark:border-stone-600"
        />
        <span className="text-xs text-stone-500">{cfg.unit}</span>
        <button
          onClick={() =>
            custom
              ? setThreshold(metric, undefined)
              : setThreshold(metric, {
                  min: Number(min) || crop.ranges[metric]?.min || 0,
                  max: Number(max) || crop.ranges[metric]?.max || 100,
                })
          }
          className={`ml-auto min-h-touch rounded-full px-3 text-xs font-semibold ${
            custom
              ? 'bg-stone-200 text-stone-700 dark:bg-stone-700 dark:text-stone-200'
              : 'bg-brand-100 text-brand-800 dark:bg-brand-900 dark:text-brand-100'
          }`}
        >
          {custom ? t('alerts.thrUseCrop') : t('alerts.thrCustom')}
        </button>
      </div>
    </div>
  );
}
