import { useNavigate } from 'react-router';
import { XCircle } from 'lucide-react';

/**
 * Landing page Stripe redirects to when the user backs out of checkout
 * (STRIPE_CHECKOUT_CANCEL_URL). Nothing was charged — this only reassures and offers a
 * way back.
 */
export default function BillingCancelPage() {
  const navigate = useNavigate();

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/30 p-4">
      <div className="w-full max-w-md rounded-xl border border-border bg-card p-8 text-center shadow-sm">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-muted">
          <XCircle className="h-6 w-6 text-muted-foreground" />
        </div>
        <h1 className="mb-2 text-2xl font-bold">Pago cancelado</h1>
        <p className="mb-6 text-sm text-muted-foreground">
          No se realizó ningún cargo. Puedes volver a intentarlo cuando quieras.
        </p>

        <div className="flex flex-col gap-3">
          <button
            onClick={() => navigate('/billing')}
            className="w-full rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Volver a intentar
          </button>
          <button
            onClick={() => navigate('/dashboard')}
            className="w-full rounded-lg border border-border px-4 py-2.5 text-sm font-medium transition-colors hover:bg-accent"
          >
            Ir al inicio
          </button>
        </div>
      </div>
    </div>
  );
}
