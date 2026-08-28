import { useState } from 'react';
import { useNavigate, Link } from 'react-router';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Store, Sparkles } from 'lucide-react';
import apiClient from '@/api/client';
import { useAuthStore } from '@/stores/authStore';
import { AuthLayout } from '@/components/layout';
import { GoogleSignInButton } from '@/components/auth';
import { landingRouteFor } from '@/lib/authRouting';
import { BusinessType } from '@/types';
import type { User } from '@/types';

// The admin credentials are optional in the schema because the Google path supplies them
// instead; which set is required is decided at submit time by `mode`.
const schema = z
  .object({
    name: z.string().min(2, 'Requerido'),
    type: z.nativeEnum(BusinessType),
    phone: z.string().min(7, 'Teléfono inválido'),
    address: z.string().min(3, 'Requerido'),
    adminName: z.string().min(2, 'Requerido'),
    adminPhone: z.string().optional(),
    adminPassword: z.string().optional(),
    confirmPassword: z.string().optional(),
  })
  .refine((d) => !d.adminPassword || d.adminPassword.length >= 6, {
    message: 'Mínimo 6 caracteres',
    path: ['adminPassword'],
  })
  .refine((d) => d.adminPassword === d.confirmPassword, {
    message: 'Las contraseñas no coinciden',
    path: ['confirmPassword'],
  });

type Form = z.infer<typeof schema>;

const TYPE_LABELS: Record<BusinessType, string> = {
  [BusinessType.ODONTOLOGIA]: 'Odontología',
  [BusinessType.MANICURISTA]: 'Manicurista',
  [BusinessType.GENERAL]: 'General',
};

const inputCls =
  'w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring';

/**
 * Public self-serve signup for a business that wants to contract the service.
 *
 * Creates the business, its first ADMIN and a free trial in one request, and the response
 * already carries a session — so the new owner lands inside the app, not on a login form.
 */
