import { Building2 } from 'lucide-react';
import type { GoogleBusinessPrompt } from '@/types';

/**
 * Shown after a Google sign-in the server could not attribute to a single business:
 * either the person is new (they pick which business to join) or they already hold
 * accounts in several (they pick which one to enter).
 */
export function BusinessPicker({
  prompt,
  onSelect,
  onCancel,
  submitting,
}: {
  prompt: GoogleBusinessPrompt;
  onSelect: (businessId: string) => void;
  onCancel: () => void;
  submitting: boolean;
}) {
  return (
    <div>
      <h1 className="mb-2 text-2xl font-bold">
        {prompt.isNewUser ? 'Elige tu negocio' : '¿A qué negocio quieres entrar?'}
      </h1>
      <p className="mb-6 text-sm text-muted-foreground">
        {prompt.isNewUser
          ? `Entraste como ${prompt.email}. Selecciona el negocio donde quieres crear tu cuenta.`
          : `Tu cuenta ${prompt.email} está registrada en varios negocios.`}
      </p>

      {prompt.businesses.length === 0 ? (
        <p className="rounded-lg bg-muted p-4 text-sm text-muted-foreground">
          Todavía no hay negocios disponibles. Pídele a tu negocio el enlace o código QR de
          registro.
        </p>
      ) : (
        <div className="space-y-2">
          {prompt.businesses.map((business) => (
            <button
              key={business.id}
              type="button"
              disabled={submitting}
              onClick={() => onSelect(business.id)}
              className="flex w-full items-center gap-3 rounded-lg border border-border px-4 py-3 text-left transition-colors hover:bg-accent disabled:opacity-50"
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                <Building2 className="h-4 w-4 text-primary" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{business.name}</p>
                <p className="text-xs capitalize text-muted-foreground">
                  {business.type.toLowerCase()}
                </p>
              </div>
            </button>
          ))}
        </div>
      )}

      <button
        type="button"
        onClick={onCancel}
        disabled={submitting}
        className="mt-4 w-full rounded-lg border border-border px-4 py-2.5 text-sm font-medium transition-colors hover:bg-accent disabled:opacity-50"
      >
        Cancelar
      </button>
    </div>
  );
}
