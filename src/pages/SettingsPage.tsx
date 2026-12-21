import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Cable, Unplug } from 'lucide-react';
import { APP_VERSION } from '../config/app';
import { connectSerial, disconnectSource, restartDataSource } from '../data/runtime';
import { useReadings } from '../store/readings';
import { useSettings, type FontSize, type ThemeMode } from '../store/settings';

function Segmented<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <div className="flex flex-wrap gap-1 rounded-full bg-stone-200 p-1 dark:bg-stone-800">
      {options.map((o) => (
        <button
          key={o.value}
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
          className={`min-h-touch rounded-full px-3 text-sm font-semibold transition-colors duration-200 ${
            value === o.value
              ? 'bg-white text-brand-800 shadow-sm dark:bg-stone-950 dark:text-brand-200'
              : 'text-stone-600 dark:text-stone-300'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function SettingsPage() {
  const { t } = useTranslation();
  const s = useSettings();
  const connection = useReadings((st) => st.connection);
  const lastError = useReadings((st) => st.lastError);
  const taps = useRef(0);
  const tapTimer = useRef<number | undefined>(undefined);
  const [devJustOn, setDevJustOn] = useState(false);

  const onVersionTap = () => {
    if (s.devMode) return;
    taps.current += 1;
    window.clearTimeout(tapTimer.current);
    tapTimer.current = window.setTimeout(() => (taps.current = 0), 1500);
    if (taps.current >= 5) {
      taps.current = 0;
      s.setDevMode(true);
      setDevJustOn(true);
    }
  };

  const serialConnected = connection === 'connected' && s.sourceKind === 'serial';

  return (
    <div className="space-y-3">
      <section className="space-y-4 rounded-card bg-white p-4 shadow-sm dark:bg-stone-900">
        <div>
          <h3 className="mb-1.5 text-sm font-semibold">{t('settings.language')}</h3>
          <Segmented
            value={s.language}
            onChange={s.setLanguage}
            options={[
              { value: 'ru', label: 'Русский' },
              { value: 'kk', label: 'Қазақша' },
              { value: 'en', label: 'English' },
            ]}
          />
        </div>
        <div>
          <h3 className="mb-1.5 text-sm font-semibold">{t('settings.theme')}</h3>
          <Segmented<ThemeMode>
            value={s.theme}
            onChange={s.setTheme}
            options={[
              { value: 'light', label: t('settings.themeLight') },
              { value: 'dark', label: t('settings.themeDark') },
              { value: 'auto', label: t('settings.themeAuto') },
            ]}
          />
        </div>
        <div>
          <h3 className="mb-1.5 text-sm font-semibold">{t('settings.font')}</h3>
          <Segmented<FontSize>
            value={s.fontSize}
            onChange={s.setFontSize}
            options={[
              { value: 'normal', label: t('settings.fontNormal') },
              { value: 'large', label: t('settings.fontLarge') },
            ]}
          />
        </div>
      </section>

      <section className="space-y-3 rounded-card bg-white p-4 shadow-sm dark:bg-stone-900">
        <div>
          <label htmlFor="gh-name" className="mb-1 block text-sm font-semibold">
            {t('settings.ghName')}
          </label>
          <input
            id="gh-name"
            value={s.greenhouseName}
            onChange={(e) => s.setGreenhouseName(e.target.value)}
            className="min-h-touch w-full rounded-xl border border-stone-300 bg-transparent px-3 dark:border-stone-600"
          />
        </div>
        <div>
          <label htmlFor="sensor-name" className="mb-1 block text-sm font-semibold">
            {t('settings.sensorName')}
          </label>
          <input
            id="sensor-name"
            value={s.sensorName}
            onChange={(e) => s.setSensorName(e.target.value)}
            className="min-h-touch w-full rounded-xl border border-stone-300 bg-transparent px-3 dark:border-stone-600"
          />
        </div>
      </section>

      <section className="rounded-card bg-white p-4 shadow-sm dark:bg-stone-900">
        <h3 className="mb-1.5 text-sm font-semibold">{t('settings.connectSensor')}</h3>
        <button
          onClick={() => (serialConnected ? disconnectSource() : void connectSerial())}
          className={`flex min-h-touch items-center gap-2 rounded-full px-5 text-sm font-semibold ${
            serialConnected
              ? 'bg-stone-200 text-stone-700 dark:bg-stone-700 dark:text-stone-100'
              : 'bg-brand-600 text-white'
          }`}
        >
          {serialConnected ? (
            <Unplug className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Cable className="h-4 w-4" aria-hidden="true" />
          )}
          {serialConnected ? t('settings.disconnectSensor') : t('settings.connectSensor')}
        </button>
        {lastError && (
          <p role="alert" className="mt-2 text-sm font-medium text-red-600 dark:text-red-400">
            {t(lastError)}
          </p>
        )}
      </section>

      {s.devMode && (
        <section className="space-y-4 rounded-card bg-white p-4 shadow-sm dark:bg-stone-900">
          <h3 className="text-sm font-bold uppercase tracking-wide text-stone-500">
            {t('settings.dev')}
          </h3>
          <div>
            <h4 className="mb-1.5 text-sm font-semibold">{t('settings.source')}</h4>
            <Segmented
              value={s.sourceKind}
              onChange={s.setSourceKind}
              options={[
                { value: 'simulator', label: t('settings.sourceSimulator') },
                { value: 'serial', label: t('settings.sourceSerial') },
                { value: 'rest', label: t('settings.sourceRest') },
              ]}
            />
          </div>
          {s.sourceKind === 'simulator' && (
            <label className="flex min-h-touch items-center gap-3">
              <input
                type="checkbox"
                checked={s.simOnlyTemperature}
                onChange={(e) => s.setSimOnlyTemperature(e.target.checked)}
                className="h-5 w-5 accent-brand-600"
              />
              <span className="text-sm">{t('settings.simOnlyTemp')}</span>
            </label>
          )}
          {s.sourceKind === 'serial' && (
            <div>
              <label htmlFor="baud" className="mb-1 block text-sm font-semibold">
                {t('settings.baud')}
              </label>
              <select
                id="baud"
                value={s.baudRate}
                onChange={(e) => {
                  s.setBaudRate(Number(e.target.value));
                  void restartDataSource();
                }}
                className="min-h-touch rounded-xl border border-stone-300 bg-transparent px-3 dark:border-stone-600"
              >
                {[9600, 19200, 38400, 57600, 115200].map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>
          )}
        </section>
      )}

      <button
        onClick={onVersionTap}
        className="mx-auto block min-h-touch px-4 text-xs text-stone-400 dark:text-stone-500"
      >
        {t('settings.version')} {APP_VERSION}
        {devJustOn && !s.devMode ? null : null}
      </button>
      {devJustOn && (
        <p className="text-center text-xs font-medium text-brand-700 dark:text-brand-300">
          {t('settings.devOn')}
        </p>
      )}
    </div>
  );
}
