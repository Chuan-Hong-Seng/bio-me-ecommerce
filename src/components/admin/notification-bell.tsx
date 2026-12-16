"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { usePathname, useRouter } from "next/navigation";
import { Ban, Bell, BellOff, CheckCheck, Clock, FileBadge, ShieldAlert, ShoppingBag, Undo2, X, XCircle } from "lucide-react";
import { fetchNotifications, markAllRead, markRead } from "@/app/admin/(portal)/notification-actions";
import type { AdminNotification, NotificationKind } from "@/lib/notifications";

const POLL_MS = 30_000;

const kindStyle: Record<NotificationKind, { icon: React.ElementType; cls: string }> = {
  new_order: { icon: ShoppingBag, cls: "bg-success-soft text-success" },
  payment_failed: { icon: XCircle, cls: "bg-danger-soft text-danger" },
  dispute: { icon: ShieldAlert, cls: "bg-danger-soft text-danger" },
  refunded: { icon: Undo2, cls: "bg-tint-sky text-navy" },
  order_waiting: { icon: Clock, cls: "bg-sun/40 text-[#8a5a00]" },
  order_cancelled: { icon: Ban, cls: "bg-blush text-ink-soft" },
  certificate_request: { icon: FileBadge, cls: "bg-mint/70 text-berry-deep" },
};

function timeAgo(iso: string, now: number) {
  const mins = Math.floor((now - new Date(iso).getTime()) / 60_000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.floor(hours / 24);
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days} days ago`;
  return new Date(iso).toLocaleDateString("en-SG", { day: "numeric", month: "short" });
}

const isToday = (iso: string) => new Date(iso).toDateString() === new Date().toDateString();

function Item({ n, now, onOpen }: { n: AdminNotification; now: number; onOpen: (n: AdminNotification) => void }) {
  const { icon: Icon, cls } = kindStyle[n.kind] ?? kindStyle.new_order;
  return (
    <li>
      <button
        type="button"
        onClick={() => onOpen(n)}
        className={`flex w-full items-start gap-3 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-blush-soft ${n.read ? "" : "bg-[#f7faf6]"}`}
      >
        <span className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${cls}`}>
          <Icon className="h-4 w-4" strokeWidth={1.9} aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span className={`block text-[13px] leading-snug ${n.read ? "text-ink-soft" : "font-medium text-ink"}`}>{n.title}</span>
          {n.body && <span className="mt-0.5 block text-xs leading-snug text-muted">{n.body}</span>}
          <span className="mt-1 block text-[11px] text-faint">{timeAgo(n.createdAt, now)}</span>
        </span>
        {!n.read && <span aria-label="Unread" className="mt-2 h-2 w-2 shrink-0 rounded-full bg-berry" />}
      </button>
    </li>
  );
}

