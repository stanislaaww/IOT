import type { RangeKey, Reading } from '../types';

export type SourceStatus = 'connected' | 'connecting' | 'disconnected' | 'error';

/**
 * Единственный контракт между приложением и данными.
 * Приложение никогда не знает, откуда пришли данные.
 */
export interface DataSource {
  name: string;
  connect(): Promise<void>;
  disconnect(): void;
  /** Подписка на живые данные. Возвращает функцию отписки. */
  subscribe(cb: (r: Reading) => void): () => void;
  getHistory(deviceId: string, range: RangeKey): Promise<Reading[]>;
  getStatus(): SourceStatus;
}
