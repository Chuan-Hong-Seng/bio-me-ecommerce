"use client";

import { useSyncExternalStore } from "react";

/*
 * Cart kept in localStorage so it survives reloads until the order API exists.
 * Lines are keyed by product slug.
 */
export type CartLines = Record<string, number>;

const KEY = "biome-cart";
const EMPTY: CartLines = {};
const listeners = new Set<() => void>();
let cache: CartLines | null = null;

function read(): CartLines {
  if (cache) return cache;
  try {
    const raw = localStorage.getItem(KEY);
    cache = raw ? (JSON.parse(raw) as CartLines) : EMPTY;
  } catch {
    cache = EMPTY;
  }
  return cache;
}

function write(next: CartLines) {
  cache = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Storage blocked: the cart still works for this visit.
  }
  listeners.forEach((l) => l());
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      cache = null;
      cb();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", onStorage);
  };
}

export const cartActions = {
  add(slug: string, qty = 1) {
    const c = read();
    write({ ...c, [slug]: (c[slug] ?? 0) + qty });
  },
  set(slug: string, qty: number) {
    const next = { ...read() };
    if (qty <= 0) delete next[slug];
    else next[slug] = qty;
    write(next);
  },
  remove(slug: string) {
    cartActions.set(slug, 0);
  },
  clear() {
    write(EMPTY);
  },
};

/** Cart lines; empty on the server and before hydration. */
export function useCartLines() {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}

export function useCartCount() {
  const lines = useCartLines();
  return Object.values(lines).reduce((a, b) => a + b, 0);
}

/* Promo code applied in the cart, kept with the cart in localStorage as JSON (see parsePromo). */
const PROMO_KEY = "biome-promo-v2";
const promoListeners = new Set<() => void>();

function readPromo() {
  try {
    return localStorage.getItem(PROMO_KEY) ?? "";
  } catch {
    return "";
  }
}

export function setPromoCode(promo: string) {
  try {
    if (promo) localStorage.setItem(PROMO_KEY, promo);
    else localStorage.removeItem(PROMO_KEY);
  } catch {
    // Storage blocked: the code lasts until the page reloads.
  }
  promoListeners.forEach((l) => l());
}

export function usePromoCode() {
  return useSyncExternalStore(
    (cb) => {
      promoListeners.add(cb);
      return () => promoListeners.delete(cb);
    },
    readPromo,
    () => "",
  );
}

/*
 * Cart drawer: slides in after "Add to cart" so shoppers see their subtotal and can check out.
 * `note` is the confirmation line shown at the top, e.g. "2 × Melatonin Gummies added".
 * On /cart and /checkout the drawer isn't mounted, so the toast confirms instead.
 */
type Drawer = { open: boolean; note?: string };
let drawer: Drawer = { open: false };
let drawerMounted = false;
const drawerListeners = new Set<() => void>();

function setDrawer(next: Drawer) {
  drawer = next;
  drawerListeners.forEach((l) => l());
}

export const cartDrawer = {
  open(note?: string) {
    setDrawer({ open: true, note });
  },
  close() {
    setDrawer({ ...drawer, open: false });
  },
  /** Called by the drawer component while it is on the page. */
  mount() {
    drawerMounted = true;
    return () => {
      drawerMounted = false;
    };
  },
};

/** Confirms an add: opens the cart drawer, or shows a toast where there is no drawer. */
export function confirmAdded(note: string) {
  if (drawerMounted) cartDrawer.open(note);
  else showToast(note, "/cart");
}

export function useCartDrawer() {
  return useSyncExternalStore(
    (cb) => {
      drawerListeners.add(cb);
      return () => drawerListeners.delete(cb);
    },
    () => drawer,
    () => drawer,
  );
}

/* A small toast bus so any component can confirm an action. */
type Toast = { id: number; text: string; href?: string } | null;
let toast: Toast = null;
let toastTimer: ReturnType<typeof setTimeout> | undefined;
const toastListeners = new Set<() => void>();

export function showToast(text: string, href?: string) {
  toast = { id: Date.now(), text, href };
  toastListeners.forEach((l) => l());
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast = null;
    toastListeners.forEach((l) => l());
  }, 2600);
}

export function useToast() {
  return useSyncExternalStore(
    (cb) => {
      toastListeners.add(cb);
      return () => toastListeners.delete(cb);
    },
    () => toast,
    () => null,
  );
}
