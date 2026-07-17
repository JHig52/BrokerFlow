/**
 * Live thousands-separator formatting for pricing inputs. Used by TextField
 * (`formatThousands` prop) and ContactSection's InlineField (`moneyFormat`
 * prop) so every peso field in the app behaves identically.
 *
 * The formatted string (with commas) is what's shown in the box; callers
 * strip commas at the parse/submit boundary the same way they already do
 * for pasted values (`value.replace(/,/g, "")`).
 */

export function unformatThousands(value: string): string {
  return value.replace(/,/g, "");
}

/** Inserts thousands separators into the integer part, preserving the decimal part exactly (never rounds/truncates). */
export function formatThousands(value: string): string {
  const cleaned = unformatThousands(value).replace(/[^\d.]/g, "");
  const firstDot = cleaned.indexOf(".");
  const intPart = firstDot === -1 ? cleaned : cleaned.slice(0, firstDot);
  // A second/third "." in the input is dropped rather than treated as another decimal point.
  const decPart = firstDot === -1 ? undefined : cleaned.slice(firstDot + 1).replace(/\./g, "");
  const formattedInt = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return decPart !== undefined ? `${formattedInt}.${decPart}` : formattedInt;
}

/**
 * Reformats an input's raw value with thousands separators and works out
 * where the caret should land afterward, counting only digits/decimal-point
 * (not commas, which shift position) up to the caret's prior position.
 */
export function formatWithCursor(rawInput: string, cursorPos: number): { formatted: string; cursor: number } {
  const digitsBefore = (rawInput.slice(0, cursorPos).match(/[\d.]/g) || []).length;
  const formatted = formatThousands(rawInput);

  if (digitsBefore === 0) return { formatted, cursor: 0 };

  let count = 0;
  let pos = formatted.length;
  for (let i = 0; i < formatted.length; i++) {
    if (/[\d.]/.test(formatted[i])) count++;
    if (count >= digitsBefore) { pos = i + 1; break; }
  }
  return { formatted, cursor: pos };
}
