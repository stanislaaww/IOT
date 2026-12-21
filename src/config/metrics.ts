import type { LucideIcon } from 'lucide-react';
import {
  CloudRainWind,
  Droplets,
  FlaskConical,
  TestTube2,
  Thermometer,
  ThermometerSun,
} from 'lucide-react';
import type { MetricKey } from '../types';

/**
 * Реестр метрик. Главный экран строит карточки по этому реестру:
 * если в данных появилась метрика, карточка появится сама, без правок компонентов.
 */
export type MetricConfig = {
  key: MetricKey;
  /** i18n-ключ названия (простым языком). */
  labelKey: string;
  unit: string;
  Icon: LucideIcon;
  /** Диапазон мини-шкалы. */
  scaleMin: number;
  scaleMax: number;
  /** Знаков после запятой при отображении. */
  decimals: number;
};

export const METRICS: Record<MetricKey, MetricConfig> = {
  temperature: {
    key: 'temperature',
    labelKey: 'metrics.temperature',
    unit: '°C',
    Icon: Thermometer,
    scaleMin: 0,
    scaleMax: 40,
    decimals: 1,
  },
  soilMoisture: {
    key: 'soilMoisture',
    labelKey: 'metrics.soilMoisture',
    unit: '%',
    Icon: Droplets,
    scaleMin: 0,
    scaleMax: 100,
    decimals: 0,
  },
  ec: {
    key: 'ec',
    labelKey: 'metrics.ec',
    unit: 'мСм/см',
    Icon: FlaskConical,
    scaleMin: 0,
    scaleMax: 5,
    decimals: 2,
  },
  ph: {
    key: 'ph',
    labelKey: 'metrics.ph',
    unit: '',
    Icon: TestTube2,
    scaleMin: 0,
    scaleMax: 14,
    decimals: 1,
  },
  airTemperature: {
    key: 'airTemperature',
    labelKey: 'metrics.airTemperature',
    unit: '°C',
    Icon: ThermometerSun,
    scaleMin: 0,
    scaleMax: 45,
    decimals: 1,
  },
  airHumidity: {
    key: 'airHumidity',
    labelKey: 'metrics.airHumidity',
    unit: '%',
    Icon: CloudRainWind,
    scaleMin: 0,
    scaleMax: 100,
    decimals: 0,
  },
};
