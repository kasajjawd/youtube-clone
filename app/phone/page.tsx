"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft, Monitor, Share, Smartphone } from "lucide-react";

type Platform = "ios" | "android" | "other";

function detect(): Platform {
  if (typeof navigator === "undefined") return "other";
  const ua = navigator.userAgent || "";
  if (/iPhone|iPad|iPod/i.test(ua)) return "ios";
  if (/Android/i.test(ua)) return "android";
  return "other";
}

export default function PhoneGuidePage() {
  const [platform, setPlatform] = useState<Platform>("other");

  useEffect(() => {
    setPlatform(detect());
  }, []);

  const goPc = () => {
    try {
      localStorage.setItem("yewtube_view_mode", "pc");
      window.dispatchEvent(new Event("yewtube-storage-update"));
    } catch {
      /* ignore */
    }
    window.location.href = "/";
  };

  return (
    <div className="min-h-screen bg-[#0f0f0f] text-white">
      <div className="max-w-lg mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-8">
          <Link href="/" className="inline-flex items-center gap-1.5 text-sm text-zinc-400 hover:text-white">
            <ArrowLeft className="w-4 h-4" /> Back
          </Link>
          <button
            type="button"
            onClick={goPc}
            className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full bg-zinc-800 hover:bg-zinc-700"
          >
            <Monitor className="w-3.5 h-3.5" /> Switch to PC mode
          </button>
        </div>

        <div className="flex items-center gap-3 mb-2">
          <span className="bg-emerald-600 p-2 rounded-xl">
            <Smartphone className="w-5 h-5" />
          </span>
          <h1 className="text-2xl font-bold">Install YewTube</h1>
        </div>
        <p className="text-sm text-zinc-400 mb-8">
          Add this site to your home screen so it opens like an app — full screen, no browser chrome.
        </p>

        {/* iPhone / iPad */}
        <section
          className={`mb-8 rounded-2xl border p-5 ${
            platform === "ios" ? "border-emerald-500/70 bg-emerald-500/5" : "border-zinc-800 bg-zinc-900/40"
          }`}
        >
          <div className="flex items-center gap-2 mb-3">
            <h2 className="font-bold text-lg">iPhone / iPad (Safari)</h2>
            {platform === "ios" && (
              <span className="text-[10px] uppercase tracking-wide bg-emerald-600 text-white px-2 py-0.5 rounded-full">
                detected
              </span>
            )}
          </div>
          <ol className="space-y-3 text-sm text-zinc-300 list-decimal list-inside">
            <li>
              Open this site in <strong className="text-white">Safari</strong> (Chrome on iOS cannot add to home screen the same way).
            </li>
            <li>
              Tap the <Share className="inline w-4 h-4 text-blue-400 mx-0.5" /> <strong className="text-white">Share</strong> button
              at the bottom of the screen (square with an arrow up).
            </li>
            <li>
              Scroll the share sheet and tap <strong className="text-white">Add to Home Screen</strong>.
            </li>
            <li>
              Confirm the name, then tap <strong className="text-white">Add</strong> in the top right.
            </li>
            <li>Launch from the new icon on your home screen.</li>
          </ol>
        </section>

        {/* Android */}
        <section
          className={`mb-8 rounded-2xl border p-5 ${
            platform === "android" ? "border-emerald-500/70 bg-emerald-500/5" : "border-zinc-800 bg-zinc-900/40"
          }`}
        >
          <div className="flex items-center gap-2 mb-3">
            <h2 className="font-bold text-lg">Android (Chrome / Samsung Internet)</h2>
            {platform === "android" && (
              <span className="text-[10px] uppercase tracking-wide bg-emerald-600 text-white px-2 py-0.5 rounded-full">
                detected
              </span>
            )}
          </div>
          <ol className="space-y-3 text-sm text-zinc-300 list-decimal list-inside">
            <li>
              Open this site in <strong className="text-white">Chrome</strong> or <strong className="text-white">Samsung Internet</strong>.
            </li>
            <li>
              Tap the <strong className="text-white">⋮</strong> menu (top right).
            </li>
            <li>
              Choose <strong className="text-white">Install app</strong>, <strong className="text-white">Add to Home screen</strong>,
              or <strong className="text-white">Add page to</strong> → Home screen.
            </li>
            <li>
              Confirm. On Samsung you may also see <strong className="text-white">Add page to</strong> under the menu.
            </li>
            <li>Open the icon from your home screen or app drawer.</li>
          </ol>
        </section>

        <section className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5 text-sm text-zinc-400">
          <p className="font-semibold text-zinc-200 mb-1">Already installed?</p>
          <p>
            Leave Mobile mode on so the experience stays compact. Use the switch in the top bar anytime to jump
            back to PC mode.
          </p>
        </section>
      </div>
    </div>
  );
}
