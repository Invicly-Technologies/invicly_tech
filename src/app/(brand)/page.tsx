import type { Metadata } from "next";
import { getVisibleProducts, listNames } from "@/lib/product-visibility";
import { siteOg } from "@/lib/seo";
import { Hero, Intro, Capabilities, Products, Approach, Why, Insights, ContactCta } from "@/components/brand/home";

export async function generateMetadata(): Promise<Metadata> {
  const own = listNames(await getVisibleProducts());
  return {
    title: { absolute: "Invicly Technologies | Think. Build. Invicly." },
    description: `Invicly Technologies builds ${own || "its own products"}, and engineers websites, mobile, Windows and Linux apps, cloud and automation for businesses.`,
    alternates: { canonical: "/" },
    openGraph: siteOg("/"),
  };
}

export default function Home() {
  return (
    <>
      <Hero />
      <Intro />
      <Capabilities />
      <Products />
      <Approach />
      <Why />
      <Insights />
      <ContactCta />
    </>
  );
}
