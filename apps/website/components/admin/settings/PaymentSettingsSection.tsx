"use client";
import React, { useState } from "react";
import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DollarSign, CreditCard, Wallet, Save } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useI18n } from '@/context/I18nContext';
import { useFormat } from '@/hooks/useFormat';

export default function PaymentSettingsSection() {
  const { t } = useI18n();
  const fmt = useFormat();
  const { toast } = useToast();
  const [useStripe, setUseStripe] = useState(true);
  const [usePaypal, setUsePaypal] = useState(false);
  const [fee, setFee] = useState(5);
  const [currency, setCurrency] = useState<"USD" | "EUR" | "JOD">("JOD");

  const transactions = {
    total: 1240,
    revenue: 15890,
    refunds: 6,
  };

  const save = () => {
    toast({ title: t('common.saved', 'Saved'), description: t('settingsPayment.paymentSettingsUpdated', 'Payment settings updated'), className: "bg-green-600 text-white border-0" });
  };

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} whileHover={{ y: -2 }} transition={{ duration: 0.25 }}>
      <Card className="bg-card/90 backdrop-blur rounded-2xl shadow-md hover:shadow-xl transition-shadow border border-border/80 overflow-hidden">
        <CardHeader className="border-b border-border/70 bg-gradient-to-r from-card/60 to-transparent">
          <CardTitle className="flex items-center gap-2 text-xl text-foreground">
            <CreditCard className="text-primary" size={22} />
            {t('settingsPayment.paymentSettings', 'Payment Settings')}
          </CardTitle>
        </CardHeader>
        <CardContent className="p-6 space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="flex items-center justify-between rounded-xl border border-border/80 p-4 bg-card/70">
              <div>
                <p className="font-medium text-foreground">Stripe</p>
                <p className="text-sm text-muted-foreground">{t('settingsPayment.enableStripeIntegration', 'Enable Stripe integration')}</p>
              </div>
              <Switch checked={useStripe} onCheckedChange={setUseStripe} />
            </div>
            <div className="flex items-center justify-between rounded-xl border border-border/80 p-4 bg-card/70">
              <div>
                <p className="font-medium text-foreground">PayPal</p>
                <p className="text-sm text-muted-foreground">{t('settingsPayment.enablePaypalIntegration', 'Enable PayPal integration')}</p>
              </div>
              <Switch checked={usePaypal} onCheckedChange={setUsePaypal} />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="space-y-2">
              <Label className="text-foreground">{t('settingsPayment.platformFee', 'Platform Fee (%)')}</Label>
              <input type="number" value={fee} onChange={(e) => setFee(Number(e.target.value))} className="w-full rounded-lg border border-border bg-card text-foreground px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/80" />
            </div>
            <div className="space-y-2">
              <Label className="text-foreground">{t('settingsPayment.currency', 'Currency')}</Label>
              <Select value={currency} onValueChange={(v) => setCurrency(v as any)}>
                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="USD">USD</SelectItem>
                  <SelectItem value="EUR">EUR</SelectItem>
                  <SelectItem value="JOD">JOD</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 rounded-xl bg-primary/10 text-primary border border-primary/15 dark:bg-indigo-500/10 dark:text-indigo-300 dark:border-indigo-500/20">
              <p className="text-sm">{t('settingsPayment.totalTransactions', 'Total Transactions')}</p>
              <p className="text-2xl font-bold mt-1">{fmt.number(transactions.total)}</p>
            </div>
            <div className="p-4 rounded-xl bg-green-50 dark:bg-green-500/15 text-green-800 dark:text-green-300 border border-green-100 dark:border-green-500/30 dark:bg-green-500/10 dark:text-green-300 dark:border-green-500/20">
              <p className="text-sm">{t('settingsPayment.revenue', 'Revenue')}</p>
              <p className="text-2xl font-bold mt-1">{fmt.currency(transactions.revenue, currency)}</p>
            </div>
            <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-100 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300 dark:border-amber-500/20">
              <p className="text-sm">{t('settingsPayment.refunds', 'Refunds')}</p>
              <p className="text-2xl font-bold mt-1">{transactions.refunds}</p>
            </div>
          </div>

          <div className="flex justify-end">
            <Button onClick={save} className="bg-primary hover:bg-primary/90 text-primary-foreground">
              <Save className="h-4 w-4 me-2" /> {t('common.saveSettings', 'Save Settings')}
            </Button>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
