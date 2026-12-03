import { BrandHeader } from "@/components/brand/BrandHeader";
import { BrandFooter } from "@/components/brand/BrandFooter";
import { ChatWidget } from "@/components/brand/ChatWidget";
import { brandNav } from "@/data/site";
import { getVisibleShowcase } from "@/lib/showcase";

// Pages stay static but are refreshed at most a minute after a product is shown or hidden on /admin
// (saving there also refreshes them at once).
export const revalidate = 60;

/** Redesigned pages (Invicly brand system). Pages move here from (site) as they are redesigned; URLs do not change. */
export default async function BrandLayout({ children }: { children: React.ReactNode }) {
  const hasWork = (await getVisibleShowcase()).length > 0;
  const nav = hasWork ? brandNav : brandNav.filter((n) => n.href !== "/work/");
  return (
    <div className="ivx">
      <BrandHeader items={nav} />
      <main id="main" tabIndex={-1} className="outline-none">
        {children}
      </main>
      <BrandFooter />
      <ChatWidget />
    </div>
  );
}
