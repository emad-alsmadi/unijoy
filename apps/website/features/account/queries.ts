import { queryOptions } from '@tanstack/react-query';
import { getProfile } from './api';
import { accountKeys } from './keys';

// No React context in this file: AuthContext and the feature hooks both build on it.

export const profileOptions = (token?: string) =>
  queryOptions({ queryKey: accountKeys.profile(), queryFn: () => getProfile(token) });
