'use client';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import type { User } from '@/app/(dashboard)/admin/users/AdminUsersClient';
import { useI18n } from '@/context/I18nContext';

interface StatusConfirmationDialogProps {
  open: boolean;
  user: User | null;
  status: 'approved' | 'rejected';
  onCancel: () => void;
  onConfirm: (user: User) => void;
}

export const StatusConfirmationDialog = ({
  open,
  user,
  status,
  onCancel,
  onConfirm,
}: StatusConfirmationDialogProps) => {
  const { t } = useI18n();
  const title =
    status === 'approved'
      ? t('statusDialog.approveHost', 'Approve Host')
      : t('statusDialog.rejectHost', 'Reject Host');
  const message =
    status === 'approved'
      ? t('statusDialog.confirmApproveName', 'Are you sure you want to approve "{name}"?', { name: user?.name || '' })
      : t('statusDialog.confirmRejectName', 'Are you sure you want to reject "{name}"?', { name: user?.name || '' });

  const buttonClass =
    status === 'approved'
      ? 'bg-green-600 hover:bg-green-700'
      : 'bg-red-600 hover:bg-red-700';

  return (
    <Dialog
      open={open}
      onOpenChange={onCancel}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        <div className='py-4'>{message}</div>
        <div className='flex justify-end gap-2'>
          <Button
            variant='outline'
            onClick={onCancel}
          >
            {t('common.cancel', 'Cancel')}
          </Button>
          <Button
            className={buttonClass + ' text-white'}
            onClick={() => user && onConfirm(user)}
          >
            {status === 'approved' ? t('common.approve', 'Approve') : t('common.reject', 'Reject')}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
