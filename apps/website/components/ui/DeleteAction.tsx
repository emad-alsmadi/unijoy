'use client';
import { Button } from './button';
import { Trash2 } from 'lucide-react';
import { useI18n } from '@/context/I18nContext';

type DeleteActionProps = {
  onClick: () => void;
  label?: string;
  size?: 'icon' | 'sm' | 'md';
  className?: string;
};

export function DeleteAction({ onClick, label = 'Delete', size = 'icon', className }: DeleteActionProps) {
  const { t } = useI18n();
  if (size === 'icon') {
    return (
      <Button
        variant='outline'
        size='icon'
        onClick={onClick}
        className={`text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/15 ${className || ''}`}
        aria-label={t('common.delete', 'Delete')}
      >
        <Trash2 className='h-4 w-4' />
      </Button>
    );
  }

  return (
    <Button
      variant='destructive'
      size={size === 'sm' ? 'sm' : undefined}
      onClick={onClick}
      className={className}
    >
      <Trash2 className='h-4 w-4 me-2' /> {label}
    </Button>
  );
}

export default DeleteAction;


