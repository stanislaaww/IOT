import { describe, expect, it } from 'vitest';
import { getCrop } from '../config/crops';
import { DEFAULT_DEVICE_ID } from '../config/app';
import type { Reading } from '../types';
import { processReading, type WatchState } from './events';

const tomato = getCrop('tomato'); // temperature 18–24, ширина 6 → гистерезис 0.3

function r(temp: number, ts = '2026-10-01T12:00:00.000Z'): Reading {
  return { deviceId: DEFAULT_DEVICE_ID, timestamp: ts, temperature: temp };
}

describe('processReading (гистерезис)', () => {
  it('событие создаётся при пересечении порога, а не на каждое измерение', () => {
    let state: WatchState = {};
    let res = processReading(state, r(21), tomato);
    expect(res.events).toHaveLength(0);

    state = res.next;
    res = processReading(state, r(25), tomato); // выход
    expect(res.events).toEqual([
      { timestamp: '2026-10-01T12:00:00.000Z', metric: 'temperature', kind: 'out', value: 25, direction: 'high' },
    ]);

    state = res.next;
    res = processReading(state, r(26), tomato); // всё ещё вне — событий нет
    expect(res.events).toHaveLength(0);
  });

  it('возврат в норму — только после полосы гистерезиса (без мигания)', () => {
    let res = processReading({}, r(25), tomato);
    let state = res.next;

    // 24.2 — внутри диапазона, но в полосе гистерезиса (24.3): события нет
    res = processReading(state, r(24.2), tomato);
    expect(res.events).toHaveLength(0);
    expect(res.next.temperature).toBe('out');

    // 24.2 → 23.5 — глубоко внутри: возврат в норму
    res = processReading(res.next, r(23.5), tomato);
    expect(res.events).toEqual([
      { timestamp: '2026-10-01T12:00:00.000Z', metric: 'temperature', kind: 'back', value: 23.5 },
    ]);
    expect(res.next.temperature).toBe('in');
  });

  it('направление low для слишком низких значений', () => {
    const res = processReading({}, r(10), tomato);
    expect(res.events[0]).toMatchObject({ kind: 'out', direction: 'low' });
  });

  it('метрики вне данных или без диапазона игнорируются', () => {
    const res = processReading({}, { deviceId: DEFAULT_DEVICE_ID, timestamp: r(21).timestamp }, tomato);
    expect(res.events).toHaveLength(0);
  });
});
