import { type Plan, formatPhp } from "@/types/plans";
import { CheckIcon } from "@/components/ui/Icons";

interface Props {
  plan: Plan;
  selected: boolean;
  onSelect: () => void;
}

export default function PlanCard({ plan, selected, onSelect }: Props) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className={`relative text-left rounded-2xl p-6 border-2 transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ds-brand)] ${
        selected
          ? "border-[var(--ds-brand)] bg-[var(--ds-brand-softer)] shadow-md"
          : plan.highlighted
          ? "border-[var(--ds-brand-medium)] bg-white shadow-sm"
          : "border-gray-200 bg-white hover:border-gray-300"
      }`}
    >
      {plan.badge && (
        <span className="absolute top-4 right-4 bg-green-100 text-green-700 text-xs font-bold px-2 py-0.5 rounded-full">
          {plan.badge}
        </span>
      )}
      {plan.highlighted && !plan.badge && (
        <span className="absolute top-4 right-4 bg-[var(--ds-brand-soft)] text-[var(--ds-brand)] text-xs font-bold px-2 py-0.5 rounded-full">
          Popular
        </span>
      )}

      <h2 className="text-lg font-bold text-gray-900">{plan.name}</h2>
      <div className="mt-1 flex items-baseline gap-1">
        <span className="text-3xl font-extrabold text-gray-900">
          {formatPhp(plan.price)}
        </span>
        <span className="text-sm text-gray-400">
          /{plan.interval === "per_deal" ? "deal closed" : plan.interval}
        </span>
      </div>
      <p className="mt-2 text-sm text-gray-500">{plan.description}</p>

      <ul className="mt-4 space-y-2">
        {plan.features.map((f) => (
          <li key={f} className="flex items-start gap-2 text-sm text-gray-600">
            <CheckIcon className="w-4 h-4 text-[var(--ds-brand)] shrink-0 mt-0.5" />
            {f}
          </li>
        ))}
      </ul>

      {selected && (
        <div className="mt-4 flex items-center gap-1.5 text-[var(--ds-brand)] text-sm font-medium">
          <div className="w-2 h-2 rounded-full bg-[var(--ds-brand)]" />
          Selected
        </div>
      )}
    </button>
  );
}
