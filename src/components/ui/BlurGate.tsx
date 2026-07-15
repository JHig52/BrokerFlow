"use client";

interface Props {
  /** Text shown in the clickable banner over the blurred content */
  banner: string;
  /** Called when the banner is clicked */
  onUnlock: () => void;
  children: React.ReactNode;
}

/**
 * Renders children with a soft blur + gradient overlay.
 * A small banner floats at the bottom inviting the user to upgrade.
 * Content is aria-hidden so screen readers skip the unreadable blurred copy.
 */
export default function BlurGate({ banner, onUnlock, children }: Props) {
  return (
    <div className="relative rounded-2xl overflow-hidden">
      {/* Blurred content — not interactive, not announced to assistive tech */}
      <div
        className="blur-[3px] opacity-60 pointer-events-none select-none"
        aria-hidden="true"
      >
        {children}
      </div>

      {/* Gradient veil — fades the bottom half to near-white */}
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-white/40 to-white/95 pointer-events-none" />

      {/* Banner */}
      <div className="absolute bottom-0 left-0 right-0 pb-4 px-4 flex justify-center">
        <button
          onClick={onUnlock}
          className="group flex items-center gap-2 active:scale-[0.98] transition-all rounded-2xl px-5 py-3 pointer-fine:hover:shadow-[var(--shadow-md)] pointer-fine:hover:border-[var(--ds-brand-medium)]"
          style={{ background: "var(--ds-bg)", border: "1px solid var(--ds-border)", boxShadow: "var(--shadow-sm)" }}
        >
          {/* Lock icon */}
          <svg
            className="w-3.5 h-3.5 shrink-0 transition-colors pointer-fine:group-hover:text-[var(--ds-brand-strong)]"
            style={{ color: "var(--ds-brand)" }}
            fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}
          >
            <path strokeLinecap="round" strokeLinejoin="round"
              d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" />
          </svg>
          <span
            className="text-xs font-semibold transition-colors leading-tight pointer-fine:group-hover:text-[var(--ds-brand)]"
            style={{ color: "var(--ds-text-body)" }}
          >
            {banner}
          </span>
        </button>
      </div>
    </div>
  );
}
