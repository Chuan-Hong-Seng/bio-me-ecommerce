"use server";

import { requireAdmin } from "@/lib/admin-data";
import { createProductImageUpload, type UploadTicket } from "@/lib/storage";

/** Gives an admin a short-lived URL to upload one product image to S3. */
export async function requestImageUpload(contentType: string, size: number): Promise<UploadTicket | { error: string }> {
  await requireAdmin("/admin/products");
  try {
    return await createProductImageUpload(String(contentType), Number(size));
  } catch (e) {
    console.error("requestImageUpload", e);
    return { error: e instanceof Error && !("$metadata" in e) ? e.message : "Couldn't start the upload. Try again." };
  }
}
