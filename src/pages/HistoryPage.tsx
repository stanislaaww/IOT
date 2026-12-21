import { Download, RefreshCw } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { getCrop } from '../config/crops';
import { DEFAULT_DEVICE_ID } from '../config/app';
import { effectiveRange } from '../config/thresholds';
import { getDataSource } from '../data/runtime';
import { TrendChart } from '../components/TrendChart';
import { downloadCsv, readingsToCsv } from '../logic/csv';
import { useSettings } from '../store/settings';
import { METRIC_KEYS, RANGE_MS, type MetricKey, type RangeKey, type Reading } from '../types';

const RANGES: RangeKey[] = ['1h', '24h', '7d', '30d'];

export function HistoryPage() {
  const { t, i18n } = useTranslation();
  const [range, setRange] = useState<RangeKey>('24h');
  const [data, setData] = useState<Reading[] | null>(null);
  const [error, setError] = useState(false);
  const cropId = useSettings((s) => s.cropId);
  const thresholds = useSettings((s) => s.thresholds);
  const theme = useSettings((s) => s.theme);
  const crop = getCrop(cropId);
  const dark =
    theme === 'dark' ||
    (theme === 'auto' && window.matchMedia('(prefers-color-scheme: dark)').matches);

  const load = useCallback(async () => {
    const source = getDataSource();
    setError(false);
    setData(null);
    if (!source) {
      setData([]);
      return;
    }
    try {
      setData(await source.getHistory(DEFAULT_DEVICE_ID, range));
    } catch {
      setError(true);
    }
  }, [range]);

  useEffect(() => {
    void load();
  }, [load]);

  // Живое дополнение истории: подписываемся на новые измерения пока открыт экран.
  useEffect(() => {
    const source = getDataSource();
    if (!source) return;
    return source.subscribe((r) => {
      setData((prev) => {
        if (!prev) return prev;
        return [...prev, r].filter((x) => Date.parse(x.timestamp) >= Date.now() - RANGE_MS[range]);
      });
    });
  }, [range]);

  const metrics = useMemo(
    () =>
      METRIC_KEYS.filter((m: MetricKey) => data?.some((r) => r[m] != null)),
    [data],
  );

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex rounded-full bg-stone-200 p-1 dark:bg-stone-800" role="tablist">
          {RANGES.map((r) => (
            <button
              key={r}
              role="tab"
              aria-selected={range === r}
              onClick={() => setRange(r)}
              className={`min-h-touch min-w-touch rounded-full px-3 text-sm font-semibold transition-colors duration-200 ${
                range === r
                  ? 'bg-white text-brand-800 shadow-sm dark:bg-stone-950 dark:text-brand-200'
                  : 'text-stone-600 dark:text-stone-300'
              }`}
            >
              {t(`hist.range.${r}`)}
            </button>
          ))}
        </div>
        <button
          onClick={() => {
            if (data) downloadCsv(`greenhouse-${range}.csv`, readingsToCsv(data));
          }}
          disabled={!data || data.length === 0}
          className="flex min-h-touch items-center gap-1.5 rounded-full bg-brand-600 px-4 text-sm font-semibold text-white disabled:opacity-40"
        >
          <Download className="h-4 w-4" aria-hidden="true" />
          {t('hist.csv')}
        </button>
      </div>

      {error ? (
        <div className="rounded-card bg-white p-6 text-center shadow-sm dark:bg-stone-900">
          <p className="font-semibold">{t('hist.error')}</p>
          <button
            onClick={() => void load()}
            className="mt-3 flex min-h-touch mx-auto items-center gap-2 rounded-full bg-brand-600 px-5 font-semibold text-white"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            {t('common.retry')}
          </button>
        </div>
      ) : data === null ? (
        <div className="space-y-3" aria-busy="true" aria-label={t('common.loading')}>
          <div className="skeleton h-64 rounded-card" />
          <div className="skeleton h-64 rounded-card" />
        </div>
      ) : metrics.length === 0 ? (
        <div className="rounded-card bg-white p-6 text-center text-stone-500 shadow-sm dark:bg-stone-900 dark:text-stone-400">
          {t('hist.noData')}
        </div>
      ) : (
        metrics.map((m) => (
          <section key={`${m}-${i18n.language}`} className="rounded-card bg-white p-4 shadow-sm dark:bg-stone-900">
            <h2 className="mb-2 text-base font-semibold">{t(`metrics.${m}`)}</h2>
            <TrendChart
              metric={m}
              readings={data}
              range={effectiveRange(m, crop, thresholds)}
              dark={dark}
            />
          </section>
        ))
      )}
    </div>
  );
}
