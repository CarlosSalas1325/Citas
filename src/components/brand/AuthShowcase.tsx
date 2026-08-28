import { LogoMark } from './Logo';

const FEATURES = ['Rápido y seguro', 'Para todos los negocios', 'Gestión profesional'];

/**
 * Dark brand panel shown alongside the auth forms (login, registro, etc.) on wide screens.
 * Purely decorative — carries no state or logic, so every auth page can drop it in as-is.
 */
export function AuthShowcase() {
  return (
    <div
      // sticky + h-screen: on a tall form the panel would otherwise stretch to match the
      // form column's full height, and justify-center would then center the text within
      // that oversized box — pushing it visually above the middle of the screen. Pinning
      // the panel to the viewport height keeps the text centered on what's actually visible
      // no matter how long the form next to it is.
      className="relative hidden overflow-hidden bg-zinc-950 px-10 py-12 lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-[42%] lg:flex-col lg:justify-center xl:w-[38%]"
      aria-hidden="true"
    >
      {/* Faint grid, matching the brand banner's graph-paper background. */}
      <div
        className="absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage:
            'linear-gradient(to right, white 1px, transparent 1px), linear-gradient(to bottom, white 1px, transparent 1px)',
          backgroundSize: '40px 40px',
        }}
      />
      <div className="absolute inset-y-0 right-10 hidden w-px bg-white/15 xl:block" />

      <div className="relative flex items-center gap-4">
        <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-white">
          <LogoMark className="h-11 w-11" />
        </div>
        <span className="text-3xl font-extrabold tracking-tight text-white">FastDate</span>
      </div>

      <p className="relative mt-6 max-w-xs text-base text-zinc-300">
        Agencia de citas de negocios profesional
      </p>

      <ul className="relative mt-8 flex flex-col gap-2.5 text-sm text-zinc-400">
        {FEATURES.map((feature) => (
          <li key={feature} className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-zinc-500" />
            {feature}
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * Compact header shown in place of AuthShowcase below the lg breakpoint, so the brand is
 * still present without spending half the (narrow) screen on a decorative panel.
 */
export function AuthShowcaseCompact() {
  return (
    <div className="mb-6 flex items-center justify-center gap-2.5 lg:hidden">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white ring-1 ring-border">
        <LogoMark className="h-6 w-6" />
      </div>
      <span className="text-xl font-extrabold tracking-tight">FastDate</span>
    </div>
  );
}
