import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { CropId } from '../config/crops';
import type { ThresholdOverrides } from '../config/thresholds';
import type { SourceKind } from '../data';
import { defaultSourceKind } from '../data';
import i18n from '../i18n';

export type ThemeMode = 'light' | 'dark' | 'auto';
export type FontSize = 'normal' | 'large';

type SettingsState = {
  language: 'ru' | 'kk' | 'en';
  theme: ThemeMode;
  fontSize: FontSize;
  cropId: CropId;
  thresholds: ThresholdOverrides;
  greenhouseName: string;
  sensorName: string;
  devMode: boolean;
  sourceKind: SourceKind;
  simOnlyTemperature: boolean;
  baudRate: number;
  setLanguage: (l: 'ru' | 'kk' | 'en') => void;
  setTheme: (t: ThemeMode) => void;
  setFontSize: (f: FontSize) => void;
  setCrop: (c: CropId) => void;
  setThreshold: (m: keyof ThresholdOverrides, r?: { min: number; max: number }) => void;
  setGreenhouseName: (v: string) => void;
  setSensorName: (v: string) => void;
  setDevMode: (v: boolean) => void;
  setSourceKind: (s: SourceKind) => void;
  setSimOnlyTemperature: (v: boolean) => void;
  setBaudRate: (v: number) => void;
};

export const useSettings = create<SettingsState>()(
  persist(
    (set) => ({
      language: 'ru',
      theme: 'auto',
      fontSize: 'normal',
      cropId: 'tomato',
      thresholds: {},
      greenhouseName: '',
      sensorName: '',
      devMode: false,
      sourceKind: defaultSourceKind(),
      simOnlyTemperature: false,
      baudRate: 9600,
      setLanguage: (language) => {
        set({ language });
        void i18n.changeLanguage(language);
      },
      setTheme: (theme) => set({ theme }),
      setFontSize: (fontSize) => set({ fontSize }),
      setCrop: (cropId) => set({ cropId }),
      setThreshold: (m, r) =>
        set((s) => {
          const thresholds = { ...s.thresholds };
          if (r) thresholds[m] = r;
          else delete thresholds[m];
          return { thresholds };
        }),
      setGreenhouseName: (greenhouseName) => set({ greenhouseName }),
      setSensorName: (sensorName) => set({ sensorName }),
      setDevMode: (devMode) => set({ devMode }),
      setSourceKind: (sourceKind) => set({ sourceKind }),
      setSimOnlyTemperature: (simOnlyTemperature) => set({ simOnlyTemperature }),
      setBaudRate: (baudRate) => set({ baudRate }),
    }),
    {
      name: 'gh-settings',
      onRehydrateStorage: () => (state) => {
        if (state) void i18n.changeLanguage(state.language);
      },
    },
  ),
);
