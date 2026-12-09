import type { Paginated } from '@/lib/query/types';
import type { HallType } from '@/types';

export interface HallsPage extends Paginated {
  halls: HallType[];
}

export interface HallInput {
  name: string;
  location: string;
  capacity: number;
}
