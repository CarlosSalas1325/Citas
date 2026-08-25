import { useCallback, useEffect, useState } from 'react';
import {
  CreditCard,
  ExternalLink,
  FileText,
  Loader2,
  RefreshCw,
  ShieldCheck,
  TriangleAlert,
  XCircle,
} from 'lucide-react';
import apiClient from '@/api/client';
import { useAuthStore } from '@/stores/authStore';
import { SubscriptionStatus } from '@/types';
import type { BillingState, Invoice, Subscription } from '@/types';

/** Stripe reports money in the currency's minor unit. */
function formatAmount(minorUnits: number, currency: string): string {
  return new Intl.NumberFormat('es', {
    style: 'currency',
    currency: currency.toUpperCase(),
  }).format(minorUnits / 100);
}

function formatDate(value: string | number | null): string {
  if (value === null) return '—';
  const date = typeof value === 'number' ? new Date(value * 1000) : new Date(value);
  return date.toLocaleDateString('es', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
}

const STATUS_PRESENTATION: Record<
  string,
  { label: string; className: string }
> = {
  [SubscriptionStatus.ACTIVE]: {
    label: 'Activa',
    className: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
  },
  [SubscriptionStatus.TRIALING]: {
    label: 'En prueba',
    className: 'bg-blue-500/10 text-blue-600 dark:text-blue-400',
  },
  [SubscriptionStatus.PAST_DUE]: {
    label: 'Pago pendiente',
    className: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
  },
  [SubscriptionStatus.UNPAID]: {
    label: 'Sin pagar',
    className: 'bg-destructive/10 text-destructive',
  },
  [SubscriptionStatus.CANCELED]: {
    label: 'Cancelada',
    className: 'bg-muted text-muted-foreground',
  },
  [SubscriptionStatus.PAUSED]: {
    label: 'Pausada',
    className: 'bg-muted text-muted-foreground',
  },
  [SubscriptionStatus.INCOMPLETE]: {
    label: 'Incompleta',
    className: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
  },
  [SubscriptionStatus.INCOMPLETE_EXPIRED]: {
    label: 'Expirada',
    className: 'bg-muted text-muted-foreground',
  },
};

function StatusBadge({ status }: { status: string }) {
  const presentation = STATUS_PRESENTATION[status] ?? {
    label: status,
    className: 'bg-muted text-muted-foreground',
  };
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${presentation.className}`}
    >
      {presentation.label}
    </span>
  );
}

function InvoiceRow({ invoice }: { invoice: Invoice }) {
  return (
    <tr className="border-b border-border last:border-0">
      <td className="py-3 pr-4 text-sm">{invoice.number ?? invoice.id.slice(-8)}</td>
      <td className="py-3 pr-4 text-sm text-muted-foreground">
        {formatDate(invoice.created)}
      </td>
      <td className="py-3 pr-4 text-sm">
        {formatAmount(
          invoice.status === 'paid' ? invoice.amountPaid : invoice.amountDue,
          invoice.currency,
        )}
      </td>
      <td className="py-3 pr-4">
        <StatusBadge status={invoice.status ?? 'unknown'} />
      </td>
      <td className="py-3 text-right">
        {invoice.hostedInvoiceUrl && (
          <a
            href={invoice.hostedInvoiceUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 text-sm text-primary hover:underline"
          >
            Ver <ExternalLink className="h-3 w-3" />
          </a>
        )}
      </td>
    </tr>
  );
}

export default function BillingPage() {
  const businessName = useAuthStore((s) => s.businessName);
  const userEmail = useAuthStore((s) => s.user?.email);

  const [state, setState] = useState<BillingState | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState<'checkout' | 'portal' | 'cancel' | null>(null);
  const [confirmCancel, setConfirmCancel] = useState(false);

  const fetchState = useCallback(async () => {
    try {
      setError('');
      const { data } = await apiClient.get<BillingState>('/billing/subscription');
      setState(data);
    } catch {
      setError('No se pudo cargar la información de facturación.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchState();
  }, [fetchState]);

  const failed = (err: unknown, fallback: string) => {
    const message =
      (err as { response?: { data?: { message?: string } } })?.response?.data?.message ??
      fallback;
    setError(message);
  };

  // Both checkout and the billing portal are hosted by Stripe: card data never touches
  // this app, so the flow is always "get a URL from our API, then hand off the browser".
  const startCheckout = async () => {
    const email = state?.billingEmail ?? userEmail;
    if (!email) {
      setError('Necesitas un correo de facturación para suscribirte.');
      return;
    }
    try {
      setBusy('checkout');
      setError('');
      const { data } = await apiClient.post<{ url: string }>('/billing/checkout', { email });
      window.location.href = data.url;
    } catch (err) {
      failed(err, 'No se pudo iniciar el checkout.');
      setBusy(null);
    }
  };

  const openPortal = async () => {
    try {
      setBusy('portal');
      setError('');
      const { data } = await apiClient.post<{ url: string }>('/billing/portal');
      window.location.href = data.url;
    } catch (err) {
      failed(err, 'No se pudo abrir el portal de facturación.');
      setBusy(null);
    }
  };

  const cancelSubscription = async () => {
    try {
      setBusy('cancel');
      setError('');
      // atPeriodEnd: the business keeps what it already paid for until the period closes.
      await apiClient.post('/billing/cancel', { atPeriodEnd: true });
      setConfirmCancel(false);
      await fetchState();
    } catch (err) {
      failed(err, 'No se pudo cancelar la suscripción.');
    } finally {
      setBusy(null);
    }
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const subscription: Subscription | null = state?.subscription ?? null;
  const access = state?.access ?? null;
  const isActive =
    subscription?.status === SubscriptionStatus.ACTIVE ||
    subscription?.status === SubscriptionStatus.TRIALING;
  const needsAttention =
    subscription?.status === SubscriptionStatus.PAST_DUE ||
    subscription?.status === SubscriptionStatus.UNPAID ||
    subscription?.status === SubscriptionStatus.INCOMPLETE;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Suscripción y Pagos</h1>
        <p className="text-sm text-muted-foreground">
          Plan de {businessName ?? 'tu negocio'} en la plataforma.
        </p>
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-lg bg-destructive/10 p-3 text-sm text-destructive">
          <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* The API is already refusing every product call at this point, so say so plainly
          rather than letting the rest of the app fail in confusing ways. */}
      {access?.state === 'expired' && (
        <div className="flex items-start gap-2 rounded-lg bg-destructive/10 p-3 text-sm text-destructive">
          <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            Tu prueba gratuita terminó y el acceso está bloqueado. Suscríbete para reactivar
            tu negocio.
          </span>
        </div>
      )}

      {/* Current plan */}
      <div className="rounded-xl border border-border bg-card p-6">
        {!state?.hasSubscription || !subscription ? (
          <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${
                  access?.state === 'expired' ? 'bg-destructive/10' : 'bg-primary/10'
                }`}
              >
                <CreditCard
                  className={`h-5 w-5 ${
                    access?.state === 'expired' ? 'text-destructive' : 'text-primary'
                  }`}
                />
              </div>
              <div>
                <h2 className="font-semibold">
                  {access?.state === 'trial'
                    ? 'Prueba gratuita'
                    : access?.state === 'expired'
                      ? 'Tu prueba terminó'
                      : 'Sin suscripción activa'}
                </h2>
                <p className="text-sm text-muted-foreground">
                  {access?.state === 'trial'
                    ? `Te ${access.trialDaysLeft === 1 ? 'queda' : 'quedan'} ${access.trialDaysLeft} ${
                        access.trialDaysLeft === 1 ? 'día' : 'días'
                      }. Suscríbete para no perder el acceso.`
                    : 'Suscríbete para mantener el acceso a la plataforma.'}
                </p>
              </div>
            </div>
            <button
              onClick={startCheckout}
              disabled={busy !== null}
              className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50"
            >
              {busy === 'checkout' && <Loader2 className="h-4 w-4 animate-spin" />}
              Suscribirme
            </button>
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${
                    isActive ? 'bg-emerald-500/10' : 'bg-amber-500/10'
                  }`}
                >
                  {isActive ? (
                    <ShieldCheck className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                  ) : (
                    <TriangleAlert className="h-5 w-5 text-amber-600 dark:text-amber-400" />
                  )}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="font-semibold">Plan de la plataforma</h2>
                    <StatusBadge status={subscription.status} />
                  </div>
                  {state.billingEmail && (
                    <p className="text-sm text-muted-foreground">
                      Facturación a {state.billingEmail}
                    </p>
                  )}
                </div>
              </div>

              <button
                onClick={fetchState}
                className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs font-medium transition-colors hover:bg-accent"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Actualizar
              </button>
            </div>

            {needsAttention && (
              <div className="mt-4 rounded-lg bg-amber-500/10 p-3 text-sm text-amber-700 dark:text-amber-400">
                Hay un problema con tu último pago. Actualiza tu método de pago para no perder
                el acceso.
              </div>
            )}

            {subscription.cancelAtPeriodEnd && (
              <div className="mt-4 rounded-lg bg-muted p-3 text-sm text-muted-foreground">
                Tu suscripción no se renovará. Mantienes el acceso hasta el{' '}
                {formatDate(subscription.cancelAt ?? subscription.currentPeriodEnd)}.
              </div>
            )}

            <dl className="mt-6 grid gap-4 border-t border-border pt-6 sm:grid-cols-2">
              <div>
                <dt className="text-xs text-muted-foreground">Periodo actual</dt>
                <dd className="mt-0.5 text-sm font-medium">
                  {formatDate(subscription.currentPeriodStart)} —{' '}
                  {formatDate(subscription.currentPeriodEnd)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">
                  {subscription.cancelAtPeriodEnd ? 'Acceso hasta' : 'Próxima renovación'}
                </dt>
                <dd className="mt-0.5 text-sm font-medium">
                  {formatDate(subscription.currentPeriodEnd)}
                </dd>
              </div>
            </dl>

            <div className="mt-6 flex flex-wrap gap-3 border-t border-border pt-6">
              <button
                onClick={openPortal}
                disabled={busy !== null}
                className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50"
              >
                {busy === 'portal' ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <CreditCard className="h-4 w-4" />
                )}
                Gestionar pago
              </button>

              {subscription.status === SubscriptionStatus.CANCELED ? (
                <button
                  onClick={startCheckout}
                  disabled={busy !== null}
                  className="inline-flex items-center gap-2 rounded-lg border border-border px-4 py-2.5 text-sm font-medium transition-colors hover:bg-accent disabled:opacity-50"
                >
                  {busy === 'checkout' && <Loader2 className="h-4 w-4 animate-spin" />}
                  Reactivar suscripción
                </button>
              ) : (
                !subscription.cancelAtPeriodEnd && (
                  <button
                    onClick={() => setConfirmCancel(true)}
                    disabled={busy !== null}
                    className="inline-flex items-center gap-2 rounded-lg border border-border px-4 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-destructive hover:text-destructive-foreground disabled:opacity-50"
                  >
                    <XCircle className="h-4 w-4" />
                    Cancelar
                  </button>
                )
              )}
            </div>
          </>
        )}
      </div>

      {/* Invoice history */}
      <div className="rounded-xl border border-border bg-card p-6">
        <div className="mb-4 flex items-center gap-2">
          <FileText className="h-4 w-4 text-muted-foreground" />
          <h2 className="font-semibold">Historial de facturas</h2>
        </div>

        {!state?.invoices.length ? (
          <p className="py-6 text-center text-sm text-muted-foreground">
            Todavía no hay facturas.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px]">
              <thead>
                <tr className="border-b border-border text-left">
                  <th className="pb-2 pr-4 text-xs font-medium text-muted-foreground">
                    Factura
                  </th>
                  <th className="pb-2 pr-4 text-xs font-medium text-muted-foreground">
                    Fecha
                  </th>
                  <th className="pb-2 pr-4 text-xs font-medium text-muted-foreground">
                    Monto
                  </th>
                  <th className="pb-2 pr-4 text-xs font-medium text-muted-foreground">
                    Estado
                  </th>
                  <th className="pb-2" />
                </tr>
              </thead>
              <tbody>
                {state.invoices.map((invoice) => (
                  <InvoiceRow key={invoice.id} invoice={invoice} />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {confirmCancel && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-xl border border-border bg-card p-6 shadow-lg">
            <h3 className="mb-2 text-lg font-semibold">¿Cancelar la suscripción?</h3>
            <p className="mb-6 text-sm text-muted-foreground">
              Conservas el acceso hasta el{' '}
              {formatDate(subscription?.currentPeriodEnd ?? null)}. Después de esa fecha no se
              renovará y perderás el acceso a la plataforma.
            </p>
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setConfirmCancel(false)}
                disabled={busy === 'cancel'}
                className="rounded-lg border border-border px-4 py-2 text-sm font-medium transition-colors hover:bg-accent disabled:opacity-50"
              >
                Volver
              </button>
              <button
                onClick={cancelSubscription}
                disabled={busy === 'cancel'}
                className="inline-flex items-center gap-2 rounded-lg bg-destructive px-4 py-2 text-sm font-medium text-destructive-foreground transition-colors hover:bg-destructive/90 disabled:opacity-50"
              >
                {busy === 'cancel' && <Loader2 className="h-4 w-4 animate-spin" />}
                Sí, cancelar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
