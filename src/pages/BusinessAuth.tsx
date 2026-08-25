import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useAuthStore } from '@/stores/authStore';
import api from '@/api/client';
import { GoogleSignInButton } from '@/components/auth';
import { landingRouteFor } from '@/lib/authRouting';

interface BusinessInfo {
  id: string;
  name: string;
  type: string;
  slug: string;
}

const loginSchema = z.object({
  phone: z.string().min(7, 'Teléfono inválido'),
  password: z.string().min(6, 'Mínimo 6 caracteres'),
});

const registerSchema = z
  .object({
    name: z.string().min(2, 'Mínimo 2 caracteres'),
    phone: z.string().min(7, 'Teléfono inválido'),
    password: z.string().min(6, 'Mínimo 6 caracteres'),
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: 'Las contraseñas no coinciden',
    path: ['confirmPassword'],
  });

type LoginForm = z.infer<typeof loginSchema>;
type RegisterForm = z.infer<typeof registerSchema>;

export default function BusinessAuthPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const loginFn = useAuthStore((s) => s.login);
  const registerFn = useAuthStore((s) => s.register);
  const loginWithGoogle = useAuthStore((s) => s.loginWithGoogle);

  const [business, setBusiness] = useState<BusinessInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [tab, setTab] = useState<'login' | 'register'>('login');
  const [error, setError] = useState('');
  const [googleBusy, setGoogleBusy] = useState(false);

  useEffect(() => {
    if (!slug) return;
    api
      .get(`/businesses/by-slug/${encodeURIComponent(slug)}`)
      .then((r) => setBusiness(r.data))
      .catch(() => setNotFound(true))
      .finally(() => setLoading(false));
  }, [slug]);

  const loginForm = useForm<LoginForm>({ resolver: zodResolver(loginSchema) });
  const registerForm = useForm<RegisterForm>({ resolver: zodResolver(registerSchema) });

  const onLogin = async (data: LoginForm) => {
    try {
      setError('');
      await loginFn(data.phone, data.password);
      navigate(landingRouteFor(useAuthStore.getState().user));
    } catch {
      setError('Credenciales incorrectas');
    }
  };

  const onRegister = async (data: RegisterForm) => {
    if (!business) return;
    try {
      setError('');
      await registerFn(data.name, data.phone, data.password, business.id);
      navigate('/catalog');
    } catch {
      setError('Error al registrarse. El teléfono ya puede estar en uso.');
    }
  };

  // The business is known from the slug, so Google sign-in resolves in one step here —
  // no business picker, and a first-time user is created directly in this business.
  const onGoogle = async (credential: string) => {
    if (!business) return;
    try {
      setError('');
      setGoogleBusy(true);
      const result = await loginWithGoogle(credential, business.id);
      if (result.status === 'authenticated') {
        navigate(landingRouteFor(result.user));
      }
    } catch (err) {
      const message =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ??
        'No se pudo iniciar sesión con Google.';
      setError(message);
    } finally {
      setGoogleBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-muted/30">
        <p className="text-muted-foreground">Cargando...</p>
      </div>
    );
  }

  if (notFound || !business) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-muted/30">
        <div className="text-center">
          <h1 className="mb-2 text-2xl font-bold">Negocio no encontrado</h1>
          <p className="text-muted-foreground">
            El enlace que usaste no corresponde a ningún negocio registrado.
          </p>
        </div>
      </div>
    );
  }

  const inputCls =
    'w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring';

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/30">
      <div className="w-full max-w-md rounded-xl border border-border bg-card p-8 shadow-sm">
        <div className="mb-6 text-center">
          <h1 className="text-2xl font-bold">{business.name}</h1>
          <p className="text-sm text-muted-foreground capitalize">
            {business.type.toLowerCase()}
          </p>
        </div>

        {/* Tabs */}
        <div className="mb-6 flex rounded-lg border border-border">
          <button
            type="button"
            onClick={() => { setTab('login'); setError(''); }}
            className={`flex-1 rounded-l-lg px-4 py-2 text-sm font-medium transition-colors ${
              tab === 'login'
                ? 'bg-primary text-primary-foreground'
                : 'bg-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            Iniciar Sesión
          </button>
          <button
            type="button"
            onClick={() => { setTab('register'); setError(''); }}
            className={`flex-1 rounded-r-lg px-4 py-2 text-sm font-medium transition-colors ${
              tab === 'register'
                ? 'bg-primary text-primary-foreground'
                : 'bg-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            Registrarse
          </button>
        </div>

        {error && (
          <div className="mb-4 rounded-lg bg-destructive/10 p-3 text-sm text-destructive">
            {error}
          </div>
        )}

        {tab === 'login' ? (
          <form onSubmit={loginForm.handleSubmit(onLogin)} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-sm font-medium">Teléfono</label>
              <input {...loginForm.register('phone')} type="tel" placeholder="+58 412 1234567" className={inputCls} />
              {loginForm.formState.errors.phone && (
                <p className="mt-1 text-xs text-destructive">{loginForm.formState.errors.phone.message}</p>
              )}
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium">Contraseña</label>
              <input {...loginForm.register('password')} type="password" placeholder="••••••••" className={inputCls} />
              {loginForm.formState.errors.password && (
                <p className="mt-1 text-xs text-destructive">{loginForm.formState.errors.password.message}</p>
              )}
            </div>
            <button
              type="submit"
              disabled={loginForm.formState.isSubmitting}
              className="w-full rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50"
            >
              {loginForm.formState.isSubmitting ? 'Ingresando...' : 'Iniciar Sesión'}
            </button>
          </form>
        ) : (
          <form onSubmit={registerForm.handleSubmit(onRegister)} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-sm font-medium">Nombre</label>
              <input {...registerForm.register('name')} placeholder="Tu nombre completo" className={inputCls} />
              {registerForm.formState.errors.name && (
                <p className="mt-1 text-xs text-destructive">{registerForm.formState.errors.name.message}</p>
              )}
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium">Teléfono</label>
              <input {...registerForm.register('phone')} type="tel" placeholder="+58 412 1234567" className={inputCls} />
              {registerForm.formState.errors.phone && (
                <p className="mt-1 text-xs text-destructive">{registerForm.formState.errors.phone.message}</p>
              )}
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium">Contraseña</label>
              <input {...registerForm.register('password')} type="password" placeholder="••••••••" className={inputCls} />
              {registerForm.formState.errors.password && (
                <p className="mt-1 text-xs text-destructive">{registerForm.formState.errors.password.message}</p>
              )}
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium">Confirmar Contraseña</label>
              <input {...registerForm.register('confirmPassword')} type="password" placeholder="••••••••" className={inputCls} />
              {registerForm.formState.errors.confirmPassword && (
                <p className="mt-1 text-xs text-destructive">{registerForm.formState.errors.confirmPassword.message}</p>
              )}
            </div>
            <button
              type="submit"
              disabled={registerForm.formState.isSubmitting}
              className="w-full rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50"
            >
              {registerForm.formState.isSubmitting ? 'Registrando...' : 'Crear Cuenta'}
            </button>
          </form>
        )}

        {/* Same button for both tabs: with Google there is no separate sign-up — the account
            is created on first use. */}
        <div className="mt-6">
          <GoogleSignInButton
            disabled={googleBusy}
            onCredential={onGoogle}
            onError={setError}
          />
        </div>
      </div>
    </div>
  );
}
