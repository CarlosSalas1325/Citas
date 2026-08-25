import { useState } from 'react';
import { useNavigate, Navigate } from 'react-router';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Phone } from 'lucide-react';
import { useAuthStore } from '@/stores/authStore';
import { landingRouteFor } from '@/lib/authRouting';

const schema = z.object({
  phone: z.string().min(7, 'Teléfono inválido'),
});

type Form = z.infer<typeof schema>;

/**
 * Google never gives us a phone number, but the business needs one to reach the client about
 * their appointments — so a Google account collects it here before using the rest of the app.
 */
export default function CompleteProfilePage() {
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const completeProfile = useAuthStore((s) => s.completeProfile);
  const [error, setError] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Form>({ resolver: zodResolver(schema) });

  // Nothing to complete — reached by a stale link or a manual URL.
  if (user && !user.needsProfile) {
    return <Navigate to={landingRouteFor(user)} replace />;
  }

  const onSubmit = async (data: Form) => {
    try {
      setError('');
      await completeProfile(data.phone);
      navigate(landingRouteFor(useAuthStore.getState().user));
    } catch (err) {
      const message =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ??
        'No se pudo guardar el teléfono.';
      setError(message);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/30 p-4">
      <div className="w-full max-w-md rounded-xl border border-border bg-card p-8 shadow-sm">
        <div className="mb-6 flex h-11 w-11 items-center justify-center rounded-lg bg-primary/10">
          <Phone className="h-5 w-5 text-primary" />
        </div>

        <h1 className="mb-2 text-2xl font-bold">Completa tu perfil</h1>
        <p className="mb-6 text-sm text-muted-foreground">
          {user?.name ? `Hola ${user.name}. ` : ''}Necesitamos tu teléfono para poder
          contactarte sobre tus citas.
        </p>

        {error && (
          <div className="mb-4 rounded-lg bg-destructive/10 p-3 text-sm text-destructive">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-sm font-medium">Teléfono</label>
            <input
              {...register('phone')}
              type="tel"
              autoFocus
              placeholder="+58 412 1234567"
              className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
            />
            {errors.phone && (
              <p className="mt-1 text-xs text-destructive">{errors.phone.message}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50"
          >
            {isSubmitting ? 'Guardando...' : 'Continuar'}
          </button>
        </form>
      </div>
    </div>
  );
}
