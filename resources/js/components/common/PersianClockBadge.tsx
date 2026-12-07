import React, { useEffect, useMemo, useState } from 'react';
import { Clock3 } from 'lucide-react';
import type { Language } from '../../types/index.ts';

interface PersianClockBadgeProps {
  className?: string;
  language: Language;
}

export const PersianClockBadge: React.FC<PersianClockBadgeProps> = ({ className = '', language }) => {
  const [now, setNow] = useState(() => new Date());
  const dateFormatter = useMemo(() => new Intl.DateTimeFormat(
    language === 'fa' ? 'fa-IR-u-ca-persian' : 'en-US',
    {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      timeZone: 'Asia/Tehran',
    },
  ), [language]);
  const timeFormatter = useMemo(() => new Intl.DateTimeFormat(
    language === 'fa' ? 'fa-IR' : 'en-US',
    {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hourCycle: 'h23',
      timeZone: 'Asia/Tehran',
    },
  ), [language]);

  useEffect(() => {
    const intervalId = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(intervalId);
  }, []);

  const date = dateFormatter.format(now);
  const time = timeFormatter.format(now);
  const accessibleLabel = language === 'fa'
    ? `${date}، ساعت ${time} به وقت تهران`
    : `${date}, ${time} Tehran time`;

  return (
    <div
      className={`inline-flex h-8 min-w-0 items-center gap-1.5 rounded-lg border border-current/15 bg-current/5 px-2.5 text-[10px] text-inherit ${className}`}
      aria-label={accessibleLabel}
    >
      <Clock3 className="h-3.5 w-3.5 shrink-0 opacity-80" aria-hidden="true" />
      <time dateTime={now.toISOString()} dir="ltr" className="shrink-0 font-semibold tabular-nums">{time}</time>
      <span aria-hidden="true" className="h-3 border-s border-current/20" />
      <time dateTime={now.toISOString()} className="truncate whitespace-nowrap">{date}</time>
    </div>
  );
};
