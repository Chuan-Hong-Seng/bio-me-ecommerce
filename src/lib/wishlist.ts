"use client";

import { useEffect, useSyncExternalStore } from "react";
import { useSession } from "./auth-client";

/*
 * Wishlist that works for everyone:
 * - signed out: saved in this browser (localStorage)
 * - signed in: saved to the customer's account via /api/wishlist
 * On sign-in, anything saved as a guest is merged into the account.
 */
type State = { userId: string | null; items: string[]; loaded: boolean };

const KEY = "biome-wishlist";
const listeners = new Set<() => void>();
const SERVER: State = { userId: null, items: [], loaded: false };
let state: State = { userId: null, items: [], loaded: false };

function emit(next: State) {
  state = next;
  listeners.forEach((l) => l());
}

function readGuest(): string[] {
  try {
    const raw = localStorage.getItem(KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((s): s is string => typeof s === "string") : [];
  } catch {
    return [];
  }
}

function writeGuest(items: string[]) {
  try {
    if (items.length) localStorage.setItem(KEY, JSON.stringify(items));
    else localStorage.removeItem(KEY);
  } catch {
    // Storage blocked: the wishlist lasts for this visit only.
  }
}

async function api(method: "GET" | "POST" | "DELETE", body?: unknown): Promise<string[]> {
  const res = await fetch("/api/wishlist", {
    method,
    cache: "no-store",
    headers: body ? { "content-type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(data?.error ?? "Could not update your wishlist.");
  return data.items as string[];
}

/** Signed out: use this browser's list. */
function loadGuest() {
  emit({ userId: null, items: readGuest(), loaded: true });
}

/** Signed in: merge any guest items into the account, then load the account list. */
async function loadAccount(userId: string) {
  emit({ userId, items: state.userId === userId ? state.items : [], loaded: false });
  const guest = readGuest();
  try {
    const items = guest.length ? await api("POST", { slugs: guest }) : await api("GET");
    if (guest.length) writeGuest([]);
    emit({ userId, items, loaded: true });
  } catch {
    emit({ userId, items: state.items, loaded: true });
  }
}

export async function toggleWishlist(slug: string): Promise<boolean> {
  const had = state.items.includes(slug);
  const before = state.items;
  const optimistic = had ? before.filter((s) => s !== slug) : [slug, ...before];
  emit({ ...state, items: optimistic });

  if (!state.userId) {
    writeGuest(optimistic);
    return !had;
  }
  try {
    emit({ ...state, items: await api(had ? "DELETE" : "POST", { slug }) });
  } catch (e) {
    emit({ ...state, items: before });
    throw e;
  }
  return !had;
}

/** Wishlist slugs for the current visitor, signed in or not. */
export function useWishlist() {
  const { data: session, isPending } = useSession();
  const userId = session?.user.id ?? null;

  useEffect(() => {
    if (isPending) return;
    if (userId) {
      if (state.userId !== userId || !state.loaded) void loadAccount(userId);
    } else if (state.userId || !state.loaded) {
      loadGuest();
    }
  }, [userId, isPending]);

  // Keep several open tabs in step for guests.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === KEY && !state.userId) emit({ ...state, items: readGuest() });
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const snap = useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => state,
    () => SERVER,
  );
  return { items: snap.items, signedIn: !!userId, ready: !isPending && snap.loaded };
}
