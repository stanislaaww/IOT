import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { MetricKey } from '../types';

export type AlertEvent = {
  id: string;
  timestamp: string;
  metric: MetricKey;
  kind: 'out' | 'back';
  value: number;
  direction?: 'low' | 'high';
};

const MAX_EVENTS = 200;

type EventsState = {
  events: AlertEvent[];
  addEvents: (evs: Omit<AlertEvent, 'id'>[]) => void;
  clear: () => void;
};

export const useEvents = create<EventsState>()(
  persist(
    (set) => ({
      events: [],
      addEvents: (evs) =>
        set((s) => ({
          events: [
            ...evs.map((e, i) => ({ ...e, id: `${e.timestamp}-${e.metric}-${i}` })),
            ...s.events,
          ].slice(0, MAX_EVENTS),
        })),
      clear: () => set({ events: [] }),
    }),
    { name: 'gh-events' },
  ),
);
