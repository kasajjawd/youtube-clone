import { NextResponse } from "next/server";
import { VIDEO_ID } from "@/lib/ytsource";

// Uses YouTube's official oEmbed endpoint. It answers 401 when the owner has
// disabled embedding, which we report instead of showing a broken player.
export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: { id: string } }) {
  const id = params.id;
  if (!VIDEO_ID.test(id)) return NextResponse.json({ error: "Invalid id" }, { status: 400 });

  const watchUrl = `https://www.youtube.com/watch?v=${id}`;
  try {
    const res = await fetch(
      `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(watchUrl)}`,
      { cache: "no-store", signal: AbortSignal.timeout(10000) }
    );
    if (res.status === 401 || res.status === 403)
      return NextResponse.json({ error: "The owner has disabled embedded playback for this movie.", watchUrl }, { status: 403 });
    if (res.status === 404) return NextResponse.json({ error: "This movie is no longer available." }, { status: 404 });
    if (!res.ok) throw new Error(`Upstream ${res.status}`);
    const o = await res.json();

    return NextResponse.json({
      id,
      title: o.title,
      channel: o.author_name,
      channelUrl: o.author_url,
      embedUrl: `https://www.youtube-nocookie.com/embed/${id}?rel=0`,
      watchUrl,
    });
  } catch {
    return NextResponse.json({ error: "Could not load this movie." }, { status: 502 });
  }
}
