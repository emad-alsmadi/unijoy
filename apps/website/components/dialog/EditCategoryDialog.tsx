'use client';
// components/EditCategoryDialog.tsx

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from '@/components/ui/dialog';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { HostCategory } from '@/types';
import { put } from '@/lib/api/base';
import { queryKeys } from '@/lib/queries';
import { useI18n } from '@/context/I18nContext';

type EditCategoryDialogProps = {
  open: boolean;
  onClose: () => void;
  onSuccess: (updatedHall: HostCategory) => void;
  category: HostCategory | null;
  token: string;
  toast?: any;
};

export default function EditCategoryDialog({
  open,
  token,
  category,
  onClose,
  onSuccess,
  toast,
}: EditCategoryDialogProps) {
  const { t } = useI18n();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const queryClient = useQueryClient();

  useEffect(() => {
    if (category) {
      setName(category.name || '');
      setDescription(category.description || '');
    }
  }, [category]);

  const updateMutation = useMutation({
    mutationFn: ({ id, ...payload }: { id: string; name: string; description: string }) =>
      put<{ hostCategory: HostCategory }>(`/host-categories/${id}`, payload, { token }),
    onSuccess: (data, { name: updatedName }) => {
      toast?.({
        title: t('categoryDialog.hostCategoryUpdated', 'Host category Updated'),
        description: t('common.nameUpdated', '{name} was updated successfully.', { name: updatedName }),
        className: 'bg-green-500 text-white',
      });
      // Admin list + every category select box / filter.
      queryClient.invalidateQueries({ queryKey: queryKeys.adminCategories });
      queryClient.invalidateQueries({ queryKey: queryKeys.hostCategories });
      onSuccess(data?.hostCategory);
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
    if (!category?._id) return;
    if (name.trim().length < 3 || description.trim().length < 5) return;
    updateMutation.mutate({ id: category._id, name, description });
  };

  return (
    <>
      {' '}
      <Dialog
        open={open}
        onOpenChange={onClose}
      >
        <DialogContent className='max-w-lg p-8 rounded-2xl border-0 bg-gradient-to-br from-card via-primary/5 to-primary/10 shadow-lg'>
          <DialogHeader className='text-center space-y-2'>
            <DialogTitle>{t('categoryDialog.editHostCategory', 'Edit Host Category')}</DialogTitle>
          </DialogHeader>
          <DialogDescription className='text-muted-foreground text-sm'>
            {t('categoryDialog.editAHostCategoryWith', 'Edit a Host Category with name, and description.')}
          </DialogDescription>
          <motion.div
            initial={{ opacity: 0, y: 25 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className='space-y-5 mt-4'
          >
            <div>
              <div>
                <label className='block text-sm font-semibold text-primary mb-2'>
                  {t('categoryDialog.hostCategoryName', 'Host Category Name')}
                </label>
                <Input
                  placeholder={t('categoryDialog.hallName', 'Hall Name')}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className='rounded-xl border-2 border-primary/25 focus:border-primary focus:ring-2 focus:ring-primary shadow-sm transition-all placeholder:text-gray-400'
                />
              </div>

              <div>
                <label className='block text-sm font-semibold text-primary mb-2'>
                  {t('common.description', 'Description')}
                </label>
                <Textarea
                  placeholder={t('categoryDialog.hostCategoryDescription', 'Host Category Description')}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={4}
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
              disabled={loading || name.length < 3 || description.length < 5}
              className='rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 text-white font-semibold px-6 hover:opacity-90 shadow-md hover:scale-105 transition-transform'
            >
              {loading ? (
                <span className='flex items-center gap-2'>
                  <Loader2 className='w-4 h-4 animate-spin' /> {t('categoryDialog.updating', 'Updating...')}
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
