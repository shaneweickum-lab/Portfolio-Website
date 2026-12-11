import { supabaseServer } from "@/lib/supabase/server";

export const STATUS_LABELS: Record<string, string> = {
  active: "In development",
  shipped: "Shipped",
  experimental: "Experimental",
  archived: "Archived",
};

export function statusLabel(status: string): string {
  return STATUS_LABELS[status] ?? status[0].toUpperCase() + status.slice(1);
}

export interface Project {
  id: string;
  title: string;
  slug: string;
  summary: string;
  description: string | null;
  status: string;
  tech: string[];
  url: string | null;
  repo_url: string | null;
  featured: boolean;
  sort_order: number;
}

interface Row extends Omit<Project, "tech" | "featured"> {
  tech: string[] | null;
  featured: boolean | null;
}

const COLUMNS = "id, title, slug, summary, description, status, tech, url, repo_url, featured, sort_order";

function toProject(r: Row): Project {
  return { ...r, tech: r.tech ?? [], featured: Boolean(r.featured) };
}

/** Only http(s) links are ever rendered as hrefs. */
export function safeUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    const u = new URL(url);
    return u.protocol === "https:" || u.protocol === "http:" ? u.toString() : null;
  } catch {
    return null;
  }
}

/** Published projects, ordered by sort_order. Returns null if the query failed. */
export async function getPublishedProjects(): Promise<Project[] | null> {
  const { data, error } = await supabaseServer()
    .from("projects")
    .select(COLUMNS)
    .eq("published", true)
    .order("sort_order", { ascending: true })
    .order("title", { ascending: true })
    .limit(200);
  if (error || !data) {
    console.error("Projects query failed:", error);
    return null;
  }
  return (data as Row[]).map(toProject);
}

export async function getProjectBySlug(slug: string): Promise<Project | null> {
  if (!/^[a-z0-9-]{1,120}$/.test(slug)) return null;
  const { data, error } = await supabaseServer()
    .from("projects")
    .select(COLUMNS)
    .eq("slug", slug)
    .eq("published", true)
    .maybeSingle();
  if (error) console.error("Project query failed:", error);
  return data ? toProject(data as Row) : null;
}
