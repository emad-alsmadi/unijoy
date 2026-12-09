import type { PageParams } from '@/lib/query/types';

/**
 * Cache keys of host categories. Every key starts with `categoryKeys.all`,
 * so invalidating it refreshes the admin list, the public page and the select boxes.
 */
export const categoryKeys = {
  all: ['host-categories'] as const,
  lists: () => [...categoryKeys.all, 'list'] as const,
  list: (params: PageParams) => [...categoryKeys.lists(), params] as const,
  /** The full, unpaginated list (select boxes, filters, public page). */
  options: () => [...categoryKeys.all, 'options'] as const,
};
