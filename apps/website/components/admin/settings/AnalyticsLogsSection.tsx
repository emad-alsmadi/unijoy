"use client";
import React from "react";
import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { BarChart3, Users, CalendarCheck2, TicketCheck, Coins } from "lucide-react";
import { useI18n } from '@/context/I18nContext';
import { useFormat } from '@/hooks/useFormat';

const stats = [
  { key: "totalUsers", label: "Total Users", value: 4821, color: "bg-primary/10 text-primary border-primary/15", icon: Users },
  { key: "activeEvents", label: "Active Events", value: 138, color: "bg-primary/10 text-primary border-primary/15", icon: CalendarCheck2 },
  { key: "totalBookings", label: "Total Bookings", value: 24210, color: "bg-blue-50 dark:bg-blue-500/15 text-blue-800 dark:text-blue-300 border-blue-100 dark:border-blue-500/30", icon: TicketCheck },
  { key: "revenue", label: "Revenue", value: 189230, color: "bg-green-50 dark:bg-green-500/15 text-green-800 dark:text-green-300 border-green-100 dark:border-green-500/30", icon: Coins },
];

// Sample activity; role/action/day are translation keys, names and times are data.
const activity = [
  { id: 1, role: "admin", name: "Noor", action: "updatedPaymentSettings", day: "today", time: "10:21" },
  { id: 2, role: "host", name: "Sara", action: "createdNewEvent", day: "today", time: "09:10" },
  { id: 3, role: "admin", name: "Ali", action: "deletedDisabledUser", day: "yesterday", time: "17:44" },
  { id: 4, role: "system", name: "", action: "automaticBackup", day: "yesterday", time: "02:00" },
];

export default function AnalyticsLogsSection() {
  const { t } = useI18n();
  const fmt = useFormat();
  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {stats.map(({ key, label, value, color, icon: Icon }) => (
          <div key={key} className={`p-4 rounded-xl border ${color}`}>
            <div className="flex items-center justify-between">
              <p className="text-sm">{t(`settingsAnalytics.${key}`, label)}</p>
              <Icon className="h-4 w-4 opacity-80" />
            </div>
            <p className="text-2xl font-bold mt-1">{fmt.number(value)}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-6">
        <Card className="bg-card rounded-2xl shadow-xl overflow-hidden lg:col-span-2">
          <CardHeader className="border-b border-border">
            <CardTitle className="flex items-center gap-2 text-lg">
              <BarChart3 className="text-primary" />
              {t('settingsAnalytics.eventsBookingsOverTime', 'Events/Bookings Over Time')}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            <div className="h-56 flex items-end gap-2">
              {[40, 55, 35, 65, 50, 70, 60, 80, 45, 62, 58, 73].map((h, i) => (
                <div key={i} className="flex-1 flex flex-col items-center gap-1">
                  <div className="w-full bg-primary/10 rounded-t-md" style={{ height: `${h}%` }} />
                  <span className="text-[10px] text-muted-foreground">{i + 1}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card rounded-2xl shadow-xl overflow-hidden">
          <CardHeader className="border-b border-border">
            <CardTitle className="text-lg">{t('settingsAnalytics.activityLog', 'Activity Log')}</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <ul className="divide-y divide-border">
              {activity.map((item) => (
                <li key={item.id} className="p-4">
                  <p className="text-sm text-foreground">
                    {t(`settingsAnalytics.role_${item.role}`, item.role)}
                    {item.name ? ` • ${item.name}` : ''}
                  </p>
                  <p className="text-sm text-muted-foreground">{t(`settingsAnalytics.${item.action}`, item.action)}</p>
                  <p className="text-xs text-gray-400 mt-1">
                    {t('common.dayAtTime', '{day}, {time}', {
                      day: t(`common.${item.day}`, item.day),
                      time: item.time,
                    })}
                  </p>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>
    </motion.div>
  );
}
