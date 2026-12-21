// Контракт данных для всей команды. НЕ МЕНЯТЬ.
export type Reading = {
  deviceId: string; // "greenhouse-1-sensor-1"
  timestamp: string; // ISO 8601 UTC
  temperature?: number; // °C, температура почвы
  soilMoisture?: number; // %, 0-100
  ec?: number; // мСм/см
  ph?: number; // 0-14
  airTemperature?: number; // °C
  airHumidity?: number; // %
};

export type MetricKey =
  | 'temperature'
  | 'soilMoisture'
  | 'ec'
  | 'ph'
  | 'airTemperature'
  | 'airHumidity';

export const METRIC_KEYS: MetricKey[] = [
  'temperature',
  'soilMoisture',
  'ec',
  'ph',
  'airTemperature',
  'airHumidity',
];

export type RangeKey = '1h' | '24h' | '7d' | '30d';

export const RANGE_MS: Record<RangeKey, number> = {
  '1h': 60 * 60 * 1000,
  '24h': 24 * 60 * 60 * 1000,
  '7d': 7 * 24 * 60 * 60 * 1000,
  '30d': 30 * 24 * 60 * 60 * 1000,
};
