import { getSession } from "@/lib/auth";

/** "Welcome, Name" line above the account title. */
export async function AccountWelcome() {
  const session = await getSession();
  return <WelcomeLine name={session?.user.name} />;
}

export function WelcomeLine({ name }: { name?: string }) {
  return <p className="h-5 text-sm italic text-ink-soft">{name ? `Welcome, ${name}` : ""}</p>;
}
