'use client';
import { useI18n } from '@/context/I18nContext';

export type Point = { label: string; value: number };

export default function SignupTrendChart({ data }: { data: Point[] }) {
  const { t } = useI18n();
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <div className="rounded-2xl border border-border/80 bg-card/80 backdrop-blur p-4">
      <h4 className="text-sm font-semibold text-foreground mb-3">{t('adminCharts.monthlySignups', 'Monthly Signups')}</h4>
      <div className="flex items-end gap-2 h-40">
        {data.map((d) => (
          <div key={d.label} className="flex-1">
            <div
              className="w-full rounded-t-md bg-gradient-to-t from-indigo-600 to-purple-500 dark:from-indigo-500 dark:to-purple-400"
              style={{ height: `${(d.value / max) * 100}%` }}
              title={`${d.label}: ${d.value}`}
            />
            <div className="mt-1 text-[10px] text-center text-muted-foreground">{d.label}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
