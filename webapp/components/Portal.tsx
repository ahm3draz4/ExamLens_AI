import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { isOwner, fromSession } from "@/lib/auth";
import { Owner } from "@/components/Owner";
export async function Portal({ tab }: { tab: string }) {
  const a = await fromSession(
    (await cookies()).get("examlens-session")?.value,
  ).catch(() => null);
  if (!a) redirect("/login");
  if (!isOwner(a)) redirect("/dashboard");
  return <Owner tab={tab} key={tab} />;
}
