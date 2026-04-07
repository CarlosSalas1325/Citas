import { useNavigate } from 'react-router';

export default function RegisterPage() {
  const navigate = useNavigate();

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/30">
      <div className="w-full max-w-md rounded-xl border border-border bg-card p-8 shadow-sm text-center">
        <h1 className="mb-2 text-2xl font-bold">Registro</h1>
        <p className="mb-6 text-muted-foreground">
          Para registrarte, usa el enlace o código QR que te proporcionó tu negocio.
        </p>
        <button
          type="button"
          onClick={() => navigate('/login')}
          className="rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
        >
          Ir a Iniciar Sesión
        </button>
      </div>
    </div>
  );
}
