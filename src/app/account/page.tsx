import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { MobileSignOut } from "@/components/account/account-nav";
import { ProfileForm } from "@/components/account/profile-form";
import { AccountSkeleton, RequireSession } from "@/components/account/require-session";
import { uploadsEnabled } from "@/lib/storage";

export const metadata = { title: "Personal information" };

export default function AccountPage() {
  return (
    <div className="grid gap-12 lg:grid-cols-2 lg:gap-20">
      <div>
        <Suspense fallback={<AccountSkeleton />}>
          <RequireSession next="/account">
            {({ user }) => (
              <ProfileForm
                uploadsEnabled={uploadsEnabled}
                profile={{
                  name: user.name,
                  email: user.email,
                  image: user.image,
                  phone: user.phone ?? "",
                  address: user.address ?? "",
                  unit: user.unit ?? "",
                  postalCode: user.postalCode ?? "",
                  city: user.city ?? "",
                  country: user.country ?? "",
                }}
              />
            )}
          </RequireSession>
        </Suspense>
        <MobileSignOut />
      </div>

      <aside className="relative hidden aspect-[4/5] overflow-hidden bg-blush lg:sticky lg:top-32 lg:block lg:self-start">
        <Image src="/images/lifestyle/hair-model.jpg" alt="" fill sizes="45vw" className="object-cover object-[60%_center]" />
        <Link
          href="/shop/beauty"
          className="absolute bottom-10 left-1/2 -translate-x-1/2 border border-white/90 px-8 py-3 text-[13px] tracking-[0.14em] text-white backdrop-blur-[2px] transition-colors hover:bg-white hover:text-ink"
        >
          SHOP BEAUTY
        </Link>
      </aside>
    </div>
  );
}
