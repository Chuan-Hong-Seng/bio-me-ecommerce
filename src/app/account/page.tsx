import { Suspense } from "react";
import { ProfileForm } from "@/components/account/profile-form";
import { AccountSkeleton, RequireSession } from "@/components/account/require-session";

export const metadata = { title: "My details" };

export default function AccountPage() {
  return (
    <Suspense fallback={<AccountSkeleton />}>
      <RequireSession next="/account">
        {({ user }) => (
          <div className="flex flex-col gap-8">
            <div className="flex flex-col gap-1">
              <h1 className="font-serif text-[30px] font-medium tracking-[-0.02em] text-ink md:text-[40px]">Hello, {user.name.split(" ")[0]}</h1>
              <p className="text-ink-soft">Keep your details up to date for faster checkout.</p>
            </div>
            <ProfileForm
              profile={{ name: user.name, email: user.email, phone: user.phone ?? "", address: user.address ?? "", postalCode: user.postalCode ?? "" }}
            />
          </div>
        )}
      </RequireSession>
    </Suspense>
  );
}
