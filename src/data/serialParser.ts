import { DEFAULT_DEVICE_ID } from '../config/app';
import { METRIC_KEYS, type MetricKey, type Reading } from '../types';

const NAME_MAP: Record<string, MetricKey> = {
  temp: 'temperature',
  temperature: 'temperature',
  soil_temp: 'temperature',
  soil_temperature: 'temperature',
  soilmoisture: 'soilMoisture',
  soil_moisture: 'soilMoisture',
  moisture: 'soilMoisture',
  ec: 'ec',
  ph: 'ph',
  airtemp: 'airTemperature',
  air_temp: 'airTemperature',
  air_temperature: 'airTemperature',
  humidity: 'airHumidity',
  air_humidity: 'airHumidity',
};

/**
 * Гибкий парсер строк из Serial. Поддерживает:
 *  - "23.4"                  → temperature
 *  - "Temp: 23.4"            → temperature
 *  - "temperature=23.4"      → temperature
 *  - "soilMoisture=45" и т.п. → соответствующая метрика контракта
 *  - '{"temperature":23.4}'  → JSON-строка с любыми метриками контракта
 * Нераспознанные строки возвращают null и игнорируются.
 */
export function parseSerialLine(
  raw: string,
  deviceId: string = DEFAULT_DEVICE_ID,
  timestamp: string = new Date().toISOString(),
): Reading | null {
  const line = raw.trim();
  if (!line) return null;

  if (line.startsWith('{')) {
    try {
      const obj: unknown = JSON.parse(line);
      if (typeof obj !== 'object' || obj === null || Array.isArray(obj)) return null;
      const reading: Reading = { deviceId, timestamp };
      let found = false;
      for (const key of METRIC_KEYS) {
        const v = (obj as Record<string, unknown>)[key];
        if (typeof v === 'number' && Number.isFinite(v)) {
          reading[key] = v;
          found = true;
        }
      }
      return found ? reading : null;
    } catch {
      return null;
    }
  }

  if (/^-?\d+(\.\d+)?$/.test(line)) {
    return { deviceId, timestamp, temperature: Number(line) };
  }

  const m = /^([A-Za-z_][A-Za-z_0-9]*)\s*[:=]\s*(-?\d+(?:\.\d+)?)/.exec(line);
  if (!m) return null;
  const key = NAME_MAP[m[1].toLowerCase()];
  if (!key) return null;
  return { deviceId, timestamp, [key]: Number(m[2]) };
}
