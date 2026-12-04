import { NextRequest, NextResponse } from "next/server";
import { searchTracks } from "@/lib/music-source";
import { EDITORIAL, GENRES, type MusicTrack } from "@/lib/music";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const q = (sp.get("q") || "").trim();
  const playlist = sp.get("playlist");
  const genre = sp.get("genre");
  const artist = sp.get("artist");
  const limit = Math.min(Number(sp.get("limit")) || 40, 80);

  let seeds: string[] = [];
  if (q) seeds = [q];
  else if (playlist) seeds = EDITORIAL.find((p) => p.slug === playlist)?.seeds ?? [];
  else if (genre) seeds = GENRES.find((g) => g.slug === genre)?.seeds ?? [];
  else if (artist) seeds = [artist, `${artist} top tracks`, `${artist} songs`];

  if (!seeds.length) return NextResponse.json({ tracks: [] });

  const batches = await Promise.all(seeds.map((s) => searchTracks(s, q ? 2 : 1)));

  // Round-robin merge so every seed contributes before any repeats.
  const seen = new Set<string>();
  const merged: MusicTrack[] = [];
  const depth = batches.reduce((max, b) => Math.max(max, b.length), 0);
  for (let i = 0; i < depth && merged.length < limit; i++) {
    for (const batch of batches) {
      const t = batch[i];
      if (!t || seen.has(t.id)) continue;
      seen.add(t.id);
      merged.push(t);
      if (merged.length >= limit) break;
    }
  }

  return NextResponse.json({ tracks: merged });
}
