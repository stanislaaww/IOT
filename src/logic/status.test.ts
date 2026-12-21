import { describe, expect, it } from 'vitest';
import { getCrop } from '../config/crops';
import { DEFAULT_DEVICE_ID, STALE_AFTER_MS } from '../config/app';
import type { Reading } from '../types';
import { evaluateGreenhouse, evaluateMetric, formatMetricValue } from './status';

const tomato = getCrop('tomato'); // temperature 18–24

describe('evaluateMetric', () => {
  it('ok внутри диапазона, включая границы', () => {
    expect(evaluateMetric('temperature', 18, tomato)).toBe('ok');
    expect(evaluateMetric('temperature', 21, tomato)).toBe('ok');
    expect(evaluateMetric('temperature', 24, tomato)).toBe('ok');
  });

  it('warn в пределах 10% ширины диапазона от границы', () => {
    // ширина 6 → warn-зона ±0.6: [17.4, 18) и (24, 24.6]
    expect(evaluateMetric('temperature', 17.5, tomato)).toBe('warn');
    expect(evaluateMetric('temperature', 24.5, tomato)).toBe('warn');
  });

  it('critical за пределами warn-зоны', () => {
    expect(evaluateMetric('temperature', 17, tomato)).toBe('critical');
    expect(evaluateMetric('temperature', 25, tomato)).toBe('critical');
  });

  it('метрика без диапазона у культуры — всегда ok', () => {
    const bare = { ...tomato, ranges: {} };
    expect(evaluateMetric('temperature', 99, bare)).toBe('ok');
  });

  it('ручные пороги переопределяют профиль культуры', () => {
    const ov = { temperature: { min: 10, max: 40 } };
    expect(evaluateMetric('temperature', 5, tomato, ov)).toBe('critical');
    expect(evaluateMetric('temperature', 20, tomato, ov)).toBe('ok');
  });
});

function reading(partial: Partial<Reading>, timestamp?: string): Reading {
  return { deviceId: DEFAULT_DEVICE_ID, timestamp: timestamp ?? new Date().toISOString(), ...partial };
}

describe('evaluateGreenhouse', () => {
  it('нет измерений — offline', () => {
    const r = evaluateGreenhouse(undefined, tomato);
    expect(r.level).toBe('offline');
    expect(r.actions).toContain('actions.checkConnection');
  });

  it('данные старше 5 минут — offline, а не последнее значение', () => {
    const stale = new Date(Date.now() - STALE_AFTER_MS - 1000).toISOString();
    expect(evaluateGreenhouse(reading({ temperature: 21 }, stale), tomato).level).toBe('offline');
  });

  it('все метрики в норме — ok', () => {
    const r = evaluateGreenhouse(reading({ temperature: 21 }), tomato);
    expect(r.level).toBe('ok');
    expect(r.messageKey).toBe('status.msg.ok');
    expect(r.actions).toHaveLength(0);
  });

  it('общий статус — по худшей метрике', () => {
    const r = evaluateGreenhouse(reading({ temperature: 31, soilMoisture: 58 }), tomato);
    expect(r.level).toBe('critical');
    expect(r.worstMetric).toBe('temperature');
    expect(r.worstDirection).toBe('high');
    expect(r.messageKey).toBe('status.msg.critical.high');
    expect(r.actions[0]).toBe('actions.ventilate');
  });

  it('не более трёх рекомендаций, без дублей', () => {
    const r = evaluateGreenhouse(
      reading({ temperature: 40, soilMoisture: 5, ec: 10, ph: 1 }),
      tomato,
    );
    expect(r.actions.length).toBeLessThanOrEqual(3);
    expect(new Set(r.actions).size).toBe(r.actions.length);
  });
});

describe('formatMetricValue', () => {
  it('округляет по реестру метрик', () => {
    expect(formatMetricValue('temperature', 23.456)).toBe('23.5');
    expect(formatMetricValue('soilMoisture', 66.6)).toBe('67');
  });
});
