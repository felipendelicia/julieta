import type { IngredientGroup, IngredientItem } from "@/lib/data/types";

export function formatIngredient(item: IngredientItem): string {
  const parts: string[] = [];
  if (item.qty != null) parts.push(String(item.qty));
  if (item.unit) parts.push(item.unit);
  parts.push(item.name);
  let line = parts.join(" ").trim();
  if (item.note) line += ` (${item.note})`;
  return line;
}

export function flattenIngredients(groups: IngredientGroup[]): string[] {
  return groups.flatMap((g) => g.items.map(formatIngredient));
}
