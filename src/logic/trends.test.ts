import { describe, expect, it } from 'vitest';
import { DEFAULT_DEVICE_ID } from '../config/app';
import type { Reading } from '../types';
import { downsample, hourlyTrend } from './trends';

const NOW = Date.parse('2026-10-01T12:00:00.000Z');

function series(values: number[], stepMin = 5): Reading[] {
  return values.map((v, i) => ({
    deviceId: DEFAULT_DEVICE_ID,
    timestamp: new Date(NOW - (values.length - 1 - i) * stepMin * 60_000).toISOString(),
    temperature: v,
  }));
}

describe('hourlyTrend', () => {
  it('растущий ряд — up', () => {
    const rs = series([18, 18.5, 19, 19.5, 22, 22.5, 23, 23.5, 24, 24.5, 25, 26]);
    expect(hourlyTrend(rs, 'temperature', NOW)).toBe('up');
  });

  it('падающий ряд — down', () => {
    const rs = series([26, 25, 24, 23, 22, 21, 20, 19, 18, 17, 16, 15]);
    expect(hourlyTrend(rs, 'temperature', NOW)).toBe('down');
  });

  it('ровный ряд — flat', () => {
    const rs = series([21, 21.05, 21.1, 21, 21.1, 21.05, 21, 21.1]);
    expect(hourlyTrend(rs, 'temperature', NOW)).toBe('flat');
  });

  it('меньше 4 точек — flat', () => {
    expect(hourlyTrend(series([1, 2]), 'temperature', NOW)).toBe('flat');
    expect(hourlyTrend([], 'temperature', NOW)).toBe('flat');
  });

  it('старые точки вне часа не учитываются', () => {
    const old = series([30, 30, 30, 30, 30, 30], 120);
    const recent = series([21, 21.05, 21, 21.1], 10);
    expect(hourlyTrend([...old, ...recent], 'temperature', NOW)).toBe('flat');
  });
});

describe('downsample', () => {
  it('не трогает короткие массивы', () => {
    const a = [1, 2, 3];
    expect(downsample(a, 300)).toBe(a);
  });

  it('прореживает до maxPoints, сохраняя края', () => {
    const a = Array.from({ length: 1000 }, (_, i) => i);
    const out = downsample(a, 100);
    expect(out).toHaveLength(100);
    expect(out[0]).toBe(0);
    expect(out[99]).toBe(999);
  });
});
