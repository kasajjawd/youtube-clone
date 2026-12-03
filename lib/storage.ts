// Browser-side storage helpers. Older builds wrote everything under the
// "yewtube_*" prefix; those keys are migrated to "jewtube_*" on first load so
// existing likes, subscriptions and history survive the rename.

const LEGACY_KEYS: Record<string, string> = {
  yewtube_liked: "jewtube_liked",
  yewtube_subs: "jewtube_subs",
  yewtube_history: "jewtube_history",
  yewtube_session_user: "jewtube_session_user",
  yewtube_interests: "jewtube_interests",
};

export function migrateLegacyStorage(): void {
  if (typeof window === "undefined") return;
  try {
    for (const [oldKey, newKey] of Object.entries(LEGACY_KEYS)) {
      const value = localStorage.getItem(oldKey);
      if (value === null) continue;
      if (localStorage.getItem(newKey) === null) localStorage.setItem(newKey, value);
      localStorage.removeItem(oldKey);
    }
    // Mobile mode was removed; drop its flag if it is still lying around.
    localStorage.removeItem("yewtube_view_mode");
    localStorage.removeItem("jewtube_view_mode");
  } catch {
    // Private mode / disabled storage — nothing to do.
  }
}

export function readJSON<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function writeJSON(key: string, value: unknown): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(key, JSON.stringify(value));
    window.dispatchEvent(new Event("jewtube-storage-update"));
  } catch {
    // Ignore quota / disabled storage errors.
  }
}
