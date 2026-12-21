import { DEFAULT_DEVICE_ID } from '../config/app';
import { METRICS } from '../config/metrics';
import { METRIC_KEYS, RANGE_MS, type MetricKey, type RangeKey, type Reading } from '../types';
import type { DataSource, SourceStatus } from './DataSource';

const DAY_MS = 24 * 60 * 60 * 1000;

export type SimulatorOptions = {
  deviceId?: string;
  /** Режим «как реальный датчик»: только температура. */
  onlyTemperature?: boolean;
  liveIntervalMs?: number;
  historyDays?: number;
  historyStepMs?: number;
};

type Anomaly = { metric: MetricKey; target: number; until: number };

const NOISE: Record<MetricKey, number> = {
  temperature: 0.3,
  soilMoisture: 1.5,
  ec: 0.05,
  ph: 0.05,
  airTemperature: 0.5,
  airHumidity: 2,
};

/** Суточная волна: максимум около 15:00, минимум около 3:00. */
function baseValue(metric: MetricKey, t: number): number {
  const hours = (t / 3_600_000) % 24;
  const wave = (amp: number) => Math.sin(((hours - 9) / 24) * Math.PI * 2) * amp;
  switch (metric) {
    case 'temperature':
      return 21 + wave(4);
    case 'soilMoisture':
      return 66 + wave(-5);
    case 'ec':
      return 2.3;
    case 'ph':
      return 6.4;
    case 'airTemperature':
      return 23 + wave(3);
    case 'airHumidity':
      return 66 + wave(-5);
  }
}

function randomAnomaly(t: number): Anomaly {
  const metric: MetricKey = Math.random() < 0.6 ? 'temperature' : 'soilMoisture';
  return {
    metric,
    // резкий перегрев либо пересыхание
    target: metric === 'temperature' ? 30 + Math.random() * 4 : 20 + Math.random() * 8,
    until: t + (30 + Math.random() * 60) * 60_000,
  };
}

/**
 * Симулятор: плавные суточные колебания + шум, периодические аномалии
 * (чтобы можно было показать жёлтый и красный статусы),
 * история за 30 дней при старте, живые данные раз в 2 секунды.
 */
export class SimulatorSource implements DataSource {
  readonly name = 'simulator';
  private status: SourceStatus = 'disconnected';
  private listeners = new Set<(r: Reading) => void>();
  private history: Reading[] = [];
  private timer: number | undefined;
  private anomaly: Anomaly | null = null;
  private readonly deviceId: string;

  constructor(private opts: SimulatorOptions = {}) {
    this.deviceId = opts.deviceId ?? DEFAULT_DEVICE_ID;
  }

  getStatus(): SourceStatus {
    return this.status;
  }

  async connect(): Promise<void> {
    this.status = 'connecting';
    this.generateHistory();
    await new Promise((r) => setTimeout(r, 300)); // короткая пауза — видно skeleton
    this.status = 'connected';
    this.timer = window.setInterval(() => this.tick(), this.opts.liveIntervalMs ?? 2000);
    this.tick();
  }

  disconnect(): void {
    if (this.timer !== undefined) window.clearInterval(this.timer);
    this.timer = undefined;
    this.status = 'disconnected';
  }

  subscribe(cb: (r: Reading) => void): () => void {
    this.listeners.add(cb);
    return () => {
      this.listeners.delete(cb);
    };
  }

  async getHistory(_deviceId: string, range: RangeKey): Promise<Reading[]> {
    const since = Date.now() - RANGE_MS[range];
    return this.history.filter((r) => Date.parse(r.timestamp) >= since);
  }

  private activeMetrics(): MetricKey[] {
    return this.opts.onlyTemperature ? ['temperature'] : METRIC_KEYS;
  }

  private makeReading(t: number): Reading {
    const r: Reading = { deviceId: this.deviceId, timestamp: new Date(t).toISOString() };
    for (const m of this.activeMetrics()) {
      const anomalyActive = this.anomaly !== null && this.anomaly.metric === m && t <= this.anomaly.until;
      const base = anomalyActive && this.anomaly ? this.anomaly.target : baseValue(m, t);
      const raw = base + (Math.random() * 2 - 1) * NOISE[m];
      r[m] = Number(raw.toFixed(METRICS[m].decimals));
    }
    return r;
  }

  /** Вероятность аномалии на шаг + завершение истёкших. */
  private stepAnomaly(t: number, probPerStep: number): void {
    if (this.anomaly && t > this.anomaly.until) this.anomaly = null;
    if (!this.anomaly && Math.random() < probPerStep) this.anomaly = randomAnomaly(t);
  }

  private tick(): void {
    const t = Date.now();
    this.stepAnomaly(t, 1 / 300); // в среднем аномалия раз в ~10 минут
    const reading = this.makeReading(t);
    this.history.push(reading);
    if (this.history.length > 20_000) {
      const cutoff = t - 31 * DAY_MS;
      this.history = this.history.filter((r) => Date.parse(r.timestamp) >= cutoff);
    }
    this.listeners.forEach((cb) => cb(reading));
  }

  private generateHistory(): void {
    const now = Date.now();
    const days = this.opts.historyDays ?? 30;
    const step = this.opts.historyStepMs ?? 5 * 60_000;
    const start = now - days * DAY_MS;
    this.history = [];
    this.anomaly = null;
    for (let t = start; t <= now; t += step) {
      this.stepAnomaly(t, step / (2 * DAY_MS)); // примерно 1 аномалия в 2 дня
      this.history.push(this.makeReading(t));
    }
    this.anomaly = null;
  }
}
