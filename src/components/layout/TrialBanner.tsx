import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { Sparkles } from 'lucide-react';
import apiClient from '@/api/client';
import { useAuthStore } from '@/stores/authStore';
import { Role } from '@/types';
import type { BillingState } from '@/types';

/** Show the countdown only once it is actually worth acting on. */
const NUDGE_THRESHOLD_DAYS = 7;

/**
 * Countdown shown to a business still on its free trial.
 *
 * Only admins see it: they are the ones who can actually subscribe, and staff or clients
 * have no use for a billing nudge they cannot act on.
 */
export function TrialBanner() {
  const role = useAuthStore((s) => s.user?.role);
  const canSubscribe = role === Role.ADMIN || role === Role.SUPER_ADMIN;
  const [access, setAccess] = useState<BillingState['access'] | null>(null);

  useEffect(() => {
    if (!canSubscribe) return;
    let cancelled = false;

    apiClient
      .get<BillingState>('/billing/subscription')
      .then(({ data }) => {
        if (!cancelled) setAccess(data.access);
      })
      .catch(() => { /* the banner is an extra; never block the app over it */ });

    return () => {
      cancelled = true;
    };
  }, [canSubscribe]);

  if (!access || access.state !== 'trial') return null;
  if (access.trialDaysLeft > NUDGE_THRESHOLD_DAYS) return null;

  const days = access.trialDaysLeft;
  const urgent = days <= 3;

  return (
    <div
      className={`mb-4 flex flex-wrap items-center gap-2 rounded-lg p-3 text-sm ${
        urgent
          ? 'bg-amber-500/10 text-amber-700 dark:text-amber-400'
          : 'bg-primary/5 text-muted-foreground'
      }`}
    >
      <Sparkles className="h-4 w-4 shrink-0" />
      <span>
        {days <= 1
          ? 'Tu prueba gratuita termina hoy.'
          : `Te quedan ${days} días de prueba gratuita.`}
      </span>
      <Link to="/billing" className="font-medium text-primary hover:underline">
        Suscribirme
      </Link>
    </div>
  );
}
