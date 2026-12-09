import type { Paginated } from '@/lib/query/types';
import type { HostCategory } from '@/types';

export interface CategoriesPage extends Paginated {
  categories: HostCategory[];
}

export interface CategoryInput {
  name: string;
  description: string;
}
