import { publicSite } from "@/lib/store";
import { notFound } from "next/navigation";
import { Workspace } from "../../components/Workspace";
import { Auth } from "../../components/Auth";
import { nav } from "../../components/client";

export default async function Page({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;
  if (section === "login" || section === "register")
    return (
      <Auth
        site={await publicSite().catch(() => undefined)}
        register={section === "register"}
      />
    );
  if (!nav.includes(section)) notFound();
  return <Workspace key={section} section={section} />;
}
