"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Check } from "lucide-react";
import { authClient } from "@/lib/auth-client";

type Profile = { name: string; email: string; phone: string; address: string; postalCode: string; image?: string | null };

const field =
  "h-11 w-full border-0 border-b border-ink/20 bg-transparent px-1 text-[15px] text-ink outline-none transition-colors placeholder:text-faint focus:border-ink read-only:cursor-default read-only:text-muted read-only:focus:border-ink/20";
const label = "flex flex-col gap-1";
const caption = "text-[13px] text-muted";
const req = <span className="text-danger"> *</span>;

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
    <form onSubmit={onSubmit} onChange={() => status !== "saving" && setStatus("idle")} className="flex flex-col gap-5 md:gap-7">
      {profile.image ? (
        <Image src={profile.image} alt="" width={112} height={112} className="h-16 w-16 rounded-full object-cover md:h-28 md:w-28" />
      ) : (
        <span className="flex h-16 w-16 items-center justify-center rounded-full bg-blush text-2xl md:text-3xl font-light text-ink-soft md:h-28 md:w-28">
          {profile.name.trim().charAt(0).toUpperCase()}
        </span>
      )}

      <label className={label}>
        <span className={caption}>Full Name{req}</span>
        <input name="name" required defaultValue={profile.name} autoComplete="name" placeholder="e.g. Alex Tan" className={field} />
      </label>
      <label className={label}>
        <span className={caption}>Email</span>
        <input value={profile.email} readOnly tabIndex={-1} className={field} />
      </label>
      <label className={label}>
        <span className={caption}>Phone</span>
        <input name="phone" type="tel" defaultValue={profile.phone} autoComplete="tel" placeholder="+65 9123 4567" className={field} />
      </label>

      <p className="mt-1 text-[15px] font-medium text-ink md:mt-3">Delivery Address</p>
      <label className={label}>
        <span className={caption}>Address</span>
        <input name="address" defaultValue={profile.address} autoComplete="street-address" placeholder="Block, street, unit number" className={field} />
      </label>
      <label className={label}>
        <span className={caption}>Postal Code</span>
        <input name="postalCode" defaultValue={profile.postalCode} autoComplete="postal-code" inputMode="numeric" placeholder="123456" className={field} />
      </label>

      <div className="mt-2 flex flex-col gap-3 md:mt-4">
        <button
          type="submit"
          disabled={status === "saving"}
          className="press h-12 w-full bg-ink text-[13px] font-medium tracking-[0.14em] text-white transition-colors hover:bg-berry disabled:opacity-60"
        >
          {status === "saving" ? "SAVING…" : "SAVE"}
        </button>
        <p role="status" className={`flex min-h-5 items-center justify-center gap-1.5 text-[13px] ${status === "error" ? "text-danger" : "text-success"}`}>
          {status === "saved" && <Check className="h-4 w-4" aria-hidden />}
          {status === "saved" ? "Your details are saved." : status === "error" ? error : ""}
        </p>
      </div>
    </form>
  );
}
