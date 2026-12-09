import type { PageParams } from '@/lib/query/types';

/**
 * Cache keys of halls. Every key starts with `hallKeys.all`,
 * so invalidating it refreshes the admin list, the public page and the select boxes.
 */
export const hallKeys = {
  all: ['halls'] as const,
  lists: () => [...hallKeys.all, 'list'] as const,
  list: (params: PageParams) => [...hallKeys.lists(), params] as const,
  /** The full, unpaginated list (select boxes of the event forms). */
  options: () => [...hallKeys.all, 'options'] as const,
};
