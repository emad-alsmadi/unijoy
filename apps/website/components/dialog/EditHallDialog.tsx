'use client';
import {
  Dialog,
  DialogDescription,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';

import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { useEffect, useState } from 'react';
import { useToast } from '@/hooks/use-toast';
import { HallType } from '@/types';
import { Loader2 } from 'lucide-react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { put } from '@/lib/api/base';
import { queryKeys } from '@/lib/queries';
import { useI18n } from '@/context/I18nContext';
interface EditHallDialogProps {
  open: boolean;
  onClose: () => void;
  onSuccess: (updatedHall: HallType) => void;
  hall: HallType | null;
  token: string;
  toast?: any;
}

export default function EditHallDialog({
  open,
  token,
  onClose,
  onSuccess,
  hall,

  toast,
}: EditHallDialogProps) {
  const { t } = useI18n();
  const [name, setName] = useState('');
  const [location, setLocation] = useState('');
  const [capacity, setCapacity] = useState(1);
  const queryClient = useQueryClient();

  // تعبئة النموذج عند فتح الـ dialog
  useEffect(() => {
    if (hall) {
      setName(hall.name || '');
      setLocation(hall.location || '');
      setCapacity(hall.capacity || 0);
    }
  }, [hall]);

  const updateMutation = useMutation({
    mutationFn: ({
      id,
      ...payload
    }: {
      id: string;
      name: string;
      location: string;
      capacity: number;
    }) => put<{ hall: HallType }>(`/halls/${id}`, payload, { token }),
    onSuccess: (data, { name: updatedName }) => {
      toast?.({
        title: t('hallDialog.hallUpdated', 'Hall Updated'),
        description: t('common.nameUpdated', '{name} was updated successfully.', { name: updatedName }),
        className: 'bg-green-500 text-white',
      });
      // Admin list, public list and the hall select boxes of the event forms.
      queryClient.invalidateQueries({ queryKey: queryKeys.halls });
      onSuccess(data?.hall);
      onClose();
    },
    onError: (err: Error) => {
      toast?.({
        title: t('common.error', 'Error'),
        description: err.message,
        variant: 'destructive',
      });
    },
  });
  const loading = updateMutation.isPending;

  const handleSubmit = () => {
    if (!hall?._id) return;
    updateMutation.mutate({ id: hall._id, name, location, capacity });
  };

  return (
    <>
      <Dialog
        open={open}
        onOpenChange={onClose}
      >
        <DialogContent className='max-w-lg p-8 rounded-2xl border-0 bg-gradient-to-br from-card via-primary/5 to-primary/10 shadow-lg'>
          <DialogHeader className='text-center space-y-2'>
            <DialogTitle>{t('hallDialog.editHall', 'Edit Hall')}</DialogTitle>
          </DialogHeader>

          <DialogDescription className='text-muted-foreground text-sm'>
            {t('hallDialog.editAHallWithName', 'Edit a hall with name, location, and capacity.')}
          </DialogDescription>

          <motion.div
            initial={{ opacity: 0, y: 25 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className='space-y-5 mt-4'
          >
            {' '}
            <div>
              <div>
                <label className='block text-sm font-semibold text-primary mb-2'>
                  {t('hallDialog.hallName', 'Hall Name')}
                </label>
                <Input
                  placeholder={t('hallDialog.hallName', 'Hall Name')}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className='rounded-xl border-2 border-primary/25 focus:border-primary focus:ring-2 focus:ring-primary shadow-sm transition-all placeholder:text-gray-400'
                />
              </div>

              <div>
                <label className='block text-sm font-semibold text-primary mb-2'>
                  {t('common.location', 'Location')}
                </label>
                <Input
                  placeholder={t('common.location', 'Location')}
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className='rounded-xl border-2 border-primary/25 focus:border-primary focus:ring-2 focus:ring-primary shadow-sm transition-all placeholder:text-gray-400'
                />
              </div>

              <div>
                <label className='block text-sm font-semibold text-primary mb-2'>
                  {t('common.capacity', 'Capacity')}
                </label>
                <Input
                  type='number'
                  placeholder={t('common.capacity', 'Capacity')}
                  value={capacity}
                  onChange={(e) => setCapacity(Number(e.target.value))}
                  className='rounded-xl border-2 border-primary/25 focus:border-primary focus:ring-2 focus:ring-primary shadow-sm transition-all placeholder:text-gray-400'
                />
              </div>
            </div>
          </motion.div>
          <DialogFooter className='pt-6 flex justify-end gap-3'>
            <Button
              variant='outline'
              onClick={onClose}
              disabled={loading}
              className='rounded-xl border-primary/40 text-primary hover:bg-primary/10 hover:scale-105 transition-transform'
            >
              {t('common.cancel', 'Cancel')}
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={loading || !name || !location || capacity < 1}
              className='rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 text-white font-semibold px-6 hover:opacity-90 shadow-md hover:scale-105 transition-transform'
            >
              {loading ? (
                <span className='flex items-center gap-2'>
                  <Loader2 className='w-4 h-4 animate-spin' /> {t('hallDialog.updating', 'Updating...')}
                </span>
              ) : (
                t('common.update', 'Update')
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
