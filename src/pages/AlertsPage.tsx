import { BellRing, CheckCircle2, Send, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { METRICS } from '../config/metrics';
import { getCrop } from '../config/crops';
import { formatDayTime } from '../logic/format';
import { formatMetricValue } from '../logic/status';
import { useEvents } from '../store/events';
import { useSettings } from '../store/settings';
import { METRIC_KEYS } from '../types';
import { ThresholdEditor } from '../components/ThresholdEditor';

export function AlertsPage() {
  const { t } = useTranslation();
  const events = useEvents((s) => s.events);
  const clear = useEvents((s) => s.clear);
  const cropId = useSettings((s) => s.cropId);
  const crop = getCrop(cropId);

  return (
    <div className="space-y-3">
      <section className="rounded-card bg-white p-4 shadow-sm dark:bg-stone-900">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-base font-semibold">
            <BellRing className="h-5 w-5 text-brand-600" aria-hidden="true" />
            {t('alerts.title')}
          </h2>
          {events.length > 0 && (
            <button
              onClick={clear}
              className="flex min-h-touch items-center gap-1 rounded-full px-3 text-sm font-medium text-stone-500 hover:text-red-600 dark:text-stone-400"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              {t('alerts.clear')}
            </button>
          )}
        </div>

        {events.length === 0 ? (
          <p className="py-6 text-center text-sm text-stone-500 dark:text-stone-400">
            {t('alerts.empty')}
          </p>
        ) : (
          <ul className="mt-2 divide-y divide-stone-100 dark:divide-stone-800">
            {events.map((e) => {
              const cfg = METRICS[e.metric];
              const out = e.kind === 'out';
              return (
                <li key={e.id} className="flex items-start gap-3 py-3">
                  {out ? (
                    <BellRing
                      className={`mt-0.5 h-5 w-5 shrink-0 ${e.direction === 'high' ? 'text-red-600' : 'text-amber-600'}`}
                      aria-hidden="true"
                    />
                  ) : (
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-brand-600" aria-hidden="true" />
                  )}
                  <div className="min-w-0">
                    <p className="text-sm leading-snug">
                      {t(out ? 'alerts.eventOut' : 'alerts.eventBack', {
                        metric: t(cfg.labelKey),
                        value: formatMetricValue(e.metric, e.value),
                        unit: cfg.unit,
                      })}
                    </p>
                    <p className="text-xs text-stone-500 dark:text-stone-400">
                      {formatDayTime(e.timestamp)}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="rounded-card bg-white p-4 shadow-sm dark:bg-stone-900">
        <h2 className="text-base font-semibold">{t('alerts.thrTitle')}</h2>
        <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">{t('alerts.thrHint')}</p>
        <div className="mt-3 space-y-2">
          {METRIC_KEYS.map((m) => (
            <ThresholdEditor key={m} metric={m} crop={crop} />
          ))}
        </div>
      </section>

      <section className="rounded-card bg-white p-4 shadow-sm dark:bg-stone-900">
        <h2 className="flex items-center gap-2 text-base font-semibold">
          <Send className="h-5 w-5 text-brand-600" aria-hidden="true" />
          {t('alerts.tgTitle')}
        </h2>
        <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">{t('alerts.tgDesc')}</p>
        <button
          disabled
          className="mt-3 min-h-touch cursor-not-allowed rounded-full bg-stone-200 px-5 text-sm font-semibold text-stone-500 dark:bg-stone-800 dark:text-stone-400"
        >
          {t('alerts.tgSoon')}
        </button>
      </section>
    </div>
  );
}
