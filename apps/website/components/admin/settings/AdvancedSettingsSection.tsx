"use client";
import React, { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogFooter as DialogF, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ShieldCheck, SunMoon, KeyRound, RotateCcw, UploadCloud, Plus, RefreshCcw, Trash2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { DataTable, type ColumnDef } from "@/components/ui/DataTable";
import { useI18n } from '@/context/I18nContext';

export default function AdvancedSettingsSection() {
  const { t } = useI18n();
  const { toast } = useToast();
  const [openConfirm, setOpenConfirm] = useState<null | "backup" | "restore" | "deleteKey" >(null);
  const [dark, setDark] = useState(false);
  const [tfa, setTfa] = useState(true);
  const [keys, setKeys] = useState<Array<{ id: string; name: string; lastUsed: string }>>([
    { id: "k_1", name: "Server CI", lastUsed: "today" },
    { id: "k_2", name: "Admin Dashboard", lastUsed: "yesterday" },
  ]);

  const addKey = () => {
    const id = `k_${Date.now()}`;
    setKeys((prev) => [
      { id, name: t('settingsAdvanced.newKeyName', 'New Key {n}', { n: prev.length + 1 }), lastUsed: "—" },
      ...prev,
    ]);
    toast({
      title: t('settingsAdvanced.keyAdded', 'Key added'),
      description: t('settingsAdvanced.keyCreated', 'A new API key was created'),
      className: "bg-green-600 text-white border-0",
    });
  };

  type ApiKey = { id: string; name: string; lastUsed: string };
  const keyColumns: ColumnDef<ApiKey>[] = [
    { accessorKey: "id", header: "ID", cell: ({ getValue }) => <span className="font-mono text-xs">{getValue<string>()}</span> },
    { accessorKey: "name", header: t('settingsAdvanced.colName', 'Name') },
    {
      accessorKey: "lastUsed",
      header: t('settingsAdvanced.colLastUsed', 'Last Used'),
      cell: ({ getValue }) => {
        const v = getValue<string>();
        return <span className="text-sm text-muted-foreground">{v === "—" ? v : t(`common.${v}`, v)}</span>;
      },
    },
    {
      id: "actions",
      header: t('settingsAdvanced.colActions', 'Actions'),
      enableSorting: false,
      cell: ({ row }) => (
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => regenerate(row.original.id)}>
            <RefreshCcw className="h-4 w-4 me-1" /> {t('settingsAdvanced.regenerate', 'Regenerate')}
          </Button>
          <Button variant="destructive" size="sm" onClick={() => setOpenConfirm("deleteKey")}>
            <Trash2 className="h-4 w-4 me-1" /> {t('common.delete', 'Delete')}
          </Button>
        </div>
      ),
    },
  ];

  const regenerate = (id: string) => {
    toast({
      title: t('settingsAdvanced.keyRegenerated', 'Key regenerated'),
      description: t('settingsAdvanced.keyRegeneratedFor', 'A new key was generated for {id}', { id }),
      className: "bg-green-600 text-white border-0",
    });
  };

  const remove = (id: string) => {
    setKeys((prev) => prev.filter((k) => k.id !== id));
    setOpenConfirm(null);
    toast({
      title: t('settingsAdvanced.keyDeletedTitle', 'Deleted'),
      description: t('settingsAdvanced.keyDeleted', 'The API key was deleted'),
      className: "bg-green-600 text-white border-0",
    });
  };

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="bg-card rounded-2xl shadow-xl overflow-hidden">
          <CardHeader className="border-b border-border">
            <CardTitle className="flex items-center gap-2 text-xl">
              <RotateCcw className="text-primary" size={22} />
              {t('settingsAdvanced.backupRestore', 'Backup & Restore')}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6 space-y-4">
            <div className="flex items-center justify-between rounded-xl border border-border p-4">
              <div>
                <p className="font-medium text-foreground">{t('settingsAdvanced.createBackup', 'Create Backup')}</p>
                <p className="text-sm text-muted-foreground">{t('settingsAdvanced.downloadACopyOfSystem', 'Download a copy of system data')}</p>
              </div>
              <Button onClick={() => setOpenConfirm("backup")} className="bg-primary hover:bg-primary/90 text-primary-foreground">
                <UploadCloud className="h-4 w-4 me-2" /> {t('settingsAdvanced.backup', 'Backup')}
              </Button>
            </div>
            <div className="flex items-center justify-between rounded-xl border border-border p-4">
              <div>
                <p className="font-medium text-foreground">{t('settingsAdvanced.restoreData', 'Restore Data')}</p>
                <p className="text-sm text-muted-foreground">{t('settingsAdvanced.restoreFromABackupFile', 'Restore from a backup file')}</p>
              </div>
              <Button variant="outline" onClick={() => setOpenConfirm("restore")}>
                <RefreshCcw className="h-4 w-4 me-2" /> {t('settingsAdvanced.restore', 'Restore')}
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card rounded-2xl shadow-xl overflow-hidden">
          <CardHeader className="border-b border-border">
            <CardTitle className="flex items-center gap-2 text-xl">
              <KeyRound className="text-primary" size={22} />
              {t('settingsAdvanced.apiKeyManagement', 'API Key Management')}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6 space-y-4">
            <div className="flex justify-end">
              <Button onClick={addKey} className="bg-primary hover:bg-primary/90 text-primary-foreground">
                <Plus className="h-4 w-4 me-2" /> {t('settingsAdvanced.addKey', 'Add Key')}
              </Button>
            </div>
            <div className="rounded-xl border border-border overflow-hidden">
              <DataTable
                columns={keyColumns}
                data={keys}
                getRowId={(k) => k.id}
                headerClassName="bg-muted/60"
              />
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
        <Card className="bg-card rounded-2xl shadow-xl overflow-hidden">
          <CardHeader className="border-b border-border">
            <CardTitle className="flex items-center gap-2 text-xl">
              <ShieldCheck className="text-primary" size={22} />
              {t('settingsAdvanced.security2fa', 'Security (2FA)')}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            <div className="flex items-center justify-between rounded-xl border border-border p-4">
              <div>
                <p className="font-medium text-foreground">{t('settingsAdvanced.enableTwoFactorAuthentication', 'Enable Two-Factor Authentication')}</p>
                <p className="text-sm text-muted-foreground">{t('settingsAdvanced.additionalProtectionForAccounts', 'Additional protection for accounts')}</p>
              </div>
              <Switch checked={tfa} onCheckedChange={(v) => { setTfa(v); }} />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card rounded-2xl shadow-xl overflow-hidden">
          <CardHeader className="border-b border-border">
            <CardTitle className="flex items-center gap-2 text-xl">
              <SunMoon className="text-primary" size={22} />
              {t('settingsAdvanced.themeLightDark', 'Theme (Light/Dark)')}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            <div className="flex items-center justify-between rounded-xl border border-border p-4">
              <div>
                <p className="font-medium text-foreground">{t('settingsAdvanced.enableDarkMode', 'Enable dark mode')}</p>
                <p className="text-sm text-muted-foreground">{t('settingsAdvanced.smoothTransitionBetweenModes', 'Smooth transition between modes')}</p>
              </div>
              <Switch checked={dark} onCheckedChange={setDark} />
            </div>
          </CardContent>
        </Card>
      </div>

      <Dialog open={!!openConfirm} onOpenChange={() => setOpenConfirm(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('settingsAdvanced.confirmAction', 'Confirm Action')}</DialogTitle>
            <DialogDescription>{t('settingsAdvanced.doYouWantToProceed', 'Do you want to proceed?')}</DialogDescription>
          </DialogHeader>
          <DialogF className="flex gap-2 justify-end">
            <Button variant="outline" onClick={() => setOpenConfirm(null)}>{t('common.cancel', 'Cancel')}</Button>
            {openConfirm === "deleteKey" ? (
              <Button className="bg-red-600 text-white hover:bg-red-700" onClick={() => remove(keys[0]?.id)}>{t('common.delete', 'Delete')}</Button>
            ) : openConfirm === "backup" ? (
              <Button className="bg-primary text-primary-foreground hover:bg-primary/90" onClick={() => { setOpenConfirm(null); }}>{t('common.continue', 'Continue')}</Button>
            ) : (
              <Button className="bg-primary text-primary-foreground hover:bg-primary/90" onClick={() => { setOpenConfirm(null); }}>{t('common.continue', 'Continue')}</Button>
            )}
          </DialogF>
        </DialogContent>
      </Dialog>
    </motion.div>
  );
}
