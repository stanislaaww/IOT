import type { MetricKey } from '../types';
import type { CropProfile, Range } from './crops';

/** Ручные пороги пользователя поверх профиля культуры. */
export type ThresholdOverrides = Partial<Record<MetricKey, Range>>;

/** Эффективный диапазон нормы: ручная настройка, иначе профиль культуры. */
export function effectiveRange(
  metric: MetricKey,
  crop: CropProfile,
  overrides?: ThresholdOverrides,
): Range | undefined {
  return overrides?.[metric] ?? crop.ranges[metric];
}
