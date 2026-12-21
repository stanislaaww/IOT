import { DEFAULT_DEVICE_ID } from '../config/app';
import { RANGE_MS, type RangeKey, type Reading } from '../types';
import type { DataSource, SourceStatus } from './DataSource';
import { parseSerialLine } from './serialParser';
import { loadReadings, saveReading } from './storage';

export type WebSerialOptions = { baudRate?: number; deviceId?: string };

/**
 * Подключение к реальной Arduino прямо из браузера (Web Serial API, Chrome/Edge).
 * История копится в IndexedDB. Ошибки выражаются i18n-ключами в message Error'а
 * и доступны через getErrorKey().
 */
export class WebSerialSource implements DataSource {
  readonly name = 'serial';
  private status: SourceStatus = 'disconnected';
  private listeners = new Set<(r: Reading) => void>();
  private port: SerialPort | null = null;
  private reader: ReadableStreamDefaultReader<Uint8Array> | null = null;
  private keepReading = false;
  private errorKey: string | null = null;
  private readonly deviceId: string;

  constructor(private opts: WebSerialOptions = {}) {
    this.deviceId = opts.deviceId ?? DEFAULT_DEVICE_ID;
  }

  static isSupported(): boolean {
    return (
      typeof navigator !== 'undefined' &&
      'serial' in navigator &&
      (navigator as Navigator & { serial?: Serial }).serial != null
    );
  }

  getStatus(): SourceStatus {
    return this.status;
  }

  getErrorKey(): string | null {
    return this.errorKey;
  }

  async connect(): Promise<void> {
    if (!WebSerialSource.isSupported()) {
      this.status = 'error';
      this.errorKey = 'serial.unsupported';
      throw new Error('serial.unsupported');
    }
    this.status = 'connecting';
    const serial = (navigator as Navigator & { serial?: Serial }).serial as Serial;
    try {
      this.port = await serial.requestPort();
      await this.port.open({ baudRate: this.opts.baudRate ?? 9600 });
    } catch (e) {
      this.status = 'disconnected';
      const name = e instanceof DOMException ? e.name : '';
      this.errorKey =
        name === 'NotFoundError'
          ? 'serial.cancelled' // пользователь закрыл выбор порта
          : name === 'NetworkError' || name === 'InvalidStateError'
            ? 'serial.busy' // порт занят другой программой
            : 'serial.failed';
      throw new Error(this.errorKey);
    }
    this.errorKey = null;
    this.status = 'connected';
    this.keepReading = true;
    this.port.addEventListener('disconnect', this.onDisconnect);
    void this.readLoop();
  }

  disconnect(): void {
    this.keepReading = false;
    this.status = 'disconnected';
    this.errorKey = null;
    if (this.port) this.port.removeEventListener('disconnect', this.onDisconnect);
    void this.reader?.cancel().catch(() => undefined);
    this.reader = null;
    void this.port?.close().catch(() => undefined);
    this.port = null;
  }

  subscribe(cb: (r: Reading) => void): () => void {
    this.listeners.add(cb);
    return () => {
      this.listeners.delete(cb);
    };
  }

  async getHistory(deviceId: string, range: RangeKey): Promise<Reading[]> {
    const since = new Date(Date.now() - RANGE_MS[range]).toISOString();
    try {
      return await loadReadings(deviceId, since);
    } catch {
      return [];
    }
  }

  private onDisconnect = (): void => {
    if (this.status === 'connected') {
      this.disconnect();
      this.errorKey = 'serial.disconnected';
    }
  };

  private async readLoop(): Promise<void> {
    if (!this.port?.readable) return;
    this.reader = this.port.readable.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    try {
      while (this.keepReading) {
        const { value, done } = await this.reader.read();
        if (done) break;
        if (value) {
          buffer += decoder.decode(value, { stream: true });
          let idx = buffer.indexOf('\n');
          while (idx >= 0) {
            const line = buffer.slice(0, idx);
            buffer = buffer.slice(idx + 1);
            this.handleLine(line);
            idx = buffer.indexOf('\n');
          }
        }
      }
    } catch {
      // устройство выдернули во время чтения
    }
    if (this.keepReading) {
      this.disconnect();
      this.errorKey = 'serial.disconnected';
    }
  }

  private handleLine(line: string): void {
    const reading = parseSerialLine(line, this.deviceId);
    if (!reading) return; // мусорные строки игнорируем
    void saveReading(reading);
    this.listeners.forEach((cb) => cb(reading));
  }
}
