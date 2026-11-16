import type { Metadata } from "next";
import { siteOg } from "@/lib/seo";
import { Hero, Intro, Capabilities, Products, Approach, Why, Insights, ContactCta } from "@/components/brand/home";

export const metadata: Metadata = {
  title: { absolute: "Invicly Technologies | Think. Build. Invicly." },
  description:
    "Invicly Technologies builds Flow, Spendly, Kivo and Unreel, and engineers websites, mobile, Windows and Linux apps, cloud and automation for businesses.",
  alternates: { canonical: "/" },
  openGraph: siteOg("/"),
};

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
