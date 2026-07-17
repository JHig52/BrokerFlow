"use client";

import Card from "@/components/ui/Card";

interface LotCategory {
  id: string;
  label: string;
  total_count: number;
  available: number;
  reserved: number;
  sold: number;
}

interface Project {
  id: string;
  developer: string;
  name: string;
  location: string | null;
  lot_categories: LotCategory[];
}

export default function ProjectCard({ project, onAddCategory }: { project: Project; onAddCategory: (projectId: string) => void }) {
  return (
    <Card padding="md" radius="lg">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="uppercase" style={{ font: "var(--text-eyebrow)", letterSpacing: "var(--tracking-widest)", color: "var(--ds-text-subtle)" }}>
            {project.developer}
          </p>
          <p className="text-sm font-semibold" style={{ color: "var(--ds-text-heading)" }}>{project.name}</p>
          {project.location && (
            <p className="text-xs mt-0.5" style={{ color: "var(--ds-text-subtle)" }}>{project.location}</p>
          )}
        </div>
        <button
          onClick={() => onAddCategory(project.id)}
          className="shrink-0 text-xs font-semibold px-3 py-1.5 rounded-full"
          style={{ color: "var(--ds-brand)", border: "1px solid var(--ds-brand-medium)" }}
        >
          + Lot type
        </button>
      </div>

      {project.lot_categories.length === 0 ? (
        <p className="text-xs mt-3" style={{ color: "var(--ds-text-subtle)" }}>No lot categories yet.</p>
      ) : (
        <div className="mt-3 space-y-2">
          {project.lot_categories.map((c) => (
            <div key={c.id} className="flex items-center justify-between rounded-lg px-3 py-2" style={{ background: "var(--ds-bg-medium)" }}>
              <span className="text-sm" style={{ color: "var(--ds-text-body)" }}>{c.label}</span>
              <span className="text-xs font-medium" style={{ color: "var(--ds-text-subtle)" }}>
                {c.available} available · {c.reserved} reserved · {c.sold} sold / {c.total_count}
              </span>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}
