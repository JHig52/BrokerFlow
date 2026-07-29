"use client";

import { useState, useEffect, useMemo } from "react";
import { TextField } from "@/components/ui/Field";
import { Switch } from "@/components/ui/Switch";
import { useToast } from "@/components/ui/ToastProvider";
import { computeCommission } from "./commission";

function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n));
}

interface Props {
  defaultUnitPrice: number;
  developer?: string;
}

interface DevPreset {
  developer: string;
  devRate: number;
  cwtRate: number;
}

function phpFmt(n: number) {
  return "₱" + Math.round(n).toLocaleString("en-PH");
}

function loadPresets(): DevPreset[] {
  try { return JSON.parse(localStorage.getItem("bf_dev_presets") ?? "[]"); } catch { return []; }
}
function savePresets(presets: DevPreset[]) {
  try { localStorage.setItem("bf_dev_presets", JSON.stringify(presets)); } catch {}
}

function exportCommission({
  unitPrice, devRate, coBrokerSplit, vatLiable, cwtEnabled, cwtRate,
  grossCommission, coBrokerShare, cwtDeduction, vatDeduction, agentNet, totalDeductions,
}: {
  unitPrice: number; devRate: number; coBrokerSplit: number; vatLiable: boolean;
  cwtEnabled: boolean; cwtRate: number;
  grossCommission: number; coBrokerShare: number; cwtDeduction: number;
  vatDeduction: number; agentNet: number; totalDeductions: number;
}) {
  const fmt = (n: number) => "₱" + Math.round(n).toLocaleString("en-PH");
  const effRate = grossCommission > 0 ? Math.round((totalDeductions / grossCommission) * 100) : 0;
  const html = `<!DOCTYPE html><html><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Commission Summary</title>
<style>
  body{font-family:-apple-system,system-ui,sans-serif;padding:32px;max-width:480px;margin:0 auto;color:#111}
  h1{font-size:22px;font-weight:800;margin:0 0 4px}
  .sub{font-size:13px;color:#888;margin:0 0 28px}
  .section{margin-bottom:20px}
  .lbl{font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.1em;color:#aaa;margin-bottom:8px}
  .row{display:flex;justify-content:space-between;padding:7px 0;border-bottom:1px solid #f0f0f0;font-size:14px}
  .muted{color:#aaa}
  .total{border:none;padding-top:14px;font-size:20px;font-weight:800;color:#1d4ed8}
  .note{font-size:11px;color:#aaa;margin-top:24px;border-top:1px solid #eee;padding-top:12px}
  @media print{body{padding:16px}}
</style></head><body>
<h1>Commission Summary</h1>
<p class="sub">BrokerFlow · Private &amp; confidential</p>
<div class="section">
  <div class="lbl">Inputs</div>
  <div class="row"><span>Unit Price</span><span>${fmt(unitPrice)}</span></div>
  <div class="row"><span>Developer Rate</span><span>${devRate}%</span></div>
  ${coBrokerSplit > 0 ? `<div class="row"><span>Co-Broker Split</span><span>${coBrokerSplit}%</span></div>` : ""}
  ${cwtEnabled ? `<div class="row"><span>CWT Rate</span><span>${cwtRate}%</span></div>` : ""}
  <div class="row"><span>VAT Registered</span><span>${vatLiable ? "Yes" : "No"}</span></div>
</div>
<div class="section">
  <div class="lbl">Breakdown</div>
  <div class="row"><span>Gross Commission</span><span>${fmt(grossCommission)}</span></div>
  ${coBrokerSplit > 0 ? `<div class="row"><span class="muted">Co-Broker Share (${coBrokerSplit}%)</span><span class="muted">−${fmt(coBrokerShare)}</span></div>` : ""}
  ${cwtEnabled ? `<div class="row"><span class="muted">BIR CWT (${cwtRate}%), creditable</span><span class="muted">−${fmt(cwtDeduction)}</span></div>` : ""}
  ${vatLiable ? `<div class="row"><span class="muted">VAT (12%)</span><span class="muted">−${fmt(vatDeduction)}</span></div>` : ""}
  <div class="row"><span class="muted">Total deductions</span><span class="muted">−${fmt(totalDeductions)} (${effRate}%)</span></div>
  <div class="row total"><span>Your Take-Home</span><span>${fmt(agentNet)}</span></div>
</div>
${cwtEnabled ? `<p class="note">CWT is creditable against your annual income tax. Keep the BIR Form 2307 from your developer as proof.</p>` : ""}
</body></html>`;
  const url = URL.createObjectURL(new Blob([html], { type: "text/html" }));
  return window.open(url, "_blank");
}

