"use client";

import Link from "next/link";
import { Film, Star, Tv } from "lucide-react";
import type { MediaItem } from "@/lib/media";

export default function MediaCard({ item }: { item: MediaItem }) {
  const href =
    item.type === "movie"
      ? `/movies/${encodeURIComponent(item.id)}`
      : `/series/${encodeURIComponent(item.id)}`;
  const Icon = item.type === "movie" ? Film : Tv;

  return (
    <Link href={href} className="group block">
      <div
        className={`relative rounded-xl overflow-hidden bg-zinc-800 flex items-center justify-center ${
          item.type === "movie" ? "aspect-[4/3]" : "aspect-[2/3]"
        }`}
      >
        <Icon className="w-8 h-8 text-zinc-600" />
        {item.thumbnail && (
          <img
            src={item.thumbnail}
            alt={item.title}
            loading="lazy"
            onError={(e) => {
              e.currentTarget.style.display = "none";
            }}
            className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition duration-200"
          />
        )}
        {typeof item.rating === "number" && (
          <span className="absolute top-2 right-2 bg-black/80 text-[11px] font-bold px-1.5 py-0.5 rounded flex items-center gap-1">
            <Star className="w-3 h-3 fill-yellow-400 text-yellow-400" />
            {item.rating.toFixed(1)}
          </span>
        )}
      </div>
      <h3 className="mt-2 text-sm font-semibold leading-snug line-clamp-2 group-hover:text-emerald-400">
        {item.title}
      </h3>
      <p className="text-xs text-zinc-400 truncate">
        {[item.year, item.subtitle].filter(Boolean).join(" • ")}
      </p>
    </Link>
  );
}
