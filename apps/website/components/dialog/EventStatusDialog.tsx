'use client';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/context/AuthContext';
import { EventCategory } from '@/types';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/api/base';
import { queryKeys } from '@/lib/queries';
import { useI18n } from '@/context/I18nContext';

interface EventStatusDialogProps {
  open: boolean;
  onClose: () => void;
  event: EventCategory | null;
  action: 'approve' | 'reject' | null;
  onSuccess: (updatedEvent: EventCategory) => void;
}

const EventStatusDialog = ({
  open,
  onClose,
  event,
  action,
  onSuccess,
}: EventStatusDialogProps) => {
  const { t } = useI18n();
  const { toast } = useToast();
  const { token } = useAuth();
  const queryClient = useQueryClient();

  const statusMutation = useMutation({
    mutationFn: ({
      target,
      decision,
    }: {
      target: EventCategory;
      decision: 'approve' | 'reject';
    }) =>
      apiRequest<{ message?: string }>(`/admin/events/${target._id}/${decision}`, {
        method: 'PATCH',
        token,
      }),
    onSuccess: (data, { target, decision }) => {
      toast({
        title:
          decision === 'approve'
            ? t('statusDialog.eventApproved', 'Event Approved')
            : t('statusDialog.eventRejected', 'Event Rejected'),
        description: data?.message || '',
        className: 'bg-green-500 text-white',
      });
      // The status shows in every event list, the event pages and the admin stats.
      queryClient.invalidateQueries({ queryKey: queryKeys.events });
      queryClient.invalidateQueries({ queryKey: queryKeys.event });
      queryClient.invalidateQueries({ queryKey: queryKeys.adminStats });
      onSuccess({
        ...target,
        status: decision === 'approve' ? 'approved' : 'rejected',
      });
      onClose();
    },
    onError: (err: Error) => {
      toast({
        variant: 'destructive',
        title: t('common.error', 'Error'),
        description: err.message || t('statusDialog.updateFailed', 'Failed to update event'),
      });
    },
  });
  const loading = statusMutation.isPending;

  const handleAction = () => {
    if (!event || !token || !action) return;
    statusMutation.mutate({ target: event, decision: action });
  };

  return (
    <Dialog
      open={open}
      onOpenChange={onClose}
    >
      <DialogContent className='max-w-md'>
        <DialogHeader>
          <DialogTitle className='text-lg font-bold text-primary'>
            {action === 'approve' ? t('statusDialog.confirmApprove', 'Confirm Approve') : t('statusDialog.confirmReject', 'Confirm Reject')}
          </DialogTitle>
          <DialogDescription className='text-muted-foreground mt-2'>
            {action === 'approve'
              ? t('statusDialog.confirmApproveName', 'Are you sure you want to approve "{name}"?', { name: event?.title || '' })
              : t('statusDialog.confirmRejectName', 'Are you sure you want to reject "{name}"?', { name: event?.title || '' })}
          </DialogDescription>
        </DialogHeader>

        <DialogFooter className='flex justify-end gap-2'>
          <DialogClose asChild>
            <Button
              variant='outline'
              className='flex-1 sm:flex-none'
            >
              {t('common.cancel', 'Cancel')}
            </Button>
          </DialogClose>
          <Button
            onClick={handleAction}
            disabled={loading}
            variant={action === 'approve' ? 'default' : 'destructive'}
            className='flex-1 sm:flex-none'
          >
            {loading
              ? action === 'approve'
                ? t('statusDialog.approving', 'Approving...')
                : t('statusDialog.rejecting', 'Rejecting...')
              : action === 'approve'
                ? t('common.approve', 'Approve')
                : t('common.reject', 'Reject')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default EventStatusDialog;
