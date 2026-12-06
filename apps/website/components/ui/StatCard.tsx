
import { StatItem } from '@/constants/stats';
import { motion } from 'framer-motion';

export const StatCard = ({
  title,
  value,
  change,
  icon,
  delay = 0,
}: StatItem) => {
  const Icon = icon; // ← تحويل الأيقونة إلى مكون قابل للعرض

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay }}
      className="relative overflow-hidden rounded-2xl border border-primary/15 bg-gradient-to-br from-card via-card to-primary/5 p-6 shadow-sm hover:shadow-lg transition-all"
    >
      <div className="absolute -top-10 -end-10 h-32 w-32 rounded-full bg-pink-200/30 dark:bg-pink-500/25 blur-3xl" />
      <div className="absolute -bottom-12 -start-12 h-32 w-32 rounded-full bg-primary/20 blur-3xl" />

      <div className="relative flex items-center justify-between">
        <div>
          <p className="text-sm text-muted-foreground">{title}</p>
          <p className="text-3xl font-extrabold mt-1 tracking-tight text-primary">{value}</p>
          <span
            className={`text-sm font-medium ${
              change.startsWith('+') ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'
            }`}
          >
            {change}
          </span>
        </div>
        <div className="p-3 rounded-xl bg-gradient-to-br from-primary/10 to-pink-100 dark:to-pink-500/10 ring-1 ring-primary/25">
          <Icon className="w-6 h-6 text-primary" />
        </div>
      </div>
    </motion.div>
  );
};
