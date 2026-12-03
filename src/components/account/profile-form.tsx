"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";

type Profile = { name: string; email: string; phone: string; address: string; postalCode: string };

const field =
  "h-12 w-full rounded-xl border border-line bg-white px-4 text-[15px] text-ink outline-none transition-colors placeholder:text-faint focus:border-ink/40 disabled:bg-blush-soft disabled:text-muted";

export function ProfileForm({ profile }: { profile: Profile }) {
  const router = useRouter();
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [error, setError] = useState("");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const get = (k: string) => String(f.get(k) ?? "").trim();
    setStatus("saving");
    const { error } = await authClient.updateUser({ name: get("name"), phone: get("phone"), address: get("address"), postalCode: get("postalCode") });
    if (error) {
      setError(error.message ?? "Could not save your details.");
      setStatus("error");
      return;
    }
    setStatus("saved");
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} onChange={() => status === "saved" && setStatus("idle")} className="flex flex-col gap-8">
      <fieldset className="flex flex-col gap-4">
        <legend className="mb-4 font-serif text-xl font-medium text-ink">Personal details</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5">
            <span className="text-sm text-ink">Full name</span>
            <input name="name" required defaultValue={profile.name} autoComplete="name" placeholder="e.g. Alex Tan" className={field} />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-sm text-ink">Email</span>
            <input value={profile.email} disabled readOnly className={field} />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-sm text-ink">Phone</span>
            <input name="phone" type="tel" defaultValue={profile.phone} autoComplete="tel" placeholder="+65 9123 4567" className={field} />
          </label>
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-4">
        <legend className="mb-4 font-serif text-xl font-medium text-ink">Delivery address</legend>
        <label className="flex flex-col gap-1.5">
          <span className="text-sm text-ink">Address</span>
          <input name="address" defaultValue={profile.address} autoComplete="street-address" placeholder="Block, street, unit number" className={field} />
        </label>
        <label className="flex flex-col gap-1.5 sm:max-w-[240px]">
          <span className="text-sm text-ink">Postal code</span>
          <input name="postalCode" defaultValue={profile.postalCode} autoComplete="postal-code" inputMode="numeric" placeholder="123456" className={field} />
        </label>
      </fieldset>

      <div className="flex items-center gap-4 border-t border-line pt-6">
        <button
          type="submit"
          disabled={status === "saving"}
          className="press h-12 rounded-pill bg-berry px-8 text-sm font-medium tracking-[0.06em] text-white hover:bg-berry-deep disabled:opacity-60"
        >
          {status === "saving" ? "Saving…" : "SAVE CHANGES"}
        </button>
        <span role="status" className={`text-sm ${status === "error" ? "text-danger" : "text-success"}`}>
          {status === "saved" ? "Your details are saved." : status === "error" ? error : ""}
        </span>
      </div>
    </form>
  );
}
