import { getCrop } from '../config/crops';
import { DEFAULT_DEVICE_ID } from '../config/app';
import { processReading, type WatchState } from '../logic/events';
import { useEvents } from '../store/events';
import { useReadings } from '../store/readings';
import { useSettings } from '../store/settings';
import { createDataSource, type DataSource } from './index';

/**
 * Рантайм слоя данных: создаёт DataSource по настройкам, подключает,
 * раздаёт измерения в сторы и гоняет наблюдатель событий с гистерезисом.
 * Компоненты ничего об источнике не знают.
 */
let current: DataSource | null = null;
let unsubscribe: (() => void) | null = null;
let watchState: WatchState = {};
let starting = false;

function onReading(r: Parameters<Parameters<DataSource['subscribe']>[0]>[0]): void {
  useReadings.getState().addReading(r);
  const { cropId, thresholds } = useSettings.getState();
  const { next, events } = processReading(watchState, r, getCrop(cropId), thresholds);
  watchState = next;
  if (events.length > 0) {
    useEvents.getState().addEvents(
      events.map((e) => ({
        timestamp: e.timestamp,
        metric: e.metric,
        kind: e.kind,
        value: e.value,
        direction: e.direction,
      })),
    );
  }
}

export function getDataSource(): DataSource | null {
  return current;
}

/** Пересоздаёт и подключает источник по текущим настройкам. */
export async function restartDataSource(): Promise<void> {
  if (starting) return;
  starting = true;
  try {
    unsubscribe?.();
    unsubscribe = null;
    current?.disconnect();
    useReadings.getState().reset();
    watchState = {};

    const { sourceKind, simOnlyTemperature, baudRate } = useSettings.getState();
    current = createDataSource(sourceKind, {
      onlyTemperature: simOnlyTemperature,
      baudRate,
      deviceId: DEFAULT_DEVICE_ID,
    });
    unsubscribe = current.subscribe(onReading);
    useReadings.getState().setConnection(current.getStatus());
    try {
      await current.connect();
      useReadings.getState().setConnection(current.getStatus());
    } catch (e) {
      const key = e instanceof Error ? e.message : 'serial.failed';
      useReadings.getState().setConnection(current.getStatus(), key);
    }
  } finally {
    starting = false;
  }
}

/** Явное подключение Arduino из настроек (переключает источник на serial). */
export async function connectSerial(): Promise<void> {
  useSettings.getState().setSourceKind('serial');
  await restartDataSource();
}

export function disconnectSource(): void {
  current?.disconnect();
  useReadings.getState().setConnection('disconnected');
}

// Автоперезапуск при смене источника/режима симулятора/скорости порта.
let prevKey = '';
useSettings.subscribe((s) => {
  const key = `${s.sourceKind}|${s.simOnlyTemperature}|${s.baudRate}`;
  if (prevKey && key !== prevKey) void restartDataSource();
  prevKey = key;
});
