export interface MediaItem {
  id: string;
  type: "movie" | "series";
  title: string;
  year?: string;
  thumbnail?: string;
  backdrop?: string;
  subtitle?: string;
  overview?: string;
  rating?: number;
  source?: "tmdb" | "youtube";
}

export function stripHtml(input: unknown): string {
  const s = Array.isArray(input) ? input.join(" ") : typeof input === "string" ? input : "";
  return s
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>/gi, "\n\n")
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function httpsify(url?: string | null): string | undefined {
  if (!url) return undefined;
  return url.replace(/^http:\/\//i, "https://");
}

export function firstOf(v: unknown): string {
  if (Array.isArray(v)) return v.length ? String(v[0]) : "";
  return v == null ? "" : String(v);
}
