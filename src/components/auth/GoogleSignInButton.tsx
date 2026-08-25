import { GoogleLogin } from '@react-oauth/google';
import { GOOGLE_CLIENT_ID } from '@/lib/authRouting';

/**
 * Renders Google's own sign-in button. Google requires its official widget — a custom button
 * cannot mint the ID token — so styling is limited to the options it exposes.
 *
 * Returns nothing when VITE_GOOGLE_CLIENT_ID is unset, so the app still works with
 * phone + password alone before the Google credentials are configured.
 */
export function GoogleSignInButton({
  onCredential,
  onError,
  disabled,
}: {
  onCredential: (credential: string) => void;
  onError: (message: string) => void;
  disabled?: boolean;
}) {
  if (!GOOGLE_CLIENT_ID) return null;

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3">
        <span className="h-px flex-1 bg-border" />
        <span className="text-xs text-muted-foreground">o continúa con</span>
        <span className="h-px flex-1 bg-border" />
      </div>

      {/* The widget renders in an iframe and ignores pointer-events from a parent wrapper,
          so a submit in flight is conveyed by dimming plus an overlay that swallows clicks. */}
      <div className="relative flex justify-center">
        {disabled && <div className="absolute inset-0 z-10 cursor-not-allowed" />}
        <div className={disabled ? 'opacity-50' : undefined}>
          <GoogleLogin
            onSuccess={(response) => {
              if (!response.credential) {
                onError('Google no devolvió credenciales. Intenta de nuevo.');
                return;
              }
              onCredential(response.credential);
            }}
            onError={() => onError('No se pudo iniciar sesión con Google.')}
            text="continue_with"
            shape="rectangular"
            width="320"
          />
        </div>
      </div>
    </div>
  );
}
