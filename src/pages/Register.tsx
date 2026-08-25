import { Link, useNavigate } from 'react-router';
import { Store, User } from 'lucide-react';

/**
 * Generic /register: there are two different things "registering" can mean here, so instead
 * of guessing, send each audience to the flow that actually works for them.
 */
export default function RegisterPage() {
  const navigate = useNavigate();

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/30 p-4">
      <div className="w-full max-w-md rounded-xl border border-border bg-card p-8 shadow-sm">
        <h1 className="mb-2 text-2xl font-bold">Crear cuenta</h1>
        <p className="mb-6 text-sm text-muted-foreground">¿Qué quieres hacer?</p>

        <div className="space-y-3">
          <Link
            to="/register-business"
            className="flex items-start gap-3 rounded-lg border border-border p-4 transition-colors hover:bg-accent"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10">
              <Store className="h-4 w-4 text-primary" />
            </div>
            <div>
              <p className="text-sm font-medium">Registrar mi negocio</p>
              <p className="text-xs text-muted-foreground">
                Gestiona tus citas, servicios y clientes. 14 días gratis.
              </p>
            </div>
          </Link>

          <div className="flex items-start gap-3 rounded-lg border border-border p-4">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-muted">
              <User className="h-4 w-4 text-muted-foreground" />
            </div>
            <div>
              <p className="text-sm font-medium">Soy cliente de un negocio</p>
              <p className="text-xs text-muted-foreground">
                Usa el enlace o código QR que te dio tu negocio para registrarte con ellos.
              </p>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => navigate('/login')}
          className="mt-6 w-full rounded-lg border border-border px-4 py-2.5 text-sm font-medium transition-colors hover:bg-accent"
        >
          Ya tengo cuenta
        </button>
      </div>
    </div>
  );
}
