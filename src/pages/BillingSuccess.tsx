import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { CheckCircle2, Loader2 } from 'lucide-react';
import apiClient from '@/api/client';

/**
 * Landing page Stripe redirects to after a successful checkout
 * (STRIPE_CHECKOUT_SUCCESS_URL).
 *
 * The subscription becomes real in our database when the webhook arrives, not when the
 * browser gets here — those can race. So this polls briefly instead of asserting success
 * outright, and still lets the user through if the webhook is running late.
 */
export default function BillingSuccessPage() {
  const navigate = useNavigate();
  const [confirmed, setConfirmed] = useState(false);
  const [stillWaiting, setStillWaiting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let attempts = 0;

    const poll = async () => {
      attempts += 1;
      try {
        const { data } = await apiClient.get('/billing/subscription');
        if (cancelled) return;
        if (data.hasSubscription) {
          setConfirmed(true);
          return;
        }
      } catch {
        // Ignore and retry — a transient failure here should not look like a failed payment.
      }

      if (cancelled) return;
      if (attempts >= 5) {
        setStillWaiting(true);
        return;
      }
      setTimeout(poll, 1500);
    };

    poll();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/30 p-4">
      <div className="w-full max-w-md rounded-xl border border-border bg-card p-8 text-center shadow-sm">
        {confirmed ? (
          <>
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500/10">
              <CheckCircle2 className="h-6 w-6 text-emerald-600 dark:text-emerald-400" />
            </div>
            <h1 className="mb-2 text-2xl font-bold">¡Suscripción activa!</h1>
            <p className="mb-6 text-sm text-muted-foreground">
              Tu pago se procesó correctamente y ya tienes acceso completo a la plataforma.
            </p>
          </>
        ) : stillWaiting ? (
          <>
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
              <CheckCircle2 className="h-6 w-6 text-primary" />
            </div>
            <h1 className="mb-2 text-2xl font-bold">Pago recibido</h1>
            <p className="mb-6 text-sm text-muted-foreground">
              Estamos terminando de activar tu suscripción. Puede tardar un momento en
              reflejarse.
            </p>
          </>
        ) : (
          <>
            <Loader2 className="mx-auto mb-4 h-8 w-8 animate-spin text-muted-foreground" />
            <h1 className="mb-2 text-xl font-semibold">Confirmando tu pago...</h1>
            <p className="mb-6 text-sm text-muted-foreground">Esto tomará solo unos segundos.</p>
          </>
        )}

        <button
          onClick={() => navigate('/billing')}
          className="w-full rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
        >
          Ir a mi suscripción
        </button>
      </div>
    </div>
  );
}
