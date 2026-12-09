/** Cache keys of the admin area. */
export const adminKeys = {
  all: ['admin'] as const,
  /** Platform counters: change with events, users, halls, categories and payments. */
  stats: () => [...adminKeys.all, 'stats'] as const,
  users: () => [...adminKeys.all, 'users'] as const,
};
