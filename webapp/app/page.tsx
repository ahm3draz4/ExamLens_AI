import { Landing } from "@/components/Landing";
import { publicSite } from "@/lib/store";
export const dynamic = "force-dynamic";
export default async function Home() {
  return <Landing site={await publicSite().catch(() => undefined)} />;
}
