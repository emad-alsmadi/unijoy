/** GET /admin/stats: platform-wide counters computed by the API. */
export interface AdminStats {
  users: { user: number; host: number; admin: number };
  hosts: { pending: number; approved: number; rejected: number };
  events: { pending: number; approved: number; rejected: number; upcomingApproved: number };
  halls: number;
  categories: number;
  revenue: { total: number; payments: number };
  pendingEvents: { _id: string; title: string; startDate: string; host?: { _id: string; name: string } | null }[];
  pendingHosts: { _id: string; name: string; email: string; createdAt: string }[];
}

export interface AdminUser {
  _id?: string;
  name: string;
  email: string;
  role: string;
  hostStatus: string;
}

export type HostStatus = 'approved' | 'rejected' | 'pending';
