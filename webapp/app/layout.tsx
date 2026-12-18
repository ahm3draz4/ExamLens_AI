import type { Metadata } from "next";
import "@fontsource-variable/dm-sans/index.css";
import "@fontsource-variable/fraunces/index.css";
import "@fontsource-variable/fraunces/wght-italic.css";
import "./globals.css";

import { Visit } from "@/components/Visit";
import { Feedback } from "@/components/Reviews";
import { Theme } from "@/components/Theme";
import { settings } from "@/lib/control";
import { publicSite } from "@/lib/store";
import { initial } from "@/lib/policy";
export const dynamic = "force-dynamic";
const metadata: Metadata = {
  title: "ExamLens AI | Past papers and viva practice",
  description:
    "Find recurring topics in your computer science papers and practice explaining your answers in writing or out loud.",
};

export async function generateMetadata() {
  const s = await publicSite().catch(() => undefined);
  return {
    ...metadata,
    openGraph: {
      title: s?.metadata || "ExamLens AI",
      description: metadata.description || "",
      type: "website",
    },
    title: s?.metadata || metadata.title,
    ...(s?.favicon ? { icons: { icon: s.favicon } } : {}),
  };
}
export default async function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <Theme policy={await settings().catch(() => initial)}>{children}</Theme>
        <Visit />
        <Feedback />
      </body>
    </html>
  );
}
