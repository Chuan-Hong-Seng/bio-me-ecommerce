"use server";

import { refresh } from "next/cache";
import { headers } from "next/headers";
import { auth, getSession } from "@/lib/auth";
import { getPool } from "@/lib/db";
import {
  avatarKeyFromUrl,
  avatarObjectReady,
  createAvatarUpload,
  deleteStoredFile,
  type UploadTicket,
} from "@/lib/storage";

async function currentImage(userId: string) {
  const { rows } = await getPool().query<{ image: string | null }>(`SELECT image FROM "user" WHERE id = $1`, [userId]);
  return rows[0]?.image ?? null;
}

async function requireCustomer() {
  const session = await getSession();
  if (!session) return null;
  return session;
}

/** Gives a signed-in customer a short-lived URL to upload one profile photo. */
export async function requestAvatarUpload(contentType: string, size: number): Promise<UploadTicket | { error: string }> {
  const session = await requireCustomer();
  if (!session) return { error: "Please sign in to change your photo." };
  try {
    return await createAvatarUpload(session.user.id, String(contentType), Number(size));
  } catch (e) {
    console.error("requestAvatarUpload", e);
    return { error: e instanceof Error && !("$metadata" in e) ? e.message : "Couldn't start the upload. Try again." };
  }
}

/** Saves a photo the customer just uploaded. The URL must be one we signed for this account. */
export async function saveAvatar(publicUrl: string): Promise<{ image: string } | { error: string }> {
  const session = await requireCustomer();
  if (!session) return { error: "Please sign in to change your photo." };

  const key = avatarKeyFromUrl(String(publicUrl), session.user.id);
  if (!key) return { error: "That photo couldn't be saved. Try uploading it again." };

  try {
    if (!(await avatarObjectReady(key))) return { error: "Use a JPG, PNG or WebP image of 5 MB or smaller." };
  } catch (e) {
    console.error("saveAvatar head", e);
    return { error: "That photo didn't finish uploading. Try again." };
  }

  const previousUrl = await currentImage(session.user.id);
  const previous = previousUrl ? avatarKeyFromUrl(previousUrl, session.user.id) : null;
  try {
    await auth.api.updateUser({ body: { image: publicUrl }, headers: await headers() });
  } catch (e) {
    console.error("saveAvatar update", e);
    return { error: "Couldn't save your photo. Try again." };
  }

  if (previous && previous !== key) {
    try {
      await deleteStoredFile(previous);
    } catch (e) {
      console.error("saveAvatar delete previous", e);
    }
  }

  refresh();
  return { image: publicUrl };
}

/** Removes the customer's profile photo and falls back to their initial. */
export async function removeAvatar(): Promise<{ ok: true } | { error: string }> {
  const session = await requireCustomer();
  if (!session) return { error: "Please sign in to change your photo." };

  const previousUrl = await currentImage(session.user.id);
  const previous = previousUrl ? avatarKeyFromUrl(previousUrl, session.user.id) : null;
  try {
    await auth.api.updateUser({ body: { image: null }, headers: await headers() });
  } catch (e) {
    console.error("removeAvatar update", e);
    return { error: "Couldn't remove your photo. Try again." };
  }

  if (previous) {
    try {
      await deleteStoredFile(previous);
    } catch (e) {
      console.error("removeAvatar delete", e);
    }
  }

  refresh();
  return { ok: true };
}
