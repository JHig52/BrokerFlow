"use client";

import { useState, useEffect, useCallback } from "react";
import PageHeader from "@/components/ui/PageHeader";
import Card from "@/components/ui/Card";
import SearchInput from "@/components/ui/SearchInput";
import Skeleton from "@/components/ui/Skeleton";
import ProjectCard from "@/components/inventory/ProjectCard";
import AddProjectModal from "@/components/inventory/AddProjectModal";
import AddInventoryModal, { type LotCategory } from "@/components/inventory/AddInventoryModal";

interface Project {
  id: string;
  developer: string;
  name: string;
  location: string | null;
  lot_categories: LotCategory[];
}

export default function InventoryPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [search, setSearch] = useState("");
  const [showAddProject, setShowAddProject] = useState(false);
  const [addCategoryProjectId, setAddCategoryProjectId] = useState<string | null>(null);

  const [reloadToken, setReloadToken] = useState(0);

  // Fetch-on-mount, re-run when Retry bumps reloadToken.
  //
  // Written as a promise chain rather than an async function called from the
  // effect body: every state update then lands in a .then/.catch/.finally
  // continuation instead of synchronously inside the effect, which is what
  // react-hooks/set-state-in-effect is guarding against.
  //
  // The `cancelled` flag is not cosmetic — without it a slow response that
  // resolves after unmount (or after a second Retry) sets state on a dead
  // component and can clobber a newer result.
  useEffect(() => {
    let cancelled = false;

    fetch("/api/projects")
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error(`HTTP ${res.status}`))))
      .then((data: Project[]) => {
        if (cancelled) return;
        setProjects(data);
        setError(false);
      })
      .catch(() => {
        if (!cancelled) setError(true);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => { cancelled = true; };
  }, [reloadToken]);

  const retry = useCallback(() => {
    setLoading(true);
    setReloadToken((n) => n + 1);
  }, []);

  const query = search.trim().toLowerCase();
  const filtered = query
    ? projects.filter(
        (p) =>
          p.developer.toLowerCase().includes(query) ||
          p.name.toLowerCase().includes(query) ||
          p.lot_categories.some((c) => c.label.toLowerCase().includes(query))
      )
    : projects;

  return (
    <div className="min-h-screen" style={{ background: "var(--ds-bg-soft)" }}>
      <PageHeader
        title="Inventory"
        action={
          <button
            onClick={() => setShowAddProject(true)}
            className="text-sm font-semibold px-4 py-2 rounded-full text-white"
            style={{ background: "var(--ds-brand)" }}
          >
            + Add Project
          </button>
        }
      >
        <p className="text-xs mt-1" style={{ color: "var(--ds-text-subtle)" }}>
          {projects.length} project{projects.length !== 1 ? "s" : ""}
        </p>
      </PageHeader>

      <div className="max-w-2xl mx-auto px-5 py-5 space-y-4">
        <SearchInput value={search} onChange={setSearch} placeholder="Search project, developer, lot type…" ariaLabel="Search inventory" />

        {loading ? (
          <div className="space-y-3">
            <Skeleton className="h-24 rounded-2xl" />
            <Skeleton className="h-24 rounded-2xl" />
          </div>
        ) : error ? (
          <Card radius="lg" className="p-8 text-center">
            <p className="text-sm mb-3" style={{ color: "var(--ds-danger-text)" }}>
              Failed to load inventory. Check your connection and try again.
            </p>
            <button
              onClick={retry}
              className="text-sm font-semibold px-4 py-2 rounded-full text-white"
              style={{ background: "var(--ds-brand)" }}
            >
              Retry
            </button>
          </Card>
        ) : filtered.length === 0 ? (
          <p className="text-sm text-center py-10" style={{ color: "var(--ds-text-subtle)" }}>
            {projects.length === 0 ? "No projects yet. Add your first one." : "No projects match your search."}
          </p>
        ) : (
          <div className="space-y-3">
            {filtered.map((project) => (
              <ProjectCard key={project.id} project={project} onAddCategory={setAddCategoryProjectId} />
            ))}
          </div>
        )}
      </div>

      {showAddProject && (
        <AddProjectModal
          onClose={() => setShowAddProject(false)}
          onProjectAdded={(project) => {
            setProjects((prev) => [{ ...project, lot_categories: [] }, ...prev]);
            setShowAddProject(false);
          }}
        />
      )}

      {addCategoryProjectId && (
        <AddInventoryModal
          projectId={addCategoryProjectId}
          onClose={() => setAddCategoryProjectId(null)}
          onAdded={(category) => {
            setProjects((prev) =>
              prev.map((p) =>
                p.id === addCategoryProjectId ? { ...p, lot_categories: [...p.lot_categories, category] } : p
              )
            );
            setAddCategoryProjectId(null);
          }}
        />
      )}
    </div>
  );
}
