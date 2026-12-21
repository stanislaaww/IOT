import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceArea,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { METRICS } from '../config/metrics';
import type { Range } from '../config/crops';
import { MAX_CHART_POINTS } from '../config/app';
import { formatDayTime, formatFullTime } from '../logic/format';
import { downsample } from '../logic/trends';
import type { MetricKey, Reading } from '../types';

export function TrendChart({
  metric,
  readings,
  range,
  dark,
}: {
  metric: MetricKey;
  readings: Reading[];
  range?: Range;
  dark: boolean;
}) {
  const { t } = useTranslation();
  const cfg = METRICS[metric];

  const data = useMemo(() => {
    const pts = readings
      .filter((r) => r[metric] != null)
      .map((r) => ({ ts: Date.parse(r.timestamp), label: formatDayTime(r.timestamp), v: r[metric] as number }));
    return downsample(pts, MAX_CHART_POINTS);
  }, [readings, metric]);

  const stats = useMemo(() => {
    if (data.length === 0) return null;
    let min = Infinity;
    let max = -Infinity;
    let sum = 0;
    for (const p of data) {
      if (p.v < min) min = p.v;
      if (p.v > max) max = p.v;
      sum += p.v;
    }
    return { min, max, avg: sum / data.length };
  }, [data]);

  const grid = dark ? '#44403c' : '#e7e5e4';
  const text = dark ? '#a8a29e' : '#57534e';
  const yMin = range ? Math.min(cfg.scaleMin, range.min) : cfg.scaleMin;
  const yMax = range ? Math.max(cfg.scaleMax, range.max) : cfg.scaleMax;

  return (
    <div>
      <div className="h-56 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -18 }}>
            <CartesianGrid stroke={grid} strokeDasharray="3 3" vertical={false} />
            <XAxis
              dataKey="label"
              stroke={text}
              tick={{ fontSize: 11, fill: text }}
              minTickGap={48}
              tickLine={false}
            />
            <YAxis
              stroke={text}
              tick={{ fontSize: 11, fill: text }}
              domain={[yMin, yMax]}
              tickLine={false}
              axisLine={false}
            />
            <Tooltip
              formatter={(v: number | string) => [
                `${Number(v).toFixed(cfg.decimals)} ${cfg.unit}`.trim(),
                t(cfg.labelKey),
              ]}
              labelFormatter={(_, payload) => {
                const p = payload?.[0]?.payload as { ts?: number } | undefined;
                return p?.ts ? formatFullTime(new Date(p.ts).toISOString()) : '';
              }}
              contentStyle={{
                background: dark ? '#1c1917' : '#ffffff',
                border: `1px solid ${grid}`,
                borderRadius: 12,
                fontSize: 13,
              }}
            />
            {range && (
              <ReferenceArea
                y1={range.min}
                y2={range.max}
                fill="#4f8345"
                fillOpacity={0.18}
                stroke="none"
              />
            )}
            <Line
              type="monotone"
              dataKey="v"
              stroke="#3b6835"
              strokeWidth={2}
              dot={false}
              isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
      {stats && (
        <dl className="mt-2 grid grid-cols-3 gap-2 text-center">
          {(
            [
              ['min', stats.min],
              ['max', stats.max],
              ['avg', stats.avg],
            ] as const
          ).map(([k, v]) => (
            <div key={k} className="rounded-xl bg-stone-100 px-2 py-1.5 dark:bg-stone-800">
              <dt className="text-xs text-stone-500 dark:text-stone-400">{t(`hist.${k}`)}</dt>
              <dd className="text-sm font-semibold tabular-nums">
                {v.toFixed(cfg.decimals)} {cfg.unit}
              </dd>
            </div>
          ))}
      </dl>
      )}
    </div>
  );
}
