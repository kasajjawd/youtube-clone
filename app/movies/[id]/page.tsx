"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeft, ExternalLink } from "lucide-react";

interface Movie {
  id: string;
  title: string;
  description: string;
  year: string;
  creator: string;
  runtime: string;
  license: string;
  pageUrl: string;
  embedUrl: string;
}

export default function MovieDetailPage() {
  const params = useParams<{ id: string }>();
  const id = decodeURIComponent(String(params.id));
  const [movie, setMovie] = useState<Movie | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    setMovie(null);
    setError("");
    fetch(`/api/movies/${encodeURIComponent(id)}`)
      .then((r) => r.json())
      .then((d) => (d.error ? setError(d.error) : setMovie(d)))
      .catch(() => setError("Could not load this movie."));
  }, [id]);

  return (
    <div className="max-w-5xl mx-auto">
      <Link
        href="/movies"
        className="inline-flex items-center gap-1.5 text-sm text-zinc-400 hover:text-white mb-4"
      >
        <ArrowLeft className="w-4 h-4" /> Movies &amp; Series
      </Link>

      {error ? (
        <p className="text-sm text-red-400">{error}</p>
      ) : !movie ? (
        <div className="animate-pulse">
          <div className="aspect-video bg-zinc-800 rounded-xl" />
          <div className="h-6 bg-zinc-800 rounded mt-4 w-1/2" />
        </div>
      ) : (
        <>
          <div className="aspect-video bg-black rounded-xl overflow-hidden">
            <iframe
              src={movie.embedUrl}
              title={movie.title}
              className="w-full h-full"
              allowFullScreen
              allow="fullscreen; autoplay"
            />
          </div>

          <h1 className="text-xl font-bold mt-4">{movie.title}</h1>
          <p className="text-sm text-zinc-400 mt-1">
            {[movie.year, movie.creator, movie.runtime].filter(Boolean).join(" • ")}
          </p>

          {movie.description && (
            <p className="mt-4 text-sm text-zinc-300 whitespace-pre-line bg-zinc-900/80 border border-zinc-800 rounded-xl p-4">
              {movie.description}
            </p>
          )}

          <a
            href={movie.pageUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-sm text-emerald-400 hover:underline mt-4"
          >
            View on the Internet Archive <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </>
      )}
    </div>
  );
}
