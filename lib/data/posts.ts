import { createClient } from "@/lib/supabase/server";
import { asDoc, type PostCardData, type PostData } from "./types";

export async function getPostCards(opts: { limit?: number } = {}): Promise<PostCardData[]> {
  const supabase = await createClient();
  let q = supabase
    .from("post")
    .select("slug, title, cover_image, excerpt, published_at")
    .eq("published", true)
    .order("published_at", { ascending: false });
  if (opts.limit) q = q.limit(opts.limit);
  const { data, error } = await q;
  if (error) throw error;
  return (data ?? []).map((p) => ({
    slug: p.slug,
    title: p.title,
    coverImage: p.cover_image,
    excerpt: p.excerpt,
    publishedAt: p.published_at,
  }));
}

export async function getPostBySlug(slug: string): Promise<PostData | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("post")
    .select("slug, title, cover_image, excerpt, body, tags, published_at")
    .eq("slug", slug)
    .eq("published", true)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  return {
    slug: data.slug,
    title: data.title,
    coverImage: data.cover_image,
    excerpt: data.excerpt,
    body: asDoc(data.body),
    tags: data.tags ?? [],
    publishedAt: data.published_at,
  };
}

export async function getAllPostSlugs(): Promise<string[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("post").select("slug").eq("published", true);
  if (error) throw error;
  return (data ?? []).map((p) => p.slug);
}
