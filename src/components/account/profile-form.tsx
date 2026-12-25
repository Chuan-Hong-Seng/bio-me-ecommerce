"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Camera, Check } from "lucide-react";
import { removeAvatar, requestAvatarUpload, saveAvatar } from "@/app/account/avatar-actions";
import { authClient } from "@/lib/auth-client";
import { normalizeAnyPhone } from "@/lib/phone";
import { deliveryCountries, deliveryCountry, tidyPostcode, validPostcode } from "@/lib/countries";
import { normalizeUnit } from "@/lib/sg-address";

type Profile = { name: string; email: string; phone: string; address: string; unit: string; city: string; postalCode: string; country: string; image?: string | null };

const field =
  "h-11 w-full border-0 border-b border-ink/20 bg-transparent px-1 text-[15px] text-ink outline-none transition-colors placeholder:text-faint focus:border-ink read-only:cursor-default read-only:text-muted read-only:focus:border-ink/20";
const label = "flex flex-col gap-1";
const caption = "text-[13px] text-muted";
const req = <span className="text-danger"> *</span>;

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const UPLOAD_TYPES = ["image/jpeg", "image/png", "image/webp"];

/** PUTs a file to a presigned URL. */
function putFile(url: string, file: File) {
  return new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", url);
    xhr.setRequestHeader("Content-Type", file.type);
    xhr.onload = () => (xhr.status >= 200 && xhr.status < 300 ? resolve() : reject(new Error("upload failed")));
    xhr.onerror = () => reject(new Error("upload failed"));
    xhr.send(file);
  });
}

