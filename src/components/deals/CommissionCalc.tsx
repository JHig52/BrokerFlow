"use client";

import { useState, useEffect, useMemo } from "react";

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
  window.open(url, "_blank");
}

function Toggle({ on, onToggle, label }: { on: boolean; onToggle: () => void; label: string }) {
  return (
    <label className="flex items-center gap-3 cursor-pointer">
      <div
        role="switch"
        aria-checked={on}
        onClick={onToggle}
        className={`relative w-10 rounded-full transition-colors shrink-0 ${on ? "bg-[var(--ds-brand)]" : "bg-gray-200"}`}
        style={{ height: "22px" }}
      >
        <span className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${on ? "translate-x-[18px]" : ""}`} />
      </div>
      <span className="text-sm text-gray-700">{label}</span>
    </label>
  );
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

  // Auto-apply preset if developer matches
  useEffect(() => {
    if (!developer) return;
    const match = loadPresets().find((p) => p.developer.toLowerCase() === developer.toLowerCase());
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (match) { setDevRate(match.devRate); setCwtRate(match.cwtRate); }
  }, [developer]);

  // Calculation order: gross → co-broker → CWT → VAT.
  // Memoized so typing in unrelated fields (presets, etc.) doesn't re-run the chain.
  const {
    grossCommission, coBrokerShare, agentGross,
    cwtDeduction, vatDeduction, agentNet, totalDeductions, effRate,
  } = useMemo(() => {
    const grossCommission = unitPrice * (devRate / 100);
    const coBrokerShare   = grossCommission * (coBrokerSplit / 100);
    const agentGross      = grossCommission - coBrokerShare;
    const cwtDeduction    = cwtEnabled ? agentGross * (cwtRate / 100) : 0;
    const afterCwt        = agentGross - cwtDeduction;
    const vatDeduction    = vatLiable ? afterCwt * (0.12 / 1.12) : 0;
    const agentNet        = afterCwt - vatDeduction;
    const totalDeductions = coBrokerShare + cwtDeduction + vatDeduction;
    const effRate         = grossCommission > 0 ? Math.round((totalDeductions / grossCommission) * 100) : 0;
    return { grossCommission, coBrokerShare, agentGross, cwtDeduction, vatDeduction, agentNet, totalDeductions, effRate };
  }, [unitPrice, devRate, coBrokerSplit, cwtEnabled, cwtRate, vatLiable]);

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
    <div className="bg-white rounded-2xl border border-gray-200 p-5">
      <div className="flex items-center justify-between mb-1">
        <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-wide">Commission Calculator</h2>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowPresets((v) => !v)}
            className="flex items-center gap-1 text-xs text-gray-400 font-medium hover:text-gray-600 active:scale-95 transition-transform"
            title="Developer presets"
          >
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" />
            </svg>
            Presets
          </button>
          <button
            onClick={() => exportCommission({ unitPrice, devRate, coBrokerSplit, vatLiable, cwtEnabled, cwtRate, grossCommission, coBrokerShare, cwtDeduction, vatDeduction, agentNet, totalDeductions })}
            className="flex items-center gap-1 text-xs text-[var(--ds-brand)] font-medium active:scale-95 transition-transform"
          >
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
            Export
          </button>
        </div>
      </div>
      <p className="text-xs text-gray-400 mb-5">Numbers stay on your device unless you export.</p>

      {/* Presets panel */}
      {showPresets && (
        <div className="mb-5 bg-gray-50 rounded-xl p-4 space-y-3">
          <p className="text-xs font-semibold text-gray-500">Developer Presets</p>
          {presets.length > 0 && (
            <ul className="space-y-1.5">
              {presets.map((p) => (
                <li key={p.developer} className="flex items-center gap-2">
                  <button
                    onClick={() => applyPreset(p)}
                    className="flex-1 text-left text-sm text-gray-700 hover:text-[var(--ds-brand)] transition-colors"
                  >
                    {p.developer}
                    <span className="ml-2 text-xs text-gray-400">{p.devRate}% rate · {p.cwtRate}% CWT</span>
                  </button>
                  <button onClick={() => deletePreset(p.developer)} className="text-gray-300 hover:text-red-400 transition-colors">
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
              className="flex-1 text-sm border border-gray-200 rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-[var(--ds-brand)] bg-white"
            />
            <button
              onClick={savePreset}
              className="text-xs font-semibold text-[var(--ds-brand)] bg-[var(--ds-brand-softer)] px-3 py-1.5 rounded-lg hover:bg-[var(--ds-brand-soft)] active:scale-95 transition-all"
            >
              Save current
            </button>
          </div>
          <p className="text-[11px] text-gray-400">Saves current rate + CWT for this developer. Stored locally, never synced.</p>
        </div>
      )}

      <div className="space-y-4">
        {/* Unit price */}
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">Unit Price (₱)</label>
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">₱</span>
            <input
              type="text"
              inputMode="numeric"
              value={unitPrice === 0 ? "" : unitPrice.toLocaleString("en-PH")}
              onChange={(e) => {
                const raw = parseFloat(e.target.value.replace(/,/g, ""));
                setUnitPrice(isNaN(raw) ? 0 : raw);
              }}
              placeholder="0"
              className="w-full border border-gray-200 rounded-xl pl-7 pr-3 py-2.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-[var(--ds-brand)] focus:border-transparent"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Dev Rate (%)</label>
            <div className="relative">
              <input
                type="text"
                inputMode="decimal"
                value={devRate}
                onChange={(e) => {
                  const v = parseFloat(e.target.value);
                  if (!isNaN(v) && v >= 0 && v <= 20) setDevRate(v);
                  else if (e.target.value === "") setDevRate(0);
                }}
                className="w-full border border-gray-200 rounded-xl px-3 py-2.5 pr-8 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-[var(--ds-brand)] focus:border-transparent"
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">%</span>
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Co-Broker Split (%)</label>
            <div className="relative">
              <input
                type="text"
                inputMode="numeric"
                value={coBrokerSplit}
                onChange={(e) => {
                  const v = parseInt(e.target.value, 10);
                  if (!isNaN(v) && v >= 0 && v <= 100) setCoBrokerSplit(v);
                  else if (e.target.value === "") setCoBrokerSplit(0);
                }}
                className="w-full border border-gray-200 rounded-xl px-3 py-2.5 pr-8 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-[var(--ds-brand)] focus:border-transparent"
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">%</span>
            </div>
          </div>
        </div>

        {/* CWT toggle */}
        <Toggle
          on={cwtEnabled}
          onToggle={() => setCwtEnabled((v) => !v)}
          label="Developer withholds BIR CWT"
        />
        {cwtEnabled && (
          <div className="pl-[52px]">
            <label className="block text-xs font-medium text-gray-600 mb-1">CWT Rate (%)</label>
            <div className="flex items-center gap-2">
              <div className="relative w-28">
                <input
                  type="text"
                  inputMode="decimal"
                  value={cwtRate}
                  onChange={(e) => {
                    const v = parseFloat(e.target.value);
                    if (!isNaN(v) && v >= 0 && v <= 30) setCwtRate(v);
                    else if (e.target.value === "") setCwtRate(0);
                  }}
                  className="w-full border border-gray-200 rounded-xl px-3 py-2 pr-8 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-[var(--ds-brand)]"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">%</span>
              </div>
              <span className="text-xs text-gray-400">Default 10% for brokers, 5% for some developers</span>
            </div>
            <p className="text-[11px] text-gray-400 mt-1">Creditable vs. your annual income tax. Get Form 2307 from developer.</p>
          </div>
        )}

        {/* VAT toggle */}
        <Toggle
          on={vatLiable}
          onToggle={() => setVatLiable((v) => !v)}
          label="I am VAT-registered (12% VAT)"
        />
      </div>

      {/* Results */}
      <div className="mt-5 bg-gray-50 rounded-xl p-4 space-y-2.5">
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
            <span className="text-[11px] text-gray-400">{effRate}% effective deduction rate</span>
          </div>
        )}
        <div className="h-px bg-gray-200 my-1" />
        <div className="flex items-center justify-between pt-1">
          <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Your Take-Home</span>
          <span
            className="tabular-nums text-[var(--ds-brand)]"
            style={{ font: "var(--text-metric-lg)", fontFamily: "var(--font-mono)" }}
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
      <span className={`text-sm ${muted ? "text-gray-400" : "text-gray-600"}`}>{label}</span>
      <span className={`font-semibold tabular-nums ${muted ? "text-gray-400 text-sm" : "text-gray-900"}`}>
        {value}
      </span>
    </div>
  );
}
