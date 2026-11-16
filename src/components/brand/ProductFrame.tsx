import Image from "next/image";
import type { ProductSlug } from "@/data/products";
import { shots } from "@/data/productShots";

/** A real product image on that product's own background colour. */
export function ProductFrame({ slug, priority = false, className = "" }: { slug: ProductSlug; priority?: boolean; className?: string }) {
  const s = shots[slug];
  return (
    <figure className={`iv-zoom flex justify-center overflow-hidden rounded-[10px] border border-iv-line ${s.tall ? "px-8 pt-8 md:px-14 md:pt-12" : "p-0"} ${className}`} style={{ background: s.bg }}>
      <Image
        src={s.src}
        alt={s.alt}
        width={s.w}
        height={s.h}
        priority={priority}
        sizes="(min-width:1024px) 640px, 100vw"
        className={`h-auto w-full ${s.tall ? "max-w-[400px]" : ""}`}
      />
    </figure>
  );
}
