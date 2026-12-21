import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { STALE_AFTER_MS } from '../config/app';
import { useReadings } from '../store/readings';

/** Перерендер каждую секунду для «обновлено N сек назад». */
function useNow(): number {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  return now;
}

export function ConnectionBadge() {
  const { t } = useTranslation();
  const latest = useReadings((s) => s.latest);
  const connection = useReadings((s) => s.connection);
  const now = useNow();

  const age = latest ? now - Date.parse(latest.timestamp) : Infinity;
  const fresh = age < STALE_AFTER_MS;

  const dot = !latest
    ? connection === 'connecting'
      ? 'bg-amber-500'
      : 'bg-stone-400'
    : fresh
      ? 'bg-green-600'
      : age < STALE_AFTER_MS * 2
        ? 'bg-amber-500'
        : 'bg-red-600';

  let text: string;
  if (!latest) {
    text = t(`conn.${connection}`);
  } else if (age < 10_000) {
    text = t('fresh.justNow');
  } else if (age < 60_000) {
    text = t('fresh.agoSeconds', { count: Math.floor(age / 1000) });
  } else if (fresh) {
    text = t('fresh.agoMinutes', { count: Math.floor(age / 60_000) });
  } else {
    text = t('fresh.stale');
  }

  return (
    <div className="flex items-center gap-2 text-sm text-stone-600 dark:text-stone-300">
      <span className={`h-2.5 w-2.5 rounded-full ${dot}`} aria-hidden="true" />
      <span>{text}</span>
    </div>
  );
}
