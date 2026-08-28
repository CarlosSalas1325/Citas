import type { ReactNode } from 'react';
import { AuthShowcase, AuthShowcaseCompact } from '@/components/brand/AuthShowcase';

/**
 * Shared shell for every unauthenticated screen (login, signup, complete-profile, OTP...):
 * the FastDate brand panel on wide screens, a compact logo header on narrow ones, and the
 * page's own card centered on the other side.
 *
 * No max-width is imposed here — pages vary (a business signup form needs more room than a
 * login card), so each page's own card sets its own `max-w-*`.
 */
export function AuthLayout({
  children,
  brandSide = 'left',
}: {
  children: ReactNode;
  /** Which side the dark brand panel sits on at the lg breakpoint. Defaults to 'left'. */
  brandSide?: 'left' | 'right';
}) {
  return (
    <div className="flex min-h-screen">
      {brandSide === 'left' && <AuthShowcase />}
      <div className="flex flex-1 flex-col items-center justify-center bg-muted/30 p-4">
        <AuthShowcaseCompact />
        {children}
      </div>
      {brandSide === 'right' && <AuthShowcase />}
    </div>
  );
}
