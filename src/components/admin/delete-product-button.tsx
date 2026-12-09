"use client";

import { Trash2 } from "lucide-react";
import { deleteProduct } from "@/app/admin/(portal)/catalog-actions";
import { ConfirmDialog } from "./confirm-dialog";

export function DeleteProductButton({ id, name }: { id: string; name: string }) {
  const formId = `delete-product-${id}`;
  return (
    <>
      <form id={formId} action={deleteProduct}>
        <input type="hidden" name="id" value={id} />
      </form>
      <ConfirmDialog
        title={`Delete “${name}”?`}
        message="It will be removed from the admin and the shop, with its photos and details. This can't be undone."
        confirmLabel="Delete product"
        formId={formId}
        trigger={(open) => (
          <button type="button" onClick={open} className="inline-flex h-9 items-center gap-2 rounded-lg px-3 text-[13px] text-danger hover:bg-danger-soft">
            <Trash2 className="h-4 w-4" strokeWidth={1.8} aria-hidden />
            Delete product
          </button>
        )}
      />
    </>
  );
}
