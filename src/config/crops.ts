import type { MetricKey } from '../types';

export type Range = { min: number; max: number };

export type CropId = 'tomato' | 'cucumber' | 'pepper' | 'strawberry' | 'greens';

export type CropProfile = {
  id: CropId;
  /** i18n-ключ названия культуры. */
  nameKey: string;
  /** Эмодзи-иконка для быстрого визуального узнавания (не носитель смысла). */
  emoji: string;
  /** Оптимальные диапазоны. Отсутствующая метрика = без нормы, всегда ok. */
  ranges: Partial<Record<MetricKey, Range>>;
};

/**
 * Диапазоны температуры почвы — реалистичные.
 * Остальные диапазоны — разумные типовые значения.
 * TODO: уточнить у агронома диапазоны soilMoisture / ec / ph / air*.
 */
export const CROPS: CropProfile[] = [
  {
    id: 'tomato',
    nameKey: 'crops.tomato',
    emoji: '🍅',
    ranges: {
      temperature: { min: 18, max: 24 },
      soilMoisture: { min: 60, max: 80 },
      ec: { min: 2.0, max: 3.0 },
      ph: { min: 6.0, max: 6.8 },
      airTemperature: { min: 20, max: 26 },
      airHumidity: { min: 55, max: 70 },
    },
  },
  {
    id: 'cucumber',
    nameKey: 'crops.cucumber',
    emoji: '🥒',
    ranges: {
      temperature: { min: 20, max: 26 },
      soilMoisture: { min: 70, max: 85 },
      ec: { min: 1.7, max: 2.5 },
      ph: { min: 6.0, max: 7.0 },
      airTemperature: { min: 22, max: 28 },
      airHumidity: { min: 70, max: 85 },
    },
  },
  {
    id: 'pepper',
    nameKey: 'crops.pepper',
    emoji: '🫑',
    ranges: {
      temperature: { min: 20, max: 25 },
      soilMoisture: { min: 60, max: 75 },
      ec: { min: 1.8, max: 2.8 },
      ph: { min: 6.0, max: 6.8 },
      airTemperature: { min: 21, max: 27 },
      airHumidity: { min: 60, max: 70 },
    },
  },
  {
    id: 'strawberry',
    nameKey: 'crops.strawberry',
    emoji: '🍓',
    ranges: {
      temperature: { min: 15, max: 22 },
      soilMoisture: { min: 60, max: 75 },
      ec: { min: 1.0, max: 1.8 },
      ph: { min: 5.5, max: 6.5 },
      airTemperature: { min: 18, max: 24 },
      airHumidity: { min: 60, max: 75 },
    },
  },
  {
    id: 'greens',
    nameKey: 'crops.greens',
    emoji: '🌿',
    ranges: {
      temperature: { min: 15, max: 20 },
      soilMoisture: { min: 60, max: 80 },
      ec: { min: 1.2, max: 2.0 },
      ph: { min: 6.0, max: 7.0 },
      airTemperature: { min: 16, max: 22 },
      airHumidity: { min: 60, max: 80 },
    },
  },
];

export function getCrop(id: CropId): CropProfile {
  return CROPS.find((c) => c.id === id) ?? CROPS[0];
}
