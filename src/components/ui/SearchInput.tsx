"use client";

import React from "react";

/**
 * The shared debounced-search field pattern (Contacts 250ms, Inventory,
 * Pipeline). Presentational only — debounce lives in the caller.
 */
export default function SearchInput({
  value,
  onChange,
  placeholder = "Search…",
  ariaLabel = "Search",
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  ariaLabel?: string;
}) {
  return (
    <div className="relative">
      <svg
        className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 pointer-events-none"
        style={{ color: "var(--ds-text-subtle)" }}
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        strokeWidth={2}
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z"
        />
      </svg>
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={ariaLabel}
        className="w-full pl-10 pr-10 text-sm focus:outline-none"
        style={{
          minHeight: "var(--ds-field-min-h)",
          background: "var(--ds-field-bg)",
          border: "1px solid var(--ds-field-border)",
          borderRadius: "var(--ds-radius-base)",
          color: "var(--ds-text-heading)",
          fontSize: "16px", // no iOS zoom
        }}
        onFocus={(e) => {
          e.currentTarget.style.borderColor = "var(--ds-field-border-focus)";
          e.currentTarget.style.boxShadow = "var(--ds-field-ring)";
        }}
        onBlur={(e) => {
          e.currentTarget.style.borderColor = "var(--ds-field-border)";
          e.currentTarget.style.boxShadow = "none";
        }}
      />
      {value && (
        <button
          onClick={() => onChange("")}
          aria-label="Clear search"
          className="absolute right-0 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] flex items-center justify-center cursor-pointer"
          style={{ color: "var(--ds-text-subtle)" }}
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      )}
    </div>
  );
}
