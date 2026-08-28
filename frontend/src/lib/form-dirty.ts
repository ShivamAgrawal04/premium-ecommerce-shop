/** Stable JSON for dirty-form checks (key order from object literal / state). */
export function formSnapshot(value: unknown): string {
  return JSON.stringify(value);
}

export function isFormDirty(current: unknown, baseline: unknown): boolean {
  return formSnapshot(current) !== formSnapshot(baseline);
}
