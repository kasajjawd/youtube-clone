import { NextResponse } from "next/server";
import { firstOf, stripHtml } from "@/lib/media";

export async function GET(_req: Request, { params }: { params: { id: string } }) {
  const id = params.id;
  if (!/^[A-Za-z0-9._-]{1,200}$/.test(id)) {
    return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  }

  try {
    const res = await fetch(`https://archive.org/metadata/${encodeURIComponent(id)}`, {
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) throw new Error(`Upstream ${res.status}`);
    const json = await res.json();
    const m = json?.metadata;
    if (!m) return NextResponse.json({ error: "Not found" }, { status: 404 });

    return NextResponse.json({
      id,
      title: firstOf(m.title) || id,
      description: stripHtml(m.description).slice(0, 4000),
      year: m.year ? String(m.year) : firstOf(m.date).slice(0, 4),
      creator: firstOf(m.creator),
      runtime: firstOf(m.runtime),
      license: firstOf(m.licenseurl),
      pageUrl: `https://archive.org/details/${encodeURIComponent(id)}`,
      embedUrl: `https://archive.org/embed/${encodeURIComponent(id)}`,
    });
  } catch {
    return NextResponse.json({ error: "Could not load this movie." }, { status: 502 });
  }
}
