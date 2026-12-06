'use client';
import { HostCategory } from '@/types';
import { motion } from 'framer-motion';
import { Layers, ScrollText, Pencil, Trash2 } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/button';
import { memo } from 'react';
import { useI18n } from '@/context/I18nContext';

interface CategorieCardProps {
  index: number;
  categorie: HostCategory;
  onEdit?: () => void;
  onDelete?: () => void;
}

const CategorieCard = ({
  index,
  categorie,
  onEdit,
  onDelete,
}: CategorieCardProps) => {
  const { t } = useI18n();
  return (
    <motion.div
      key={categorie._id}
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05 }}
      whileHover={{ y: -4, scale: 1.01 }}
    >
      <Card className='relative overflow-hidden rounded-2xl bg-card/95 backdrop-blur-[1px] border border-primary/25 shadow-sm hover:shadow-xl hover:shadow-purple-500/10 transition-all duration-300'>
        <div className='absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-purple-600 via-pink-600 to-fuchsia-500' />
        <CardContent className='p-5 sm:p-6 space-y-4'>
          <div className='flex items-start justify-between'>
            <h3 className='text-lg sm:text-xl font-semibold tracking-tight text-primary'>
              {categorie.name}
            </h3>
            <span className='inline-flex items-center justify-center h-8 w-8 rounded-full bg-primary/10 text-primary ring-1 ring-inset ring-primary/25 shadow-sm'>
              <Layers className='h-4 w-4' />
            </span>
          </div>

          <div className='text-foreground text-sm leading-relaxed flex items-start gap-2'>
            <ScrollText className='h-4 w-4 text-primary mt-0.5' />
            <p className='line-clamp-3'>
              {categorie.description}
            </p>
          </div>

          {/* أزرار الأدمن فقط إذا كانت موجودة */}
          {(onEdit || onDelete) && (
            <div className='flex justify-end gap-2 pt-4 border-t border-primary/15 mt-2'>
              {onEdit && (
                <Button
                  variant='outline'
                  size='sm'
                  onClick={onEdit}
                  className='inline-flex items-center gap-1.5 rounded-full text-primary border-primary/25 hover:bg-primary/10 hover:border-primary/40 transition-colors'
                >
                  <Pencil size={16} />
                  {t('common.edit', 'Edit')}
                </Button>
              )}
              {onDelete && (
                <Button
                  variant='destructive'
                  size='sm'
                  onClick={onDelete}
                  className='inline-flex items-center gap-1.5 rounded-full shadow-sm hover:brightness-[1.05] active:scale-[0.98] transition-all'
                >
                  <Trash2 size={16} />
                  {t('common.delete', 'Delete')}
                </Button>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
};

export default memo(CategorieCard);
