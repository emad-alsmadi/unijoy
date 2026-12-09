/**
 * Cache keys of the signed-in account. No token in the keys: the whole cache is
 * cleared on login/logout (AuthContext).
 */
export const accountKeys = {
  all: ['account'] as const,
  /** GET /profile: the profile, and the ids of the events the user registered for. */
  profile: () => [...accountKeys.all, 'profile'] as const,
  /** The private picture; a new upload changes `updatedAt`, hence a new entry. */
  avatar: (updatedAt?: string | null) => [...accountKeys.all, 'avatar', updatedAt ?? null] as const,
};
