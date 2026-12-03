import { redirect } from "next/navigation";
import { getSession, type Session } from "@/lib/auth";

/** Renders children with the signed-in session, or sends the visitor to sign in. */
export async function RequireSession({ next, children }: { next: string; children: (session: Session) => React.ReactNode }) {
  const session = await getSession();
  if (!session) redirect(`/sign-in?next=${encodeURIComponent(next)}`);
  return <>{children(session)}</>;
}

export function AccountSkeleton() {
  return (
    <div className="flex flex-col gap-4" aria-busy="true">
      <div className="h-10 w-56 animate-pulse rounded-xl bg-blush" />
      <div className="h-40 animate-pulse rounded-[20px] bg-blush-soft" />
    </div>
  );
}
