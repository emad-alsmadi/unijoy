export interface UserProfile {
  _id: string;
  name: string;
  email: string;
  role: string;
  hostStatus?: 'pending' | 'approved' | 'rejected';
  createdAt: string;
  updatedAt: string;
  registeredEvents: any[]; // ممكن تعمل لها type خاص لاحقاً
  createdEvents: any[];
  profileInfo?: string;
  hostCategory?: string;
  /** Set when the user has a profile picture (GET /profile/avatar); changes on every upload. */
  avatarUpdatedAt?: string | null;
}
export interface Notification {
  id: number;
  message: string;
  time: string;
  read: boolean;
}