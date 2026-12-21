import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { getCrop } from '../config/crops';
import { METRICS } from '../config/metrics';
import { effectiveRange } from '../config/thresholds';
import { ActionList } from '../components/ActionList';
import { ConnectionBadge } from '../components/ConnectionBadge';
import { MetricCard } from '../components/MetricCard';
import { StatusBanner } from '../components/StatusBanner';
import { evaluateGreenhouse, evaluateMetric } from '../logic/status';
import { hourlyTrend } from '../logic/trends';
import { useReadings } from '../store/readings';
import { useSettings } from '../store/settings';
import { METRIC_KEYS } from '../types';

export function Dashboard() {
  const { t } = useTranslation();
  const latest = useReadings((s) => s.latest);
  const recent = useReadings((s) => s.recent);
  const connection = useReadings((s) => s.connection);
  const cropId = useSettings((s) => s.cropId);
  const thresholds = useSettings((s) => s.thresholds);
  const crop = getCrop(cropId);

  const gh = useMemo(
    () => evaluateGreenhouse(latest, crop, thresholds),
    [latest, crop, thresholds],
  );

  // Карточки строятся по реестру и реально пришедшим данным —
  // новая метрика появляется сама, без правок кода.
  const activeMetrics = useMemo(
    () => METRIC_KEYS.filter((k) => latest?.[k] != null),
    [latest],
  );

  if (connection === 'connecting' && !latest) {
    return (
      <div className="space-y-3" aria-busy="true" aria-label={t('common.loading')}>
        <div className="skeleton h-24 rounded-card" />
        <div className="skeleton h-40 rounded-card" />
        <div className="skeleton h-40 rounded-card" />
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <StatusBanner status={gh} />
      <ConnectionBadge />

      {activeMetrics.length === 0 ? (
        <section className="rounded-card bg-white p-6 text-center shadow-sm dark:bg-stone-900">
          <p className="text-lg font-semibold">{t('dash.noData')}</p>
          <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">{t('dash.noDataHint')}</p>
        </section>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {activeMetrics.map((m) => (
            <MetricCard
              key={m}
              metric={m}
              value={latest![m] as number}
              status={evaluateMetric(m, latest![m] as number, crop, thresholds)}
              trend={hourlyTrend(recent, m)}
              range={effectiveRange(m, crop, thresholds)}
            />
          ))}
        </div>
      )}

      <ActionList actions={gh.actions} />
    </div>
  );
}
