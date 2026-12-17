import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { isAdmin, fromSession } from "@/lib/auth";
import { Workspace } from "@/components/Workspace";

export default async function Page() {
  const user = await fromSession(
    (await cookies()).get("examlens-session")?.value,
  ).catch(() => null);
  if (!user) redirect("/login");
  if (!isAdmin(user)) redirect("/dashboard");
  return <Workspace section="admin" />;
}
