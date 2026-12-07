"use client";

import { Trash2 } from "lucide-react";
import { deleteProduct } from "@/app/admin/(portal)/catalog-actions";

export function DeleteProductButton({ id, name }: { id: string; name: string }) {
  return (
    <form
      action={deleteProduct}
      onSubmit={(e) => {
        if (!confirm(`Delete “${name}”? This can’t be undone.`)) e.preventDefault();
      }}
    >
      <input type="hidden" name="id" value={id} />
      <button type="submit" className="inline-flex h-9 items-center gap-2 rounded-lg px-3 text-[13px] text-danger hover:bg-danger-soft">
        <Trash2 className="h-4 w-4" strokeWidth={1.8} aria-hidden />
        Delete product
      </button>
    </form>
  );
}
