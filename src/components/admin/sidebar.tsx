"use client";

import { useSyncExternalStore } from "react";
import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { Tooltip } from "./tooltip";

/*
 * Collapsed/expanded sidebar, remembered in localStorage. Children style themselves
 * from the aside's data-collapsed attribute (group/sb), so server parts need no state.
 */
const key = "biome-admin-sidebar";
const event = "biome-admin-sidebar";

function subscribe(onChange: () => void) {
  window.addEventListener(event, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(event, onChange);
    window.removeEventListener("storage", onChange);
  };
}

function useCollapsed() {
  return useSyncExternalStore(
    subscribe,
    () => localStorage.getItem(key) === "1",
    () => false,
  );
}

function setCollapsed(value: boolean) {
  localStorage.setItem(key, value ? "1" : "0");
  window.dispatchEvent(new Event(event));
}

export function AdminSidebar({ children }: { children: React.ReactNode }) {
  const collapsed = useCollapsed();
  return (
    <aside
      data-collapsed={collapsed}
      className={`group/sb sticky top-0 hidden h-[100svh] shrink-0 flex-col gap-6 xl:gap-9 bg-berry-deep py-6 transition-[width,padding] duration-200 ease-out lg:flex ${
        collapsed ? "w-[76px] px-3" : "w-[248px] px-4"
      }`}
    >
      {children}
    </aside>
  );
}

/** Header button that collapses or expands the sidebar (large screens only). */
export function SidebarToggle() {
  const collapsed = useCollapsed();
  const label = collapsed ? "Expand sidebar" : "Collapse sidebar";
  const Icon = collapsed ? PanelLeftOpen : PanelLeftClose;
  return (
    <span className="hidden lg:inline-flex">
      <Tooltip label={label} side="bottom">
        <button
          type="button"
          onClick={() => setCollapsed(!collapsed)}
          aria-label={label}
          aria-expanded={!collapsed}
          className="flex h-9 w-9 items-center justify-center rounded-lg text-ink-soft transition-colors hover:bg-white hover:text-ink"
        >
          <Icon className="h-[18px] w-[18px]" strokeWidth={1.8} aria-hidden />
        </button>
      </Tooltip>
    </span>
  );
}
