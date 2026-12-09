export interface ProfileUpdate {
  name: string;
  email: string;
  profileInfo?: string;
  hostCategory?: string;
  /** Required by the API only when the email address changes. */
  currentPassword?: string;
}
