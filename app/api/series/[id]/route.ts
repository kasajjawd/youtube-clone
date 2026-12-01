import { NextResponse } from "next/server";
import { httpsify, stripHtml } from "@/lib/media";

export async function GET(_req: Request, { params }: { params: { id: string } }) {
  const id = params.id;
  if (!/^\d{1,9}$/.test(id)) {
    return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  }

  try {
    const res = await fetch(`https://api.tvmaze.com/shows/${id}?embed[]=episodes&embed[]=cast`, {
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(10000),
    });
    if (res.status === 404) return NextResponse.json({ error: "Not found" }, { status: 404 });
    if (!res.ok) throw new Error(`Upstream ${res.status}`);
    const s = await res.json();

    const episodes = (s?._embedded?.episodes ?? []).map((e: any) => ({
      id: e.id,
      season: e.season,
      number: e.number,
      name: e.name,
      airdate: e.airdate,
      runtime: e.runtime,
      summary: stripHtml(e.summary),
      image: httpsify(e.image?.medium),
    }));

    const cast = (s?._embedded?.cast ?? []).slice(0, 12).map((c: any) => ({
      person: c.person?.name,
      character: c.character?.name,
      image: httpsify(c.person?.image?.medium),
    }));

    const externals = s.externals || {};
    const imdb =
      typeof externals.imdb === "string" && /^tt\d+$/i.test(externals.imdb)
        ? externals.imdb
        : null;
    const thetvdb =
      externals.thetvdb != null && String(externals.thetvdb).trim()
        ? String(externals.thetvdb)
        : null;

    return NextResponse.json({
      id,
      name: s.name,
      summary: stripHtml(s.summary),
      genres: s.genres ?? [],
      status: s.status,
      premiered: s.premiered,
      ended: s.ended,
      rating: s.rating?.average ?? null,
      runtime: s.averageRuntime ?? s.runtime ?? null,
      language: s.language,
      network: s.network?.name || s.webChannel?.name || "",
      officialSite: httpsify(s.officialSite),
      pageUrl: s.url,
      image: httpsify(s.image?.original || s.image?.medium),
      imdb,
      thetvdb,
      episodes,
      cast,
    });
  } catch {
    return NextResponse.json({ error: "Could not load this series." }, { status: 502 });
  }
}
