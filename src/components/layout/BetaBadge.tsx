export default function BetaBadge() {
  if (process.env.NEXT_PUBLIC_FREE_BETA_MODE !== "true") return null;

  return (
    <div
      className="flex items-center justify-center py-1.5 text-xs font-semibold"
      style={{ background: "var(--ds-info-bg)", color: "var(--ds-info)" }}
    >
      Beta · Free access · Pricing comes later
    </div>
  );
}
