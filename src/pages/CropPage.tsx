import { CheckCircle2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { CROPS } from '../config/crops';
import { METRICS } from '../config/metrics';
import { useSettings } from '../store/settings';
import { METRIC_KEYS } from '../types';

export function CropPage() {
  const { t } = useTranslation();
  const cropId = useSettings((s) => s.cropId);
  const setCrop = useSettings((s) => s.setCrop);
  const selected = CROPS.find((c) => c.id === cropId) ?? CROPS[0];

  return (
    <div className="space-y-3">
      <p className="text-sm text-stone-500 dark:text-stone-400">{t('crop.note')}</p>

      <div className="grid grid-cols-1 gap-2">
        {CROPS.map((c) => {
          const active = c.id === cropId;
          return (
            <button
              key={c.id}
              onClick={() => setCrop(c.id)}
              aria-pressed={active}
              className={`flex min-h-touch items-center gap-3 rounded-card p-4 text-left shadow-sm transition-colors duration-200 ${
                active
                  ? 'bg-brand-600 text-white'
                  : 'bg-white text-stone-900 dark:bg-stone-900 dark:text-stone-100'
              }`}
            >
              <span className="text-2xl" aria-hidden="true">
                {c.emoji}
              </span>
              <span className="text-lg font-semibold">{t(c.nameKey)}</span>
              {active && (
                <span className="ml-auto flex items-center gap-1 text-sm font-medium">
                  <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                  {t('crop.selected')}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <section className="rounded-card bg-white p-4 shadow-sm dark:bg-stone-900">
        <h2 className="text-base font-semibold">{t('crop.rangesTitle')}</h2>
        <ul className="mt-2 divide-y divide-stone-100 dark:divide-stone-800">
          {METRIC_KEYS.map((m) => {
            const r = selected.ranges[m];
            if (!r) return null;
            const cfg = METRICS[m];
            return (
              <li key={m} className="flex items-center gap-2 py-2.5">
                <cfg.Icon className="h-5 w-5 text-brand-600" aria-hidden="true" />
                <span className="text-sm">{t(cfg.labelKey)}</span>
                <span className="ml-auto text-sm font-semibold tabular-nums">
                  {r.min}–{r.max} {cfg.unit}
                </span>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
