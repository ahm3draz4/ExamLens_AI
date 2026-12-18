import { testimonials } from "@/lib/reviews";
import { Landing } from "@/components/Landing";
import { publicSite } from "@/lib/store";
export const dynamic = "force-dynamic";
import { settings } from "@/lib/control";
export default async function Home() {
  return (
    <>
      <Landing
        order={await settings()
          .then((s) => s.sections)
          .catch(() => undefined)}
        site={await publicSite().catch(() => undefined)}
      />
      {(await testimonials().catch(() => [])).map((x, i) => (
        <blockquote className="panel wrap" key={i}>
          “{x}” · Visitor feedback
        </blockquote>
      ))}
    </>
  );
}
