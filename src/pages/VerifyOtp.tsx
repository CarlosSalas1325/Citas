import { useState } from 'react';
import { useNavigate } from 'react-router';
import { useAuthStore } from '@/stores/authStore';

export default function VerifyOtpPage() {
  const navigate = useNavigate();
  const { user, devOtpCode, verifyOtp, resendOtp } = useAuthStore();
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [resendMsg, setResendMsg] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    // OTP verifies a phone number, so an account without one has nothing to verify here
    // (a Google account collects its phone at /complete-profile instead).
    if (!user?.phone) return;

    setLoading(true);
    setError('');
    try {
      await verifyOtp(user.phone, code);
      navigate('/dashboard');
    } catch {
      setError('Código incorrecto o expirado');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (!user?.phone) return;
    setResending(true);
    setResendMsg('');
    setError('');
    try {
      await resendOtp(user.phone);
      setResendMsg('Nuevo código enviado');
      setCode('');
    } catch {
      setError('Error al reenviar el código');
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/30">
      <div className="w-full max-w-md rounded-xl border border-border bg-card p-8 shadow-sm">
        <h1 className="mb-2 text-2xl font-bold">Verificar Teléfono</h1>
        <p className="mb-6 text-sm text-muted-foreground">
          Ingresa el código de 6 dígitos enviado a {user?.phone}
        </p>

        {devOtpCode && (
          <div className="mb-4 rounded-lg bg-blue-50 border border-blue-200 p-3 text-sm text-blue-800">
            <span className="font-semibold">Modo desarrollo</span> — Tu código OTP es:{' '}
            <span className="font-mono font-bold text-lg">{devOtpCode}</span>
          </div>
        )}

        {error && (
          <div className="mb-4 rounded-lg bg-destructive/10 p-3 text-sm text-destructive">
            {error}
          </div>
        )}

        {resendMsg && (
          <div className="mb-4 rounded-lg bg-green-50 border border-green-200 p-3 text-sm text-green-700">
            {resendMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-sm font-medium">Código OTP</label>
            <input
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
              maxLength={6}
              placeholder="123456"
              className="w-full rounded-lg border border-input bg-background px-3 py-2 text-center text-2xl tracking-widest outline-none focus:ring-2 focus:ring-ring"
            />
          </div>

          <button
            type="submit"
            disabled={loading || code.length !== 6}
            className="w-full rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50"
          >
            {loading ? 'Verificando...' : 'Verificar'}
          </button>
        </form>

        <button
          type="button"
          onClick={handleResend}
          disabled={resending}
          className="mt-4 w-full text-center text-sm text-primary hover:underline disabled:opacity-50"
        >
          {resending ? 'Reenviando...' : '¿No recibiste el código? Reenviar'}
        </button>
      </div>
    </div>
  );
}
