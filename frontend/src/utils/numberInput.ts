/** Remove redundant leading zeros while keeping empty strings and single "0" editable. */
export function sanitizeIntegerInput(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed === '') return '';
  return trimmed.replace(/^(-?)0+(?=\d)/, '$1');
}

/** Parse a strict base-10 integer string; returns NaN for empty, decimal, or invalid text. */
export function parseIntegerInput(raw: string): number {
  const trimmed = raw.trim();
  if (!/^-?\d+$/.test(trimmed)) return Number.NaN;
  return Number(trimmed);
}
