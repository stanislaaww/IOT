import { DEFAULT_DEVICE_ID } from '../config/app';
import type { DataSource } from './DataSource';
import { SimulatorSource, type SimulatorOptions } from './simulator';
import { WebSerialSource, type WebSerialOptions } from './webSerial';
import { RestSource } from './rest';

export type SourceKind = 'simulator' | 'serial' | 'rest';

export type DataSourceOptions = SimulatorOptions & WebSerialOptions;

/** Источник по умолчанию из переменной окружения VITE_DATA_SOURCE. */
export function defaultSourceKind(): SourceKind {
  const v = import.meta.env.VITE_DATA_SOURCE as string | undefined;
  return v === 'serial' || v === 'rest' ? v : 'simulator';
}

/** Единственная фабрика, которую использует приложение. */
export function createDataSource(kind: SourceKind, opts: DataSourceOptions = {}): DataSource {
  switch (kind) {
    case 'serial':
      return new WebSerialSource(opts);
    case 'rest':
      return new RestSource({
        apiUrl: (import.meta.env.VITE_API_URL as string | undefined) ?? '',
        wsUrl: (import.meta.env.VITE_WS_URL as string | undefined) ?? '',
        deviceId: opts.deviceId ?? DEFAULT_DEVICE_ID,
      });
    case 'simulator':
    default:
      return new SimulatorSource(opts);
  }
}

export type { DataSource, SourceStatus } from './DataSource';
