"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { BadgeCheck, Globe, RefreshCw, Search, UserPlus } from "lucide-react";

interface DirectoryUser {
  id: string;
  name: string;
  handle: string;
  bio: string;
  color: string;
  joinedAt: string;
}

export default function UsersDirectoryPage() {
  const [users, setUsers] = useState<DirectoryUser[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadUsers = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/users", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) setError(data.error || "Could not load users.");
      if (Array.isArray(data.users)) setUsers(data.users);
    } catch {
      setError("Could not reach the user directory.");
    }
    setLoading(false);
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const filtered = users.filter((u) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      (u.name || "").toLowerCase().includes(q) ||
      (u.handle || "").toLowerCase().includes(q) ||
      (u.bio || "").toLowerCase().includes(q)
    );
  });

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Globe className="w-6 h-6 text-emerald-400" />
            JewTube Users
          </h1>
          <p className="text-sm text-zinc-400 mt-1">
            Search and discover accounts on JewTube.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={loadUsers}
            className="bg-zinc-800 hover:bg-zinc-700 text-zinc-200 px-3.5 py-2 rounded-full text-xs font-semibold flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
          <Link
            href="/login"
            className="bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-2 rounded-full text-xs font-semibold flex items-center gap-2"
          >
            <UserPlus className="w-4 h-4" />
            Join JewTube
          </Link>
        </div>
      </div>

      <div className="relative">
        <Search className="w-4 h-4 text-zinc-400 absolute left-4 top-3.5" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search JewTube users by name, @handle, or bio..."
          className="w-full bg-zinc-900 border border-zinc-700 rounded-xl pl-11 pr-4 py-3 text-sm focus:outline-none focus:border-emerald-500"
        />
      </div>

      {error && (
        <div className="bg-red-950/60 border border-red-800 text-red-200 text-xs rounded-xl p-3">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="bg-zinc-900/90 border border-zinc-800 rounded-2xl p-5 animate-pulse">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-full bg-zinc-800" />
                <div className="space-y-2 flex-1">
                  <div className="h-4 bg-zinc-800 rounded w-2/3" />
                  <div className="h-3 bg-zinc-800 rounded w-1/3" />
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <p className="text-sm text-zinc-400">
          {users.length === 0
            ? "No accounts yet. Be the first to join."
            : "No users match that search."}
        </p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((u) => (
            <div
              key={u.id}
              className="bg-zinc-900/90 border border-zinc-800 rounded-2xl p-5 flex flex-col justify-between gap-4"
            >
              <div className="flex items-center gap-3.5">
                <div
                  className={`w-12 h-12 rounded-full ${u.color} flex items-center justify-center text-lg font-bold shrink-0`}
                >
                  {(u.name || "?")[0]?.toUpperCase()}
                </div>
                <div className="min-w-0">
                  <h3 className="font-bold text-base truncate flex items-center gap-1.5">
                    {u.name}
                    <BadgeCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                  </h3>
                  <p className="text-xs text-zinc-400 truncate">{u.handle}</p>
                </div>
              </div>
              <p className="text-xs text-zinc-300 line-clamp-2">{u.bio || "No bio yet."}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
