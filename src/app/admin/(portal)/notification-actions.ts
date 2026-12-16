"use server";

import { getSession, isAdmin } from "@/lib/auth";
import { checkWaitingOrders, listNotifications, markNotificationsRead, type AdminNotification } from "@/lib/notifications";

let lastWaitingCheck = 0;

async function adminId() {
  const session = await getSession();
  return isAdmin(session) ? session!.user.id : null;
}

/** The bell polls this. Also adds "waiting to ship" reminders, at most every few minutes per server. */
export async function fetchNotifications(): Promise<{ items: AdminNotification[]; unread: number } | null> {
  const id = await adminId();
  if (!id) return null;
  if (Date.now() - lastWaitingCheck > 5 * 60_000) {
    lastWaitingCheck = Date.now();
    await checkWaitingOrders().catch((e) => console.error("checkWaitingOrders", e));
  }
  return listNotifications(id);
}

export async function markRead(ids: string[]) {
  const id = await adminId();
  if (id) await markNotificationsRead(id, ids.slice(0, 100).map(String));
}

export async function markAllRead() {
  const id = await adminId();
  if (id) await markNotificationsRead(id, "all");
}
