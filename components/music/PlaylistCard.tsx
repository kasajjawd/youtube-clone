"use client";

import Link from "next/link";
import { Play } from "lucide-react";

export default function PlaylistCard({
  href,
  name,
  subtitle,
  gradient,
  art,
}: {
  href: string;
  name: string;
  subtitle?: string;
  gradient?: string;
  art?: string;
}) {
  return (
    <Link
      href={href}
      className="group glass glass-hover rounded-2xl p-2.5 block relative overflow-hidden"
    >
      <div
        className="relative aspect-square rounded-xl overflow-hidden mb-3"
        style={gradient ? { background: gradient } : undefined}
      >
        {art && <img src={art} alt="" className="w-full h-full object-cover" />}
        <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-white/10" />
        <span className="absolute bottom-2 right-2 w-9 h-9 rounded-full sj-accent-bg grid place-items-center opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 transition shadow-lg">
          <Play className="w-4 h-4 fill-current" />
        </span>
      </div>
      <p className="text-sm font-semibold truncate px-0.5">{name}</p>
      {subtitle && <p className="text-[11px] text-white/45 truncate px-0.5 mt-0.5">{subtitle}</p>}
    </Link>
  );
}
