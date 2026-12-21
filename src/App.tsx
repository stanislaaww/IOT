import { Settings as SettingsIcon, Sprout } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { BottomNav, type TabKey } from './components/BottomNav';
import { restartDataSource } from './data/runtime';
import { AlertsPage } from './pages/AlertsPage';
import { CropPage } from './pages/CropPage';
import { Dashboard } from './pages/Dashboard';
import { HistoryPage } from './pages/HistoryPage';
import { SettingsPage } from './pages/SettingsPage';
import { useSettings } from './store/settings';

const TITLES: Record<TabKey, string> = {
  dashboard: 'nav.dashboard',
  history: 'hist.title',
  crop: 'crop.title',
  alerts: 'alerts.title',
};

export default function App() {
  const { t } = useTranslation();
  const [tab, setTab] = useState<TabKey>('dashboard');
  const [showSettings, setShowSettings] = useState(false);
  const theme = useSettings((s) => s.theme);
  const fontSize = useSettings((s) => s.fontSize);
  const greenhouseName = useSettings((s) => s.greenhouseName);

  // Старт источника данных при загрузке приложения.
  useEffect(() => {
    void restartDataSource();
  }, []);

  // Тема: светлая / тёмная / авто.
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      const dark = theme === 'dark' || (theme === 'auto' && mq.matches);
      document.documentElement.classList.toggle('dark', dark);
    };
    apply();
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, [theme]);

  // Размер шрифта.
  useEffect(() => {
    document.documentElement.style.fontSize = fontSize === 'large' ? '18px' : '16px';
  }, [fontSize]);

  const title = showSettings ? t('settings.title') : tab === 'dashboard' && greenhouseName ? greenhouseName : t(TITLES[tab]);

  return (
    <div className="mx-auto flex min-h-dvh max-w-lg flex-col">
      <header className="sticky top-0 z-10 flex items-center gap-2 border-b border-stone-200 bg-cream/95 px-4 py-3 backdrop-blur dark:border-stone-800 dark:bg-stone-950/95">
        <Sprout className="h-6 w-6 text-brand-600" aria-hidden="true" />
        <h1 className="truncate text-lg font-bold">{title}</h1>
        <button
          onClick={() => setShowSettings((v) => !v)}
          aria-label={t('nav.settings')}
          aria-pressed={showSettings}
          className={`ml-auto flex min-h-touch min-w-touch items-center justify-center rounded-full transition-colors duration-200 ${
            showSettings
              ? 'bg-brand-100 text-brand-800 dark:bg-brand-900 dark:text-brand-100'
              : 'text-stone-500 hover:bg-stone-200 dark:text-stone-400 dark:hover:bg-stone-800'
          }`}
        >
          <SettingsIcon className="h-5 w-5" aria-hidden="true" />
        </button>
      </header>

      <main className="page-bottom-pad flex-1 px-4 py-4">
        {showSettings ? (
          <SettingsPage />
        ) : tab === 'dashboard' ? (
          <Dashboard />
        ) : tab === 'history' ? (
          <HistoryPage />
        ) : tab === 'crop' ? (
          <CropPage />
        ) : (
          <AlertsPage />
        )}
      </main>

      <BottomNav tab={tab} onChange={(k) => { setTab(k); setShowSettings(false); }} />
    </div>
  );
}
