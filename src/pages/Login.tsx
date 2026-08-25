import { useState } from 'react';
import { useNavigate, Link } from 'react-router';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useAuthStore } from '@/stores/authStore';
import { GoogleSignInButton, BusinessPicker } from '@/components/auth';
import { landingRouteFor } from '@/lib/authRouting';
import type { GoogleBusinessPrompt } from '@/types';

const loginSchema = z.object({
  phone: z.string().min(7, 'Teléfono inválido'),
  password: z.string().min(6, 'Mínimo 6 caracteres'),
});

type LoginForm = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const navigate = useNavigate();
  const login = useAuthStore((s) => s.login);
  const loginWithGoogle = useAuthStore((s) => s.loginWithGoogle);
  const [error, setError] = useState('');
  const [googleBusy, setGoogleBusy] = useState(false);

  // Held while the server asks which business this Google identity belongs to; the same
  // credential is replayed with the chosen business.
  const [pendingGoogle, setPendingGoogle] = useState<{
    credential: string;
    prompt: GoogleBusinessPrompt;
  } | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginForm>({ resolver: zodResolver(loginSchema) });

  const onSubmit = async (data: LoginForm) => {
    try {
      setError('');
      await login(data.phone, data.password);
      navigate(landingRouteFor(useAuthStore.getState().user));
    } catch {
      setError('Credenciales incorrectas');
    }
  };

  const signInWithGoogle = async (credential: string, businessId?: string) => {
    try {
      setError('');
      setGoogleBusy(true);
      const result = await loginWithGoogle(credential, businessId);

      if (result.status === 'needs-business') {
        setPendingGoogle({ credential, prompt: result.prompt });
        return;
      }
      navigate(landingRouteFor(result.user));
    } catch (err) {
      const message =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ??
        'No se pudo iniciar sesión con Google.';
      setError(message);
      setPendingGoogle(null);
    } finally {
      setGoogleBusy(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/30 p-4">
      <div className="w-full max-w-md rounded-xl border border-border bg-card p-8 shadow-sm">
        {error && (
          <div className="mb-4 rounded-lg bg-destructive/10 p-3 text-sm text-destructive">
            {error}
          </div>
        )}

        {pendingGoogle ? (
          <BusinessPicker
            prompt={pendingGoogle.prompt}
            submitting={googleBusy}
            onCancel={() => setPendingGoogle(null)}
            onSelect={(businessId) => signInWithGoogle(pendingGoogle.credential, businessId)}
          />
        ) : (
          <>
            <h1 className="mb-2 text-2xl font-bold">Iniciar Sesión</h1>
            <p className="mb-6 text-sm text-muted-foreground">
              Ingresa tus credenciales para acceder
            </p>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-medium">Teléfono</label>
                <input
                  {...register('phone')}
                  type="tel"
                  placeholder="+58 412 1234567"
                  className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
                />
                {errors.phone && (
                  <p className="mt-1 text-xs text-destructive">{errors.phone.message}</p>
                )}
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium">Contraseña</label>
                <input
                  {...register('password')}
                  type="password"
                  placeholder="••••••••"
                  className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
                />
                {errors.password && (
                  <p className="mt-1 text-xs text-destructive">{errors.password.message}</p>
                )}
              </div>

              <button
                type="submit"
                disabled={isSubmitting || googleBusy}
                className="w-full rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50"
              >
                {isSubmitting ? 'Ingresando...' : 'Iniciar Sesión'}
              </button>
            </form>

            <div className="mt-6">
              <GoogleSignInButton
                disabled={isSubmitting || googleBusy}
                onCredential={(credential) => signInWithGoogle(credential)}
                onError={setError}
              />
            </div>

            <p className="mt-6 text-center text-sm text-muted-foreground">
              ¿Tienes un negocio?{' '}
              <Link to="/register-business" className="font-medium text-primary hover:underline">
                Regístralo gratis
              </Link>
            </p>
            <p className="mt-2 text-center text-sm text-muted-foreground">
              ¿Eres cliente? Usa el enlace o código QR que te proporcionó tu negocio.
            </p>
          </>
        )}
      </div>
    </div>
  );
}
