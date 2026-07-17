"use client";

import { useState } from "react";
import Sheet from "@/components/ui/Sheet";
import { TextField } from "@/components/ui/Field";

interface Props {
  onClose: () => void;
  onProjectAdded: (project: { id: string; developer: string; name: string; location: string | null; lot_categories: never[] }) => void;
}

export default function AddProjectModal({ onClose, onProjectAdded }: Props) {
  const [developer, setDeveloper] = useState("");
  const [name, setName] = useState("");
  const [location, setLocation] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!developer.trim() || !name.trim()) { setError("Developer and project name are required"); return; }
    setLoading(true);
    setError("");
    const res = await fetch("/api/projects", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ developer: developer.trim(), name: name.trim(), location: location.trim() || null }),
    });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      setError(body.error ?? "Couldn't create project");
      setLoading(false);
      return;
    }
    const project = await res.json();
    onProjectAdded({ ...project, lot_categories: [] });
  }

  return (
    <Sheet open onClose={onClose} title="Add Project">
      <form onSubmit={handleSubmit} className="space-y-4 p-4">
        <TextField label="Developer" value={developer} onChange={setDeveloper} />
        <TextField label="Project Name" value={name} onChange={setName} />
        <TextField label="Location" value={location} onChange={setLocation} />
        {error && <p className="text-sm" style={{ color: "var(--ds-danger-text)" }}>{error}</p>}
        <button
          type="submit"
          disabled={loading}
          className="w-full text-white rounded-xl py-3 text-sm font-semibold disabled:opacity-50"
          style={{ background: "var(--ds-brand)" }}
        >
          {loading ? "Adding…" : "Add Project"}
        </button>
      </form>
    </Sheet>
  );
}
