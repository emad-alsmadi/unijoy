'use client';
import { motion } from 'framer-motion';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import type { UserProfile } from '@/types/user';
import { useI18n } from '@/context/I18nContext';

interface DeleteConfirmationDialogProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm: () => void;
  user?: Pick<UserProfile, 'name' | 'email'>;
}

export default function DeleteConfirmationDialog({
  open,
  onClose,
  title,
  description,
  confirmLabel,
  cancelLabel,
  onConfirm,
  user,
}: DeleteConfirmationDialogProps) {
  const { t } = useI18n();
  const resolvedTitle = title ?? t('deleteDialog.title', 'Confirm Deletion');
  const resolvedDescription =
    description ?? t('deleteDialog.description', 'Are you sure you want to delete this user? This action cannot be undone.');
  const resolvedConfirmLabel = confirmLabel ?? t('deleteDialog.confirm', 'Delete Permanently');
  const resolvedCancelLabel = cancelLabel ?? t('deleteDialog.cancel', 'Cancel');
  return (
    <Dialog
      open={open}
      onOpenChange={onClose}
    >
      <DialogContent className='max-w-lg p-8 rounded-2xl border-0 bg-gradient-to-br from-card via-primary/5 to-primary/10 shadow-lg'>
        <DialogHeader className='text-center space-y-2'>
          <DialogTitle className='text-2xl font-bold text-primary'>
            {resolvedTitle}
          </DialogTitle>
          <DialogDescription className='text-muted-foreground text-sm'>
            {resolvedDescription}
          </DialogDescription>
        </DialogHeader>

        <motion.div
          initial={{ opacity: 0, y: 25 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className='space-y-5 mt-4'
        >
          {user && (
            <div className='flex items-center gap-4'>
              <div className='bg-muted border-2 border-dashed rounded-xl w-16 h-16' />
              <div>
                <h4 className='font-semibold'>{user.name}</h4>
                <p className='text-muted-foreground'>{user.email}</p>
              </div>
            </div>
          )}
        </motion.div>

        <DialogFooter className='pt-6 flex justify-end gap-3'>
          <Button
            variant='outline'
            onClick={onClose}
          >
            {resolvedCancelLabel}
          </Button>
          <Button
            variant='destructive'
            onClick={onConfirm}
          >
            {resolvedConfirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
