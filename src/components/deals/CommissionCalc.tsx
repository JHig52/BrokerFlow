"use client";

import { useState } from "react";

interface Props {
  defaultUnitPrice: number;
}

function phpFmt(n: number) {
  return "₱" + Math.round(n).toLocaleString("en-PH");
}

export default function CommissionCalc({ defaultUnitPrice }: Props) {
  const [unitPrice, setUnitPrice]       = useState(defaultUnitPrice);
  const [devRate, setDevRate]           = useState(5);      // % developer pays agent
  const [coBrokerSplit, setCoBrokerSplit] = useState(0);    // % of gross going to co-broker
  const [vatLiable, setVatLiable]       = useState(false);  // agent is VAT-registered

  const grossCommission   = unitPrice * (devRate / 100);
  const coBrokerShare     = grossCommission * (coBrokerSplit / 100);
  const agentGross        = grossCommission - coBrokerShare;
  const vatDeduction      = vatLiable ? agentGross * (0.12 / 1.12) : 0; // VAT already in gross
  const agentNet          = agentGross - vatDeduction;

  return (
    <div className="bg-white rounded-2xl border border-gray-200 p-5">
      <div className="flex items-center justify-between mb-1">
        <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-wide">Commission Calculator</h2>
        <span className="text-xs text-gray-300 italic">Private — not shared</span>
      </div>
      <p className="text-xs text-gray-400 mb-5">Numbers stay on your device unless you export.</p>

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
              className="w-full border border-gray-200 rounded-xl pl-7 pr-3 py-2.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          {/* Developer commission rate */}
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
                className="w-full border border-gray-200 rounded-xl px-3 py-2.5 pr-8 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">%</span>
            </div>
          </div>

          {/* Co-broker split */}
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
                className="w-full border border-gray-200 rounded-xl px-3 py-2.5 pr-8 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">%</span>
            </div>
          </div>
        </div>

        {/* VAT toggle */}
        <label className="flex items-center gap-3 cursor-pointer">
          <div
            role="switch"
            aria-checked={vatLiable}
            onClick={() => setVatLiable((v) => !v)}
            className={`relative w-10 rounded-full transition-colors shrink-0 ${vatLiable ? "bg-blue-600" : "bg-gray-200"}`}
            style={{ height: "22px" }}
          >
            <span className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${vatLiable ? "translate-x-[18px]" : ""}`} />
          </div>
          <span className="text-sm text-gray-700">I am VAT-registered (deduct 12% VAT)</span>
        </label>
      </div>

      {/* Results */}
      <div className="mt-5 bg-gray-50 rounded-xl p-4 space-y-2.5">
        <ResultRow label="Gross Commission"   value={phpFmt(grossCommission)}  />
        {coBrokerSplit > 0 && (
          <ResultRow label={`Co-Broker Share (${coBrokerSplit}%)`} value={phpFmt(coBrokerShare)} muted />
        )}
        {vatLiable && (
          <ResultRow label="VAT Deduction (12%)" value={`− ${phpFmt(vatDeduction)}`} muted />
        )}
        <div className="h-px bg-gray-200 my-1" />
        <ResultRow
          label="Your Take-Home"
          value={phpFmt(agentNet)}
          highlight
        />
      </div>
    </div>
  );
}

function ResultRow({
  label, value, muted, highlight,
}: {
  label: string;
  value: string;
  muted?: boolean;
  highlight?: boolean;
}) {
  return (
    <div className="flex items-center justify-between">
      <span className={`text-sm ${muted ? "text-gray-400" : "text-gray-600"}`}>{label}</span>
      <span className={`font-semibold ${highlight ? "text-lg text-blue-700" : muted ? "text-gray-400" : "text-gray-900"} tabular-nums`}>
        {value}
      </span>
    </div>
  );
}
