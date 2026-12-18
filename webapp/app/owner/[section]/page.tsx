import { Portal } from "@/components/Portal";
import { portal } from "@/lib/portal";
import { notFound } from "next/navigation";
export default async function Page({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;
  if (!Object.hasOwn(portal, section)) notFound();
  return <Portal tab={portal[section as keyof typeof portal]} />;
}
