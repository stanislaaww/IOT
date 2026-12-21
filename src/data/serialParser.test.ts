import { describe, expect, it } from 'vitest';
import { parseSerialLine } from './serialParser';

const TS = '2026-10-01T12:00:00.000Z';

describe('parseSerialLine', () => {
  it('голое число — температура', () => {
    expect(parseSerialLine('23.4', 'dev', TS)).toEqual({
      deviceId: 'dev',
      timestamp: TS,
      temperature: 23.4,
    });
    expect(parseSerialLine('  21 ')).toMatchObject({ temperature: 21 });
    expect(parseSerialLine('-5.5')).toMatchObject({ temperature: -5.5 });
  });

  it('"Temp: 23.4"', () => {
    expect(parseSerialLine('Temp: 23.4', 'dev', TS)).toMatchObject({ temperature: 23.4 });
    expect(parseSerialLine('temp:23.4')).toMatchObject({ temperature: 23.4 });
    expect(parseSerialLine('Soil_Temp: 19.1')).toMatchObject({ temperature: 19.1 });
  });

  it('"temperature=23.4" и другие именованные метрики', () => {
    expect(parseSerialLine('temperature=23.4')).toMatchObject({ temperature: 23.4 });
    expect(parseSerialLine('soilMoisture=45')).toMatchObject({ soilMoisture: 45 });
    expect(parseSerialLine('humidity=70')).toMatchObject({ airHumidity: 70 });
    expect(parseSerialLine('pH=6.4')).toMatchObject({ ph: 6.4 });
  });

  it('JSON-строка с метриками контракта', () => {
    expect(parseSerialLine('{"temperature":23.4,"soilMoisture":45}')).toMatchObject({
      temperature: 23.4,
      soilMoisture: 45,
    });
    // лишние поля в JSON игнорируются
    expect(parseSerialLine('{"temperature":20,"foo":1}')).toMatchObject({ temperature: 20 });
  });

  it('мусорные строки → null', () => {
    expect(parseSerialLine('')).toBeNull();
    expect(parseSerialLine('   ')).toBeNull();
    expect(parseSerialLine('hello world')).toBeNull();
    expect(parseSerialLine('{')).toBeNull();
    expect(parseSerialLine('{"foo":1}')).toBeNull();
    expect(parseSerialLine('[1,2]')).toBeNull();
    expect(parseSerialLine('xyz=12')).toBeNull();
  });
});
