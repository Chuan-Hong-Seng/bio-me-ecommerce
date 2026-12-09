"use client";

import { useId } from "react";
import { AlertTriangle, Info } from "lucide-react";

type Tone = "danger" | "neutral";

/**
 * A styled replacement for window.confirm. Renders whatever `trigger` returns, passing it
 * an `open` function; the dialog's confirm button runs `onConfirm` (or submits `formId`).
 */
export function ConfirmDialog({
  trigger,
  title,
  message,
  confirmLabel = "Delete",
  cancelLabel = "Cancel",
  tone = "danger",
  formId,
  onConfirm,
}: {
  trigger: (open: () => void) => React.ReactNode;
  title: string;
  message: React.ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: Tone;
  /** Submit this form when confirmed. */
  formId?: string;
  onConfirm?: () => void;
}) {
  const id = useId();
  const titleId = `${id}-title`;
  // Looked up by id so `open` can be handed to the trigger during render.
  const dialog = () => document.getElementById(id) as HTMLDialogElement | null;
  const close = () => dialog()?.close();
  const Icon = tone === "danger" ? AlertTriangle : Info;

  return (
    <>
      {trigger(() => dialog()?.showModal())}
      <dialog
        id={id}
        aria-labelledby={titleId}
        onClick={(e) => {
          if (e.target === e.currentTarget) close();
        }}
        className="m-auto w-[calc(100%-2rem)] max-w-[420px] rounded-2xl border border-line/70 bg-white p-0 text-left text-ink shadow-[0_24px_64px_rgb(28_28_26/0.22)] backdrop:bg-ink/45 backdrop:backdrop-blur-[2px] open:animate-[confirm-in_160ms_ease-out]"
      >
        <div className="flex gap-4 px-6 pt-6 pb-5">
          <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${tone === "danger" ? "bg-danger-soft text-danger" : "bg-blush text-berry"}`}>
            <Icon className="h-5 w-5" strokeWidth={1.8} aria-hidden />
          </span>
          <div className="flex min-w-0 flex-col gap-1.5 pt-0.5">
            <h2 id={titleId} className="text-[15px] font-medium text-ink">
              {title}
            </h2>
            <div className="text-[13px] leading-relaxed whitespace-normal text-muted">{message}</div>
          </div>
        </div>
        <div className="flex justify-end gap-2 rounded-b-2xl border-t border-line-soft bg-[#fafaf6] px-6 py-4">
          <button
            type="button"
            autoFocus
            onClick={close}
            className="inline-flex h-10 items-center rounded-lg border border-line bg-white px-4 text-[13px] text-ink transition-colors hover:border-ink"
          >
            {cancelLabel}
          </button>
          <button
            type={formId ? "submit" : "button"}
            form={formId}
            onClick={() => {
              close();
              onConfirm?.();
            }}
            className={`inline-flex h-10 items-center rounded-lg px-4 text-[13px] font-medium text-white transition-colors ${tone === "danger" ? "bg-danger hover:bg-[#8f1f1f]" : "bg-berry-deep hover:bg-ink"}`}
          >
            {confirmLabel}
          </button>
        </div>
      </dialog>
    </>
  );
}