export default function CommissionCalc({ defaultUnitPrice, developer }: Props) {
  const [unitPrice, setUnitPrice]         = useState(defaultUnitPrice);
  const [devRate, setDevRate]             = useState(5);
  const [coBrokerSplit, setCoBrokerSplit] = useState(0);
  const [vatLiable, setVatLiable]         = useState(false);
  const [cwtEnabled, setCwtEnabled]       = useState(false);
  const [cwtRate, setCwtRate]             = useState(10);   // BIR default for brokers
  const [presets, setPresets]             = useState<DevPreset[]>(loadPresets);
  const [showPresets, setShowPresets]     = useState(false);
  const [presetName, setPresetName]       = useState(developer ?? "");
  const { toast } = useToast();

  // Auto-apply preset if developer matches
  useEffect(() => {
    if (!developer) return;
    const match = loadPresets().find((p) => p.developer.toLowerCase() === developer.toLowerCase());
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (match) { setDevRate(match.devRate); setCwtRate(match.cwtRate); }
  }, [developer]);

  // Calculation order: gross → co-broker → CWT → VAT (src/components/deals/commission.ts).
  // Memoized so typing in unrelated fields (presets, etc.) doesn't re-run the chain.
  // `agentGross` (gross minus co-broker share) is deliberately not destructured
  // here: it is an intermediate inside computeCommission — the base for both the
  // CWT and VAT deductions — and this panel shows gross, each deduction, and net
  // rather than that midpoint. The chain is complete; nothing is dropped.
  const {
    grossCommission, coBrokerShare,
    cwtDeduction, vatDeduction, agentNet, totalDeductions, effRate,
  } = useMemo(
    () => computeCommission({ unitPrice, devRate, coBrokerSplit, cwtEnabled, cwtRate, vatLiable }),
    [unitPrice, devRate, coBrokerSplit, cwtEnabled, cwtRate, vatLiable]
  );

  function applyPreset(p: DevPreset) {
    setDevRate(p.devRate);
    setCwtRate(p.cwtRate);
    if (p.cwtRate > 0) setCwtEnabled(true);
    setShowPresets(false);
  }

  function savePreset() {
    if (!presetName.trim()) return;
    const updated = [
      { developer: presetName.trim(), devRate, cwtRate },
      ...presets.filter((p) => p.developer.toLowerCase() !== presetName.trim().toLowerCase()),
    ].slice(0, 20);
    setPresets(updated);
    savePresets(updated);
    setShowPresets(false);
  }

  function deletePreset(name: string) {
    const updated = presets.filter((p) => p.developer !== name);
    setPresets(updated);
    savePresets(updated);
  }

  return (
    <div className="rounded-2xl border p-5" style={{ background: "var(--ds-bg)", borderColor: "var(--ds-border)" }}>
      <div className="flex items-center justify-between mb-3">
        <h2 className="uppercase" style={{ font: "var(--text-eyebrow)", letterSpacing: "var(--tracking-widest)", color: "var(--ds-text-subtle)" }}>Commission Calculator</h2>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowPresets((v) => !v)}
            className="flex items-center gap-1 text-xs font-medium active:scale-95 transition-transform pointer-fine:hover:text-[var(--ds-text-body)]"
            style={{ color: "var(--ds-text-subtle)", minHeight: "var(--touch-target-min)" }}
            title="Developer presets"
          >
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" />
            </svg>
            Presets
          </button>
          <button
            onClick={() => {
              const win = exportCommission({ unitPrice, devRate, coBrokerSplit, vatLiable, cwtEnabled, cwtRate, grossCommission, coBrokerShare, cwtDeduction, vatDeduction, agentNet, totalDeductions });
              if (!win) {
                toast({
                  message: "Pop-up blocked. Allow pop-ups for BrokerFlow to export the summary.",
                  variant: "error",
                });
              }
            }}
            className="flex items-center gap-1 text-xs font-medium active:scale-95 transition-transform"
            style={{ color: "var(--ds-brand)", minHeight: "var(--touch-target-min)" }}
          >
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
            Export
          </button>
        </div>
      </div>
      <p className="text-xs mb-5" style={{ color: "var(--ds-text-subtle)" }}>Numbers stay on your device unless you export.</p>

      {/* Presets panel */}
      {showPresets && (
        <div className="mb-5 rounded-xl p-4 space-y-3" style={{ background: "var(--ds-bg-soft)" }}>
          <p className="text-xs font-semibold" style={{ color: "var(--ds-text-subtle)" }}>Developer Presets</p>
          {presets.length > 0 && (
            <ul className="space-y-1.5">
              {presets.map((p) => (
                <li key={p.developer} className="flex items-center gap-2">
                  <button
                    onClick={() => applyPreset(p)}
                    className="flex-1 text-left text-sm transition-colors pointer-fine:hover:text-[var(--ds-brand)]"
                    style={{ color: "var(--ds-text-body)" }}
                  >
                    {p.developer}
                    <span className="ml-2 text-xs" style={{ color: "var(--ds-text-subtle)" }}>{p.devRate}% rate · {p.cwtRate}% CWT</span>
                  </button>
                  <button
                    onClick={() => deletePreset(p.developer)}
                    aria-label={`Delete ${p.developer} preset`}
                    className="min-w-[44px] min-h-[44px] flex items-center justify-center transition-colors pointer-fine:hover:text-[var(--ds-danger-text)]"
                    style={{ color: "var(--ds-text-subtle)" }}
                  >
                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </li>
              ))}
            </ul>
          )}
          <div className="flex gap-2 pt-1">
            <input
              type="text"
              value={presetName}
              onChange={(e) => setPresetName(e.target.value)}
              placeholder="Developer name"
              className="flex-1 text-sm rounded-lg px-2.5 focus:outline-none"
              style={{ border: "1px solid var(--ds-field-border)", background: "var(--ds-bg)", color: "var(--ds-text-heading)", minHeight: "var(--ds-field-min-h)" }}
            />
            <button
              onClick={savePreset}
              className="text-xs font-semibold px-3 rounded-lg active:scale-95 transition-all pointer-fine:hover:bg-[var(--ds-brand-soft)] shrink-0"
              style={{ color: "var(--ds-brand)", background: "var(--ds-brand-softer)", minHeight: "var(--ds-field-min-h)" }}
            >
              Save current
            </button>
          </div>
          <p className="text-[11px]" style={{ color: "var(--ds-text-subtle)" }}>Saves current rate + CWT for this developer. Stored locally, never synced.</p>
        </div>
      )}

      <div className="space-y-4">
        {/* Unit price */}
        <TextField
          label="Unit Price (₱)"
          prefix="₱"
          money
          value={unitPrice === 0 ? "" : String(unitPrice)}
          onChange={(v) => {
            const raw = parseFloat(v);
            setUnitPrice(isNaN(raw) ? 0 : raw);
          }}
          placeholder="0"
        />

        <div className="grid grid-cols-2 gap-3">
          <TextField
            label="Dev Rate (%)"
            suffix="%"
            inputMode="decimal"
            value={String(devRate)}
            onChange={(v) => {
              if (v === "") { setDevRate(0); return; }
              const parsed = parseFloat(v);
              if (!isNaN(parsed)) setDevRate(clamp(parsed, 0, 20));
            }}
          />
          <TextField
            label="Co-Broker Split (%)"
            suffix="%"
            inputMode="numeric"
            value={String(coBrokerSplit)}
            onChange={(v) => {
              if (v === "") { setCoBrokerSplit(0); return; }
              const parsed = parseInt(v, 10);
              if (!isNaN(parsed)) setCoBrokerSplit(clamp(parsed, 0, 100));
            }}
          />
        </div>

        {/* CWT toggle */}
        <Switch
          on={cwtEnabled}
          onToggle={() => setCwtEnabled((v) => !v)}
          label="Developer withholds BIR CWT"
        />
        {cwtEnabled && (
          <div className="pl-[52px]">
            <div className="w-28">
              <TextField label="CWT Rate (%)" suffix="%" inputMode="decimal" value={String(cwtRate)} onChange={(v) => {
                if (v === "") { setCwtRate(0); return; }
                const parsed = parseFloat(v);
                if (!isNaN(parsed)) setCwtRate(clamp(parsed, 0, 30));
              }} />
            </div>
            <p className="text-xs mt-1" style={{ color: "var(--ds-text-subtle)" }}>Default 10% for brokers, 5% for some developers</p>
            <p className="text-[11px] mt-1" style={{ color: "var(--ds-text-subtle)" }}>Creditable vs. your annual income tax. Get Form 2307 from developer.</p>
          </div>
        )}

        {/* VAT toggle */}
        <Switch
          on={vatLiable}
          onToggle={() => setVatLiable((v) => !v)}
          label="I am VAT-registered (12% VAT)"
        />
      </div>

      {/* Results */}
      <div className="mt-5 rounded-xl p-4 space-y-2.5" style={{ background: "var(--ds-bg-soft)" }}>
        <ResultRow label="Gross Commission" value={phpFmt(grossCommission)} />
        {coBrokerSplit > 0 && (
          <ResultRow label={`Co-Broker Share (${coBrokerSplit}%)`} value={`− ${phpFmt(coBrokerShare)}`} muted />
        )}
        {cwtEnabled && (
          <ResultRow label={`BIR CWT (${cwtRate}%), creditable`} value={`− ${phpFmt(cwtDeduction)}`} muted />
        )}
        {vatLiable && (
          <ResultRow label="VAT (12%)" value={`− ${phpFmt(vatDeduction)}`} muted />
        )}
        {totalDeductions > 0 && (
          <div className="text-right">
            <span className="text-[11px]" style={{ color: "var(--ds-text-subtle)" }}>{effRate}% effective deduction rate</span>
          </div>
        )}
        <div className="h-px my-1" style={{ background: "var(--ds-border)" }} />
        <div className="flex items-center justify-between pt-1">
          <span className="uppercase" style={{ font: "var(--text-eyebrow)", letterSpacing: "var(--tracking-widest)", color: "var(--ds-text-subtle)" }}>Your Take-Home</span>
          <span
            className="tnums"
            style={{ font: "var(--text-metric-lg)", fontFamily: "var(--font-mono)", color: "var(--ds-brand)" }}
          >
            {phpFmt(agentNet)}
          </span>
        </div>
      </div>
    </div>
  );
}

function ResultRow({ label, value, muted }: {
  label: string; value: string; muted?: boolean;
}) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-sm" style={{ color: muted ? "var(--ds-text-subtle)" : "var(--ds-text-body)" }}>{label}</span>
      <span
        className="tnums font-semibold"
        style={{ color: muted ? "var(--ds-text-subtle)" : "var(--ds-text-heading)", fontSize: muted ? "0.875rem" : undefined }}
      >
        {value}
      </span>
    </div>
  );
}