export default function RegisterBusinessPage() {
  const navigate = useNavigate();
  const setSession = useAuthStore((s) => s.setSession);
  const [error, setError] = useState('');
  const [googleBusy, setGoogleBusy] = useState(false);

  const {
    register,
    handleSubmit,
    getValues,
    trigger,
    formState: { errors, isSubmitting },
  } = useForm<Form>({
    resolver: zodResolver(schema),
    defaultValues: { type: BusinessType.GENERAL },
  });

  const submitSignup = async (payload: Record<string, unknown>) => {
    const { data } = await apiClient.post('/businesses/signup', payload);
    setSession(data.user as User, data.accessToken, data.refreshToken);
    navigate(landingRouteFor(data.user as User));
  };

  const failed = (err: unknown) => {
    const message =
      (err as { response?: { data?: { message?: string } } })?.response?.data?.message ??
      'No se pudo crear el negocio. Revisa los datos e intenta de nuevo.';
    setError(typeof message === 'string' ? message : 'No se pudo crear el negocio.');
  };

  const onSubmit = async (data: Form) => {
    if (!data.adminPhone || !data.adminPassword) {
      setError('Ingresa el teléfono y la contraseña del administrador, o usa Google.');
      return;
    }
    try {
      setError('');
      await submitSignup({
        name: data.name,
        type: data.type,
        phone: data.phone,
        address: data.address,
        adminName: data.adminName,
        adminPhone: data.adminPhone,
        adminPassword: data.adminPassword,
      });
    } catch (err) {
      failed(err);
    }
  };

  // Google replaces only the admin credentials — the business fields are still required,
  // so validate those before handing off.
  const onGoogle = async (credential: string) => {
    const ok = await trigger(['name', 'type', 'phone', 'address', 'adminName']);
    if (!ok) {
      setError('Completa primero los datos del negocio.');
      return;
    }
    const values = getValues();
    try {
      setError('');
      setGoogleBusy(true);
      await submitSignup({
        name: values.name,
        type: values.type,
        phone: values.phone,
        address: values.address,
        adminName: values.adminName,
        googleCredential: credential,
      });
    } catch (err) {
      failed(err);
    } finally {
      setGoogleBusy(false);
    }
  };

  return (
    <AuthLayout brandSide="right">
      <div className="w-full max-w-lg rounded-xl border border-border bg-card p-8 shadow-sm">
        <div className="mb-6 flex h-11 w-11 items-center justify-center rounded-lg bg-primary/10">
          <Store className="h-5 w-5 text-primary" />
        </div>

        <h1 className="mb-2 text-2xl font-bold">Registra tu negocio</h1>
        <p className="mb-4 text-sm text-muted-foreground">
          Crea tu cuenta y empieza a gestionar tus citas.
        </p>

        <div className="mb-6 flex items-start gap-2 rounded-lg bg-primary/5 p-3 text-sm">
          <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
          <span className="text-muted-foreground">
            <span className="font-medium text-foreground">14 días gratis.</span> Sin tarjeta
            para empezar — te suscribes cuando termine la prueba.
          </span>
        </div>

        {error && (
          <div className="mb-4 rounded-lg bg-destructive/10 p-3 text-sm text-destructive">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Datos del negocio
          </p>

          <div>
            <label className="mb-1.5 block text-sm font-medium">Nombre del negocio</label>
            <input {...register('name')} placeholder="Barbería El Buen Corte" className={inputCls} />
            {errors.name && <p className="mt-1 text-xs text-destructive">{errors.name.message}</p>}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium">Tipo</label>
              <select {...register('type')} className={inputCls}>
                {Object.values(BusinessType).map((t) => (
                  <option key={t} value={t}>
                    {TYPE_LABELS[t]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium">Teléfono del negocio</label>
              <input {...register('phone')} type="tel" placeholder="+58 412 1234567" className={inputCls} />
              {errors.phone && <p className="mt-1 text-xs text-destructive">{errors.phone.message}</p>}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium">Dirección</label>
            <input {...register('address')} placeholder="Av. Principal #123" className={inputCls} />
            {errors.address && <p className="mt-1 text-xs text-destructive">{errors.address.message}</p>}
          </div>

          <p className="pt-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Tu cuenta de administrador
          </p>

          <div>
            <label className="mb-1.5 block text-sm font-medium">Tu nombre</label>
            <input {...register('adminName')} placeholder="Juan Pérez" className={inputCls} />
            {errors.adminName && (
              <p className="mt-1 text-xs text-destructive">{errors.adminName.message}</p>
            )}
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium">Tu teléfono</label>
            <input {...register('adminPhone')} type="tel" placeholder="+58 412 7654321" className={inputCls} />
            {errors.adminPhone && (
              <p className="mt-1 text-xs text-destructive">{errors.adminPhone.message}</p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium">Contraseña</label>
              <input {...register('adminPassword')} type="password" placeholder="••••••••" className={inputCls} />
              {errors.adminPassword && (
                <p className="mt-1 text-xs text-destructive">{errors.adminPassword.message}</p>
              )}
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium">Confirmar</label>
              <input {...register('confirmPassword')} type="password" placeholder="••••••••" className={inputCls} />
              {errors.confirmPassword && (
                <p className="mt-1 text-xs text-destructive">{errors.confirmPassword.message}</p>
              )}
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting || googleBusy}
            className="w-full rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50"
          >
            {isSubmitting ? 'Creando...' : 'Crear negocio'}
          </button>
        </form>

        <div className="mt-6">
          <GoogleSignInButton
            disabled={isSubmitting || googleBusy}
            onCredential={onGoogle}
            onError={setError}
          />
        </div>

        <p className="mt-6 text-center text-sm text-muted-foreground">
          ¿Ya tienes cuenta?{' '}
          <Link to="/login" className="text-primary hover:underline">
            Inicia sesión
          </Link>
        </p>
      </div>
    </AuthLayout>
  );
}
