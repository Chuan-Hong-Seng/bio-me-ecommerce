import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { ExternalLink } from "lucide-react";
import { AdminCrumb, AdminMobileNav, AdminNav, AdminSignOut } from "@/components/admin/admin-nav";
import { NotificationBell } from "@/components/admin/notification-bell";
import { AdminSidebar, SidebarToggle } from "@/components/admin/sidebar";
import { requireAdmin } from "@/lib/admin-data";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s · BioMe Admin" },
  robots: { index: false },
};

function Avatar({ name, image, light = false }: { name: string; image?: string | null; light?: boolean }) {
  return image ? (
    <Image src={image} alt="" width={32} height={32} className="h-8 w-8 shrink-0 rounded-full object-cover" />
  ) : (
    <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-medium ${light ? "bg-[#9fd4b4] text-berry-deep" : "bg-ink text-white"}`}>
      {name.charAt(0).toUpperCase()}
    </span>
  );
}

/** Admin card at the bottom of the sidebar; also guards every portal page. */
async function SidebarUser() {
  const { user } = await requireAdmin();
  return (
    <span className="flex items-center gap-2.5 group-data-[collapsed=true]/sb:justify-center" title={`${user.name} · ${user.email}`}>
      <Avatar name={user.name} image={user.image} light />
      <span className="min-w-0 group-data-[collapsed=true]/sb:hidden">
        <span className="block truncate text-[13px] font-medium leading-tight text-white">{user.name}</span>
        <span className="block truncate text-[11px] leading-tight text-white/50">{user.email}</span>
      </span>
    </span>
  );
}

/** Avatar in the top bar on small screens, where the sidebar is hidden. */
async function HeaderUser() {
  const { user } = await requireAdmin();
  return <Avatar name={user.name} image={user.image} />;
}

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div data-admin className="flex min-h-[100svh] min-w-0 flex-1 overflow-x-clip bg-[#f4f4ef]">
      <AdminSidebar>
        <Link href="/admin" className="flex h-9 items-center gap-2.5 px-2 group-data-[collapsed=true]/sb:justify-center group-data-[collapsed=true]/sb:px-0">
          <Image src="/images/brand/logo-white.png" alt="BioMe wellness" width={1140} height={565} className="h-9 w-auto transition-[height] group-data-[collapsed=true]/sb:h-6" />
          <span className="rounded border border-white/20 px-1.5 py-0.5 text-[10px] font-medium tracking-[0.12em] text-white/60 group-data-[collapsed=true]/sb:hidden">ADMIN</span>
        </Link>
        <Suspense fallback={<div className="flex-1" />}>
          <AdminNav
            user={
              <Suspense fallback={<span className="block h-8 animate-pulse rounded-full bg-white/10" />}>
                <SidebarUser />
              </Suspense>
            }
          />
        </Suspense>
      </AdminSidebar>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-14 min-w-0 items-center justify-between gap-2 border-b border-line bg-[#f4f4ef]/90 px-3 backdrop-blur sm:h-16 sm:gap-4 sm:px-4 md:px-8">
          <Link href="/admin" className="flex min-w-0 items-center gap-2 lg:hidden">
            <Image src="/images/brand/logo-dark.png" alt="BioMe wellness" width={1140} height={565} className="h-7 w-auto sm:h-8" />
          </Link>
          <span className="hidden items-center gap-3 text-[13px] text-muted lg:flex">
            <SidebarToggle />
            <span aria-hidden className="h-5 w-px bg-line" />
            <span>
              Admin <span className="px-1.5 text-faint">/</span>{" "}
              <Suspense fallback={null}>
                <AdminCrumb />
              </Suspense>
            </span>
          </span>
          <span className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <Suspense fallback={<span className="block h-9 w-9 rounded-full border border-line bg-white" />}>
              <NotificationBell />
            </Suspense>
            <Link
              href="/"
              target="_blank"
              className="hidden h-9 items-center gap-2 rounded-full border border-line bg-white px-4 text-[13px] text-ink transition-colors hover:border-ink sm:inline-flex"
            >
              View store
              <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.8} aria-hidden />
            </Link>
            <span className="lg:hidden">
              <Suspense fallback={<span className="block h-8 w-8 animate-pulse rounded-full bg-blush" />}>
                <HeaderUser />
              </Suspense>
            </span>
            <AdminSignOut />
          </span>
        </header>
        <Suspense fallback={null}>
          <AdminMobileNav />
        </Suspense>
        <main className="min-w-0 flex-1 px-3 py-4 pb-16 sm:px-4 sm:py-6 md:px-8 md:py-8 md:pb-8">
          <div className="mx-auto flex w-full min-w-0 max-w-[1200px] flex-col gap-4 md:gap-5">{children}</div>
        </main>
      </div>
    </div>
  );
}
