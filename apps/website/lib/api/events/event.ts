import { EventCategory } from '@/types';
import { get } from '@/lib/api/base';

type ToastFn = (options: {
  title: string;
  description: string;
  variant?: 'default' | 'destructive';
}) => void;

export const fetchEvent = async (
  setLoading: (loading: boolean) => void,
  token: string,
  eventId: string,
  role?: string,
  toast?: ToastFn
): Promise<EventCategory | null> => {
  try {
    const path = role ? `/${role}/events/${eventId}` : `/events/${eventId}`;
    const data = await get<{ event: EventCategory }>(path, { token });
    return data.event;
  } catch (error: unknown) {
    if (error instanceof Error) {
      toast?.({
        title: 'Error',
        description: error.message,
        variant: 'destructive' as const,
      });
    } else {
      toast?.({
        title: 'Error',
        description: 'An unexpected error occurred.',
        variant: 'destructive' as const,
      });
    }
    return null;
  } finally {
    setLoading(false);
  }
};