export function NotificationBell() {
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<AdminNotification[]>([]);
  const [unread, setUnread] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const [view, setView] = useState<"all" | "unread">("all");
  const [toast, setToast] = useState<AdminNotification | null>(null);
  const [now, setNow] = useState(0); // set after load; Date.now() can't run during prerender
  const seen = useRef<Set<string> | null>(null);
  const root = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    const data = await fetchNotifications().catch(() => null);
    if (!data) return;
    // Pop a toast for anything that arrived since the last poll (not on first load).
    if (seen.current) {
      const fresh = data.items.find((n) => !n.read && !seen.current!.has(n.id));
      if (fresh) setToast(fresh);
    }
    seen.current = new Set(data.items.map((n) => n.id));
    setItems(data.items);
    setUnread(data.unread);
    setNow(Date.now());
    setLoaded(true);
  }, []);

  // Poll while the tab is visible, and right away when it comes back.
  useEffect(() => {
    load();
    const timer = setInterval(() => document.visibilityState === "visible" && load(), POLL_MS);
    const onVisible = () => document.visibilityState === "visible" && load();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [load]);

  // Unread count in the tab title, so staff see it from other tabs.
  // Re-applied a moment after navigation, once the new page has set its own title.
  useEffect(() => {
    const apply = () => {
      const base = document.title.replace(/^\(\d+\+?\) /, "");
      document.title = unread ? `(${unread > 99 ? "99+" : unread}) ${base}` : base;
    };
    apply();
    const t = setTimeout(apply, 300);
    return () => clearTimeout(t);
  }, [unread, items, pathname]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 7000);
    return () => clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => !root.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const openItem = (n: AdminNotification) => {
    if (!n.read) {
      setItems((list) => list.map((x) => (x.id === n.id ? { ...x, read: true } : x)));
      setUnread((u) => Math.max(0, u - 1));
      markRead([n.id]);
    }
    setOpen(false);
    setToast(null);
    if (n.href) router.push(n.href);
  };

  const readAll = () => {
    setItems((list) => list.map((x) => ({ ...x, read: true })));
    setUnread(0);
    markAllRead();
  };

  const shown = view === "unread" ? items.filter((n) => !n.read) : items;
  const today = shown.filter((n) => isToday(n.createdAt));
  const earlier = shown.filter((n) => !isToday(n.createdAt));

  return (
    <div ref={root} className="relative">
      <button
        type="button"
        onClick={() => {
          setOpen((o) => !o);
          setNow(Date.now());
        }}
        aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"}
        aria-expanded={open}
        className={`relative flex h-9 w-9 items-center justify-center rounded-full border transition-colors ${
          open ? "border-ink bg-white text-ink" : "border-line bg-white text-ink-soft hover:border-ink hover:text-ink"
        }`}
      >
        <Bell className={`h-4 w-4 ${unread ? "origin-top animate-[bell_1.2s_ease-in-out_1]" : ""}`} strokeWidth={1.8} aria-hidden />
        {unread > 0 && (
          <span className="absolute -top-1 -right-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-danger px-1 text-[10px] leading-none font-semibold text-white ring-2 ring-[#f4f4ef] tabular-nums">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Notifications"
          className="fixed inset-x-3 top-[68px] z-50 flex max-h-[min(560px,calc(100svh-90px))] flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-[0_12px_40px_rgb(28_28_26/0.14)] sm:absolute sm:inset-x-auto sm:top-[calc(100%+10px)] sm:right-0 sm:w-[390px]"
        >
          <div className="flex items-center justify-between gap-3 border-b border-line-soft px-4 pt-3.5 pb-3">
            <div className="flex items-center gap-2">
              <h2 className="text-[15px] font-medium text-ink">Notifications</h2>
              {unread > 0 && <span className="rounded-full bg-danger-soft px-2 py-0.5 text-[11px] font-medium text-danger tabular-nums">{unread} new</span>}
            </div>
            <div className="flex items-center gap-1">
              {unread > 0 && (
                <button type="button" onClick={readAll} className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2 text-xs font-medium text-berry hover:bg-blush-soft hover:text-ink">
                  <CheckCheck className="h-3.5 w-3.5" strokeWidth={2} aria-hidden />
                  Mark all read
                </button>
              )}
              <button type="button" onClick={() => setOpen(false)} aria-label="Close" className="flex h-8 w-8 items-center justify-center rounded-lg text-muted hover:bg-blush-soft hover:text-ink sm:hidden">
                <X className="h-4 w-4" aria-hidden />
              </button>
            </div>
          </div>

          <div role="group" aria-label="Show" className="flex gap-1 px-4 pt-3">
            {(
              [
                ["all", "All"],
                ["unread", `Unread${unread ? ` (${unread})` : ""}`],
              ] as const
            ).map(([v, label]) => (
              <button
                key={v}
                type="button"
                aria-pressed={view === v}
                onClick={() => setView(v)}
                className={`h-7 rounded-full px-3 text-xs font-medium transition-colors ${view === v ? "bg-ink text-white" : "text-ink-soft hover:bg-blush-soft"}`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto px-2 pt-2 pb-2">
            {!loaded ? (
              <div className="flex flex-col gap-2 p-2">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="h-14 animate-pulse rounded-xl bg-blush-soft" />
                ))}
              </div>
            ) : shown.length === 0 ? (
              <div className="flex flex-col items-center gap-2 px-6 py-12 text-center">
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-blush-soft text-muted">
                  <BellOff className="h-5 w-5" strokeWidth={1.6} aria-hidden />
                </span>
                <p className="text-[13px] font-medium text-ink">{view === "unread" ? "You're all caught up" : "No notifications yet"}</p>
                <p className="max-w-[260px] text-xs text-muted">New orders, payment problems and certificate requests show up here.</p>
              </div>
            ) : (
              [
                ["Today", today],
                ["Earlier", earlier],
              ].map(([label, list]) =>
                (list as AdminNotification[]).length ? (
                  <section key={label as string} className="mb-1">
                    <h3 className="px-3 pt-2 pb-1 text-[10px] font-medium tracking-[0.08em] text-faint uppercase">{label as string}</h3>
                    <ul className="flex flex-col gap-0.5">
                      {(list as AdminNotification[]).map((n) => (
                        <Item key={n.id} n={n} now={now} onOpen={openItem} />
                      ))}
                    </ul>
                  </section>
                ) : null,
              )
            )}
          </div>
        </div>
      )}

      {toast &&
        !open &&
        createPortal(
        <div role="status" className="fixed right-4 bottom-4 z-50 w-[min(360px,calc(100vw-32px))] animate-[toast-in_0.25s_ease-out] rounded-2xl border border-line bg-white p-3 shadow-[0_12px_40px_rgb(28_28_26/0.18)]">
          <div className="flex items-start gap-2">
            <button type="button" onClick={() => openItem(toast)} className="flex min-w-0 flex-1 items-start gap-3 text-left">
              {(() => {
                const { icon: Icon, cls } = kindStyle[toast.kind] ?? kindStyle.new_order;
                return (
                  <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${cls}`}>
                    <Icon className="h-4 w-4" strokeWidth={1.9} aria-hidden />
                  </span>
                );
              })()}
              <span className="min-w-0">
                <span className="block text-[13px] font-medium text-ink">{toast.title}</span>
                {toast.body && <span className="block truncate text-xs text-muted">{toast.body}</span>}
              </span>
            </button>
            <button type="button" onClick={() => setToast(null)} aria-label="Dismiss" className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-blush-soft hover:text-ink">
              <X className="h-3.5 w-3.5" aria-hidden />
            </button>
          </div>
        </div>,
          document.body,
        )}
    </div>
  );
}
