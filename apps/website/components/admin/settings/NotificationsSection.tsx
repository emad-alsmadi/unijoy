"use client";
import React, { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Mail, Save, Eye } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useI18n } from '@/context/I18nContext';

const templates: Record<string, string> = {
  approval: "Hello {{name}},\n\nYour request has been approved.",
  registration: "Hello {{name}},\n\nYou have been registered for the event.",
  cancellation: "Hello {{name}},\n\nYour registration for the event has been cancelled.",
};

export default function NotificationsSection() {
  const { t } = useI18n();
  const { toast } = useToast();
  const [enabled, setEnabled] = useState(true);
  const [selected, setSelected] = useState<keyof typeof templates>("approval");
  const [body, setBody] = useState(templates[selected]);

  const preview = useMemo(() => body.replace(/\{\{name\}\}/g, "Student"), [body]);

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>
      <Card className="bg-card rounded-2xl shadow-xl overflow-hidden">
        <CardHeader className="border-b border-border">
          <CardTitle className="flex items-center gap-2 text-xl">
            <Mail className="text-primary" size={22} />
            {t('settingsNotifications.notifications', 'Notifications')}
          </CardTitle>
        </CardHeader>
        <CardContent className="p-6 space-y-8">
          <div className="flex items-center justify-between rounded-xl border border-border p-4">
            <div>
              <p className="font-medium text-foreground">{t('settingsNotifications.enableEmailNotifications', 'Enable Email Notifications')}</p>
              <p className="text-sm text-muted-foreground">{t('settingsNotifications.automaticallySendEmailsToUsers', 'Automatically send emails to users')}</p>
            </div>
            <Switch checked={enabled} onCheckedChange={setEnabled} />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-3">
              <Label>{t('settingsNotifications.emailTemplate', 'Email Template')}</Label>
              <Select value={selected} onValueChange={(v) => { setSelected(v as any); setBody(templates[v as keyof typeof templates]); }}>
                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="approval">{t('settingsNotifications.approval', 'Approval')}</SelectItem>
                  <SelectItem value="registration">{t('settingsNotifications.registration', 'Registration')}</SelectItem>
                  <SelectItem value="cancellation">{t('settingsNotifications.cancellation', 'Cancellation')}</SelectItem>
                </SelectContent>
              </Select>
              <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={10} className="w-full rounded-lg border border-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary" />
              <div className="flex justify-end">
                <Button onClick={() => toast({ title: t('common.saved', 'Saved'), description: t('settingsNotifications.emailTemplatesUpdated', 'Email templates updated'), className: "bg-green-600 text-primary-foreground border-0" })} className="bg-primary hover:bg-primary/90 text-primary-foreground">
                  <Save className="h-4 w-4 me-2" /> {t('settingsNotifications.saveTemplate', 'Save Template')}
                </Button>
              </div>
            </div>
            <div className="space-y-3">
              <Label>{t('common.livePreview', 'Live Preview')}</Label>
              <div className="rounded-xl border border-border p-4 bg-muted/60 min-h-[240px] whitespace-pre-wrap text-foreground">
                {preview}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
