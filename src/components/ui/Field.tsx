"use client";

import React, { useId, useRef, useState } from "react";
import { formatThousands, formatWithCursor, unformatThousands } from "@/lib/moneyInput";

/**
 * F-05 — the shared form-field system. Presentation only: money fields render
 * a `₱` prefix via `prefix` but the component never converts; PHP↔centavos
 * conversion stays at the edit boundary (screen code / validate.ts).
 *
 * All fields: 44px min-height, 16px input font (prevents iOS zoom), focus ring
 * `--ds-field-ring`, error text on `--ds-field-error`, disabled on the
 * disabled tokens.
 */

export function FieldLabel({ htmlFor, children }: { htmlFor?: string; children: React.ReactNode }) {
  // Callers sometimes pass label="" when a custom label already sits above
  // the field (e.g. paired with a badge, or shared across a row of controls)
  // — skip rendering rather than leave an empty <label> reserving space.
  if (!children) return null;
  return (
    <label
      htmlFor={htmlFor}
      className="block mb-1.5"
      style={{ font: "var(--text-label)", color: "var(--ds-text-heading)" }}
    >
      {children}
    </label>
  );
}

export function FieldError({ id, children }: { id?: string; children: React.ReactNode }) {
  return (
    <p id={id} role="alert" className="mt-1.5 text-xs font-medium" style={{ color: "var(--ds-field-error)" }}>
      {children}
    </p>
  );
}

function controlStyle(opts: { focused: boolean; error?: string; disabled?: boolean }): React.CSSProperties {
  return {
    minHeight: "var(--ds-field-min-h)",
    padding: "var(--ds-field-pad-y) var(--ds-field-pad-x)",
    borderRadius: "var(--ds-field-radius)",
    background: opts.disabled ? "var(--ds-field-disabled-bg)" : "var(--ds-field-bg)",
    color: opts.disabled ? "var(--ds-field-disabled-text)" : "var(--ds-text-heading)",
    border: `1px solid ${
      opts.error ? "var(--ds-field-error-border)" : opts.focused ? "var(--ds-field-border-focus)" : "var(--ds-field-border)"
    }`,
    boxShadow: opts.focused ? "var(--ds-field-ring)" : "none",
    outline: "none",
    fontSize: "16px", // ≥16px so iOS Safari doesn't zoom on focus
    width: "100%",
    transition: "border-color var(--duration-base) ease, box-shadow var(--duration-base) ease",
  };
}

interface BaseFieldProps {
  label: string;
  error?: string;
  disabled?: boolean;
}

