import { METRIC_KEYS, type Reading } from '../types';

/** Экспорт истории в CSV (все метрики контракта колонками). */
export function readingsToCsv(readings: Reading[]): string {
  const header = ['deviceId', 'timestamp', ...METRIC_KEYS].join(',');
  const rows = readings.map((r) =>
    [r.deviceId, r.timestamp, ...METRIC_KEYS.map((k) => (r[k] == null ? '' : String(r[k])))].join(','),
  );
  return [header, ...rows].join('\n');
}

export function downloadCsv(filename: string, csv: string): void {
  const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
