import { BrandHeader } from "@/components/brand/BrandHeader";
import { BrandFooter } from "@/components/brand/BrandFooter";

// Pages stay static but are refreshed at most a minute after a product is shown or hidden on /admin
// (saving there also refreshes them at once).
export const revalidate = 60;

/** Redesigned pages (Invicly brand system). Pages move here from (site) as they are redesigned; URLs do not change. */
export default function BrandLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="ivx">
      <BrandHeader />
      <main id="main" tabIndex={-1} className="outline-none">
        {children}
      </main>
      <BrandFooter />
    </div>
  );
}
