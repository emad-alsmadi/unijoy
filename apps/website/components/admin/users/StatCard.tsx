"use client";
import { motion } from "framer-motion";
import { ElementType } from "react";
import { useI18n } from '@/context/I18nContext';

export default function StatCard({
  title,
  value,
  delta,
  icon,
  color = "text-primary",
}: {
  title: string;
  value: string | number;
  delta?: string;
  icon: ElementType;
  color?: string;
}) {
  const { t } = useI18n();
  const Icon = icon;
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="rounded-2xl border border-border/80 bg-card/80 backdrop-blur p-4 shadow-sm hover:shadow-md transition-shadow"
    >
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-muted-foreground">{title}</p>
          <p className="mt-1 text-2xl font-semibold text-foreground">{value}</p>
          {delta && (
            <p className="mt-1 text-xs text-muted-foreground">{delta} {t('adminCharts.fromLastPeriod', 'from last period')}</p>
          )}
        </div>
        <div className={`h-10 w-10 rounded-xl bg-primary/10 dark:bg-indigo-500/10 flex items-center justify-center ${color}`}>
          {Icon ? <Icon className="h-5 w-5" /> : null}
        </div>
      </div>
    </motion.div>
  );
}
