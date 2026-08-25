import { Role } from '@/types';
import type { User } from '@/types';

/**
 * Google Sign-In client id. Empty/undefined disables Google sign-in entirely and the app
 * falls back to phone + password.
 */
export const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID as
  | string
  | undefined;

/** Where a user lands right after signing in, by role. */
export function landingRouteFor(user: User | null): string {
  // A Google account has no phone yet, and the business needs one to reach the client.
  if (user?.needsProfile) return '/complete-profile';
  if (user?.role === Role.ADMIN) return '/dashboard';
  if (user?.role === Role.CLIENTE || user?.role === Role.PACIENTE) return '/catalog';
  return '/appointments';
}
