import { ClipboardList } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export function ActionList({ actions }: { actions: string[] }) {
  const { t } = useTranslation();
  if (actions.length === 0) return null;
  return (
    <section className="rounded-card bg-white p-4 shadow-sm dark:bg-stone-900">
      <h2 className="flex items-center gap-2 text-base font-semibold">
        <ClipboardList className="h-5 w-5 text-brand-600" aria-hidden="true" />
        {t('dash.whatToDo')}
      </h2>
      <ol className="mt-2 space-y-2">
        {actions.map((key, i) => (
          <li key={key} className="flex items-start gap-2.5">
            <span
              className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-100 text-sm font-bold text-brand-800 dark:bg-brand-900 dark:text-brand-100"
              aria-hidden="true"
            >
              {i + 1}
            </span>
            <span className="text-base leading-snug">{t(key)}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}
