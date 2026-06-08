/** Minutes → ISO-8601 duration (e.g. 95 → "PT1H35M"). Returns null for non-positive/invalid. */
export function minutesToISO8601(min: number | null | undefined): string | null {
  if (typeof min !== "number" || !Number.isFinite(min) || min <= 0) return null;
  const total = Math.round(min);
  const h = Math.floor(total / 60);
  const m = total % 60;
  return `PT${h ? `${h}H` : ""}${m ? `${m}M` : ""}`;
}
