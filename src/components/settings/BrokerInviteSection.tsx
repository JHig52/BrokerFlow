"use client";

import { useState, useEffect } from "react";

interface Invite {
  id:         string;
  token:      string;
  link:       string;
  expires_at: string;
  claimed_by: string | null;
  claimed_at: string | null;
}

function daysUntil(iso: string) {
  const diff = new Date(iso).getTime() - Date.now();
  return Math.max(0, Math.ceil(diff / 86400000));
}

export default function BrokerInviteSection() {
  const [invite,    setInvite]    = useState<Invite | null>(null);
  const [loading,   setLoading]   = useState(true);
  const [generating, setGenerating] = useState(false);
  const [revoking,  setRevoking]  = useState(false);
  const [copied,    setCopied]    = useState(false);
  const [error,     setError]     = useState("");

  useEffect(() => {
    fetch("/api/broker/invite")
      .then((r) => r.ok ? r.json() : null)
      .then((data) => { setInvite(data); setLoading(false); })
      .catch(() => { setLoading(false); });
  }, []);

  async function generate() {
    setGenerating(true);
    setError("");
    try {
      const res = await fetch("/api/broker/invite", { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to generate link");
      setInvite(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setGenerating(false);
    }
  }

  async function revoke() {
    setRevoking(true);
    setError("");
    try {
      await fetch("/api/broker/invite", { method: "DELETE" });
      setInvite(null);
    } catch {
      setError("Failed to revoke invite");
    } finally {
      setRevoking(false);
    }
  }

  function copyLink() {
    if (!invite) return;
    navigator.clipboard.writeText(invite.link).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  if (loading) {
    return <div className="h-24 rounded-xl animate-pulse" style={{ background: "var(--ds-bg-soft)" }} />;
  }

  return (
    <div className="space-y-3">
      {error && (
        <p className="text-xs rounded-lg px-3 py-2" style={{ color: "var(--ds-danger)", background: "var(--ds-danger-bg)" }}>{error}</p>
      )}

      {invite ? (
        <div className="space-y-3">
          {/* Link display */}
          <div className="flex items-stretch gap-2">
            <div className="flex-1 rounded-lg px-3 py-2.5 min-w-0" style={{ background: "var(--ds-bg-soft)", border: "1px solid var(--ds-border)" }}>
              <p className="text-xs mb-0.5" style={{ color: "var(--ds-text-subtle)" }}>Shareable link</p>
              <p className="text-xs font-mono truncate" style={{ color: "var(--ds-text-heading)" }}>{invite.link}</p>
            </div>
            <button
              onClick={copyLink}
              className="flex-shrink-0 flex items-center gap-1.5 px-3 rounded-lg border text-xs font-medium transition-all active:scale-95 min-h-[44px]"
              style={copied
                ? { background: "var(--ds-success-bg)", borderColor: "var(--ds-success)", color: "var(--ds-success)" }
                : { background: "var(--ds-bg)", borderColor: "var(--ds-border)", color: "var(--ds-text-body)" }}
            >
              {copied ? (
                <>
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                  Copied
                </>
              ) : (
                <>
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                  </svg>
                  Copy
                </>
              )}
            </button>
          </div>

          {/* Meta row */}
          <div className="flex items-center justify-between text-xs" style={{ color: "var(--ds-text-subtle)" }}>
            <div className="flex items-center gap-3">
              <span>Expires in {daysUntil(invite.expires_at)} days</span>
              {invite.claimed_by && (
                <span className="flex items-center gap-1" style={{ color: "var(--ds-success)" }}>
                  <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                  Claimed by your broker
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              <a
                href={invite.link}
                target="_blank"
                rel="noopener noreferrer"
                style={{ color: "var(--ds-brand)" }}
                className="pointer-fine:hover:underline min-h-[44px] flex items-center"
              >
                Preview ↗
              </a>
              <span style={{ color: "var(--ds-border-medium)" }}>·</span>
              <button
                onClick={revoke}
                disabled={revoking}
                className="disabled:opacity-50 min-h-[44px] flex items-center"
                style={{ color: "var(--ds-danger)" }}
              >
                {revoking ? "Revoking…" : "Revoke"}
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="text-center py-4">
          <p className="text-xs mb-3" style={{ color: "var(--ds-text-subtle)" }}>
            No active invite link. Generate one to share your pipeline with your broker.
          </p>
          <button
            onClick={generate}
            disabled={generating}
            className="inline-flex items-center gap-2 text-white text-sm font-medium px-4 py-2.5 rounded-xl active:scale-95 transition-all disabled:opacity-50 min-h-[44px]"
            style={{ background: "var(--ds-brand)" }}
          >
            {generating ? (
              <>
                <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                Generating…
              </>
            ) : (
              <>
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
                </svg>
                Generate Invite Link
              </>
            )}
          </button>
        </div>
      )}

      {/* Regenerate button (when invite already exists) */}
      {invite && (
        <div className="pt-1">
          <button
            onClick={generate}
            disabled={generating}
            className="text-xs underline underline-offset-2 disabled:opacity-50"
            style={{ color: "var(--ds-text-subtle)" }}
          >
            {generating ? "Regenerating…" : "Revoke & regenerate"}
          </button>
          <span className="text-xs ml-1" style={{ color: "var(--ds-text-subtle)" }}>(resets the 30-day timer, old link stops working)</span>
        </div>
      )}
    </div>
  );
}