export function ProfileForm({ profile, uploadsEnabled }: { profile: Profile; uploadsEnabled: boolean }) {
  const router = useRouter();
  const fileInput = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [error, setError] = useState("");
  const [image, setImage] = useState(profile.image ?? null);
  const [preview, setPreview] = useState<string | null>(null);
  const [photoBusy, setPhotoBusy] = useState<"upload" | "remove" | null>(null);
  const [photoError, setPhotoError] = useState("");

  useEffect(() => {
    setImage(profile.image ?? null);
  }, [profile.image]);

  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  const [countryCode, setCountryCode] = useState(deliveryCountry(profile.country).code);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const get = (k: string) => String(f.get(k) ?? "").trim();
    const phone = get("phone") ? normalizeAnyPhone(get("phone")) : "";
    const country = deliveryCountry(get("country"));
    const sg = country.code === "SG";
    const unit = (sg && normalizeUnit(get("unit"))) || get("unit");
    const postalCode = tidyPostcode(get("postalCode"));
    const city = sg ? "" : get("city");
    const problem =
      phone === null
        ? "Enter a phone number with its country code, e.g. +65 9123 4567 or +60 12 345 6789."
        : postalCode && !validPostcode(postalCode, country.code)
            ? `${country.name} ${country.label.toLowerCase()}s are ${country.rule}.`
            : "";
    if (problem) {
      setError(problem);
      setStatus("error");
      return;
    }
    setStatus("saving");
    const { error } = await authClient.updateUser({ name: get("name"), phone: phone ?? "", address: get("address"), unit, postalCode, city, country: country.code });
    if (error) {
      setError(error.message ?? "Could not save your details.");
      setStatus("error");
      return;
    }
    setStatus("saved");
    router.refresh();
  }

  async function onPick(file: File | undefined) {
    if (!file || photoBusy) return;
    setPhotoError("");
    if (!UPLOAD_TYPES.includes(file.type)) {
      setPhotoError("Use a JPG, PNG or WebP image.");
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      setPhotoError("Images must be 5 MB or smaller.");
      return;
    }

    const local = URL.createObjectURL(file);
    setPreview((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return local;
    });
    setPhotoBusy("upload");
    try {
      const ticket = await requestAvatarUpload(file.type, file.size);
      if ("error" in ticket) throw new Error(ticket.error);
      await putFile(ticket.uploadUrl, file);
      const saved = await saveAvatar(ticket.publicUrl);
      if ("error" in saved) throw new Error(saved.error);
      setImage(saved.image);
      // Server already saved the photo; this refreshes the signed-in session the header reads.
      await authClient.updateUser({ image: saved.image });
      router.refresh();
    } catch (e) {
      setPhotoError(e instanceof Error && e.message !== "upload failed" ? e.message : "Your photo didn't upload. Check your connection and try again.");
    } finally {
      setPhotoBusy(null);
      setPreview((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return null;
      });
      if (fileInput.current) fileInput.current.value = "";
    }
  }

  async function onRemove() {
    if (photoBusy || !image) return;
    setPhotoError("");
    setPhotoBusy("remove");
    const result = await removeAvatar();
    setPhotoBusy(null);
    if ("error" in result) {
      setPhotoError(result.error);
      return;
    }
    setImage(null);
    await authClient.updateUser({ image: null });
    router.refresh();
  }

  const shown = preview ?? image;
  const initial = profile.name.trim().charAt(0).toUpperCase();

  return (
    <form onSubmit={onSubmit} onChange={() => status !== "saving" && setStatus("idle")} className="flex flex-col gap-5 md:gap-7">
      <div className="flex flex-col gap-3">
        <div className="flex items-end gap-4">
          {uploadsEnabled ? (
            <button
              type="button"
              onClick={() => fileInput.current?.click()}
              disabled={photoBusy !== null}
              aria-label={image ? "Change profile photo" : "Upload profile photo"}
              className="press relative h-16 w-16 shrink-0 overflow-hidden rounded-full md:h-28 md:w-28 disabled:opacity-70"
            >
              {shown ? (
                preview ? (
                  // Local blob previews are not remote URLs, so skip the image optimizer.
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={preview} alt="" className="h-full w-full object-cover" />
                ) : (
                  <Image src={shown} alt="" width={112} height={112} className="h-full w-full object-cover" />
                )
              ) : (
                <span className="flex h-full w-full items-center justify-center bg-blush text-2xl font-light text-ink-soft md:text-3xl">{initial}</span>
              )}
              <span className="absolute inset-x-0 bottom-0 flex h-7 items-center justify-center bg-ink/55 text-white md:h-8">
                <Camera className="h-3.5 w-3.5 md:h-4 md:w-4" aria-hidden />
              </span>
            </button>
          ) : shown ? (
            <Image src={shown} alt="" width={112} height={112} className="h-16 w-16 rounded-full object-cover md:h-28 md:w-28" />
          ) : (
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-blush text-2xl font-light text-ink-soft md:h-28 md:w-28 md:text-3xl">
              {initial}
            </span>
          )}

          {uploadsEnabled && (
            <div className="flex min-w-0 flex-col gap-1 pb-1">
              <button
                type="button"
                onClick={() => fileInput.current?.click()}
                disabled={photoBusy !== null}
                className="w-fit text-left text-sm font-medium text-ink transition-colors hover:text-berry disabled:opacity-60"
              >
                {photoBusy === "upload" ? "Uploading…" : image ? "Change photo" : "Upload photo"}
              </button>
              {image && (
                <button
                  type="button"
                  onClick={onRemove}
                  disabled={photoBusy !== null}
                  className="w-fit text-left text-[13px] text-muted transition-colors hover:text-ink disabled:opacity-60"
                >
                  {photoBusy === "remove" ? "Removing…" : "Remove photo"}
                </button>
              )}
              <p className="text-[12px] text-faint">JPG, PNG or WebP, up to 5 MB.</p>
            </div>
          )}
        </div>
        {uploadsEnabled && (
          <input
            ref={fileInput}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            onChange={(e) => onPick(e.target.files?.[0])}
          />
        )}
        {photoError && (
          <p role="alert" className="text-[13px] text-danger">
            {photoError}
          </p>
        )}
      </div>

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
        <span className={caption}>Country</span>
        <select name="country" value={countryCode} onChange={(e) => setCountryCode(e.target.value)} autoComplete="country" className={`${field} cursor-pointer`}>
          {deliveryCountries.map((c) => (
            <option key={c.code} value={c.code}>
              {c.flag} {c.name}
            </option>
          ))}
        </select>
      </label>
      {countryCode !== "SG" && (
        <label className={label}>
          <span className={caption}>City</span>
          <input name="city" defaultValue={profile.city} autoComplete="address-level2" placeholder="e.g. Kuala Lumpur" maxLength={80} className={field} />
        </label>
      )}
      <label className={label}>
        <span className={caption}>Address</span>
        <input
          name="address"
          defaultValue={profile.address}
          autoComplete="address-line1"
          placeholder={countryCode === "SG" ? "Block and street, e.g. 123 Tampines Street 11" : "House number and street"}
          className={field}
        />
      </label>
      <label className={label}>
        <span className={caption}>Address 2</span>
        <input name="unit" defaultValue={profile.unit} autoComplete="address-line2" placeholder="Unit number, floor or building (optional)" className={field} />
      </label>
      <label className={label}>
        <span className={caption}>{deliveryCountry(countryCode).label}</span>
        <input name="postalCode" defaultValue={profile.postalCode} autoComplete="postal-code" placeholder={deliveryCountry(countryCode).example} maxLength={8} className={field} />
      </label>

      <div className="mt-2 flex flex-col gap-3 md:mt-4">
        <button
          type="submit"
          disabled={status === "saving" || photoBusy !== null}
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
