import type { RangeKey, Reading } from '../types';
import type { DataSource, SourceStatus } from './DataSource';

export type RestOptions = { apiUrl: string; wsUrl: string; deviceId: string };

/**
 * Заглушка под будущее облако (ESP32 → MQTT → AWS IoT Core → Lambda → база → API).
 * История: GET {apiUrl}/readings?deviceId=...&range=...
 * Живые данные: WebSocket {wsUrl}, сообщения — JSON-объекты Reading.
 * Есть обработка ошибок и переподключение с экспоненциальной задержкой.
 */
export class RestSource implements DataSource {
  readonly name = 'rest';
  private status: SourceStatus = 'disconnected';
  private listeners = new Set<(r: Reading) => void>();
  private ws: WebSocket | null = null;
  private reconnectTimer: number | undefined;
  private attempts = 0;
  private closedByUser = false;

  constructor(private opts: RestOptions) {}

  getStatus(): SourceStatus {
    return this.status;
  }

  async connect(): Promise<void> {
    this.status = 'connecting';
    this.closedByUser = false;
    try {
      // Проверяем доступность API; даже при неудаче пробуем WebSocket.
      await this.getHistory(this.opts.deviceId, '1h');
    } catch {
      // история недоступна — живые данные ещё могут работать
    }
    this.openWs();
  }

  disconnect(): void {
    this.closedByUser = true;
    if (this.reconnectTimer !== undefined) window.clearTimeout(this.reconnectTimer);
    this.reconnectTimer = undefined;
    this.ws?.close();
    this.ws = null;
    this.status = 'disconnected';
  }

  subscribe(cb: (r: Reading) => void): () => void {
    this.listeners.add(cb);
    return () => {
      this.listeners.delete(cb);
    };
  }

  async getHistory(deviceId: string, range: RangeKey): Promise<Reading[]> {
    const url = `${this.opts.apiUrl}/readings?deviceId=${encodeURIComponent(deviceId)}&range=${range}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data: unknown = await res.json();
    if (!Array.isArray(data)) throw new Error('Unexpected payload');
    return data as Reading[];
  }

  private openWs(): void {
    this.status = 'connecting';
    try {
      this.ws = new WebSocket(this.opts.wsUrl);
    } catch {
      this.status = 'error';
      this.scheduleReconnect();
      return;
    }
    this.ws.onopen = () => {
      this.attempts = 0;
      this.status = 'connected';
    };
    this.ws.onmessage = (ev) => {
      try {
        const data: unknown = JSON.parse(String(ev.data));
        if (data && typeof data === 'object' && 'deviceId' in data && 'timestamp' in data) {
          const reading = data as Reading;
          this.listeners.forEach((cb) => cb(reading));
        }
      } catch {
        // битое сообщение — пропускаем
      }
    };
    this.ws.onerror = () => {
      this.status = 'error';
    };
    this.ws.onclose = () => {
      if (!this.closedByUser) {
        this.status = 'connecting';
        this.scheduleReconnect();
      }
    };
  }

  private scheduleReconnect(): void {
    const delay = Math.min(30_000, 1000 * 2 ** this.attempts);
    this.attempts += 1;
    this.reconnectTimer = window.setTimeout(() => this.openWs(), delay);
  }
}
