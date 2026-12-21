import { create } from 'zustand';
import type { SourceStatus } from '../data';
import type { Reading } from '../types';

const MAX_RECENT = 5000;

type ReadingsState = {
  latest?: Reading;
  /** Кольцевой буфер последних измерений (для трендов). */
  recent: Reading[];
  connection: SourceStatus;
  /** i18n-ключ последней ошибки подключения (например, serial.busy). */
  lastError?: string;
  addReading: (r: Reading) => void;
  setConnection: (s: SourceStatus, error?: string) => void;
  reset: () => void;
};

export const useReadings = create<ReadingsState>((set) => ({
  latest: undefined,
  recent: [],
  connection: 'disconnected',
  lastError: undefined,
  addReading: (r) =>
    set((s) => {
      const recent = s.recent.length >= MAX_RECENT ? [...s.recent.slice(-MAX_RECENT + 1), r] : [...s.recent, r];
      return { latest: r, recent };
    }),
  setConnection: (connection, error) => set({ connection, lastError: error }),
  reset: () => set({ latest: undefined, recent: [], lastError: undefined }),
}));
