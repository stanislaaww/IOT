import { AlertOctagon, AlertTriangle, CheckCircle2, WifiOff } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { METRICS } from '../config/metrics';
import { formatMetricValue, type GreenhouseStatus } from '../logic/status';

const STYLES = {
  ok: {
    wrap: 'bg-brand-600 text-white',
    Icon: CheckCircle2,
  },
  warn: {
    wrap: 'bg-amber-500 text-amber-950',
    Icon: AlertTriangle,
  },
  critical: {
    wrap: 'bg-red-600 text-white',
    Icon: AlertOctagon,
  },
  offline: {
    wrap: 'bg-stone-500 text-white',
    Icon: WifiOff,
  },
} as const;

export function StatusBanner({ status }: { status: GreenhouseStatus }) {
  const { t } = useTranslation();
  const { wrap, Icon } = STYLES[status.level];

  const metricLabel = status.worstMetric ? t(METRICS[status.worstMetric].labelKey).toLowerCase() : '';
  const message = t(status.messageKey, { metric: metricLabel });
  const detail =
    status.worstMetric && status.worstValue != null
      ? `${formatMetricValue(status.worstMetric, status.worstValue)} ${METRICS[status.worstMetric].unit}`.trim()
      : null;

  return (
    <section
      role="status"
      className={`rounded-card px-4 py-4 shadow-sm ${wrap} flex items-center gap-3`}
    >
      <Icon className="h-9 w-9 shrink-0" aria-hidden="true" />
      <div className="min-w-0">
        <p className="text-lg font-bold leading-tight">{message}</p>
        {detail && <p className="text-sm opacity-90">{detail}</p>}
        <p className="text-xs font-semibold uppercase tracking-wide opacity-80">
          {t(`level.${status.level}`)}
        </p>
      </div>
    </section>
  );
}
