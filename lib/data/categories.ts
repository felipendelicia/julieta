import { createClient } from "@/lib/supabase/server";
import type { Category } from "./types";

export async function getCategories(): Promise<Category[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("category")
    .select("id, slug, name, image, position")
    .order("position");
  if (error) throw error;
  return data ?? [];
}

export async function getCategoryBySlug(slug: string): Promise<Category | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("category")
    .select("id, slug, name, image, position")
    .eq("slug", slug)
    .maybeSingle();
  if (error) throw error;
  return data;
}
