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
    return <div className="h-16 rounded-xl animate-pulse" style={{ background: "var(--ds-bg-soft)" }} />;
  }

  return (
    <div className="space-y-3">
      {error && (
        <p className="text-xs rounded-lg px-3 py-2" style={{ color: "var(--ds-danger)", background: "var(--ds-danger-bg)" }}>{error}</p>
      )}

      {invite ? (
        <div className="space-y-3">
          <div className="flex items-stretch gap-2">
            <div className="flex-1 rounded-lg px-3 py-2.5 min-w-0" style={{ background: "var(--ds-bg-soft)", border: "1px solid var(--ds-border)" }}>
              <p className="text-[10px] mb-0.5" style={{ color: "var(--ds-text-subtle)" }}>Invite link</p>
              <p className="text-xs font-mono truncate" style={{ color: "var(--ds-text-heading)" }}>{invite.link}</p>
            </div>
            <button
              onClick={copyLink}
              className="flex-shrink-0 px-3 rounded-lg border text-xs font-semibold transition-all active:scale-95 min-h-[44px]"
              style={copied
                ? { background: "var(--ds-success-bg)", borderColor: "var(--ds-success)", color: "var(--ds-success)" }
                : { background: "var(--ds-bg)", borderColor: "var(--ds-border)", color: "var(--ds-text-body)" }}
            >
              {copied ? "Copied" : "Copy"}
            </button>
          </div>
          <p className="text-xs" style={{ color: "var(--ds-text-subtle)" }}>
            Expires in {daysUntil(invite.expires_at)} day{daysUntil(invite.expires_at) !== 1 ? "s" : ""}
          </p>
          <button
            onClick={generate}
            disabled={generating}
            className="text-xs underline underline-offset-2 disabled:opacity-50"
            style={{ color: "var(--ds-text-subtle)" }}
          >
            {generating ? "Regenerating..." : "Regenerate link"}
          </button>
        </div>
      ) : (
        <div className="text-center py-4">
          <p className="text-xs mb-3" style={{ color: "var(--ds-text-subtle)" }}>
            Generate a link to invite agents to your team.
          </p>
          <button
            onClick={generate}
            disabled={generating}
            className="inline-flex items-center gap-2 text-white text-sm font-semibold px-4 py-2.5 rounded-xl active:scale-[0.97] transition-all disabled:opacity-50 min-h-[44px]"
            style={{ background: "var(--ds-brand)" }}
          >
            {generating ? "Generating..." : "Generate Invite Link"}
          </button>
        </div>
      )}
    </div>
  );
}
