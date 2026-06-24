"use client";

import { useState, useEffect } from "react";

interface Invite {
  token:      string;
  link:       string;
  expires_at: string;
}

function daysUntil(iso: string) {
  const diff = new Date(iso).getTime() - Date.now();
  return Math.max(0, Math.ceil(diff / 86400000));
}

export default function TeamInviteSection() {
  const [invite,     setInvite]     = useState<Invite | null | undefined>(undefined);
  const [generating, setGenerating] = useState(false);
  const [copied,     setCopied]     = useState(false);
  const [error,      setError]      = useState("");

  useEffect(() => {
    fetch("/api/team/invite")
      .then((r) => r.ok ? r.json() : null)
      .then((d: Invite | null) => setInvite(d))
      .catch(() => setInvite(null));
  }, []);

  async function generate() {
    setGenerating(true);
    setError("");
    try {
      const res = await fetch("/api/team/invite", { method: "POST" });
      const d   = await res.json();
      if (!res.ok) throw new Error(d.error ?? "Failed to generate link");
      setInvite(d as Invite);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setGenerating(false);
    }
  }

  function copyLink() {
    if (!invite) return;
    navigator.clipboard.writeText(invite.link).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  if (invite === undefined) {
    return <div className="h-16 bg-gray-50 rounded-xl animate-pulse" />;
  }

  return (
    <div className="space-y-3">
      {error && (
        <p className="text-xs text-red-600 bg-red-50 rounded-lg px-3 py-2">{error}</p>
      )}

      {invite ? (
        <div className="space-y-3">
          <div className="flex items-stretch gap-2">
            <div className="flex-1 bg-gray-50 border border-gray-200 rounded-lg px-3 py-2.5 min-w-0">
              <p className="text-[10px] text-gray-400 mb-0.5">Invite link</p>
              <p className="text-xs font-mono text-gray-800 truncate">{invite.link}</p>
            </div>
            <button
              onClick={copyLink}
              className={`flex-shrink-0 px-3 rounded-lg border text-xs font-semibold transition-all active:scale-95 ${
                copied
                  ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                  : "bg-white border-gray-200 text-gray-700 hover:bg-gray-50"
              }`}
            >
              {copied ? "Copied" : "Copy"}
            </button>
          </div>
          <p className="text-xs text-gray-400">
            Expires in {daysUntil(invite.expires_at)} day{daysUntil(invite.expires_at) !== 1 ? "s" : ""}
          </p>
          <button
            onClick={generate}
            disabled={generating}
            className="text-xs text-gray-400 hover:text-gray-600 underline underline-offset-2 disabled:opacity-50"
          >
            {generating ? "Regenerating..." : "Regenerate link"}
          </button>
        </div>
      ) : (
        <div className="text-center py-4">
          <p className="text-xs text-gray-500 mb-3">
            Generate a link to invite agents to your team.
          </p>
          <button
            onClick={generate}
            disabled={generating}
            className="inline-flex items-center gap-2 bg-[var(--ds-brand)] text-white text-sm font-semibold px-4 py-2.5 rounded-xl hover:bg-[var(--ds-brand-strong)] active:scale-[0.97] transition-all disabled:opacity-50"
          >
            {generating ? "Generating..." : "Generate Invite Link"}
          </button>
        </div>
      )}
    </div>
  );
}
