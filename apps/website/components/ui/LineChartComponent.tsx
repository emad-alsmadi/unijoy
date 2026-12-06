'use client';

import { useI18n } from '@/context/I18nContext';export const LineChartComponent = () => {
  const { t } = useI18n();
  return (
    <div className="w-full h-full bg-muted/60 rounded-lg p-4">
        <div className="flex items-center justify-center h-full text-gray-400">
            {t('adminCharts.lineChartPlaceholder', 'Line Chart Placeholder')}
        </div>
    </div>
);
};