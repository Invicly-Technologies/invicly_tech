import type { ProductSlug } from "@/data/products";

/* Real images, captured from each product's live website (see docs/redesign/implementation-plan.md). */
export const shots: Record<ProductSlug, { src: string; w: number; h: number; alt: string; bg: string; tall: boolean }> = {
  flow: { src: "/products/flow.webp", w: 1600, h: 1168, alt: "Flow's My day view with overdue tasks, daily goals and streaks", bg: "#121416", tall: false },
  spendly: { src: "/products/spendly.webp", w: 900, h: 1088, alt: "Spendly showing money left to spend this month and upcoming card bills and EMIs", bg: "#F5F7F9", tall: true },
  kivo: { src: "/products/kivo.webp", w: 1000, h: 748, alt: "Kivo Control showing a lifetime license with production and staging installations", bg: "#FFFFFF", tall: false },
  unreel: { src: "/products/unreel.webp", w: 900, h: 1181, alt: "Unreel's Today screen with Sprout the plant and a count of reels and shorts", bg: "#F8F7F4", tall: true },
};