export function TextField({
  label,
  value,
  onChange,
  error,
  disabled,
  inputMode,
  prefix,
  suffix,
  placeholder,
  type = "text",
  ref,
  money = false,
  ...rest
}: BaseFieldProps & {
  value: string;
  onChange: (v: string) => void;
  inputMode?: React.HTMLAttributes<HTMLInputElement>["inputMode"];
  /** e.g. `₱` for money display fields — purely visual, no conversion here. */
  prefix?: React.ReactNode;
  /** e.g. `%` for rate fields — purely visual, no conversion here. */
  suffix?: React.ReactNode;
  placeholder?: string;
  type?: string;
  /** React 19 passes `ref` as a normal prop — forwarded to the underlying <input> (e.g. for autofocus-on-mount). */
  ref?: React.Ref<HTMLInputElement>;
  /**
   * Live thousands-separator formatting as the user types (1000000 → 1,000,000),
   * decimals preserved exactly. `value`/`onChange` stay plain numeric strings —
   * only what's shown in the box is formatted. Cursor position is preserved
   * across the reformat. Use on every pricing/money field.
   */
  money?: boolean;
} & Omit<React.InputHTMLAttributes<HTMLInputElement>, "value" | "onChange" | "prefix">) {
  const id = useId();
  const errId = `${id}-err`;
  const [focused, setFocused] = useState(false);
  const innerRef = useRef<HTMLInputElement>(null);
  const [display, setDisplay] = useState(() => (money ? formatThousands(value) : value));
  const [lastSeenValue, setLastSeenValue] = useState(value);

  // Adjust display from the parent's (always-plain) value during render, not
  // in an effect — React's documented pattern for "reset derived state when a
  // prop changes" (avoids an extra commit + the set-state-in-effect lint).
  // Only resync when the incoming value represents a *different number* than
  // what's currently shown, so the user can keep typing "1234." or
  // "1250000.50" without a parent re-render (e.g. parseFloat round-tripping
  // through numeric state) stripping the trailing dot/zero mid-keystroke.
  if (money && value !== lastSeenValue) {
    setLastSeenValue(value);
    const incoming = unformatThousands(value);
    const current = unformatThousands(display);
    if (incoming === "") {
      setDisplay("");
    } else if (parseFloat(incoming) !== parseFloat(current)) {
      setDisplay(formatThousands(value));
    }
  }

  function handleMoneyChange(e: React.ChangeEvent<HTMLInputElement>) {
    const el = e.target;
    const { formatted, cursor } = formatWithCursor(el.value, el.selectionStart ?? el.value.length);
    setDisplay(formatted);
    onChange(unformatThousands(formatted));
    requestAnimationFrame(() => innerRef.current?.setSelectionRange(cursor, cursor));
  }

  return (
    <div>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <div className="relative">
        {prefix && (
          <span
            className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-medium tnums pointer-events-none"
            style={{ color: "var(--ds-text-subtle)" }}
          >
            {prefix}
          </span>
        )}
        <input
          ref={money ? innerRef : ref}
          id={id}
          type={money ? "text" : type}
          inputMode={money ? "decimal" : inputMode}
          value={money ? display : value}
          onChange={money ? handleMoneyChange : (e) => onChange(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          disabled={disabled}
          placeholder={placeholder}
          aria-invalid={!!error}
          aria-describedby={error ? errId : undefined}
          className={prefix ? "tnums" : undefined}
          style={{
            ...controlStyle({ focused, error, disabled }),
            paddingLeft: prefix ? "2rem" : undefined,
            paddingRight: suffix ? "2rem" : undefined,
          }}
          {...rest}
        />
        {suffix && (
          <span
            className="absolute right-3 top-1/2 -translate-y-1/2 text-sm font-medium tnums pointer-events-none"
            style={{ color: "var(--ds-text-subtle)" }}
          >
            {suffix}
          </span>
        )}
      </div>
      {error && <FieldError id={errId}>{error}</FieldError>}
    </div>
  );
}

export function SelectField({
  label,
  value,
  onChange,
  options,
  error,
  disabled,
}: BaseFieldProps & {
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
}) {
  const id = useId();
  const errId = `${id}-err`;
  const [focused, setFocused] = useState(false);
  return (
    <div>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        disabled={disabled}
        aria-invalid={!!error}
        aria-describedby={error ? errId : undefined}
        style={controlStyle({ focused, error, disabled })}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      {error && <FieldError id={errId}>{error}</FieldError>}
    </div>
  );
}

export function TextareaField({
  label,
  value,
  onChange,
  error,
  disabled,
  maxLength,
  rows = 3,
  placeholder,
}: BaseFieldProps & {
  value: string;
  onChange: (v: string) => void;
  maxLength?: number;
  rows?: number;
  placeholder?: string;
}) {
  const id = useId();
  const errId = `${id}-err`;
  const [focused, setFocused] = useState(false);
  return (
    <div>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <textarea
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        disabled={disabled}
        maxLength={maxLength}
        rows={rows}
        placeholder={placeholder}
        aria-invalid={!!error}
        aria-describedby={error ? errId : undefined}
        style={{ ...controlStyle({ focused, error, disabled }), resize: "vertical" }}
      />
      {error && <FieldError id={errId}>{error}</FieldError>}
    </div>
  );
}

export function DateField({
  label,
  value,
  onChange,
  error,
  disabled,
}: BaseFieldProps & {
  /** ISO date string (yyyy-mm-dd). */
  value: string;
  onChange: (v: string) => void;
}) {
  const id = useId();
  const errId = `${id}-err`;
  const [focused, setFocused] = useState(false);
  return (
    <div>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <input
        id={id}
        type="date"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        disabled={disabled}
        aria-invalid={!!error}
        aria-describedby={error ? errId : undefined}
        style={controlStyle({ focused, error, disabled })}
      />
      {error && <FieldError id={errId}>{error}</FieldError>}
    </div>
  );
}
