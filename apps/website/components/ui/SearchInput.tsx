import { Search } from 'lucide-react';
import { Input } from './input';
import { useI18n } from '@/context/I18nContext';

// Callers pass an English noun ('Events', 'Host Categories'); it is looked up as search.targets.<camelCase>.
const toKey = (s: string) =>
  s
    .trim()
    .split(/\s+/)
    .map((w, i) => (i === 0 ? w.toLowerCase() : w[0].toUpperCase() + w.slice(1).toLowerCase()))
    .join('');

interface TypeProps {
  name: string | null;
  searchQuery: string;
  setSearchQuery: (searchQuery: string) => void;
  setCurrentPage: (page: number) => void;
}
const SearchInput = ({
  name,
  searchQuery,
  setSearchQuery,
  setCurrentPage,
}: TypeProps) => {
  const { t } = useI18n();
  const target = name ? t(`search.targets.${toKey(name)}`, name) : '';
  return (
    <div className='relative flex-1 max-w-full'>
      <div className='absolute inset-y-0 start-0 ps-3 flex items-center pointer-events-none'>
        <Search className='h-5 w-5 text-primary' />
      </div>
      <Input
        placeholder={t('search.placeholder', 'Search {target}', { target })}
        className='
          ps-10 pe-4 py-2 w-full rounded-full outline-none
          bg-gradient-to-r from-primary/5 via-card to-pink-50 dark:to-pink-500/10
          border border-primary/25 shadow-sm
          placeholder:text-purple-300 text-foreground
          focus:border-primary focus:ring-2 focus:ring-primary/60 focus:ring-offset-0
          transition-all duration-300
        '
        value={searchQuery}
        onChange={(e) => {
          setSearchQuery(e.target.value);
          setCurrentPage(1);
        }}
      />
    </div>
  );
};

export default SearchInput;
