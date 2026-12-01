import { NextRequest, NextResponse } from "next/server";
import { FILTER_VIDEO, isPreferred, norm, searchVideos } from "@/lib/ytsource";
import type { YtVideo } from "@/lib/ytsource";

// Resolves a TVmaze episode (or a show trailer) to playable, embeddable videos,
// server-side, so the UI can play it in-page instead of redirecting to a search.
export const dynamic = "force-dynamic";

const num = (v: string | null) => {
  const n = parseInt(v || "", 10);
  return Number.isFinite(n) && n >= 0 ? n : null;
};

function score(v: YtVideo, show: string, name: string, season: number | null, ep: number | null) {
  const t = norm(v.title);
  const showWords = norm(show).split(" ").filter(Boolean);
  if (!showWords.every((w) => t.includes(w))) return -1;

  let s = 2;
  let specific = false;

  const n = norm(name);
  if (n.length > 3 && t.includes(n)) {
    s += 4;
    specific = true;
  }
  if (season != null && ep != null) {
    const codes = [
      `s${season}e${ep}`,
      `s${String(season).padStart(2, "0")}e${String(ep).padStart(2, "0")}`,
      `season ${season} episode ${ep}`,
      `s${season} e${ep}`,
      `${season}x${String(ep).padStart(2, "0")}`,
    ];
    if (codes.some((c) => t.includes(c))) {
      s += 4;
      specific = true;
    }
  }
  if (!specific) return -1; // must match this episode, not just the show
  if (/full (episode|ep)/.test(t)) s += 1;
  if (isPreferred(v.channelTitle)) s += 2;
  return s;
}

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const kind = sp.get("kind") === "trailer" ? "trailer" : "episode";
  const show = (sp.get("show") || "").trim().slice(0, 100);
  if (!show) return NextResponse.json({ error: "Missing show" }, { status: 400 });

  try {
    if (kind === "trailer") {
      const found = await searchVideos(`${show} official trailer`, { pages: 1, filter: FILTER_VIDEO });
      const words = norm(show).split(" ").filter(Boolean);
      const candidates = found
        .filter((v) => v.minutes > 0 && v.minutes <= 10)
        .filter((v) => /trailer/i.test(v.title) && words.every((w) => norm(v.title).includes(w)))
        .slice(0, 4);
      return NextResponse.json({ candidates });
    }

    const season = num(sp.get("season"));
    const ep = num(sp.get("number"));
    const name = (sp.get("name") || "").trim().slice(0, 120);
    const runtime = num(sp.get("runtime")) || 0;
    const minMinutes = Math.max(8, Math.round(runtime * 0.6));

    const queries = [
      season != null && ep != null ? `${show} season ${season} episode ${ep} full episode` : "",
      name ? `${show} ${name} full episode` : "",
    ].filter(Boolean);

    const batches = await Promise.all(queries.map((q) => searchVideos(q, { pages: 1, filter: FILTER_VIDEO })));
    const seen = new Set<string>();
    const ranked = batches
      .flat()
      .filter((v) => (seen.has(v.id) ? false : (seen.add(v.id), true)))
      .filter((v) => v.minutes >= minMinutes && v.minutes <= 180)
      .map((v) => ({ v, s: score(v, show, name, season, ep) }))
      .filter((x) => x.s >= 0)
      .sort((a, b) => b.s - a.s)
      .slice(0, 4)
      .map((x) => x.v);

    return NextResponse.json({ candidates: ranked });
  } catch {
    return NextResponse.json({ candidates: [], error: "Could not reach the video source." }, { status: 502 });
  }
}
