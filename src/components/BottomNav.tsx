import { Bell, ChartLine, Leaf, Sprout } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export type TabKey = 'dashboard' | 'history' | 'crop' | 'alerts';

const TABS: { key: TabKey; Icon: typeof Leaf }[] = [
  { key: 'dashboard', Icon: Leaf },
  { key: 'history', Icon: ChartLine },
  { key: 'crop', Icon: Sprout },
  { key: 'alerts', Icon: Bell },
];

export function BottomNav({ tab, onChange }: { tab: TabKey; onChange: (t: TabKey) => void }) {
  const { t } = useTranslation();
  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-20 border-t border-stone-200 bg-white/95 backdrop-blur dark:border-stone-800 dark:bg-stone-900/95"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      aria-label={t('nav.dashboard')}
    >
      <div className="mx-auto flex max-w-lg">
        {TABS.map(({ key, Icon }) => {
          const active = tab === key;
          return (
            <button
              key={key}
              onClick={() => onChange(key)}
              aria-current={active ? 'page' : undefined}
              className={`flex min-h-touch flex-1 flex-col items-center justify-center gap-0.5 py-1.5 text-xs font-medium transition-colors duration-200 ${
                active
                  ? 'text-brand-700 dark:text-brand-300'
                  : 'text-stone-500 hover:text-stone-800 dark:text-stone-400 dark:hover:text-stone-200'
              }`}
            >
              <Icon className="h-6 w-6" aria-hidden="true" strokeWidth={active ? 2.4 : 2} />
              {t(`nav.${key}`)}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
